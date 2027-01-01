import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCw } from 'lucide-react';
import {
  snapPositionToGrid,
  snapRectToGrid,
  type GridMetrics,
} from '../config/gridConfig';
import { MIND_WIDGETS, type MindWidgetTemplate } from '../data/mindWidgets';
import {
  normalizePackCategory,
  type BackgroundConfig,
  type CanvasItem,
  type EditorMode,
  type PackObject,
  type StylePack,
  type WallpaperConfig,
} from '../types/wallpaper';
import { CanvasItemVisual } from './CanvasItemVisual';
import { FakeIconsOverlay } from './FakeIconsOverlay';
import { LockScreenOverlay } from './LockScreenOverlay';
import { TaskbarPreview } from './TaskbarPreview';

interface WorkspaceCanvasProps {
  editorMode: EditorMode;
  packs: StylePack[];
  background: BackgroundConfig;
  showLockZones: boolean;
  lockZoneOpacity: number;
  showLockPreview: boolean;
  items: CanvasItem[];
  selectedIds: string[];
  config: WallpaperConfig;
  metrics: GridMetrics;
  zoomMode: 'fit' | 'manual';
  manualZoom: number;
  onZoomChange: (mode: 'fit' | 'manual', zoomValue: number) => void;
  onSetSelection: (ids: string[]) => void;
  onRecordHistory: () => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItem>, recordHistory?: boolean) => void;
  onBatchMove: (updates: Array<{ id: string; x: number; y: number }>) => void;
  onDropPackObject: (pack: StylePack, obj: PackObject, x: number, y: number) => void;
  onDropMindWidget: (template: MindWidgetTemplate, x: number, y: number) => void;
}

type InteractionState =
  | {
      type: 'move';
      leadId: string;
      startClientX: number;
      startClientY: number;
      targets: Array<{
        id: string;
        origX: number;
        origY: number;
        origW: number;
        origH: number;
        isZone: boolean;
      }>;
    }
  | {
      type: 'resize';
      id: string;
      handle: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
      isZone: boolean;
      lockAspect: boolean;
      aspectRatio: number;
    }
  | {
      type: 'rotate';
      id: string;
      centerClientX: number;
      centerClientY: number;
      startAngleDeg: number;
      origRotation: number;
    }
  | {
      type: 'marquee';
      startX: number;
      startY: number;
      currX: number;
      currY: number;
      additive: boolean;
      baseSelected: string[];
    };

export const WorkspaceCanvas: React.FC<WorkspaceCanvasProps> = ({
  editorMode,
  packs,
  background,
  showLockZones,
  lockZoneOpacity,
  showLockPreview,
  items,
  selectedIds,
  config,
  metrics,
  zoomMode,
  manualZoom,
  onZoomChange,
  onSetSelection,
  onRecordHistory,
  onUpdateItem,
  onBatchMove,
  onDropPackObject,
  onDropMindWidget,
}) => {
  const isLockScreen = editorMode === 'lockscreen';
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 900, height: 520 });
  const [interaction, setInteraction] = useState<InteractionState | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dropPreview, setDropPreview] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    isZone: boolean;
    colSpan?: number;
    rowSpan?: number;
  } | null>(null);

  // Mantém a área útil medida para o modo "Ajustar à tela"
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({
        width: Math.max(200, rect.width - 48),
        height: Math.max(160, rect.height - 48),
      });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitZoom = useMemo(() => {
    const zw = stageSize.width / metrics.canvasWidth;
    const zh = stageSize.height / metrics.canvasHeight;
    return Math.max(0.1, Math.min(zw, zh));
  }, [stageSize, metrics.canvasWidth, metrics.canvasHeight]);

  const zoom = zoomMode === 'fit' ? fitZoom : manualZoom;
  const renderedWidth = Math.round(metrics.canvasWidth * zoom);
  const renderedHeight = Math.round(metrics.canvasHeight * zoom);

  // Zoom com Ctrl + roda do mouse
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const next = Math.max(0.15, Math.min(3, zoom * factor));
      onZoomChange('manual', Number(next.toFixed(3)));
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [zoom, onZoomChange]);

  // Manipulação global do ponteiro (mover grupo, redimensionar, girar, caixa de seleção)
  useEffect(() => {
    if (!interaction) return;

    const handleMove = (e: PointerEvent) => {
      if (interaction.type === 'move') {
        const dx = (e.clientX - interaction.startClientX) / zoom;
        const dy = (e.clientY - interaction.startClientY) / zoom;

        if (interaction.targets.length === 1) {
          const t = interaction.targets[0];
          const rawX = t.origX + dx;
          const rawY = t.origY + dy;
          if (t.isZone) {
            const snapped = snapPositionToGrid(rawX, rawY, t.origW, t.origH, metrics);
            onUpdateItem(t.id, { x: snapped.x, y: snapped.y }, false);
          } else {
            const clampedX = Math.max(
              -t.origW * 0.5,
              Math.min(metrics.canvasWidth - t.origW * 0.5, rawX),
            );
            const clampedY = Math.max(
              -t.origH * 0.5,
              Math.min(metrics.canvasHeight - t.origH * 0.5, rawY),
            );
            onUpdateItem(
              t.id,
              { x: Math.round(clampedX), y: Math.round(clampedY) },
              false,
            );
          }
        } else {
          // Movimento em grupo: preserva o deslocamento relativo entre os itens
          const updates = interaction.targets.map((t) => ({
            id: t.id,
            x: Math.round(t.origX + dx),
            y: Math.round(t.origY + dy),
          }));
          onBatchMove(updates);
        }
      } else if (interaction.type === 'resize') {
        const dx = (e.clientX - interaction.startClientX) / zoom;
        const dy = (e.clientY - interaction.startClientY) / zoom;
        const { handle, origX, origY, origW, origH, isZone, lockAspect, aspectRatio } = interaction;

        let newX = origX;
        let newY = origY;
        let newW = origW;
        let newH = origH;

        const minW = isZone ? metrics.cellWidth : Math.round(48 * (metrics.canvasWidth / 1920));
        const minH = isZone ? metrics.cellHeight : Math.round(16 * (metrics.canvasWidth / 1920));

        if (handle.includes('e')) newW = Math.max(minW, origW + dx);
        if (handle.includes('s')) newH = Math.max(minH, origH + dy);
        if (handle.includes('w')) {
          const proposedW = origW - dx;
          if (proposedW >= minW) {
            newW = proposedW;
            newX = origX + dx;
          } else {
            newW = minW;
            newX = origX + (origW - minW);
          }
        }
        if (handle.includes('n')) {
          const proposedH = origH - dy;
          if (proposedH >= minH) {
            newH = proposedH;
            newY = origY + dy;
          } else {
            newH = minH;
            newY = origY + (origH - minH);
          }
        }

        // Mantém a proporção original quando travada
        if (lockAspect && aspectRatio > 0) {
          const onlyVertical = handle === 'n' || handle === 's';
          const deltaW = Math.abs(newW - origW);
          const deltaH = Math.abs(newH - origH);
          if (onlyVertical || (handle.length === 2 && deltaH > deltaW)) {
            const targetW = Math.max(minW, newH * aspectRatio);
            if (handle.includes('w')) newX = origX + (origW - targetW);
            newW = targetW;
          } else {
            const targetH = Math.max(minH, newW / aspectRatio);
            if (handle.includes('n')) newY = origY + (origH - targetH);
            newH = targetH;
          }
        }

        if (isZone) {
          const snapped = snapRectToGrid(newX, newY, newW, newH, metrics);
          onUpdateItem(
            interaction.id,
            {
              x: snapped.x,
              y: snapped.y,
              width: snapped.width,
              height: snapped.height,
            },
            false,
          );
        } else {
          onUpdateItem(
            interaction.id,
            {
              x: Math.round(newX),
              y: Math.round(newY),
              width: Math.round(newW),
              height: Math.round(newH),
            },
            false,
          );
        }
      } else if (interaction.type === 'rotate') {
        const angle =
          (Math.atan2(
            e.clientY - interaction.centerClientY,
            e.clientX - interaction.centerClientX,
          ) *
            180) /
          Math.PI;
        let nextRot = interaction.origRotation + (angle - interaction.startAngleDeg);
        if (e.shiftKey) {
          nextRot = Math.round(nextRot / 15) * 15;
        }
        nextRot = (((nextRot + 180) % 360) + 360) % 360 - 180;
        onUpdateItem(interaction.id, { rotation: Math.round(nextRot) }, false);
      } else if (interaction.type === 'marquee') {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const currX = (e.clientX - rect.left) / zoom;
        const currY = (e.clientY - rect.top) / zoom;

        const minX = Math.min(interaction.startX, currX);
        const maxX = Math.max(interaction.startX, currX);
        const minY = Math.min(interaction.startY, currY);
        const maxY = Math.max(interaction.startY, currY);

        const hits = items
          .filter((it) => {
            if (!it.visible) return false;
            return (
              it.x < maxX &&
              it.x + it.width > minX &&
              it.y < maxY &&
              it.y + it.height > minY
            );
          })
          .map((it) => it.id);

        const nextSelection = interaction.additive
          ? Array.from(new Set([...interaction.baseSelected, ...hits]))
          : hits;

        onSetSelection(nextSelection);
        setInteraction({
          ...interaction,
          currX,
          currY,
        });
      }
    };

    const handleUp = () => {
      setInteraction(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [interaction, zoom, metrics, items, onUpdateItem, onBatchMove, onSetSelection]);

  // Estilo de fundo
  const bgStyle = useMemo<React.CSSProperties>(() => {
    const bg = background;
    if (bg.mode === 'gradiente') {
      return {
        background: `linear-gradient(${bg.gradientAngle}deg, ${bg.gradientFrom}, ${bg.gradientTo})`,
      };
    }
    return {
      backgroundColor: bg.solidColor,
    };
  }, [background]);

  const patternStyle = useMemo<React.CSSProperties | null>(() => {
    const s = (metrics.canvasWidth / 1920) * zoom;
    if (background.pattern === 'pontos') {
      const step = Math.max(8, Math.round(36 * s));
      return {
        backgroundImage: `radial-gradient(rgba(255,255,255,0.065) ${Math.max(0.8, 1.3 * s)}px, transparent ${Math.max(0.8, 1.3 * s)}px)`,
        backgroundSize: `${step}px ${step}px`,
      };
    }
    if (background.pattern === 'linhas') {
      const step = Math.max(12, Math.round(48 * s));
      return {
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.036) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.036) 1px, transparent 1px)',
        backgroundSize: `${step}px ${step}px`,
      };
    }
    if (background.pattern === 'grao') {
      return {
        backgroundImage:
          'repeating-radial-gradient(circle at 17% 32%, rgba(255,255,255,0.025) 0, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 4px)',
        backgroundSize: '20px 20px',
      };
    }
    return null;
  }, [background.pattern, metrics.canvasWidth, zoom]);

  // Drag & Drop vindo dos pacotes de estilo na barra lateral
  const findPackObject = (packId: string, objectId: string) => {
    const pack = packs.find((p) => p.id === packId);
    const obj = pack?.objects.find((o) => o.id === objectId);
    return pack && obj ? { pack, obj } : null;
  };

  const handleDragOver = (e: React.DragEvent) => {
    const isPack = e.dataTransfer.types.includes('application/x-meucanto-pack-item');
    const isMind = e.dataTransfer.types.includes('application/x-meucanto-mind-widget');
    if (!isPack && !isMind) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const pointerX = (e.clientX - rect.left) / zoom;
    const pointerY = (e.clientY - rect.top) / zoom;

    if (isMind) {
      const mindId = (window as unknown as { __meucantoMindDrag?: string }).__meucantoMindDrag;
      const tpl = MIND_WIDGETS.find((m) => m.id === mindId);
      if (!tpl) return;
      const s = metrics.canvasWidth / 1920;
      const w = Math.round(tpl.defaultWidth * s);
      const h = Math.round(tpl.defaultHeight * s);
      setDropPreview({
        x: Math.round(pointerX - w / 2),
        y: Math.round(pointerY - h / 2),
        w,
        h,
        isZone: false,
      });
      return;
    }

    const dragInfo = (
      window as unknown as { __meucantoPackDrag?: { packId: string; objectId: string } }
    ).__meucantoPackDrag;
    if (!dragInfo) return;

    const found = findPackObject(dragInfo.packId, dragInfo.objectId);
    if (!found) return;

    const category = normalizePackCategory(found.obj.category);
    if (!isLockScreen && category === 'zonas') {
      const w = Math.min(metrics.cols, found.obj.defaultCols ?? 3) * metrics.cellWidth;
      const h = Math.min(metrics.rows, found.obj.defaultRows ?? 2) * metrics.cellHeight;
      const snapped = snapRectToGrid(pointerX - w / 2, pointerY - h / 2, w, h, metrics);
      setDropPreview({
        x: snapped.x,
        y: snapped.y,
        w: snapped.width,
        h: snapped.height,
        isZone: true,
        colSpan: snapped.colSpan,
        rowSpan: snapped.rowSpan,
      });
    } else {
      const s = metrics.canvasWidth / 1920;
      const w = Math.round((found.obj.defaultWidth ?? 280) * s);
      const h = Math.round((found.obj.defaultHeight ?? 200) * s);
      setDropPreview({
        x: Math.round(pointerX - w / 2),
        y: Math.round(pointerY - h / 2),
        w,
        h,
        isZone: false,
      });
    }
  };

  const handleDragLeave = () => {
    setDropPreview(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    setDropPreview(null);
    if (!rect) return;

    const pointerX = (e.clientX - rect.left) / zoom;
    const pointerY = (e.clientY - rect.top) / zoom;

    const mindId = e.dataTransfer.getData('application/x-meucanto-mind-widget');
    if (mindId) {
      const tpl = MIND_WIDGETS.find((m) => m.id === mindId);
      if (!tpl) return;
      const s = metrics.canvasWidth / 1920;
      const w = Math.round(tpl.defaultWidth * s);
      const h = Math.round(tpl.defaultHeight * s);
      onDropMindWidget(tpl, Math.round(pointerX - w / 2), Math.round(pointerY - h / 2));
      return;
    }

    const raw = e.dataTransfer.getData('application/x-meucanto-pack-item');
    if (!raw) return;

    let parsed: { packId: string; objectId: string } | null = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    if (!parsed) return;

    const found = findPackObject(parsed.packId, parsed.objectId);
    if (!found) return;

    const category = normalizePackCategory(found.obj.category);

    if (!isLockScreen && category === 'zonas') {
      const w = Math.min(metrics.cols, found.obj.defaultCols ?? 3) * metrics.cellWidth;
      const h = Math.min(metrics.rows, found.obj.defaultRows ?? 2) * metrics.cellHeight;
      const snapped = snapRectToGrid(pointerX - w / 2, pointerY - h / 2, w, h, metrics);
      onDropPackObject(found.pack, found.obj, snapped.x, snapped.y);
    } else {
      const s = metrics.canvasWidth / 1920;
      const w = Math.round((found.obj.defaultWidth ?? 280) * s);
      const h = Math.round((found.obj.defaultHeight ?? 200) * s);
      onDropPackObject(found.pack, found.obj, Math.round(pointerX - w / 2), Math.round(pointerY - h / 2));
    }
  };

  const startCanvasMarquee = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setEditingId(null);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) {
      onSetSelection([]);
      return;
    }

    const startX = (e.clientX - rect.left) / zoom;
    const startY = (e.clientY - rect.top) / zoom;
    const additive = e.shiftKey;
    const baseSelected = additive ? selectedIds : [];
    if (!additive) {
      onSetSelection([]);
    }

    setInteraction({
      type: 'marquee',
      startX,
      startY,
      currX: startX,
      currY: startY,
      additive,
      baseSelected,
    });
  };

  const startMove = (e: React.PointerEvent, item: CanvasItem) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    // Shift + clique alterna item na seleção múltipla
    if (e.shiftKey) {
      const exists = selectedIds.includes(item.id);
      const next = exists
        ? selectedIds.filter((id) => id !== item.id)
        : [...selectedIds, item.id];
      onSetSelection(next);
      return;
    }

    let effectiveSelection = selectedIds;
    if (!selectedIds.includes(item.id)) {
      effectiveSelection = [item.id];
      onSetSelection(effectiveSelection);
    }

    if (item.locked || editingId === item.id) return;

    const movableTargets = items
      .filter((it) => effectiveSelection.includes(it.id) && !it.locked && it.visible)
      .map((it) => ({
        id: it.id,
        origX: it.x,
        origY: it.y,
        origW: it.width,
        origH: it.height,
        isZone: it.category === 'zonas',
      }));

    if (movableTargets.length === 0) return;

    onRecordHistory();
    setInteraction({
      type: 'move',
      leadId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      targets: movableTargets,
    });
  };

  const startResize = (e: React.PointerEvent, item: CanvasItem, handle: string) => {
    if (e.button !== 0 || item.locked) return;
    e.stopPropagation();
    onRecordHistory();
    setInteraction({
      type: 'resize',
      id: item.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.width,
      origH: item.height,
      isZone: !isLockScreen && item.category === 'zonas',
      lockAspect: Boolean(item.image && item.lockAspectRatio !== false),
      aspectRatio: item.aspectRatio ?? (item.height > 0 ? item.width / item.height : 1),
    });
  };

  const startRotate = (e: React.PointerEvent, item: CanvasItem) => {
    if (e.button !== 0 || item.locked) return;
    e.stopPropagation();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerClientX = rect.left + (item.x + item.width / 2) * zoom;
    const centerClientY = rect.top + (item.y + item.height / 2) * zoom;
    const startAngleDeg =
      (Math.atan2(e.clientY - centerClientY, e.clientX - centerClientX) * 180) / Math.PI;
    onRecordHistory();
    setInteraction({
      type: 'rotate',
      id: item.id,
      centerClientX,
      centerClientY,
      startAngleDeg,
      origRotation: item.rotation,
    });
  };

  const handleZoomStep = (deltaFactor: number) => {
    const next = Math.max(0.15, Math.min(3, zoom * deltaFactor));
    onZoomChange('manual', Number(next.toFixed(3)));
  };

  const singleSelected = selectedIds.length === 1;
  const marqueeRect =
    interaction?.type === 'marquee'
      ? {
          left: Math.min(interaction.startX, interaction.currX) * zoom,
          top: Math.min(interaction.startY, interaction.currY) * zoom,
          width: Math.abs(interaction.currX - interaction.startX) * zoom,
          height: Math.abs(interaction.currY - interaction.startY) * zoom,
        }
      : null;

  return (
    <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-[#0C0E12]">
      {/* Viewport rolável do canvas */}
      <div
        ref={scrollAreaRef}
        onPointerDown={startCanvasMarquee}
        className="flex-1 min-h-0 overflow-auto custom-scroll flex p-6"
      >
        <div className="m-auto shrink-0">
          <div
            ref={canvasRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="relative overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.68)] ring-1 ring-white/10"
            style={{
              width: `${renderedWidth}px`,
              height: `${renderedHeight}px`,
              ...bgStyle,
            }}
          >
            {/* Textura de fundo */}
            {patternStyle && (
              <div className="absolute inset-0 pointer-events-none" style={patternStyle} />
            )}

            {/* Vinheta suave */}
            {background.vignette && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.42) 100%)',
                }}
              />
            )}

            {/* Grade semitransparente de ícones (somente Área de trabalho) */}
            {!isLockScreen && config.showGrid && (
              <svg
                className="absolute inset-0 pointer-events-none z-10"
                width={renderedWidth}
                height={renderedHeight}
                viewBox={`0 0 ${metrics.canvasWidth} ${metrics.canvasHeight}`}
              >
                <g opacity={config.gridOpacity}>
                  {Array.from({ length: metrics.cols + 1 }).map((_, c) => {
                    const lx = metrics.marginX + c * metrics.cellWidth;
                    return (
                      <line
                        key={`vc-${c}`}
                        x1={lx}
                        y1={metrics.marginY}
                        x2={lx}
                        y2={metrics.marginY + metrics.gridHeight}
                        stroke="#94B8E8"
                        strokeWidth={1 / zoom}
                        strokeOpacity={c === 0 || c === metrics.cols ? 0.55 : 0.28}
                      />
                    );
                  })}
                  {Array.from({ length: metrics.rows + 1 }).map((_, r) => {
                    const ly = metrics.marginY + r * metrics.cellHeight;
                    return (
                      <line
                        key={`hr-${r}`}
                        x1={metrics.marginX}
                        y1={ly}
                        x2={metrics.marginX + metrics.gridWidth}
                        y2={ly}
                        stroke="#94B8E8"
                        strokeWidth={1 / zoom}
                        strokeOpacity={r === 0 || r === metrics.rows ? 0.55 : 0.28}
                      />
                    );
                  })}
                </g>
              </svg>
            )}

            {/* Itens do papel de parede */}
            {items.map((item) => {
              if (!item.visible) return null;
              const isSelected = selectedIds.includes(item.id);
              const isInteractingSingleZone =
                singleSelected &&
                isSelected &&
                interaction?.type === 'move' &&
                interaction.targets.length === 1 &&
                item.category === 'zonas';

              const cols = Math.max(1, Math.round(item.width / metrics.cellWidth));
              const rows = Math.max(1, Math.round(item.height / metrics.cellHeight));

              return (
                <React.Fragment key={item.id}>
                  {/* Guia de encaixe da zona no grid */}
                  {isInteractingSingleZone && (
                    <div
                      className="absolute pointer-events-none z-[12] border border-[#E09F3E]/80 bg-[#E09F3E]/10"
                      style={{
                        left: `${item.x * zoom}px`,
                        top: `${item.y * zoom}px`,
                        width: `${item.width * zoom}px`,
                        height: `${item.height * zoom}px`,
                      }}
                    />
                  )}

                  <div
                    onPointerDown={(e) => startMove(e, item)}
                    onDoubleClick={(e) => {
                      const isEditableText =
                        item.category === 'mente' &&
                        !item.image &&
                        item.kind !== 'metas' &&
                        item.kind !== 'calendario' &&
                        item.kind !== 'contagem' &&
                        item.kind !== 'moodboard';
                      if (isEditableText && !item.locked) {
                        e.stopPropagation();
                        onRecordHistory();
                        setEditingId(item.id);
                      }
                    }}
                    className={`absolute ${
                      item.locked ? 'cursor-default' : 'cursor-move'
                    } ${isSelected ? 'z-[18]' : 'z-[15]'}`}
                    style={{
                      left: `${item.x * zoom}px`,
                      top: `${item.y * zoom}px`,
                      width: `${item.width * zoom}px`,
                      height: `${item.height * zoom}px`,
                      opacity: item.opacity,
                      transform: `rotate(${item.rotation}deg)`,
                      transformOrigin: 'center center',
                    }}
                  >
                    <CanvasItemVisual
                      item={item}
                      metrics={metrics}
                      zoom={zoom}
                      editingText={editingId === item.id}
                      onUpdateBody={(body) => onUpdateItem(item.id, { body }, false)}
                      onFinishEdit={() => setEditingId(null)}
                    />

                    {/* Contorno de seleção múltipla ou controles completos para item único */}
                    {isSelected && editingId !== item.id && (
                      <div
                        className={`absolute -inset-[1px] pointer-events-none rounded-[2px] ${
                          item.locked
                            ? 'border-[1.5px] border-dashed border-[#E09F3E]/70'
                            : 'border-[1.5px] border-[#E09F3E]'
                        }`}
                      >
                        {singleSelected && !item.locked && (
                          <>
                            {/* Haste de rotação */}
                            <div className="absolute left-1/2 -translate-x-1/2 -top-6 w-[1.5px] h-6 bg-[#E09F3E]" />
                            <button
                              type="button"
                              onPointerDown={(e) => startRotate(e, item)}
                              title="Girar (segure Shift para 15°)"
                              className="pointer-events-auto absolute left-1/2 -translate-x-1/2 -top-9 w-6 h-6 rounded-full bg-[#13161C] border border-[#E09F3E] text-[#E09F3E] flex items-center justify-center shadow-lg hover:bg-[#E09F3E] hover:text-[#0C0E12] transition-colors"
                            >
                              <RotateCw className="w-3 h-3" />
                            </button>

                            {/* Alças de redimensionamento */}
                            {(['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const).map((dir) => {
                              const posClass = {
                                nw: '-top-1.5 -left-1.5 cursor-nwse-resize',
                                n: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize',
                                ne: '-top-1.5 -right-1.5 cursor-nesw-resize',
                                e: 'top-1/2 -translate-y-1/2 -right-1.5 cursor-ew-resize',
                                se: '-bottom-1.5 -right-1.5 cursor-nwse-resize',
                                s: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize',
                                sw: '-bottom-1.5 -left-1.5 cursor-nesw-resize',
                                w: 'top-1/2 -translate-y-1/2 -left-1.5 cursor-ew-resize',
                              }[dir];
                              return (
                                <div
                                  key={dir}
                                  onPointerDown={(e) => startResize(e, item, dir)}
                                  className={`pointer-events-auto absolute w-3 h-3 rounded-[3px] bg-[#0C0E12] border-[1.5px] border-[#E09F3E] hover:scale-125 transition-transform ${posClass}`}
                                />
                              );
                            })}

                            {/* Leitura compacta de células/ângulo */}
                            <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#13161C]/95 border border-[#2B3242] text-[10px] font-mono tabular-nums text-[#E2E8F0] shadow-md">
                              {item.category === 'zonas'
                                ? `${cols}×${rows} células${item.rotation !== 0 ? ` · ${item.rotation}°` : ''}`
                                : `${Math.round(item.width)}×${Math.round(item.height)}px${item.rotation !== 0 ? ` · ${item.rotation}°` : ''}`}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}

            {/* Caixa de seleção (marquee) */}
            {marqueeRect && (marqueeRect.width > 2 || marqueeRect.height > 2) && (
              <div
                className="absolute pointer-events-none z-40 border border-[#E09F3E] bg-[#E09F3E]/15 rounded-[2px]"
                style={{
                  left: `${marqueeRect.left}px`,
                  top: `${marqueeRect.top}px`,
                  width: `${marqueeRect.width}px`,
                  height: `${marqueeRect.height}px`,
                }}
              />
            )}

            {/* Prévia fantasma ao arrastar objeto da barra lateral */}
            {dropPreview && (
              <div
                className="absolute pointer-events-none z-40 rounded border-2 border-dashed border-[#E09F3E] bg-[#E09F3E]/15 flex items-center justify-center"
                style={{
                  left: `${dropPreview.x * zoom}px`,
                  top: `${dropPreview.y * zoom}px`,
                  width: `${dropPreview.w * zoom}px`,
                  height: `${dropPreview.h * zoom}px`,
                }}
              >
                {dropPreview.isZone && (
                  <span className="px-2 py-0.5 rounded bg-[#0C0E12]/90 text-[11px] font-mono tabular-nums text-[#FDE68A] border border-[#E09F3E]/50">
                    {dropPreview.colSpan}×{dropPreview.rowSpan} células
                  </span>
                )}
              </div>
            )}

            {/* Prévia de ícones falsos e barra de tarefas (somente Área de trabalho) */}
            {!isLockScreen && config.showPreviewIcons && (
              <FakeIconsOverlay items={items} metrics={metrics} zoom={zoom} />
            )}

            {!isLockScreen && config.showTaskbar && (
              <TaskbarPreview
                heightPx={metrics.taskbarHeight}
                zoom={zoom}
                scaleFactor={metrics.scaleFactor}
              />
            )}

            {/* Zonas "Área do Windows" e prévia do relógio/widgets (somente Tela de bloqueio) */}
            {isLockScreen && (
              <LockScreenOverlay
                canvasWidth={metrics.canvasWidth}
                canvasHeight={metrics.canvasHeight}
                zoom={zoom}
                showZones={showLockZones}
                zoneOpacity={lockZoneOpacity}
                showPreview={showLockPreview}
              />
            )}
          </div>
        </div>
      </div>

      {/* Rodapé compacto do canvas com controles de zoom e métricas */}
      <div className="h-10 shrink-0 px-4 border-t border-[#1D222D] bg-[#101318] flex items-center justify-between gap-4 text-[11.5px] text-[#8E98A8] select-none">
        <div className="flex items-center gap-2.5 tabular-nums truncate">
          <span className="font-mono">
            {metrics.canvasWidth} × {metrics.canvasHeight}
          </span>
          <span aria-hidden="true" className="text-[#394152]">
            ·
          </span>
          <span>
            {isLockScreen
              ? 'Tela de bloqueio'
              : `Grade ${metrics.cols} × ${metrics.rows} (${metrics.cellWidth}×${metrics.cellHeight} px)`}
          </span>
          {selectedIds.length > 0 && (
            <>
              <span aria-hidden="true" className="text-[#394152]">
                ·
              </span>
              <span className="text-[#FDE68A]">
                {selectedIds.length === 1
                  ? '1 selecionado'
                  : `${selectedIds.length} selecionados`}
              </span>
            </>
          )}
        </div>

        {/* Controles de zoom */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleZoomStep(1 / 1.15)}
            title="Diminuir zoom (Ctrl + roda)"
            className="p-1.5 rounded-md text-[#CBD5E1] hover:bg-[#1E232D] transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-11 text-center font-mono tabular-nums text-[#E2E8F0]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoomStep(1.15)}
            title="Aumentar zoom (Ctrl + roda)"
            className="p-1.5 rounded-md text-[#CBD5E1] hover:bg-[#1E232D] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoomChange('fit', fitZoom)}
            className={`ml-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
              zoomMode === 'fit'
                ? 'border-[#3A4860] bg-[#1A212E] text-[#E2E8F0]'
                : 'border-[#232834] bg-[#161921] text-[#8E98A8] hover:text-[#F1F5F9]'
            }`}
          >
            <Maximize2 className="w-3 h-3" />
            Ajustar à tela
          </button>
        </div>
      </div>
    </div>
  );
};
