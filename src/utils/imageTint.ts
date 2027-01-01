/**
 * Carregamento em cache e filtro de cor (recoloração) para imagens PNG
 * transparentes, garantindo o mesmo visual no canvas e na exportação PNG.
 */

const imageElementCache = new Map<string, Promise<HTMLImageElement | null>>();
const tintedDataUrlCache = new Map<string, string>();

export function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  const existing = imageElementCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

  imageElementCache.set(src, promise);
  return promise;
}

/**
 * Desenha uma imagem PNG com filtro de cor opcional em um contexto Canvas2D.
 * Usa `source-atop` para preservar perfeitamente o canal alfa transparente.
 */
export function drawImageWithOptionalTint(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  recolorColor?: string | null,
  recolorIntensity = 0.82,
): void {
  if (!recolorColor || recolorIntensity <= 0) {
    ctx.drawImage(img, x, y, width, height);
    return;
  }

  const offW = Math.max(1, Math.round(img.naturalWidth || width));
  const offH = Math.max(1, Math.round(img.naturalHeight || height));
  const off = document.createElement('canvas');
  off.width = offW;
  off.height = offH;
  const octx = off.getContext('2d');
  if (!octx) {
    ctx.drawImage(img, x, y, width, height);
    return;
  }

  octx.drawImage(img, 0, 0, offW, offH);
  octx.globalCompositeOperation = 'source-atop';
  octx.globalAlpha = Math.max(0, Math.min(1, recolorIntensity));
  octx.fillStyle = recolorColor;
  octx.fillRect(0, 0, offW, offH);
  octx.globalAlpha = 1;
  octx.globalCompositeOperation = 'source-over';

  ctx.drawImage(off, x, y, width, height);
}

/**
 * Gera (com cache) uma URL de imagem recolorida para exibição rápida no DOM.
 */
export async function getTintedImageUrl(
  src: string,
  recolorColor?: string | null,
  recolorIntensity = 0.82,
): Promise<string> {
  if (!recolorColor || recolorIntensity <= 0) {
    return src;
  }

  const key = `${src}|${recolorColor}|${recolorIntensity.toFixed(2)}`;
  const cached = tintedDataUrlCache.get(key);
  if (cached) return cached;

  const img = await loadImageElement(src);
  if (!img) return src;

  const off = document.createElement('canvas');
  off.width = Math.max(1, img.naturalWidth);
  off.height = Math.max(1, img.naturalHeight);
  const ctx = off.getContext('2d');
  if (!ctx) return src;

  drawImageWithOptionalTint(
    ctx,
    img,
    0,
    0,
    off.width,
    off.height,
    recolorColor,
    recolorIntensity,
  );

  try {
    const url = off.toDataURL('image/png');
    tintedDataUrlCache.set(key, url);
    return url;
  } catch {
    return src;
  }
}
