import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  Scissors,
  Upload,
  X,
} from 'lucide-react';
import type { ObjectCategory, PackObject } from '../types/wallpaper';
import {
  processUploadedObjectImage,
  type ProcessedImageResult,
} from '../utils/customObjectsStorage';

interface ImportObjectModalProps {
  defaultCategory?: ObjectCategory;
  onClose: () => void;
  onSaveObject: (obj: PackObject) => { ok: boolean; error?: string };
}

type PreviewBackdrop = 'xadrez' | 'escuro' | 'claro';

const CATEGORY_CHOICES: Array<{ id: ObjectCategory; label: string; hint: string }> = [
  { id: 'zonas', label: 'Zonas de ícones', hint: 'Encaixa no grid' },
  { id: 'mente', label: 'Mente', hint: 'Texto e foco' },
  { id: 'decoracao', label: 'Decoração', hint: 'Livre no canvas' },
];

const ACCEPTED_TYPES = ['image/png', 'image/webp', 'image/jpeg', 'image/gif'];

function cleanFileName(fileName: string): string {
  return fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
}

export const ImportObjectModal: React.FC<ImportObjectModalProps> = ({
  defaultCategory = 'zonas',
  onClose,
  onSaveObject,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawDataUrl, setRawDataUrl] = useState<string | null>(null);
  const [processed, setProcessed] = useState<ProcessedImageResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ObjectCategory>(defaultCategory);
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(2);
  const [recolorable, setRecolorable] = useState(false);

  const [removeBg, setRemoveBg] = useState(true);
  const [tolerance, setTolerance] = useState(26);
  const [feather, setFeather] = useState(12);
  const [trim, setTrim] = useState(true);

  const [showOriginal, setShowOriginal] = useState(false);
  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('xadrez');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!rawDataUrl) return;
    let cancelled = false;
    setIsProcessing(true);
    setErrorMsg(null);

    const timer = window.setTimeout(() => {
      processUploadedObjectImage(rawDataUrl, {
        removeBg,
        tolerance,
        feather,
        trim,
        maxDim: 560,
      })
        .then((res) => {
          if (!cancelled) {
            setProcessed(res);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar a imagem.');
          }
        })
        .finally(() => {
          if (!cancelled) setIsProcessing(false);
        });
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [rawDataUrl, removeBg, tolerance, feather, trim]);

  const handleFile = (file: File) => {
    setErrorMsg(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrorMsg('Envie uma imagem PNG, WebP, JPG ou GIF.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('A imagem deve ter no máximo 12 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawDataUrl(reader.result);
        setShowOriginal(false);
        setName((prev) => prev || cleanFileName(file.name) || 'Meu objeto');
      }
    };
    reader.onerror = () => setErrorMsg('Não foi possível ler o arquivo selecionado.');
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleSave = () => {
    if (!processed) return;
    const trimmedName = name.trim() || 'Meu objeto';

    // Calcula dimensões padrão a 1920x1080 preservando proporção real da imagem recortada
    const maxW = category === 'mente' ? 320 : 300;
    const maxH = category === 'mente' ? 240 : 280;
    const ratio = processed.width / Math.max(1, processed.height);
    let defaultWidth = maxW;
    let defaultHeight = Math.round(maxW / ratio);
    if (defaultHeight > maxH) {
      defaultHeight = maxH;
      defaultWidth = Math.round(maxH * ratio);
    }

    const newObj: PackObject = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      category,
      image: processed.dataUrl,
      defaultCols: category === 'zonas' ? cols : undefined,
      defaultRows: category === 'zonas' ? rows : undefined,
      defaultWidth: Math.max(60, defaultWidth),
      defaultHeight: Math.max(60, defaultHeight),
      recolorable,
      description:
        category === 'zonas'
          ? `Objeto personalizado (${cols}×${rows} células)`
          : 'Objeto personalizado em Meus objetos',
    };

    const result = onSaveObject(newObj);
    if (!result.ok) {
      setErrorMsg(result.error ?? 'Não foi possível salvar o objeto no navegador.');
      return;
    }
    onClose();
  };

  const previewStyle: React.CSSProperties =
    backdrop === 'xadrez'
      ? {
          backgroundImage:
            'linear-gradient(45deg, #161A22 25%, transparent 25%), linear-gradient(-45deg, #161A22 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161A22 75%), linear-gradient(-45deg, transparent 75%, #161A22 75%)',
          backgroundSize: '18px 18px',
          backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
          backgroundColor: '#1E232E',
        }
      : backdrop === 'claro'
        ? { backgroundColor: '#E5E7EB' }
        : { backgroundColor: '#0C0E12' };

  const activePreviewUrl = showOriginal ? rawDataUrl : processed?.dataUrl ?? rawDataUrl;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-object-title"
    >
      <div
        className="w-full max-w-[780px] max-h-[90vh] bg-[#13161C] border border-[#232834] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-[#232834] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#E09F3E]/15 border border-[#E09F3E]/35 flex items-center justify-center shrink-0">
              <ImagePlus className="w-4 h-4 text-[#E09F3E]" />
            </div>
            <div className="min-w-0">
              <h2 id="import-object-title" className="text-[15px] font-semibold text-[#F1F5F9]">
                Adicionar a Meus objetos
              </h2>
              <p className="text-[11.5px] text-[#8E98A8] truncate">
                Envie uma imagem com fundo transparente ou sólido para recortar automaticamente.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8E98A8] hover:text-[#F1F5F9] hover:bg-[#1E232D] transition-colors"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/webp,image/jpeg,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = '';
            }}
          />

          {!rawDataUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed py-14 px-6 flex flex-col items-center justify-center text-center transition-colors ${
                isDraggingFile
                  ? 'border-[#E09F3E] bg-[#1F1B14]'
                  : 'border-[#2D3546] bg-[#0C0E12] hover:border-[#E09F3E]/60 hover:bg-[#11151D]'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-[#181C24] border border-[#232834] flex items-center justify-center mb-3">
                <Upload className="w-5 h-5 text-[#E09F3E]" />
              </div>
              <p className="text-[14px] font-medium text-[#F1F5F9]">
                Clique para escolher ou arraste sua imagem aqui
              </p>
              <p className="mt-1.5 text-[12px] text-[#8E98A8] max-w-md">
                Aceita PNG, WebP, JPG ou GIF (até 12 MB). Fundos brancos ou de cor sólida são
                removidos automaticamente e a imagem fica salva no seu navegador.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-5">
              {/* Prévia e controles de recorte */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#0C0E12] border border-[#232834]">
                    <button
                      type="button"
                      onClick={() => setShowOriginal(false)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                        !showOriginal
                          ? 'bg-[#222834] text-[#F1F5F9]'
                          : 'text-[#8E98A8] hover:text-[#CBD5E1]'
                      }`}
                    >
                      Resultado
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowOriginal(true)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                        showOriginal
                          ? 'bg-[#222834] text-[#F1F5F9]'
                          : 'text-[#8E98A8] hover:text-[#CBD5E1]'
                      }`}
                    >
                      Original
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {(['xadrez', 'escuro', 'claro'] as PreviewBackdrop[]).map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => setBackdrop(bg)}
                        className={`px-2 py-1 rounded-md border text-[10.5px] font-medium capitalize transition-colors ${
                          backdrop === bg
                            ? 'border-[#E09F3E]/70 bg-[#1F1C16] text-[#FDE68A]'
                            : 'border-[#232834] bg-[#181C24] text-[#8E98A8] hover:text-[#CBD5E1]'
                        }`}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className="relative h-[260px] rounded-xl border border-[#232834] overflow-hidden flex items-center justify-center p-4"
                  style={previewStyle}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDrop}
                >
                  {activePreviewUrl && (
                    <img
                      src={activePreviewUrl}
                      alt="Prévia do objeto"
                      className="max-w-full max-h-full object-contain select-none"
                    />
                  )}
                  {isProcessing && (
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-[#E09F3E] animate-spin" />
                    </div>
                  )}
                  {isDraggingFile && (
                    <div className="absolute inset-0 bg-[#E09F3E]/20 border-2 border-[#E09F3E] rounded-xl flex items-center justify-center text-[13px] font-semibold text-white">
                      Solte para trocar a imagem
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#8E98A8]">
                  <span className="font-mono tabular-nums">
                    {processed ? `${processed.width}×${processed.height} px` : 'Processando...'}
                    {processed?.hadTransparency
                      ? ' · transparência original preservada'
                      : processed && removeBg && processed.removedPixelsRatio > 0.01
                        ? ` · ${Math.round(processed.removedPixelsRatio * 100)}% fundo removido`
                        : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#E09F3E] transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Trocar imagem
                  </button>
                </div>

                {/* Controles de remoção de fundo */}
                <div className="rounded-xl bg-[#0C0E12] border border-[#232834] p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-[12px] font-medium text-[#E2E8F0] cursor-pointer">
                      <Scissors className="w-3.5 h-3.5 text-[#E09F3E]" />
                      Remover fundo sólido
                    </label>
                    <input
                      type="checkbox"
                      checked={removeBg}
                      disabled={Boolean(processed?.hadTransparency)}
                      onChange={(e) => setRemoveBg(e.target.checked)}
                      className="accent-[#E09F3E] w-4 h-4 cursor-pointer disabled:opacity-40"
                    />
                  </div>

                  {processed?.hadTransparency ? (
                    <p className="text-[11px] text-[#8E98A8]">
                      Esta imagem já possui fundo transparente nativo.
                    </p>
                  ) : (
                    removeBg && (
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <div className="flex justify-between text-[11px] text-[#8E98A8] mb-1">
                            <span>Tolerância do fundo</span>
                            <span className="font-mono tabular-nums text-[#CBD5E1]">{tolerance}</span>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={80}
                            value={tolerance}
                            onChange={(e) => setTolerance(Number(e.target.value))}
                            className="w-full accent-[#E09F3E]"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] text-[#8E98A8] mb-1">
                            <span>Suavizar bordas</span>
                            <span className="font-mono tabular-nums text-[#CBD5E1]">{feather}</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={30}
                            value={feather}
                            onChange={(e) => setFeather(Number(e.target.value))}
                            className="w-full accent-[#E09F3E]"
                          />
                        </div>
                      </div>
                    )
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-[#1D222D]">
                    <label className="flex items-center gap-2 text-[12px] text-[#CBD5E1] cursor-pointer">
                      <Crop className="w-3.5 h-3.5 text-[#8E98A8]" />
                      Recortar sobras transparentes
                    </label>
                    <input
                      type="checkbox"
                      checked={trim}
                      onChange={(e) => setTrim(e.target.checked)}
                      className="accent-[#E09F3E] w-4 h-4 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Dados do objeto na biblioteca */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#CBD5E1]">
                    Nome do objeto
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Prateleira de madeira"
                    maxLength={48}
                    className="w-full px-3 py-2 rounded-lg bg-[#0C0E12] border border-[#232834] text-[13px] text-[#F1F5F9] placeholder:text-[#64748B] outline-none focus:border-[#E09F3E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#CBD5E1]">Categoria</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {CATEGORY_CHOICES.map((opt) => {
                      const active = category === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCategory(opt.id)}
                          className={`px-3 py-2 rounded-lg border text-left flex items-center justify-between transition-colors ${
                            active
                              ? 'border-[#E09F3E] bg-[#1F1C16] text-[#F1F5F9]'
                              : 'border-[#232834] bg-[#0C0E12] text-[#CBD5E1] hover:border-[#3A4254]'
                          }`}
                        >
                          <div>
                            <div className="text-[12.5px] font-medium">{opt.label}</div>
                            <div className="text-[11px] text-[#8E98A8]">{opt.hint}</div>
                          </div>
                          {active && <Check className="w-4 h-4 text-[#E09F3E] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {category === 'zonas' && (
                  <div className="rounded-xl bg-[#0C0E12] border border-[#232834] p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-[#CBD5E1]">
                        Tamanho padrão no grid
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-[#E09F3E]">
                        {cols}×{rows} células
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <span className="text-[11px] text-[#8E98A8]">Colunas (largura)</span>
                        <div className="flex items-center rounded-lg border border-[#232834] bg-[#13161C] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setCols((c) => Math.max(1, c - 1))}
                            className="p-2 text-[#CBD5E1] hover:bg-[#1E232D]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="flex-1 text-center text-[13px] font-mono tabular-nums text-[#F1F5F9]">
                            {cols}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCols((c) => Math.min(8, c + 1))}
                            className="p-2 text-[#CBD5E1] hover:bg-[#1E232D]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] text-[#8E98A8]">Linhas (altura)</span>
                        <div className="flex items-center rounded-lg border border-[#232834] bg-[#13161C] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setRows((r) => Math.max(1, r - 1))}
                            className="p-2 text-[#CBD5E1] hover:bg-[#1E232D]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="flex-1 text-center text-[13px] font-mono tabular-nums text-[#F1F5F9]">
                            {rows}
                          </span>
                          <button
                            type="button"
                            onClick={() => setRows((r) => Math.min(8, r + 1))}
                            className="p-2 text-[#CBD5E1] hover:bg-[#1E232D]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <label className="flex items-start gap-2.5 rounded-xl bg-[#0C0E12] border border-[#232834] p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recolorable}
                    onChange={(e) => setRecolorable(e.target.checked)}
                    className="accent-[#E09F3E] w-4 h-4 mt-0.5 shrink-0"
                  />
                  <div>
                    <div className="text-[12px] font-medium text-[#E2E8F0]">
                      Permitir trocar a cor depois
                    </div>
                    <div className="text-[11px] text-[#8E98A8]">
                      Habilita o filtro de cor no painel direito ao selecionar este objeto.
                    </div>
                  </div>
                </label>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/35 text-[12px] text-red-300">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-5 py-3.5 border-t border-[#232834] bg-[#0F1218] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#394152] text-[12.5px] font-medium text-[#CBD5E1] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!processed || isProcessing}
            className="px-4 py-1.5 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] disabled:opacity-45 disabled:hover:bg-[#E09F3E] text-[#0C0E12] text-[12.5px] font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            Salvar em Meus objetos
          </button>
        </div>
      </div>
    </div>
  );
};
