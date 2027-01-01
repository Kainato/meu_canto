import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Loader2,
  Move,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { GridMetrics } from '../config/gridConfig';
import type { GridCalibration } from '../types/wallpaper';

interface GridCalibrationModalProps {
  metrics: GridMetrics;
  currentCalibration?: GridCalibration | null;
  onClose: () => void;
  onApplyCalibration: (calibration: GridCalibration) => void;
}

type AdjustMode = 'drag' | 'pick';
type Point = { x: number; y: number };
type DragTarget =
  | { axis: 'x'; kind: 'margin' | 'cell'; index: number }
  | { axis: 'y'; kind: 'margin' | 'cell'; index: number };

export const GridCalibrationModal: React.FC<GridCalibrationModalProps> = ({
  metrics,
  currentCalibration,
  onClose,
  onApplyCalibration,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/png');
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);

  const [values, setValues] = useState<GridCalibration>(() => ({
    cellWidth: currentCalibration?.cellWidth ?? metrics.cellWidth,
    cellHeight: currentCalibration?.cellHeight ?? metrics.cellHeight,
    marginX: currentCalibration?.marginX ?? metrics.marginX,
    marginY: currentCalibration?.marginY ?? metrics.marginY,
  }));

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisNotes, setAnalysisNotes] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [adjustMode, setAdjustMode] = useState<AdjustMode>('drag');
  const [dragTarget, setDragTarget] = useState<DragTarget | null>(null);

  // Marcação guiada de 2 ícones vizinhos na horizontal + 2 na vertical
  const [hPoints, setHPoints] = useState<Point[]>([]);
  const [vPoints, setVPoints] = useState<Point[]>([]);

  // Atualiza cálculo automaticamente ao concluir os pares H ou V
  useEffect(() => {
    if (hPoints.length === 2) {
      const dx = Math.abs(hPoints[1].x - hPoints[0].x);
      if (dx >= 32) {
        const cw = Math.round(dx);
        const leftEdge = Math.min(hPoints[0].x, hPoints[1].x) - cw / 2;
        const mx = Math.max(0, Math.round(((leftEdge % cw) + cw) % cw));
        setValues((prev) => ({
          ...prev,
          cellWidth: Math.min(400, cw),
          marginX: Math.min(240, mx),
        }));
      }
    }
  }, [hPoints]);

  useEffect(() => {
    if (vPoints.length === 2) {
      const dy = Math.abs(vPoints[1].y - vPoints[0].y);
      if (dy >= 32) {
        const ch = Math.round(dy);
        const topEdge = Math.min(vPoints[0].y, vPoints[1].y) - ch / 2;
        const my = Math.max(0, Math.round(((topEdge % ch) + ch) % ch));
        setValues((prev) => ({
          ...prev,
          cellHeight: Math.min(400, ch),
          marginY: Math.min(240, my),
        }));
      }
    }
  }, [vPoints]);

  const toImageCoords = (clientX: number, clientY: number): Point | null => {
    if (!overlayRef.current || !imageSize) return null;
    const rect = overlayRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = ((clientX - rect.left) / rect.width) * imageSize.width;
    const y = ((clientY - rect.top) / rect.height) * imageSize.height;
    return {
      x: Math.max(0, Math.min(imageSize.width, x)),
      y: Math.max(0, Math.min(imageSize.height, y)),
    };
  };

  // Arraste global das linhas da grade
  useEffect(() => {
    if (!dragTarget || !imageSize) return;

    const onMove = (e: PointerEvent) => {
      const pt = toImageCoords(e.clientX, e.clientY);
      if (!pt) return;
      setValues((prev) => {
        if (dragTarget.axis === 'x') {
          if (dragTarget.kind === 'margin') {
            return { ...prev, marginX: Math.max(0, Math.min(240, Math.round(pt.x))) };
          }
          const nextCw = (pt.x - prev.marginX) / dragTarget.index;
          return { ...prev, cellWidth: Math.max(40, Math.min(400, Math.round(nextCw))) };
        }
        if (dragTarget.kind === 'margin') {
          return { ...prev, marginY: Math.max(0, Math.min(240, Math.round(pt.y))) };
        }
        const nextCh = (pt.y - prev.marginY) / dragTarget.index;
        return { ...prev, cellHeight: Math.max(40, Math.min(400, Math.round(nextCh))) };
      });
    };

    const onUp = () => setDragTarget(null);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragTarget, imageSize]);

  const analyzeScreenshot = async (dataUrl: string, mime: string, width: number, height: number) => {
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    setIsAnalyzing(true);
    setErrorMsg(null);
    setAnalysisNotes(null);

    try {
      const res = await fetch('/api/calibrate-grid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: mime,
          width,
          height,
        }),
      });
      const data = (await res.json()) as {
        cellWidth?: number;
        cellHeight?: number;
        marginX?: number;
        marginY?: number;
        notes?: string;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Erro ao analisar o print.');
        return;
      }
      if (
        typeof data.cellWidth === 'number' &&
        typeof data.cellHeight === 'number' &&
        typeof data.marginX === 'number' &&
        typeof data.marginY === 'number'
      ) {
        setValues({
          cellWidth: data.cellWidth,
          cellHeight: data.cellHeight,
          marginX: data.marginX,
          marginY: data.marginY,
        });
        setAnalysisNotes(
          data.notes || 'Posições detectadas. Confira o alinhamento ou ajuste as linhas abaixo.',
        );
      }
    } catch {
      setErrorMsg('Falha de conexão ao enviar o print para análise.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFilePicked = (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Envie um arquivo de imagem (PNG, JPG ou WebP).');
      return;
    }
    setErrorMsg(null);
    setHPoints([]);
    setVPoints([]);

    const reader = new FileReader();
    reader.onerror = () => setErrorMsg('Não foi possível ler o arquivo.');
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => setErrorMsg('Imagem inválida.');
      img.onload = () => {
        const size = { width: img.naturalWidth, height: img.naturalHeight };
        setImageMime(file.type || 'image/png');
        setImageSize(size);
        setImageDataUrl(dataUrl);
        analyzeScreenshot(dataUrl, file.type || 'image/png', size.width, size.height);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (adjustMode !== 'pick' || !imageSize) return;
    const pt = toImageCoords(e.clientX, e.clientY);
    if (!pt) return;

    if (hPoints.length < 2) {
      setHPoints((prev) => [...prev, pt]);
    } else if (vPoints.length < 2) {
      setVPoints((prev) => [...prev, pt]);
    }
  };

  const handleConfirm = () => {
    if (imageSize && (imageSize.width !== metrics.canvasWidth || imageSize.height !== metrics.canvasHeight)) {
      const sx = metrics.canvasWidth / imageSize.width;
      const sy = metrics.canvasHeight / imageSize.height;
      onApplyCalibration({
        cellWidth: Math.max(40, Math.round(values.cellWidth * sx)),
        cellHeight: Math.max(40, Math.round(values.cellHeight * sy)),
        marginX: Math.max(0, Math.round(values.marginX * sx)),
        marginY: Math.max(0, Math.round(values.marginY * sy)),
      });
    } else {
      onApplyCalibration({
        cellWidth: Math.round(values.cellWidth),
        cellHeight: Math.round(values.cellHeight),
        marginX: Math.round(values.marginX),
        marginY: Math.round(values.marginY),
      });
    }
    onClose();
  };

  // Gera as linhas visíveis do grid sobreposto
  const vLines: number[] = [];
  const hLines: number[] = [];
  if (imageSize) {
    for (let x = values.marginX; x <= imageSize.width; x += Math.max(32, values.cellWidth)) {
      vLines.push(x);
    }
    for (let y = values.marginY; y <= imageSize.height; y += Math.max(32, values.cellHeight)) {
      hLines.push(y);
    }
  }

  const pickHint =
    hPoints.length === 0
      ? '1/4 · Clique no centro de um ícone'
      : hPoints.length === 1
        ? '2/4 · Clique no ícone vizinho na horizontal'
        : vPoints.length === 0
          ? '3/4 · Clique no centro de um ícone'
          : vPoints.length === 1
            ? '4/4 · Clique no ícone vizinho na vertical'
            : 'Marcação concluída! Confira as linhas e salve.';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="calibrate-modal-title"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#13161C] border border-[#262C3A] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="px-6 py-4 border-b border-[#232834] flex items-center justify-between gap-4">
          <div>
            <h2 id="calibrate-modal-title" className="text-[16px] font-semibold text-[#F1F5F9]">
              Calibrar grid com print
            </h2>
            <p className="text-[12px] text-[#8E98A8] mt-0.5">
              Envie um print em tamanho real da sua área de trabalho com alguns ícones visíveis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8E98A8] hover:text-[#F1F5F9] hover:bg-[#1E232D]"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-6 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleFilePicked(e.target.files?.[0]);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
          />

          {!imageDataUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFilePicked(e.dataTransfer.files?.[0]);
              }}
              className="w-full py-20 px-6 rounded-xl border-2 border-dashed border-[#2F3747] hover:border-[#E09F3E]/70 bg-[#0C0E12] flex flex-col items-center justify-center gap-3 transition-colors"
            >
              <div className="w-12 h-12 rounded-xl bg-[#E09F3E]/15 border border-[#E09F3E]/40 flex items-center justify-center text-[#E09F3E]">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-center">
                <div className="text-[14px] font-semibold text-[#F1F5F9]">
                  Clique ou arraste seu print aqui
                </div>
                <div className="text-[12px] text-[#8E98A8] mt-1">
                  Dica: use <span className="font-mono text-[#CBD5E1]">Win + PrintScreen</span> em
                  tamanho real (PNG ou JPG)
                </div>
              </div>
            </button>
          ) : (
            <>
              {/* Barra de controles acima do print */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0C0E12] border border-[#232834]">
                  <button
                    type="button"
                    onClick={() => setAdjustMode('drag')}
                    className={`px-3 py-1.5 rounded-md text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                      adjustMode === 'drag'
                        ? 'bg-[#222834] text-[#F1F5F9]'
                        : 'text-[#8E98A8] hover:text-[#CBD5E1]'
                    }`}
                  >
                    <Move className="w-3.5 h-3.5" />
                    Arrastar linhas
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustMode('pick');
                      setHPoints([]);
                      setVPoints([]);
                    }}
                    className={`px-3 py-1.5 rounded-md text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                      adjustMode === 'pick'
                        ? 'bg-[#222834] text-[#F1F5F9]'
                        : 'text-[#8E98A8] hover:text-[#CBD5E1]'
                    }`}
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    Marcar 2×2 ícones
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {adjustMode === 'pick' && (hPoints.length > 0 || vPoints.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setHPoints([]);
                        setVPoints([]);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#232834] bg-[#181C24] text-[12px] text-[#CBD5E1] hover:text-white flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Refazer cliques
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() =>
                      imageSize &&
                      analyzeScreenshot(imageDataUrl, imageMime, imageSize.width, imageSize.height)
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#E09F3E]/55 bg-[#1F1C16] hover:bg-[#2A241A] disabled:opacity-55 text-[12px] font-medium text-[#FDE68A] flex items-center gap-1.5"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Analisando...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Detectar novamente
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#3A4354] text-[12px] text-[#CBD5E1]"
                  >
                    Trocar print
                  </button>
                </div>
              </div>

              {/* Status da análise ou instrução de clique */}
              {isAnalyzing ? (
                <div className="rounded-lg border border-[#E09F3E]/35 bg-[#1B1813] px-3.5 py-2 text-[12px] text-[#FDE68A] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  A IA está identificando a posição dos ícones para calcular o grid...
                </div>
              ) : errorMsg ? (
                <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-[12px] text-red-300">
                  {errorMsg}
                </div>
              ) : adjustMode === 'pick' ? (
                <div className="rounded-lg border border-[#3A4860] bg-[#151C26] px-3.5 py-2 text-[12px] text-[#DCEBF7]">
                  {pickHint}
                </div>
              ) : analysisNotes ? (
                <div className="rounded-lg border border-[#2F463B] bg-[#121D18] px-3.5 py-2 text-[12px] text-[#C6E5D4]">
                  {analysisNotes}
                </div>
              ) : null}

              {/* Prévia do print com grid sobreposto */}
              {imageSize && (
                <div className="rounded-xl overflow-hidden border border-[#262C3A] bg-[#0C0E12] flex justify-center">
                  <div
                    ref={overlayRef}
                    onClick={handleOverlayClick}
                    className={`relative w-full select-none ${
                      adjustMode === 'pick' ? 'cursor-crosshair' : 'cursor-default'
                    }`}
                    style={{ aspectRatio: `${imageSize.width} / ${imageSize.height}` }}
                  >
                    <img
                      src={imageDataUrl}
                      alt="Print da área de trabalho"
                      draggable={false}
                      className="w-full h-full block pointer-events-none select-none"
                    />

                    {/* Grade semitransparente sobreposta */}
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      viewBox={`0 0 ${imageSize.width} ${imageSize.height}`}
                      preserveAspectRatio="none"
                    >
                      {vLines.map((x, idx) => (
                        <line
                          key={`v-${idx}`}
                          x1={x}
                          y1={0}
                          x2={x}
                          y2={imageSize.height}
                          stroke={idx === 0 || idx === 1 ? '#E09F3E' : '#7DD3FC'}
                          strokeWidth={idx === 0 || idx === 1 ? 2.5 : 1.4}
                          strokeOpacity={idx === 0 || idx === 1 ? 0.95 : 0.65}
                        />
                      ))}
                      {hLines.map((y, idx) => (
                        <line
                          key={`h-${idx}`}
                          x1={0}
                          y1={y}
                          x2={imageSize.width}
                          y2={y}
                          stroke={idx === 0 || idx === 1 ? '#E09F3E' : '#7DD3FC'}
                          strokeWidth={idx === 0 || idx === 1 ? 2.5 : 1.4}
                          strokeOpacity={idx === 0 || idx === 1 ? 0.95 : 0.65}
                        />
                      ))}

                      {/* Guias de marcação H1-H2 e V1-V2 */}
                      {hPoints.length === 2 && (
                        <line
                          x1={hPoints[0].x}
                          y1={hPoints[0].y}
                          x2={hPoints[1].x}
                          y2={hPoints[1].y}
                          stroke="#E09F3E"
                          strokeWidth={3}
                          strokeDasharray="6 4"
                        />
                      )}
                      {vPoints.length === 2 && (
                        <line
                          x1={vPoints[0].x}
                          y1={vPoints[0].y}
                          x2={vPoints[1].x}
                          y2={vPoints[1].y}
                          stroke="#38BDF8"
                          strokeWidth={3}
                          strokeDasharray="6 4"
                        />
                      )}
                    </svg>

                    {/* Pontos clicados no modo 2×2 */}
                    {hPoints.map((pt, i) => (
                      <div
                        key={`hp-${i}`}
                        className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E09F3E] text-[#0C0E12] text-[10px] font-bold flex items-center justify-center shadow pointer-events-none border border-black/40"
                        style={{
                          left: `${(pt.x / imageSize.width) * 100}%`,
                          top: `${(pt.y / imageSize.height) * 100}%`,
                        }}
                      >
                        H{i + 1}
                      </div>
                    ))}
                    {vPoints.map((pt, i) => (
                      <div
                        key={`vp-${i}`}
                        className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#38BDF8] text-[#0C0E12] text-[10px] font-bold flex items-center justify-center shadow pointer-events-none border border-black/40"
                        style={{
                          left: `${(pt.x / imageSize.width) * 100}%`,
                          top: `${(pt.y / imageSize.height) * 100}%`,
                        }}
                      >
                        V{i + 1}
                      </div>
                    ))}

                    {/* Alças arrastáveis das linhas principais no modo Arrastar */}
                    {adjustMode === 'drag' && (
                      <>
                        {[0, 1, 2].map((colIdx) => {
                          const xPos = values.marginX + colIdx * values.cellWidth;
                          if (xPos > imageSize.width) return null;
                          return (
                            <div
                              key={`dv-${colIdx}`}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                setDragTarget({
                                  axis: 'x',
                                  kind: colIdx === 0 ? 'margin' : 'cell',
                                  index: colIdx,
                                });
                              }}
                              title={
                                colIdx === 0
                                  ? 'Arraste para ajustar a margem esquerda'
                                  : 'Arraste para ajustar a largura da célula'
                              }
                              className="absolute top-0 bottom-0 w-3.5 -translate-x-1/2 cursor-ew-resize group"
                              style={{ left: `${(xPos / imageSize.width) * 100}%` }}
                            >
                              <div className="absolute top-6 left-1/2 -translate-x-1/2 w-3.5 h-6 rounded-full bg-[#E09F3E] border border-[#0C0E12] shadow opacity-85 group-hover:opacity-100" />
                            </div>
                          );
                        })}

                        {[0, 1, 2].map((rowIdx) => {
                          const yPos = values.marginY + rowIdx * values.cellHeight;
                          if (yPos > imageSize.height) return null;
                          return (
                            <div
                              key={`dh-${rowIdx}`}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                setDragTarget({
                                  axis: 'y',
                                  kind: rowIdx === 0 ? 'margin' : 'cell',
                                  index: rowIdx,
                                });
                              }}
                              title={
                                rowIdx === 0
                                  ? 'Arraste para ajustar a margem superior'
                                  : 'Arraste para ajustar a altura da célula'
                              }
                              className="absolute left-0 right-0 h-3.5 -translate-y-1/2 cursor-ns-resize group"
                              style={{ top: `${(yPos / imageSize.height) * 100}%` }}
                            >
                              <div className="absolute left-6 top-1/2 -translate-y-1/2 h-3.5 w-6 rounded-full bg-[#E09F3E] border border-[#0C0E12] shadow opacity-85 group-hover:opacity-100" />
                            </div>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Campos numéricos para ajuste fino em pixels */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    { key: 'cellWidth', label: 'Largura da célula (px)', min: 40, max: 400 },
                    { key: 'cellHeight', label: 'Altura da célula (px)', min: 40, max: 400 },
                    { key: 'marginX', label: 'Margem esquerda (px)', min: 0, max: 240 },
                    { key: 'marginY', label: 'Margem superior (px)', min: 0, max: 240 },
                  ] as const
                ).map((field) => (
                  <label key={field.key} className="block">
                    <span className="block text-[11px] text-[#8E98A8] mb-1">{field.label}</span>
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      value={values[field.key]}
                      onChange={(e) => {
                        const num = Number(e.target.value);
                        if (Number.isNaN(num)) return;
                        setValues((prev) => ({
                          ...prev,
                          [field.key]: Math.max(field.min, Math.min(field.max, Math.round(num))),
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0E12] border border-[#232834] text-[12.5px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
                    />
                  </label>
                ))}
              </div>

              {imageSize &&
                (imageSize.width !== metrics.canvasWidth ||
                  imageSize.height !== metrics.canvasHeight) && (
                  <p className="text-[11.5px] text-[#8E98A8]">
                    Print em <span className="font-mono text-[#CBD5E1]">{imageSize.width}×{imageSize.height}</span> — ao salvar, as medidas serão adaptadas proporcionalmente para{' '}
                    <span className="font-mono text-[#CBD5E1]">{metrics.canvasWidth}×{metrics.canvasHeight}</span>.
                  </p>
                )}
            </>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-6 py-3.5 border-t border-[#232834] bg-[#101318] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#2B3242] bg-[#181C24] hover:border-[#3E485C] text-[12.5px] font-medium text-[#CBD5E1]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!imageDataUrl}
            onClick={handleConfirm}
            className="px-5 py-2 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] disabled:opacity-45 text-[#0C0E12] text-[12.5px] font-semibold transition-colors"
          >
            Confirmar e usar calibração
          </button>
        </div>
      </div>
    </div>
  );
};
