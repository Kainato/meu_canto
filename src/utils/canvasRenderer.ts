import type { GridMetrics } from '../config/gridConfig';
import {
  calculateCountdownInfo,
  formatShortDatePt,
  getCalendarDays,
  getContrastText,
  getMoodboardRects,
  hexWithAlpha,
  MONTH_NAMES_PT,
  resolveMindFont,
  WEEKDAY_SHORT_PT,
} from '../data/mindWidgets';
import type { BackgroundConfig, BulletStyle, CanvasItem } from '../types/wallpaper';
import { drawImageWithOptionalTint, loadImageElement } from './imageTint';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function hexToRgba(hex: string, alpha: number): string {
  if (!hex || hex === 'transparent') return `rgba(0,0,0,0)`;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderBackground(
  ctx: CanvasRenderingContext2D,
  bg: BackgroundConfig,
  width: number,
  height: number,
) {
  if (bg.mode === 'gradiente') {
    const angleRad = ((bg.gradientAngle - 90) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const len = Math.sqrt(width * width + height * height) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(angleRad) * len,
      cy - Math.sin(angleRad) * len,
      cx + Math.cos(angleRad) * len,
      cy + Math.sin(angleRad) * len,
    );
    grad.addColorStop(0, bg.gradientFrom);
    grad.addColorStop(1, bg.gradientTo);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = bg.solidColor;
  }
  ctx.fillRect(0, 0, width, height);

  // Padrão sutil de textura
  const s = width / 1920;
  if (bg.pattern === 'pontos') {
    const step = Math.round(36 * s);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    for (let y = step / 2; y < height; y += step) {
      for (let x = step / 2; x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, 1.3 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (bg.pattern === 'linhas') {
    const step = Math.round(48 * s);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
    ctx.lineWidth = Math.max(1, s);
    ctx.beginPath();
    for (let x = 0; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  } else if (bg.pattern === 'grao') {
    // Ruído determinístico leve
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = 160;
    grainCanvas.height = 160;
    const gctx = grainCanvas.getContext('2d');
    if (gctx) {
      const img = gctx.createImageData(160, 160);
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(rand() * 255);
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 10;
      }
      gctx.putImageData(img, 0, 0);
      const pattern = ctx.createPattern(grainCanvas, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, width, height);
      }
    }
  }

  if (bg.vignette) {
    const vig = ctx.createRadialGradient(
      width / 2,
      height * 0.45,
      width * 0.18,
      width / 2,
      height / 2,
      width * 0.72,
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }
}

function renderZoneItem(
  ctx: CanvasRenderingContext2D,
  item: CanvasItem,
  metrics: GridMetrics,
  s: number,
) {
  const { width: w, height: h } = item;
  const x = -w / 2;
  const y = -h / 2;
  const r = item.borderRadius * s;

  // Sombra suave realista
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 26 * s;
  ctx.shadowOffsetY = 12 * s;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = item.color;
  ctx.fill();
  ctx.restore();

  // Texturas sutis por tipo de zona
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();

  if (item.kind === 'mesa') {
    // Gradiente de tampo de madeira e veios sutis
    const topGrad = ctx.createLinearGradient(x, y, x, y + h);
    topGrad.addColorStop(0, 'rgba(255, 240, 220, 0.08)');
    topGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    topGrad.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(255, 232, 200, 0.045)';
    ctx.lineWidth = 1.5 * s;
    const step = 18 * s;
    for (let ly = y + step; ly < y + h; ly += step) {
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.bezierCurveTo(x + w * 0.35, ly - 3 * s, x + w * 0.65, ly + 3 * s, x + w, ly);
      ctx.stroke();
    }

    // Borda frontal chanfrada
    ctx.fillStyle = hexToRgba(item.accentColor, 0.55);
    ctx.fillRect(x, y + h - 8 * s, w, 8 * s);
  } else if (item.kind === 'prateleira') {
    const shelfGrad = ctx.createLinearGradient(x, y, x, y + h);
    shelfGrad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
    shelfGrad.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = shelfGrad;
    ctx.fillRect(x, y, w, h);

    // Prateleira inferior saliente
    const ledgeH = Math.max(8 * s, Math.min(14 * s, h * 0.12));
    ctx.fillStyle = item.accentColor;
    ctx.fillRect(x, y + h - ledgeH, w, ledgeH);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y + h - ledgeH, w, 1.5 * s);
  } else if (item.kind === 'quadro') {
    // Fundo levemente texturizado tipo feltro/cortiça escura
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    const dotStep = 14 * s;
    for (let dy = y + 10 * s; dy < y + h - 6 * s; dy += dotStep) {
      for (let dx = x + 10 * s; dx < x + w - 6 * s; dx += dotStep) {
        ctx.fillRect(dx, dy, 1.5 * s, 1.5 * s);
      }
    }

    // Pinos metálicos nos cantos superiores
    const pinR = 4.2 * s;
    const pinOffset = 14 * s;
    for (const px of [x + pinOffset, x + w - pinOffset]) {
      ctx.beginPath();
      ctx.arc(px, y + pinOffset, pinR, 0, Math.PI * 2);
      ctx.fillStyle = '#D4A55A';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 1 * s, y + pinOffset - 1 * s, pinR * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fill();
    }
  } else if (item.kind === 'gaveta') {
    const dGrad = ctx.createLinearGradient(x, y, x, y + h);
    dGrad.addColorStop(0, 'rgba(0, 0, 0, 0.25)');
    dGrad.addColorStop(1, 'rgba(255, 255, 255, 0.03)');
    ctx.fillStyle = dGrad;
    ctx.fillRect(x, y, w, h);

    // Puxador central na base superior
    const handleW = Math.min(w * 0.36, 72 * s);
    const handleH = 5 * s;
    drawRoundedRect(ctx, -handleW / 2, y + 10 * s, handleW, handleH, 999);
    ctx.fillStyle = hexToRgba(item.accentColor, 0.85);
    ctx.fill();
  }

  // Divisórias internas das células (opcional)
  if (item.showCellDividers) {
    ctx.strokeStyle = hexToRgba(item.textColor, 0.12);
    ctx.lineWidth = Math.max(1, s);
    ctx.setLineDash([4 * s, 4 * s]);
    const cols = Math.max(1, Math.round(w / metrics.cellWidth));
    const rows = Math.max(1, Math.round(h / metrics.cellHeight));
    for (let c = 1; c < cols; c++) {
      const lx = x + c * (w / cols);
      ctx.beginPath();
      ctx.moveTo(lx, y + 8 * s);
      ctx.lineTo(lx, y + h - 8 * s);
      ctx.stroke();
    }
    for (let rw = 1; rw < rows; rw++) {
      const ly = y + rw * (h / rows);
      ctx.beginPath();
      ctx.moveTo(x + 8 * s, ly);
      ctx.lineTo(x + w - 8 * s, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  ctx.restore();

  // Contorno externo
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = hexToRgba(item.accentColor, item.kind === 'quadro' ? 0.9 : 0.6);
  ctx.lineWidth = (item.kind === 'quadro' ? 2.5 : 1.5) * s;
  ctx.stroke();

  // Rótulo da zona (discreto no canto superior)
  if (item.label.trim()) {
    ctx.font = `600 ${Math.round(item.fontSize * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = hexToRgba(item.textColor, 0.72);
    ctx.textBaseline = 'top';
    ctx.textAlign = item.kind === 'gaveta' ? 'center' : 'left';
    const labelX = item.kind === 'gaveta' ? 0 : x + (item.kind === 'quadro' ? 28 * s : 14 * s);
    const labelY = item.kind === 'gaveta' ? y + 20 * s : y + 10 * s;
    ctx.fillText(item.label, labelX, labelY);
  }
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  radius: number,
) {
  if (!img.naturalWidth || !img.naturalHeight) return;
  ctx.save();
  drawRoundedRect(ctx, dx, dy, dw, dh, radius);
  ctx.clip();

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

function drawBulletMarker(
  ctx: CanvasRenderingContext2D,
  style: BulletStyle,
  x: number,
  y: number,
  size: number,
  color: string,
  s: number,
) {
  ctx.save();
  ctx.strokeStyle = hexToRgba(color, 0.88);
  ctx.fillStyle = hexToRgba(color, 0.92);
  if (style === 'caixa') {
    drawRoundedRect(ctx, x, y + 2 * s, size, size, 3.5 * s);
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.stroke();
  } else if (style === 'bolinha') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2 + 2 * s, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const glyph = style === 'seta' ? '→' : style === 'traco' ? '—' : '★';
    ctx.font = `600 ${Math.round(size * 0.98)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(glyph, x + size / 2, y + 0.5 * s);
  }
  ctx.restore();
}

function drawStyledText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  item: CanvasItem,
  s: number,
) {
  ctx.save();
  if (item.textShadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 10 * s;
    ctx.shadowOffsetY = 2 * s;
  }
  if (item.textStroke) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = Math.max(1.2, 2.8 * s);
    ctx.strokeStyle = item.textStrokeColor ?? '#000000';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = item.textColor;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function renderMindItem(
  ctx: CanvasRenderingContext2D,
  item: CanvasItem,
  s: number,
  loadedImages?: Map<string, HTMLImageElement>,
) {
  const { width: w, height: h } = item;
  const x = -w / 2;
  const y = -h / 2;
  const r = item.borderRadius * s;
  const bgOpacity = item.color === 'transparent' ? 0 : item.bgOpacity ?? 1;
  const hasCardBg = bgOpacity > 0.01 && item.color !== 'transparent';
  const borderWidth =
    item.borderWidth !== undefined ? item.borderWidth : hasCardBg ? 1.2 : 0;
  const borderColor = item.borderColor ?? hexToRgba(item.accentColor, 0.35);
  const padX = hasCardBg || borderWidth > 0 ? 22 * s : 6 * s;
  const padY = hasCardBg || borderWidth > 0 ? 18 * s : 4 * s;

  if (hasCardBg) {
    ctx.save();
    if (bgOpacity > 0.08) {
      ctx.shadowColor = `rgba(0, 0, 0, ${(0.34 * bgOpacity).toFixed(2)})`;
      ctx.shadowBlur = 22 * s;
      ctx.shadowOffsetY = 10 * s;
    }
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = hexWithAlpha(item.color, bgOpacity);
    ctx.fill();
    ctx.restore();
  }

  if (borderWidth > 0) {
    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.strokeStyle = item.borderColor
      ? hexWithAlpha(item.borderColor, Math.max(0.25, bgOpacity > 0 ? 0.92 : 0.78))
      : borderColor;
    ctx.lineWidth = borderWidth * s;
    ctx.stroke();
    ctx.restore();
  }

  if (item.kind === 'nota') {
    drawRoundedRect(ctx, -28 * s, y - 6 * s, 56 * s, 14 * s, 3 * s);
    ctx.fillStyle = hexToRgba(item.accentColor, 0.45);
    ctx.fill();
  }

  const fontInfo = resolveMindFont(item.fontFamily, item.fontStyle);
  const fontStylePrefix = `${fontInfo.style === 'italic' ? 'italic ' : ''}${fontInfo.weight}`;
  const align = item.textAlign || 'left';
  ctx.textBaseline = 'top';
  ctx.textAlign = align;
  const tx = align === 'center' ? 0 : align === 'right' ? x + w - padX : x + padX;
  let curY = y + padY;

  // Calendário do mês
  if (item.kind === 'calendario') {
    const now = new Date();
    const month = item.calendarMonth ?? now.getMonth() + 1;
    const year = item.calendarYear ?? now.getFullYear();
    const highlighted = new Set(item.highlightedDays ?? []);
    const { cells } = getCalendarDays(year, month);
    const numRows = Math.ceil(cells.length / 7);

    const headerFont = Math.max(10, Math.round((item.fontSize + 3) * s));
    ctx.font = `700 ${headerFont}px ${fontInfo.cssFamily}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = item.textColor;
    ctx.fillText(MONTH_NAMES_PT[Math.max(0, Math.min(11, month - 1))], x + padX, curY);
    ctx.textAlign = 'right';
    ctx.fillStyle = hexToRgba(item.accentColor, 0.95);
    ctx.fillText(String(year), x + w - padX, curY);
    curY += headerFont + 12 * s;

    const innerW = w - padX * 2;
    const colW = innerW / 7;
    const weekFont = Math.max(8, Math.round((item.fontSize - 2) * s));
    ctx.font = `600 ${weekFont}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = hexToRgba(item.textColor, 0.55);
    WEEKDAY_SHORT_PT.forEach((wd, i) => {
      ctx.fillText(wd, x + padX + colW * (i + 0.5), curY);
    });
    curY += weekFont + 8 * s;

    const availH = Math.max(40 * s, y + h - padY - curY);
    const rowH = availH / numRows;
    const dayFont = Math.max(8, Math.round(item.fontSize * s));
    const circleR = Math.min(colW, rowH) * 0.4;
    const accentContrast = getContrastText(item.accentColor);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = `500 ${dayFont}px "JetBrains Mono", "Plus Jakarta Sans", monospace`;

    cells.forEach((day, idx) => {
      if (day === null) return;
      const col = idx % 7;
      const row = Math.floor(idx / 7);
      const cxDay = x + padX + colW * (col + 0.5);
      const cyDay = curY + rowH * (row + 0.5);
      const isMarked = highlighted.has(day);
      if (isMarked) {
        ctx.beginPath();
        ctx.arc(cxDay, cyDay, circleR, 0, Math.PI * 2);
        ctx.fillStyle = item.accentColor;
        ctx.fill();
        ctx.fillStyle = accentContrast;
        ctx.font = `700 ${dayFont}px "JetBrains Mono", "Plus Jakarta Sans", monospace`;
      } else {
        ctx.fillStyle = hexToRgba(item.textColor, 0.88);
        ctx.font = `500 ${dayFont}px "JetBrains Mono", "Plus Jakarta Sans", monospace`;
      }
      ctx.fillText(String(day), cxDay, cyDay + 0.5 * s);
    });
    return;
  }

  // Contagem regressiva (calculada dinamicamente no momento da exportação)
  if (item.kind === 'contagem') {
    const info = calculateCountdownInfo(item.countdownDate);
    const eventName = (item.countdownLabel || item.label || 'Evento').trim();
    const centerX = align === 'center' ? 0 : align === 'right' ? x + w - padX : x + padX;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    const totalCenterY = 0;
    const labelSize = Math.max(9, Math.round(13 * s));
    const numSize = Math.max(18, Math.round(Math.min(h * 0.42, (item.fontSize * 3.1) * s)));
    const subSize = Math.max(9, Math.round(14 * s));

    ctx.font = `600 ${labelSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = hexToRgba(item.textColor, 0.78);
    ctx.fillText(eventName, centerX, totalCenterY - numSize * 0.68);

    ctx.font = `700 ${numSize}px ${fontInfo.cssFamily}`;
    ctx.fillStyle = item.accentColor;
    if (item.textShadow) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 10 * s;
      ctx.fillText(info.headline, centerX, totalCenterY);
      ctx.restore();
    } else {
      ctx.fillText(info.headline, centerX, totalCenterY);
    }

    ctx.font = `500 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = item.textColor;
    ctx.fillText(info.subtitle, centerX, totalCenterY + numSize * 0.56);

    const formattedDate = formatShortDatePt(item.countdownDate);
    if (formattedDate && h > 110 * s) {
      ctx.font = `500 ${Math.max(8, Math.round(10.5 * s))}px "JetBrains Mono", monospace`;
      ctx.fillStyle = hexToRgba(item.textColor, 0.52);
      ctx.fillText(formattedDate, centerX, totalCenterY + numSize * 0.56 + subSize + 8 * s);
    }
    return;
  }

  // Mood board (grade ou colagem)
  if (item.kind === 'moodboard') {
    if (item.label.trim()) {
      const labelFont = Math.max(8, Math.round(12 * s));
      ctx.font = `600 ${labelFont}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = hexToRgba(item.accentColor, 0.94);
      ctx.textAlign = align;
      ctx.fillText(item.label, tx, curY);
      curY += labelFont + 10 * s;
    }

    const photos = (item.moodboardImages ?? []).slice(0, 6);
    const areaX = x + padX;
    const areaY = curY;
    const areaW = Math.max(20 * s, w - padX * 2);
    const areaH = Math.max(20 * s, y + h - padY - curY);
    const layout = item.moodboardLayout === 'colagem' ? 'colagem' : 'grade';
    const tileRadius = Math.max(4 * s, Math.min(10 * s, r * 0.65));

    if (photos.length === 0) {
      const placeholders = getMoodboardRects(4, layout, 0.04);
      placeholders.forEach((rc) => {
        drawRoundedRect(
          ctx,
          areaX + rc.x * areaW,
          areaY + rc.y * areaH,
          rc.w * areaW,
          rc.h * areaH,
          tileRadius,
        );
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.strokeStyle = hexToRgba(item.accentColor, 0.25);
        ctx.lineWidth = Math.max(1, s);
        ctx.stroke();
      });
      return;
    }

    const rects = getMoodboardRects(photos.length, layout, 0.03);
    rects.forEach((rc, idx) => {
      const url = photos[idx];
      const img = loadedImages?.get(url);
      const dx = areaX + rc.x * areaW;
      const dy = areaY + rc.y * areaH;
      const dw = rc.w * areaW;
      const dh = rc.h * areaH;

      if (layout === 'colagem' && photos.length > 1) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 12 * s;
        ctx.shadowOffsetY = 4 * s;
        drawRoundedRect(ctx, dx, dy, dw, dh, tileRadius);
        ctx.fillStyle = '#0C0E12';
        ctx.fill();
        ctx.restore();
      }

      if (img) {
        drawImageCover(ctx, img, dx, dy, dw, dh, tileRadius);
      } else {
        drawRoundedRect(ctx, dx, dy, dw, dh, tileRadius);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();
      }

      drawRoundedRect(ctx, dx, dy, dw, dh, tileRadius);
      ctx.strokeStyle = layout === 'colagem' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = Math.max(1, (layout === 'colagem' ? 1.5 : 1) * s);
      ctx.stroke();
    });
    return;
  }

  // Título curto (para Frase do mês, Metas, Texto, etc.)
  if (item.label.trim()) {
    ctx.font = `600 ${Math.round(12 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = hexToRgba(item.accentColor, 0.92);
    ctx.fillText(item.label, tx, curY);
    curY += 22 * s;
  }

  // Metas (até 5 itens com marcador personalizável)
  if (item.kind === 'metas') {
    const bulletStyle: BulletStyle = item.bulletStyle ?? 'caixa';
    const fontPx = Math.round(item.fontSize * s);
    ctx.font = `${fontStylePrefix} ${fontPx}px ${fontInfo.cssFamily}`;
    const boxSize = Math.max(12 * s, fontPx * 0.85);
    const rowGap = Math.max(26 * s, fontPx * 1.9);
    const goals = item.checklist.filter((line) => line.trim()).slice(0, 5);
    for (const line of goals) {
      if (curY + boxSize > y + h - padY * 0.4) break;
      const bx = x + padX;
      drawBulletMarker(ctx, bulletStyle, bx, curY, boxSize, item.accentColor, s);

      ctx.fillStyle = item.textColor;
      ctx.textAlign = 'left';
      const wrapped = wrapText(ctx, line, w - padX * 2 - boxSize - 12 * s);
      drawStyledText(ctx, wrapped[0] ?? '', bx + boxSize + 12 * s, curY, item, s);
      curY += rowGap;
    }
    return;
  }

  // Texto livre, Frase do mês, Frase, Foco e Nota
  if (item.body.trim()) {
    const fSize = Math.round(item.fontSize * s);
    ctx.font = `${fontStylePrefix} ${fSize}px ${fontInfo.cssFamily}`;
    const maxW = Math.max(20 * s, w - padX * 2);
    const lines = wrapText(ctx, item.body, maxW);
    const lineH = fSize * 1.3;
    ctx.textAlign = align;
    for (const line of lines) {
      if (curY + lineH * 0.55 > y + h) break;
      drawStyledText(ctx, line, tx, curY, item, s);
      curY += lineH;
    }
  }
}

function renderDecorItem(
  ctx: CanvasRenderingContext2D,
  item: CanvasItem,
  s: number,
) {
  const { width: w, height: h } = item;
  const x = -w / 2;
  const y = -h / 2;

  if (item.kind === 'retangulo') {
    drawRoundedRect(ctx, x, y, w, h, item.borderRadius * s);
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.strokeStyle = hexToRgba(item.accentColor, 0.5);
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
  } else if (item.kind === 'circulo') {
    const rad = Math.min(w, h) / 2;
    const grad = ctx.createRadialGradient(-rad * 0.25, -rad * 0.25, rad * 0.1, 0, 0, rad);
    grad.addColorStop(0, item.accentColor);
    grad.addColorStop(1, item.color);
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  } else if (item.kind === 'arco') {
    const rTop = w / 2;
    const rBot = Math.min(item.borderRadius * s, w / 4);
    ctx.beginPath();
    ctx.moveTo(x + rBot, y + h);
    ctx.lineTo(x + w - rBot, y + h);
    ctx.arcTo(x + w, y + h, x + w, y + h - rBot, rBot);
    ctx.lineTo(x + w, y + rTop);
    ctx.arc(0, y + rTop, rTop, 0, Math.PI, true);
    ctx.lineTo(x, y + h - rBot);
    ctx.arcTo(x, y + h, x + rBot, y + h, rBot);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.strokeStyle = hexToRgba(item.accentColor, 0.55);
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
  } else if (item.kind === 'linha') {
    const thickness = Math.max(2 * s, Math.min(6 * s, h * 0.25));
    drawRoundedRect(ctx, x, -thickness / 2, w, thickness, 999);
    ctx.fillStyle = item.color;
    ctx.fill();
    // Pequeno ponto de destaque na extremidade esquerda
    ctx.beginPath();
    ctx.arc(x + thickness, 0, thickness * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = item.accentColor;
    ctx.fill();
  } else if (item.kind === 'moldura') {
    drawRoundedRect(ctx, x, y, w, h, item.borderRadius * s);
    ctx.strokeStyle = item.accentColor;
    ctx.lineWidth = 2 * s;
    ctx.stroke();
  } else if (item.kind === 'planta') {
    const scaleX = w / 180;
    const scaleY = h / 240;
    ctx.save();
    ctx.scale(scaleX, scaleY);
    ctx.translate(-90, -120);
    // Haste central
    ctx.strokeStyle = item.accentColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(86, 224);
    ctx.quadraticCurveTo(96, 130, 82, 24);
    ctx.stroke();

    const leaves: Array<[number, number, number, number, number]> = [
      [88, 178, -32, 0.9, 0],
      [90, 152, 34, 0.95, 1],
      [91, 122, -38, 1.0, 0],
      [90, 96, 32, 0.9, 1],
      [86, 68, -34, 0.78, 0],
      [83, 44, 26, 0.66, 1],
    ];
    for (const [lx, ly, rot, sc, alt] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.scale(sc, sc);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      if (alt === 0) {
        ctx.bezierCurveTo(-18, -10, -40, -8, -50, -24);
        ctx.bezierCurveTo(-30, -34, -12, -22, 0, 0);
      } else {
        ctx.bezierCurveTo(18, -10, 40, -8, 50, -24);
        ctx.bezierCurveTo(30, -34, 12, -22, 0, 0);
      }
      ctx.fillStyle = alt === 0 ? item.color : item.accentColor;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

/**
 * Renderiza o papel de parede final em alta resolução (sem grade, sem ícones
 * falsos e sem barra de tarefas simulada) e retorna um data URL PNG.
 */
export function renderWallpaperToDataUrl(
  items: CanvasItem[],
  background: BackgroundConfig,
  metrics: GridMetrics,
  outputScale = 1,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(metrics.canvasWidth * outputScale);
  canvas.height = Math.round(metrics.canvasHeight * outputScale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o contexto de renderização PNG.');
  }

  ctx.save();
  ctx.scale(outputScale, outputScale);

  const resScale = metrics.canvasWidth / 1920;
  renderBackground(ctx, background, metrics.canvasWidth, metrics.canvasHeight);

  for (const item of items) {
    if (!item.visible) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, item.opacity));
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((item.rotation * Math.PI) / 180);

    if (item.category === 'zonas') {
      renderZoneItem(ctx, item, metrics, resScale);
    } else if (item.category === 'mente') {
      renderMindItem(ctx, item, resScale);
    } else {
      renderDecorItem(ctx, item, resScale);
    }

    ctx.restore();
  }

  ctx.restore();
  return canvas.toDataURL('image/png');
}

/**
 * Renderiza o papel de parede incluindo imagens PNG transparentes vindas dos
 * pacotes de estilo (com o mesmo filtro de cor aplicado no canvas).
 */
export async function renderWallpaperToDataUrlAsync(
  items: CanvasItem[],
  background: BackgroundConfig,
  metrics: GridMetrics,
  outputScale = 1,
): Promise<string> {
  // Garante carregamento das fontes Google utilizadas nos itens Mente antes da exportação
  if (typeof document !== 'undefined' && document.fonts) {
    const fontLoads: Promise<unknown>[] = [document.fonts.ready];
    for (const it of items) {
      if (!it.visible || it.category !== 'mente') continue;
      const f = resolveMindFont(it.fontFamily, it.fontStyle);
      fontLoads.push(
        document.fonts
          .load(`${f.style === 'italic' ? 'italic ' : ''}${f.weight} 24px "${f.family}"`)
          .catch(() => undefined),
      );
    }
    await Promise.all(fontLoads);
  }

  const loadedImages = new Map<string, HTMLImageElement>();
  const urlSet = new Set<string>();
  for (const it of items) {
    if (!it.visible) continue;
    if (it.image) urlSet.add(it.image);
    if (it.moodboardImages) {
      for (const photo of it.moodboardImages.slice(0, 6)) {
        if (photo) urlSet.add(photo);
      }
    }
  }
  const uniqueUrls = Array.from(urlSet);

  await Promise.all(
    uniqueUrls.map(async (url) => {
      const img = await loadImageElement(url);
      if (img) loadedImages.set(url, img);
    }),
  );

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(metrics.canvasWidth * outputScale);
  canvas.height = Math.round(metrics.canvasHeight * outputScale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o contexto de renderização PNG.');
  }

  ctx.save();
  ctx.scale(outputScale, outputScale);

  const resScale = metrics.canvasWidth / 1920;
  renderBackground(ctx, background, metrics.canvasWidth, metrics.canvasHeight);

  for (const item of items) {
    if (!item.visible) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, item.opacity));
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((item.rotation * Math.PI) / 180);

    if (item.image) {
      const img = loadedImages.get(item.image);
      if (img) {
        let drawX = -item.width / 2;
        let drawY = -item.height / 2;
        let drawW = item.width;
        let drawH = item.height;

        if (item.lockAspectRatio !== false && img.naturalWidth > 0 && img.naturalHeight > 0) {
          const imgRatio = img.naturalWidth / img.naturalHeight;
          const boxRatio = item.width / item.height;
          if (imgRatio > boxRatio) {
            drawH = item.width / imgRatio;
            drawY = -drawH / 2;
          } else {
            drawW = item.height * imgRatio;
            drawX = -drawW / 2;
          }
        }

        drawImageWithOptionalTint(
          ctx,
          img,
          drawX,
          drawY,
          drawW,
          drawH,
          item.recolorable ? item.recolorColor : null,
          item.recolorIntensity ?? 0.82,
        );
      }

      if (item.category === 'zonas' && item.label.trim()) {
        ctx.font = `600 ${Math.round(item.fontSize * resScale)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = hexToRgba(item.textColor, 0.86);
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 4 * resScale;
        ctx.fillText(item.label, -item.width / 2 + 16 * resScale, -item.height / 2 + 10 * resScale);
      }
    } else if (item.category === 'zonas') {
      renderZoneItem(ctx, item, metrics, resScale);
    } else if (item.category === 'mente') {
      renderMindItem(ctx, item, resScale, loadedImages);
    } else {
      renderDecorItem(ctx, item, resScale);
    }

    ctx.restore();
  }

  ctx.restore();
  return canvas.toDataURL('image/png');
}

