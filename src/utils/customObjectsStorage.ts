import type { PackObject, StylePack } from '../types/wallpaper';

export const CUSTOM_OBJECTS_STORAGE_KEY = 'meu-canto-custom-objects-v1';
export const MEUS_OBJETOS_PACK_ID = 'meus-objetos';

export function buildCustomObjectsPack(objects: PackObject[]): StylePack | null {
  if (objects.length === 0) return null;
  return {
    id: MEUS_OBJETOS_PACK_ID,
    name: 'Meus objetos',
    cover: '',
    objects,
  };
}

export function loadCustomObjects(): PackObject[] {
  try {
    const raw = localStorage.getItem(CUSTOM_OBJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PackObject =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as PackObject).id === 'string' &&
        typeof (item as PackObject).name === 'string' &&
        typeof (item as PackObject).image === 'string',
    );
  } catch {
    return [];
  }
}

export function saveCustomObjects(objects: PackObject[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(CUSTOM_OBJECTS_STORAGE_KEY, JSON.stringify(objects));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Não há espaço suficiente no navegador para salvar esta imagem. Tente remover objetos antigos ou usar uma imagem menor.',
    };
  }
}

export interface ProcessImageOptions {
  removeBg: boolean;
  /** 5 a 85 — maior remove variações mais amplas da cor de fundo */
  tolerance: number;
  /** Suavização da borda (0 a 30) */
  feather: number;
  /** Recorta bordas totalmente transparentes ao redor do objeto */
  trim: boolean;
  /** Dimensão máxima em px (equilíbrio entre nitidez e espaço no localStorage) */
  maxDim?: number;
}

export interface ProcessedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  hadTransparency: boolean;
  removedPixelsRatio: number;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem selecionado.'));
    img.src = src;
  });
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Distância perceptual ponderada (0 a ~765)
  return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db);
}

function sampleDominantBorderColor(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): [number, number, number] {
  const samples: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));

  const pushPx = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    if (data[i + 3] > 200) {
      samples.push([data[i], data[i + 1], data[i + 2]]);
    }
  };

  for (let x = 0; x < w; x += stepX) {
    pushPx(x, 0);
    pushPx(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    pushPx(0, y);
    pushPx(w - 1, y);
  }

  // Adiciona peso extra aos 4 cantos
  const corners: Array<[number, number]> = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
  ];
  for (const [cx, cy] of corners) {
    pushPx(cx, cy);
    pushPx(cx, cy);
    pushPx(cx, cy);
  }

  if (samples.length === 0) return [255, 255, 255];

  // Agrupa por quantização grosseira para pegar a cor de fundo predominante
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  for (const [r, g, b] of samples) {
    const key = `${Math.round(r / 16)}-${Math.round(g / 16)}-${Math.round(b / 16)}`;
    const curr = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
    curr.count += 1;
    curr.r += r;
    curr.g += g;
    curr.b += b;
    buckets.set(key, curr);
  }

  let best = { count: 0, r: 255, g: 255, b: 255 };
  for (const bucket of buckets.values()) {
    if (bucket.count > best.count) {
      best = bucket;
    }
  }

  return [
    Math.round(best.r / Math.max(1, best.count)),
    Math.round(best.g / Math.max(1, best.count)),
    Math.round(best.b / Math.max(1, best.count)),
  ];
}

function detectNativeTransparency(data: Uint8ClampedArray, w: number, h: number): boolean {
  let transparentCount = 0;
  let total = 0;
  const stepX = Math.max(1, Math.floor(w / 18));
  const stepY = Math.max(1, Math.floor(h / 18));

  for (let x = 0; x < w; x += stepX) {
    total += 2;
    if (data[x * 4 + 3] < 24) transparentCount += 1;
    if (data[((h - 1) * w + x) * 4 + 3] < 24) transparentCount += 1;
  }
  for (let y = 0; y < h; y += stepY) {
    total += 2;
    if (data[(y * w) * 4 + 3] < 24) transparentCount += 1;
    if (data[(y * w + (w - 1)) * 4 + 3] < 24) transparentCount += 1;
  }

  return total > 0 && transparentCount / total >= 0.45;
}

/**
 * Converte uma imagem enviada pelo usuário em PNG com fundo transparente
 * (preservando transparência nativa ou removendo fundo sólido a partir das bordas)
 * e redimensionada para caber com segurança no `localStorage`.
 */
export async function processUploadedObjectImage(
  sourceDataUrl: string,
  options: ProcessImageOptions,
): Promise<ProcessedImageResult> {
  const img = await loadHtmlImage(sourceDataUrl);
  const maxDim = options.maxDim ?? 560;

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) {
    throw new Error('Dimensões da imagem inválidas.');
  }

  if (w > maxDim || h > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Não foi possível processar a imagem neste navegador.');
  }
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const { data } = imageData;
  const hadTransparency = detectNativeTransparency(data, w, h);
  let removedPixels = 0;

  if (options.removeBg && !hadTransparency) {
    const [bgR, bgG, bgB] = sampleDominantBorderColor(data, w, h);
    // Mapeia tolerância (5..85) para escala de distância perceptual (0..~765)
    const hardThreshold = Math.max(18, options.tolerance * 3.1);
    const softThreshold = hardThreshold + Math.max(8, options.feather * 2.4);

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (x: number, y: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      const p = idx * 4;
      const dist = colorDistance(data[p], data[p + 1], data[p + 2], bgR, bgG, bgB);
      if (dist <= hardThreshold) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    // Semeia a partir das 4 bordas
    for (let x = 0; x < w; x++) {
      tryEnqueue(x, 0);
      tryEnqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      tryEnqueue(0, y);
      tryEnqueue(w - 1, y);
    }

    // Flood fill BFS
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      const p = idx * 4;
      if (data[p + 3] > 0) {
        data[p + 3] = 0;
        removedPixels += 1;
      }
      if (x > 0) tryEnqueue(x - 1, y);
      if (x + 1 < w) tryEnqueue(x + 1, y);
      if (y > 0) tryEnqueue(x, y - 1);
      if (y + 1 < h) tryEnqueue(x, y + 1);
    }

    // Suavização anti-halo nas bordas adjacentes à área removida
    if (options.feather > 0) {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (visited[idx]) continue;
          const touchesBg =
            visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
          if (!touchesBg) continue;
          const p = idx * 4;
          const dist = colorDistance(data[p], data[p + 1], data[p + 2], bgR, bgG, bgB);
          if (dist < softThreshold) {
            const ratio = Math.max(
              0,
              Math.min(1, (dist - hardThreshold * 0.55) / (softThreshold - hardThreshold * 0.55)),
            );
            const nextAlpha = Math.round(data[p + 3] * ratio);
            if (nextAlpha < data[p + 3]) {
              data[p + 3] = nextAlpha;
              // Reduz halo da cor de fundo nos pixels semitransparentes
              const blend = 1 - ratio;
              if (ratio > 0.12) {
                data[p] = Math.max(0, Math.min(255, Math.round((data[p] - bgR * blend) / ratio)));
                data[p + 1] = Math.max(
                  0,
                  Math.min(255, Math.round((data[p + 1] - bgG * blend) / ratio)),
                );
                data[p + 2] = Math.max(
                  0,
                  Math.min(255, Math.round((data[p + 2] - bgB * blend) / ratio)),
                );
              }
            }
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  let finalCanvas = canvas;
  let finalW = w;
  let finalH = h;

  if (options.trim) {
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX >= minX && maxY >= minY) {
      const pad = 4;
      const sx = Math.max(0, minX - pad);
      const sy = Math.max(0, minY - pad);
      const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
      const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
      const trimmed = document.createElement('canvas');
      trimmed.width = sw;
      trimmed.height = sh;
      const tCtx = trimmed.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
        finalCanvas = trimmed;
        finalW = sw;
        finalH = sh;
      }
    }
  }

  return {
    dataUrl: finalCanvas.toDataURL('image/png'),
    width: finalW,
    height: finalH,
    hadTransparency,
    removedPixelsRatio: removedPixels / Math.max(1, w * h),
  };
}
