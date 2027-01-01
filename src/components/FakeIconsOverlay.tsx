import React, { useMemo } from 'react';
import {
  Cloud,
  Code2,
  FileText,
  Folder,
  Gamepad2,
  Globe,
  MessageSquare,
  Monitor,
  Music,
  Palette,
  StickyNote,
  Trash2,
} from 'lucide-react';
import type { GridMetrics } from '../config/gridConfig';
import { FAKE_DESKTOP_ICONS, type FakeIconData } from '../data/catalog';
import type { CanvasItem } from '../types/wallpaper';

interface FakeIconsOverlayProps {
  items: CanvasItem[];
  metrics: GridMetrics;
  zoom: number;
}

function renderIconGlyph(kind: FakeIconData['kind'], size: number, color: string) {
  const style = { width: size, height: size, color };
  switch (kind) {
    case 'pc':
      return <Monitor style={style} strokeWidth={1.8} />;
    case 'trash':
      return <Trash2 style={style} strokeWidth={1.7} />;
    case 'folder':
      return <Folder style={{ ...style, fill: `${color}45` }} strokeWidth={1.6} />;
    case 'browser':
      return <Globe style={style} strokeWidth={1.7} />;
    case 'code':
      return <Code2 style={style} strokeWidth={1.9} />;
    case 'music':
      return <Music style={style} strokeWidth={1.8} />;
    case 'notes':
      return <StickyNote style={style} strokeWidth={1.7} />;
    case 'design':
      return <Palette style={style} strokeWidth={1.7} />;
    case 'game':
      return <Gamepad2 style={style} strokeWidth={1.7} />;
    case 'doc':
      return <FileText style={style} strokeWidth={1.7} />;
    case 'cloud':
      return <Cloud style={style} strokeWidth={1.7} />;
    case 'chat':
      return <MessageSquare style={style} strokeWidth={1.7} />;
  }
}

export const FakeIconsOverlay: React.FC<FakeIconsOverlayProps> = ({
  items,
  metrics,
  zoom,
}) => {
  // Distribui ícones falsos prioritariamente nas células cobertas por Zonas de ícones
  const placements = useMemo(() => {
    const occupied = new Set<string>();
    const result: Array<{ col: number; row: number; icon: FakeIconData }> = [];
    let iconIdx = 0;

    const zones = items.filter((it) => it.visible && it.category === 'zonas');

    for (const zone of zones) {
      const startCol = Math.max(0, Math.round((zone.x - metrics.marginX) / metrics.cellWidth));
      const startRow = Math.max(0, Math.round((zone.y - metrics.marginY) / metrics.cellHeight));
      const colSpan = Math.max(1, Math.round(zone.width / metrics.cellWidth));
      const rowSpan = Math.max(1, Math.round(zone.height / metrics.cellHeight));

      // Preenche até 70% de cada zona para parecer um desktop real organizado
      const maxInZone = Math.max(1, Math.min(colSpan * rowSpan, Math.ceil(colSpan * rowSpan * 0.65)));
      let placedInZone = 0;

      for (let r = 0; r < rowSpan && placedInZone < maxInZone; r++) {
        for (let c = 0; c < colSpan && placedInZone < maxInZone; c++) {
          const col = startCol + c;
          const row = startRow + r;
          if (col >= metrics.cols || row >= metrics.rows) continue;
          const key = `${col}:${row}`;
          if (occupied.has(key)) continue;
          occupied.add(key);
          result.push({
            col,
            row,
            icon: FAKE_DESKTOP_ICONS[iconIdx % FAKE_DESKTOP_ICONS.length],
          });
          iconIdx++;
          placedInZone++;
        }
      }
    }

    // Se não houver nenhuma zona, mostra uma coluna realista no canto superior esquerdo
    if (zones.length === 0) {
      const count = Math.min(metrics.rows, 6);
      for (let row = 0; row < count; row++) {
        result.push({
          col: 0,
          row,
          icon: FAKE_DESKTOP_ICONS[row % FAKE_DESKTOP_ICONS.length],
        });
      }
    }

    return result;
  }, [items, metrics]);

  const cellW = metrics.cellWidth * zoom;
  const cellH = metrics.cellHeight * zoom;
  const glyphSize = Math.max(12, Math.round(metrics.iconGlyph * zoom * 0.68));
  const labelSize = Math.max(7, Math.min(11.5, Math.round(11 * metrics.scaleFactor * zoom)));

  return (
    <div className="absolute inset-0 z-20 pointer-events-none select-none">
      {placements.map(({ col, row, icon }) => (
        <div
          key={`${col}-${row}-${icon.name}`}
          className="absolute flex flex-col items-center justify-center text-center px-1"
          style={{
            left: `${(metrics.marginX + col * metrics.cellWidth) * zoom}px`,
            top: `${(metrics.marginY + row * metrics.cellHeight) * zoom}px`,
            width: `${cellW}px`,
            height: `${cellH}px`,
          }}
        >
          <div
            className="flex items-center justify-center rounded-md bg-white/[0.06] border border-white/[0.08]"
            style={{
              width: `${glyphSize * 1.4}px`,
              height: `${glyphSize * 1.4}px`,
              boxShadow: '0 4px 10px rgba(0,0,0,0.4)',
            }}
          >
            {renderIconGlyph(icon.kind, glyphSize, icon.color)}
          </div>
          <span
            className="mt-1 font-medium text-white/95 line-clamp-2 leading-tight w-full px-0.5"
            style={{
              fontSize: `${labelSize}px`,
              textShadow: '0 1px 4px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)',
            }}
          >
            {icon.name}
          </span>
        </div>
      ))}
    </div>
  );
};
