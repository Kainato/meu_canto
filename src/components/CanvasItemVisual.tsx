import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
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
import type { BulletStyle, CanvasItem } from '../types/wallpaper';
import { getTintedImageUrl } from '../utils/imageTint';

interface CanvasItemVisualProps {
  item: CanvasItem;
  metrics: GridMetrics;
  zoom: number;
  editingText?: boolean;
  onUpdateBody?: (body: string) => void;
  onFinishEdit?: () => void;
}

const ImageLayer: React.FC<{ item: CanvasItem; metrics: GridMetrics; zoom: number }> = ({
  item,
  metrics,
  zoom,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState(item.image ?? '');
  const s = (metrics.canvasWidth / 1920) * zoom;

  useEffect(() => {
    let active = true;
    const src = item.image ?? '';
    if (!src) return;
    if (item.recolorable && item.recolorColor) {
      getTintedImageUrl(src, item.recolorColor, item.recolorIntensity ?? 0.82).then((url) => {
        if (active) setResolvedSrc(url);
      });
    } else {
      setResolvedSrc(src);
    }
    return () => {
      active = false;
    };
  }, [item.image, item.recolorable, item.recolorColor, item.recolorIntensity]);

  return (
    <div className="w-full h-full relative select-none overflow-hidden">
      <img
        src={resolvedSrc}
        alt={item.name}
        draggable={false}
        className="w-full h-full pointer-events-none select-none"
        style={{ objectFit: item.lockAspectRatio !== false ? 'contain' : 'fill' }}
      />
      {/* Rótulo opcional sobre zonas de ícones com imagem */}
      {item.category === 'zonas' && item.label.trim() && (
        <div
          className="absolute pointer-events-none truncate font-semibold"
          style={{
            color: item.textColor,
            opacity: 0.86,
            fontSize: `${Math.max(7, item.fontSize * s)}px`,
            top: `${10 * s}px`,
            left: `${16 * s}px`,
            right: `${14 * s}px`,
            textShadow: '0 1px 4px rgba(0,0,0,0.65)',
          }}
        >
          {item.label}
        </div>
      )}
    </div>
  );
};

export const CanvasItemVisual: React.FC<CanvasItemVisualProps> = ({
  item,
  metrics,
  zoom,
  editingText,
  onUpdateBody,
  onFinishEdit,
}) => {
  const s = (metrics.canvasWidth / 1920) * zoom;
  const r = item.borderRadius * s;

  if (item.image) {
    return <ImageLayer item={item} metrics={metrics} zoom={zoom} />;
  }

  if (item.category === 'zonas') {
    const cols = Math.max(1, Math.round(item.width / metrics.cellWidth));
    const rows = Math.max(1, Math.round(item.height / metrics.cellHeight));

    return (
      <div
        className="w-full h-full relative overflow-hidden select-none"
        style={{
          backgroundColor: item.color,
          borderRadius: `${r}px`,
          border: `${(item.kind === 'quadro' ? 2.5 : 1.5) * s}px solid ${item.accentColor}${item.kind === 'quadro' ? 'e6' : '99'}`,
          boxShadow: `0 ${12 * s}px ${26 * s}px rgba(0,0,0,0.42)`,
        }}
      >
        {/* Textura específica por tipo */}
        {item.kind === 'mesa' && (
          <>
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,240,220,0.08) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.22) 100%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none opacity-45"
              style={{
                backgroundImage: `repeating-linear-gradient(180deg, transparent 0px, transparent ${16 * s}px, rgba(255,232,200,0.06) ${17 * s}px)`,
              }}
            />
            <div
              className="absolute left-0 right-0 bottom-0 pointer-events-none"
              style={{
                height: `${Math.max(4, 8 * s)}px`,
                backgroundColor: item.accentColor,
                opacity: 0.55,
              }}
            />
          </>
        )}

        {item.kind === 'prateleira' && (
          <>
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.25) 100%)',
              }}
            />
            <div
              className="absolute left-0 right-0 bottom-0 pointer-events-none"
              style={{
                height: `${Math.max(5, Math.min(14 * s, item.height * zoom * 0.12))}px`,
                backgroundColor: item.accentColor,
                borderTop: `${Math.max(1, 1.5 * s)}px solid rgba(255,255,255,0.16)`,
              }}
            />
          </>
        )}

        {item.kind === 'quadro' && (
          <>
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(rgba(255,255,255,0.08) ${Math.max(0.7, 1 * s)}px, transparent ${Math.max(0.7, 1 * s)}px)`,
                backgroundSize: `${Math.max(6, 14 * s)}px ${Math.max(6, 14 * s)}px`,
              }}
            />
            <span
              className="absolute rounded-full pointer-events-none"
              style={{
                width: `${Math.max(4, 8.4 * s)}px`,
                height: `${Math.max(4, 8.4 * s)}px`,
                top: `${Math.max(4, 10 * s)}px`,
                left: `${Math.max(4, 10 * s)}px`,
                background: 'radial-gradient(circle at 35% 35%, #FDE68A, #C99642)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.6)',
              }}
            />
            <span
              className="absolute rounded-full pointer-events-none"
              style={{
                width: `${Math.max(4, 8.4 * s)}px`,
                height: `${Math.max(4, 8.4 * s)}px`,
                top: `${Math.max(4, 10 * s)}px`,
                right: `${Math.max(4, 10 * s)}px`,
                background: 'radial-gradient(circle at 35% 35%, #FDE68A, #C99642)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.6)',
              }}
            />
          </>
        )}

        {item.kind === 'gaveta' && (
          <>
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(0,0,0,0.26) 0%, rgba(255,255,255,0.03) 100%)',
              }}
            />
            <div
              className="absolute left-1/2 -translate-x-1/2 rounded-full pointer-events-none"
              style={{
                top: `${Math.max(4, 10 * s)}px`,
                width: `${Math.min(item.width * zoom * 0.36, 72 * s)}px`,
                height: `${Math.max(2, 5 * s)}px`,
                backgroundColor: item.accentColor,
                opacity: 0.85,
              }}
            />
          </>
        )}

        {/* Divisórias internas das células */}
        {item.showCellDividers && (
          <div
            className="absolute inset-0 grid pointer-events-none"
            style={{
              gridTemplateColumns: `repeat(${cols}, 1fr)`,
              gridTemplateRows: `repeat(${rows}, 1fr)`,
            }}
          >
            {Array.from({ length: cols * rows }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  borderRight:
                    (idx + 1) % cols !== 0
                      ? `1px dashed ${item.textColor}22`
                      : 'none',
                  borderBottom:
                    idx < cols * (rows - 1)
                      ? `1px dashed ${item.textColor}22`
                      : 'none',
                }}
              />
            ))}
          </div>
        )}

        {/* Rótulo */}
        {item.label.trim() && (
          <div
            className="absolute pointer-events-none truncate font-semibold"
            style={{
              color: item.textColor,
              opacity: 0.78,
              fontSize: `${Math.max(7, item.fontSize * s)}px`,
              top: `${(item.kind === 'gaveta' ? 20 : 10) * s}px`,
              left: item.kind === 'gaveta' ? 0 : `${(item.kind === 'quadro' ? 28 : 14) * s}px`,
              right: item.kind === 'gaveta' ? 0 : `${12 * s}px`,
              textAlign: item.kind === 'gaveta' ? 'center' : 'left',
              lineHeight: 1.2,
            }}
          >
            {item.label}
          </div>
        )}
      </div>
    );
  }

  if (item.category === 'mente') {
    const bgOpacity = item.color === 'transparent' ? 0 : item.bgOpacity ?? 1;
    const hasCardBg = bgOpacity > 0.01 && item.color !== 'transparent';
    const borderWidth =
      item.borderWidth !== undefined ? item.borderWidth : hasCardBg ? 1.2 : 0;
    const borderColor = item.borderColor
      ? hexWithAlpha(item.borderColor, Math.max(0.25, bgOpacity > 0 ? 0.92 : 0.78))
      : `${item.accentColor}59`;
    const padX = hasCardBg || borderWidth > 0 ? 22 * s : 6 * s;
    const padY = hasCardBg || borderWidth > 0 ? 18 * s : 4 * s;
    const fontInfo = resolveMindFont(item.fontFamily, item.fontStyle);
    const textShadowCss = item.textShadow
      ? `0 ${2 * s}px ${10 * s}px rgba(0,0,0,0.72), 0 ${1 * s}px ${3 * s}px rgba(0,0,0,0.55)`
      : undefined;
    const textStrokeCss = item.textStroke
      ? `${Math.max(0.6, 1.5 * s)}px ${item.textStrokeColor ?? '#000000'}`
      : undefined;

    const cardStyle: React.CSSProperties = {
      backgroundColor: hasCardBg ? hexWithAlpha(item.color, bgOpacity) : 'transparent',
      borderRadius: `${r}px`,
      border: borderWidth > 0 ? `${Math.max(0.8, borderWidth * s)}px solid ${borderColor}` : 'none',
      boxShadow:
        hasCardBg && bgOpacity > 0.08
          ? `0 ${10 * s}px ${22 * s}px rgba(0,0,0,${(0.34 * bgOpacity).toFixed(2)})`
          : 'none',
      padding: `${padY}px ${padX}px`,
      textAlign: item.textAlign,
    };

    const textStyle: React.CSSProperties = {
      color: item.textColor,
      fontFamily: fontInfo.cssFamily,
      fontWeight: fontInfo.weight,
      fontStyle: fontInfo.style ?? 'normal',
      textShadow: textShadowCss,
      WebkitTextStroke: textStrokeCss,
      paintOrder: item.textStroke ? 'stroke fill' : undefined,
    };

    // Calendário do mês
    if (item.kind === 'calendario') {
      const now = new Date();
      const month = item.calendarMonth ?? now.getMonth() + 1;
      const year = item.calendarYear ?? now.getFullYear();
      const highlighted = new Set(item.highlightedDays ?? []);
      const { cells } = getCalendarDays(year, month);
      const accentContrast = getContrastText(item.accentColor);
      const numRows = Math.ceil(cells.length / 7);

      return (
        <div className="w-full h-full relative select-none flex flex-col overflow-hidden" style={cardStyle}>
          <div
            className="flex items-baseline justify-between gap-2 shrink-0"
            style={{ marginBottom: `${Math.max(4, 10 * s)}px` }}
          >
            <span
              className="font-bold truncate"
              style={{
                color: item.textColor,
                fontFamily: fontInfo.cssFamily,
                fontSize: `${Math.max(9, (item.fontSize + 3) * s)}px`,
                lineHeight: 1.15,
              }}
            >
              {MONTH_NAMES_PT[Math.max(0, Math.min(11, month - 1))]}
            </span>
            <span
              className="font-bold tabular-nums shrink-0"
              style={{
                color: item.accentColor,
                fontFamily: fontInfo.cssFamily,
                fontSize: `${Math.max(9, (item.fontSize + 3) * s)}px`,
                lineHeight: 1.15,
              }}
            >
              {year}
            </span>
          </div>

          <div
            className="grid grid-cols-7 text-center shrink-0"
            style={{
              marginBottom: `${Math.max(2, 5 * s)}px`,
              fontSize: `${Math.max(6.5, (item.fontSize - 2) * s)}px`,
              color: hexWithAlpha(item.textColor, 0.55),
              fontWeight: 600,
            }}
          >
            {WEEKDAY_SHORT_PT.map((wd, i) => (
              <div key={i}>{wd}</div>
            ))}
          </div>

          <div
            className="flex-1 min-h-0 grid grid-cols-7 items-center justify-items-center"
            style={{ gridTemplateRows: `repeat(${numRows}, minmax(0, 1fr))` }}
          >
            {cells.map((day, idx) => {
              if (day === null) return <div key={idx} />;
              const isMarked = highlighted.has(day);
              return (
                <div
                  key={idx}
                  className="flex items-center justify-center rounded-full tabular-nums font-mono"
                  style={{
                    width: `${Math.max(12, (item.fontSize * 1.95) * s)}px`,
                    height: `${Math.max(12, (item.fontSize * 1.95) * s)}px`,
                    fontSize: `${Math.max(7, item.fontSize * s)}px`,
                    fontWeight: isMarked ? 700 : 500,
                    backgroundColor: isMarked ? item.accentColor : 'transparent',
                    color: isMarked ? accentContrast : hexWithAlpha(item.textColor, 0.88),
                  }}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Contagem regressiva
    if (item.kind === 'contagem') {
      const info = calculateCountdownInfo(item.countdownDate);
      const eventName = (item.countdownLabel || item.label || 'Evento').trim();
      const formattedDate = formatShortDatePt(item.countdownDate);
      const alignClass =
        item.textAlign === 'center'
          ? 'items-center text-center'
          : item.textAlign === 'right'
            ? 'items-end text-right'
            : 'items-start text-left';

      return (
        <div
          className={`w-full h-full relative select-none flex flex-col justify-center overflow-hidden ${alignClass}`}
          style={cardStyle}
        >
          <div
            className="font-semibold truncate max-w-full"
            style={{
              color: hexWithAlpha(item.textColor, 0.78),
              fontSize: `${Math.max(7.5, 13 * s)}px`,
              marginBottom: `${Math.max(2, 4 * s)}px`,
            }}
          >
            {eventName}
          </div>
          <div
            className="font-bold tabular-nums leading-none"
            style={{
              color: item.accentColor,
              fontFamily: fontInfo.cssFamily,
              fontSize: `${Math.max(14, Math.min(item.height * zoom * 0.42, item.fontSize * 3.1 * s))}px`,
              textShadow: textShadowCss,
            }}
          >
            {info.headline}
          </div>
          <div
            className="font-medium truncate max-w-full"
            style={{
              color: item.textColor,
              fontSize: `${Math.max(7.5, 14 * s)}px`,
              marginTop: `${Math.max(2, 5 * s)}px`,
            }}
          >
            {info.subtitle}
          </div>
          {formattedDate && item.height * zoom > 68 && (
            <div
              className="font-mono tabular-nums"
              style={{
                color: hexWithAlpha(item.textColor, 0.52),
                fontSize: `${Math.max(6.5, 10.5 * s)}px`,
                marginTop: `${Math.max(2, 4 * s)}px`,
              }}
            >
              {formattedDate}
            </div>
          )}
        </div>
      );
    }

    // Mood board (1 a 6 fotos em grade ou colagem)
    if (item.kind === 'moodboard') {
      const photos = (item.moodboardImages ?? []).slice(0, 6);
      const layout = item.moodboardLayout === 'colagem' ? 'colagem' : 'grade';
      const tileRadius = Math.max(3, Math.min(10 * s, r * 0.65));

      return (
        <div
          className="w-full h-full relative select-none flex flex-col overflow-hidden"
          style={cardStyle}
        >
          {item.label.trim() && (
            <div
              className="font-semibold truncate shrink-0"
              style={{
                color: item.accentColor,
                fontSize: `${Math.max(7, 12 * s)}px`,
                marginBottom: `${Math.max(4, 10 * s)}px`,
                lineHeight: 1.2,
              }}
            >
              {item.label}
            </div>
          )}

          <div className="flex-1 min-h-0 relative">
            {photos.length === 0 ? (
              <div className="w-full h-full relative">
                {getMoodboardRects(4, layout, 0.04).map((rc, idx) => (
                  <div
                    key={idx}
                    className="absolute flex items-center justify-center border border-dashed"
                    style={{
                      left: `${rc.x * 100}%`,
                      top: `${rc.y * 100}%`,
                      width: `${rc.w * 100}%`,
                      height: `${rc.h * 100}%`,
                      borderRadius: `${tileRadius}px`,
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      borderColor: hexWithAlpha(item.accentColor, 0.3),
                    }}
                  >
                    {idx === 0 && (
                      <ImageIcon
                        style={{
                          width: `${Math.max(10, 18 * s)}px`,
                          height: `${Math.max(10, 18 * s)}px`,
                          color: hexWithAlpha(item.accentColor, 0.6),
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              getMoodboardRects(photos.length, layout, 0.03).map((rc, idx) => (
                <div
                  key={idx}
                  className="absolute overflow-hidden"
                  style={{
                    left: `${rc.x * 100}%`,
                    top: `${rc.y * 100}%`,
                    width: `${rc.w * 100}%`,
                    height: `${rc.h * 100}%`,
                    borderRadius: `${tileRadius}px`,
                    border: `${Math.max(1, (layout === 'colagem' ? 1.5 : 1) * s)}px solid ${
                      layout === 'colagem' ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)'
                    }`,
                    boxShadow:
                      layout === 'colagem' && photos.length > 1
                        ? `0 ${4 * s}px ${12 * s}px rgba(0,0,0,0.45)`
                        : 'none',
                  }}
                >
                  <img
                    src={photos[idx]}
                    alt=""
                    draggable={false}
                    className="w-full h-full object-cover pointer-events-none select-none"
                  />
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    const renderBullet = (bulletStyle: BulletStyle) => {
      const sz = Math.max(7, item.fontSize * 0.85 * s);
      if (bulletStyle === 'caixa') {
        return (
          <span
            className="shrink-0 mt-[2px]"
            style={{
              width: `${sz}px`,
              height: `${sz}px`,
              borderRadius: `${Math.max(2, 3.5 * s)}px`,
              border: `${Math.max(1, 1.5 * s)}px solid ${hexWithAlpha(item.accentColor, 0.85)}`,
            }}
          />
        );
      }
      if (bulletStyle === 'bolinha') {
        return (
          <span
            className="shrink-0 rounded-full"
            style={{
              width: `${Math.max(4, sz * 0.52)}px`,
              height: `${Math.max(4, sz * 0.52)}px`,
              marginTop: `${Math.max(3, sz * 0.42)}px`,
              backgroundColor: item.accentColor,
            }}
          />
        );
      }
      const glyph = bulletStyle === 'seta' ? '→' : bulletStyle === 'traco' ? '—' : '★';
      return (
        <span
          className="shrink-0 font-semibold leading-none"
          style={{
            color: item.accentColor,
            fontSize: `${Math.max(7, item.fontSize * 0.9 * s)}px`,
            marginTop: `${Math.max(1, 2 * s)}px`,
          }}
        >
          {glyph}
        </span>
      );
    };

    return (
      <div className="w-full h-full relative select-none" style={cardStyle}>
        {item.kind === 'nota' && (
          <div
            className="absolute left-1/2 -translate-x-1/2 pointer-events-none"
            style={{
              top: `${-6 * s}px`,
              width: `${56 * s}px`,
              height: `${14 * s}px`,
              borderRadius: `${3 * s}px`,
              backgroundColor: item.accentColor,
              opacity: 0.48,
            }}
          />
        )}

        {item.label.trim() && (
          <div
            className="font-semibold truncate"
            style={{
              color: item.accentColor,
              fontSize: `${Math.max(7, 12 * s)}px`,
              marginBottom: `${Math.max(4, 9 * s)}px`,
              lineHeight: 1.2,
            }}
          >
            {item.label}
          </div>
        )}

        {item.kind === 'metas' ? (
          <div className="flex flex-col" style={{ gap: `${Math.max(4, 10 * s)}px` }}>
            {item.checklist
              .filter((line) => line.trim())
              .slice(0, 5)
              .map((line, i) => (
                <div
                  key={i}
                  className="flex items-start"
                  style={{ gap: `${Math.max(5, 10 * s)}px` }}
                >
                  {renderBullet(item.bulletStyle ?? 'caixa')}
                  <span
                    className="truncate"
                    style={{
                      ...textStyle,
                      fontSize: `${Math.max(7, item.fontSize * s)}px`,
                      lineHeight: 1.3,
                    }}
                  >
                    {line}
                  </span>
                </div>
              ))}
          </div>
        ) : editingText ? (
          <textarea
            autoFocus
            value={item.body}
            onChange={(e) => onUpdateBody?.(e.target.value)}
            onBlur={onFinishEdit}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onFinishEdit?.();
              e.stopPropagation();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full h-[78%] bg-black/30 rounded outline-none resize-none p-1 border border-[#E09F3E]/60"
            style={{
              ...textStyle,
              fontSize: `${Math.max(9, item.fontSize * s)}px`,
              lineHeight: 1.3,
              textAlign: item.textAlign,
            }}
          />
        ) : (
          <div
            className="whitespace-pre-wrap overflow-hidden"
            style={{
              ...textStyle,
              fontSize: `${Math.max(8, item.fontSize * s)}px`,
              lineHeight: 1.3,
            }}
          >
            {item.body || 'Clique duas vezes para editar'}
          </div>
        )}
      </div>
    );
  }

  // Decoração
  if (item.kind === 'retangulo') {
    return (
      <div
        className="w-full h-full select-none"
        style={{
          backgroundColor: item.color,
          borderRadius: `${r}px`,
          border: `${Math.max(1, 1.4 * s)}px solid ${item.accentColor}80`,
        }}
      />
    );
  }

  if (item.kind === 'circulo') {
    return (
      <div
        className="w-full h-full rounded-full select-none"
        style={{
          background: `radial-gradient(circle at 35% 35%, ${item.accentColor}, ${item.color})`,
        }}
      />
    );
  }

  if (item.kind === 'arco') {
    return (
      <div
        className="w-full h-full select-none"
        style={{
          backgroundColor: item.color,
          border: `${Math.max(1, 1.5 * s)}px solid ${item.accentColor}8c`,
          borderRadius: `${(item.width * zoom) / 2}px ${(item.width * zoom) / 2}px ${r}px ${r}px`,
        }}
      />
    );
  }

  if (item.kind === 'linha') {
    const thickness = Math.max(2, Math.min(6 * s, item.height * zoom * 0.25));
    return (
      <div className="w-full h-full flex items-center relative select-none">
        <div
          className="w-full rounded-full"
          style={{
            height: `${thickness}px`,
            backgroundColor: item.color,
          }}
        />
        <span
          className="absolute rounded-full"
          style={{
            left: `${thickness * 0.2}px`,
            width: `${thickness * 2.2}px`,
            height: `${thickness * 2.2}px`,
            backgroundColor: item.accentColor,
          }}
        />
      </div>
    );
  }

  if (item.kind === 'moldura') {
    return (
      <div
        className="w-full h-full select-none"
        style={{
          borderRadius: `${r}px`,
          border: `${Math.max(1.2, 2 * s)}px solid ${item.accentColor}`,
        }}
      />
    );
  }

  // Planta minimalista (SVG limpo)
  return (
    <svg viewBox="0 0 180 240" className="w-full h-full select-none overflow-visible">
      <path
        d="M86 224 Q96 130 82 24"
        fill="none"
        stroke={item.accentColor}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {[
        { x: 88, y: 178, r: -32, sc: 0.9, alt: 0 },
        { x: 90, y: 152, r: 34, sc: 0.95, alt: 1 },
        { x: 91, y: 122, r: -38, sc: 1.0, alt: 0 },
        { x: 90, y: 96, r: 32, sc: 0.9, alt: 1 },
        { x: 86, y: 68, r: -34, sc: 0.78, alt: 0 },
        { x: 83, y: 44, r: 26, sc: 0.66, alt: 1 },
      ].map((leaf, i) => (
        <g key={i} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.r}) scale(${leaf.sc})`}>
          <path
            d={
              leaf.alt === 0
                ? 'M0 0 C-18 -10 -40 -8 -50 -24 C-30 -34 -12 -22 0 0Z'
                : 'M0 0 C18 -10 40 -8 50 -24 C30 -34 12 -22 0 0Z'
            }
            fill={leaf.alt === 0 ? item.color : item.accentColor}
          />
        </g>
      ))}
    </svg>
  );
};
