import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MIND_COLOR_SWATCHES } from '../data/catalog';
import {
  BULLET_STYLES,
  calculateCountdownInfo,
  compressMoodboardPhoto,
  getCalendarDays,
  MIND_FONTS,
  MONTH_NAMES_PT,
  resolveMindFont,
  WEEKDAY_SHORT_PT,
} from '../data/mindWidgets';
import type { CanvasItem, TextAlign } from '../types/wallpaper';

interface MindInspectorProps {
  item: CanvasItem;
  onUpdateItem: (id: string, patch: Partial<CanvasItem>, recordHistory?: boolean) => void;
}

export const MindInspector: React.FC<MindInspectorProps> = ({ item, onUpdateItem }) => {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Limpa sugestões ao trocar de item
  useEffect(() => {
    setSuggestions([]);
    setSuggestError(null);
    setUploadError(null);
  }, [item.id]);

  const activeFont = resolveMindFont(item.fontFamily, item.fontStyle);
  const bgOpacity = item.color === 'transparent' ? 0 : item.bgOpacity ?? 1;
  const borderWidth = item.borderWidth !== undefined ? item.borderWidth : bgOpacity > 0 ? 1.2 : 0;
  const isTextLike =
    item.kind === 'texto' ||
    item.kind === 'frase' ||
    item.kind === 'frase-mes' ||
    item.kind === 'foco' ||
    item.kind === 'nota';

  const handleSuggestQuotes = async () => {
    const theme = (item.quoteTheme ?? '').trim();
    if (!theme) {
      setSuggestError('Digite um tema (ex.: foco nos estudos, calma).');
      return;
    }
    setSuggestLoading(true);
    setSuggestError(null);
    setSuggestions([]);

    try {
      const res = await fetch('/api/suggest-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme }),
      });
      const data = (await res.json()) as { quotes?: string[]; error?: string };
      if (!res.ok) {
        setSuggestError(data.error ?? 'Não foi possível gerar sugestões.');
        return;
      }
      if (!Array.isArray(data.quotes) || data.quotes.length === 0) {
        setSuggestError('Nenhuma frase foi retornada. Tente outro tema.');
        return;
      }
      setSuggestions(data.quotes);
    } catch {
      setSuggestError('Erro de conexão ao buscar sugestões.');
    } finally {
      setSuggestLoading(false);
    }
  };

  const handleMoodboardUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const current = item.moodboardImages ?? [];
    const remaining = 6 - current.length;
    if (remaining <= 0) {
      setUploadError('Limite máximo de 6 fotos atingido.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const picked = Array.from(files).slice(0, remaining);
      const encoded = await Promise.all(picked.map((f) => compressMoodboardPhoto(f)));
      onUpdateItem(item.id, { moodboardImages: [...current, ...encoded].slice(0, 6) }, true);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Erro ao processar imagem.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const now = new Date();
  const calMonth = item.calendarMonth ?? now.getMonth() + 1;
  const calYear = item.calendarYear ?? now.getFullYear();
  const highlightedDays = item.highlightedDays ?? [];
  const { daysInMonth, startWeekday } = getCalendarDays(calYear, calMonth);
  const countdownInfo =
    item.kind === 'contagem' ? calculateCountdownInfo(item.countdownDate) : null;
  const moodPhotos = item.moodboardImages ?? [];

  return (
    <div className="space-y-4">
      {/* Título curto (exceto calendário e contagem que têm campos próprios) */}
      {item.kind !== 'calendario' && item.kind !== 'contagem' && (
        <div className="pt-3 border-t border-[#232834] space-y-2.5">
          <div>
            <label className="block text-[11.5px] text-[#8E98A8] mb-1">Título curto</label>
            <input
              type="text"
              value={item.label}
              onChange={(e) => onUpdateItem(item.id, { label: e.target.value }, false)}
              placeholder="Opcional"
              className="w-full px-2.5 py-1.5 rounded-md bg-[#0C0E12] border border-[#232834] text-[12.5px] text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
            />
          </div>

          {isTextLike && (
            <div>
              <label className="block text-[11.5px] text-[#8E98A8] mb-1">Texto</label>
              <textarea
                rows={3}
                value={item.body}
                onChange={(e) => onUpdateItem(item.id, { body: e.target.value }, false)}
                className="w-full px-2.5 py-1.5 rounded-md bg-[#0C0E12] border border-[#232834] text-[12.5px] text-[#F1F5F9] outline-none focus:border-[#E09F3E] resize-none"
              />
            </div>
          )}
        </div>
      )}

      {/* Frase do mês: sugestões com Gemini */}
      {item.kind === 'frase-mes' && (
        <div className="pt-3 border-t border-[#232834] space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#CBD5E1]">
            <Sparkles className="w-3.5 h-3.5 text-[#E09F3E]" />
            Sugerir frase
          </div>
          <input
            type="text"
            value={item.quoteTheme ?? ''}
            onChange={(e) => onUpdateItem(item.id, { quoteTheme: e.target.value }, false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSuggestQuotes();
              }
            }}
            placeholder="Ex.: foco nos estudos, calma..."
            className="w-full px-2.5 py-1.5 rounded-md bg-[#0C0E12] border border-[#232834] text-[12px] text-[#F1F5F9] placeholder:text-[#64748B] outline-none focus:border-[#E09F3E]"
          />
          <button
            type="button"
            disabled={suggestLoading}
            onClick={handleSuggestQuotes}
            className="w-full py-1.5 px-3 rounded-lg border border-[#E09F3E]/60 bg-[#1F1C16] hover:bg-[#2A241A] disabled:opacity-60 text-[12px] font-medium text-[#FDE68A] flex items-center justify-center gap-1.5 transition-colors"
          >
            {suggestLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Buscando frases...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Sugerir frase
              </>
            )}
          </button>

          {suggestError && (
            <p className="text-[11px] text-red-300 leading-snug bg-red-500/10 border border-red-500/30 rounded-md px-2.5 py-1.5">
              {suggestError}
            </p>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10.5px] text-[#8E98A8]">Clique para usar:</div>
              {suggestions.map((quote, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onUpdateItem(item.id, { body: quote }, true)}
                  className="w-full text-left px-2.5 py-2 rounded-md border border-[#232834] bg-[#0C0E12] hover:border-[#E09F3E]/60 hover:bg-[#181C24] text-[11.5px] leading-snug text-[#E2E8F0] transition-colors"
                >
                  “{quote}”
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Metas (até 5 itens + marcador personalizável) */}
      {item.kind === 'metas' && (
        <div className="pt-3 border-t border-[#232834] space-y-3">
          <div>
            <div className="text-[11.5px] text-[#8E98A8] mb-1.5">Marcador</div>
            <div className="grid grid-cols-5 gap-1">
              {BULLET_STYLES.map((b) => {
                const active = (item.bulletStyle ?? 'caixa') === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    title={b.label}
                    onClick={() => onUpdateItem(item.id, { bulletStyle: b.id }, true)}
                    className={`py-1.5 rounded border text-[12px] font-medium transition-colors ${
                      active
                        ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                        : 'border-[#232834] bg-[#181C24] text-[#8E98A8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {b.glyph}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11.5px] text-[#8E98A8] tabular-nums">
                Metas ({item.checklist.length}/5)
              </label>
              <button
                type="button"
                disabled={item.checklist.length >= 5}
                onClick={() =>
                  onUpdateItem(
                    item.id,
                    { checklist: [...item.checklist, 'Nova meta'].slice(0, 5) },
                    true,
                  )
                }
                className="text-[11px] text-[#E09F3E] hover:underline disabled:opacity-40 disabled:no-underline flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> Adicionar
              </button>
            </div>
            <div className="space-y-1.5">
              {item.checklist.slice(0, 5).map((goal, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={goal}
                    onChange={(e) => {
                      const next = [...item.checklist];
                      next[idx] = e.target.value;
                      onUpdateItem(item.id, { checklist: next }, false);
                    }}
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-[#0C0E12] border border-[#232834] text-[12px] text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = item.checklist.filter((_, i) => i !== idx);
                      onUpdateItem(item.id, { checklist: next }, true);
                    }}
                    className="p-1 text-[#8E98A8] hover:text-red-400"
                    title="Remover meta"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Calendário do mês */}
      {item.kind === 'calendario' && (
        <div className="pt-3 border-t border-[#232834] space-y-2.5">
          <div className="text-[11.5px] font-semibold text-[#CBD5E1]">Mês e datas importantes</div>
          <div className="grid grid-cols-[1fr_82px] gap-2">
            <select
              value={calMonth}
              onChange={(e) =>
                onUpdateItem(
                  item.id,
                  { calendarMonth: Number(e.target.value), highlightedDays: [] },
                  true,
                )
              }
              className="px-2 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
            >
              {MONTH_NAMES_PT.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={2020}
              max={2040}
              value={calYear}
              onChange={(e) =>
                onUpdateItem(
                  item.id,
                  {
                    calendarYear: Math.max(2020, Math.min(2040, Number(e.target.value) || calYear)),
                  },
                  true,
                )
              }
              className="px-2 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[10.5px] text-[#8E98A8] mb-1.5">
              <span>Clique para destacar dias</span>
              {highlightedDays.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdateItem(item.id, { highlightedDays: [] }, true)}
                  className="text-[#E09F3E] hover:underline"
                >
                  Limpar
                </button>
              )}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[#64748B] mb-1">
              {WEEKDAY_SHORT_PT.map((w, i) => (
                <span key={i}>{w}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: startWeekday }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const marked = highlightedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      const next = marked
                        ? highlightedDays.filter((d) => d !== day)
                        : [...highlightedDays, day].sort((a, b) => a - b);
                      onUpdateItem(item.id, { highlightedDays: next }, true);
                    }}
                    className={`h-6 rounded text-[10.5px] font-mono tabular-nums transition-colors ${
                      marked
                        ? 'bg-[#E09F3E] text-[#0C0E12] font-bold'
                        : 'bg-[#0C0E12] text-[#CBD5E1] border border-[#232834] hover:border-[#E09F3E]/50'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Contagem regressiva */}
      {item.kind === 'contagem' && (
        <div className="pt-3 border-t border-[#232834] space-y-2.5">
          <div className="text-[11.5px] font-semibold text-[#CBD5E1]">Evento e data</div>
          <div>
            <label className="block text-[11px] text-[#8E98A8] mb-1">Nome do evento</label>
            <input
              type="text"
              value={item.countdownLabel ?? ''}
              onChange={(e) => onUpdateItem(item.id, { countdownLabel: e.target.value }, false)}
              placeholder="Ex.: Viagem, formatura..."
              className="w-full px-2.5 py-1.5 rounded-md bg-[#0C0E12] border border-[#232834] text-[12px] text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#8E98A8] mb-1">Data-alvo</label>
            <input
              type="date"
              value={item.countdownDate ?? ''}
              onChange={(e) => onUpdateItem(item.id, { countdownDate: e.target.value }, true)}
              className="w-full px-2.5 py-1.5 rounded-md bg-[#0C0E12] border border-[#232834] text-[12px] font-mono text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
            />
          </div>
          {countdownInfo && (
            <div className="text-[11px] text-[#8E98A8] bg-[#0C0E12] border border-[#232834] rounded-md px-2.5 py-1.5 tabular-nums">
              Prévia hoje: <span className="text-[#FDE68A] font-medium">{countdownInfo.subtitle}</span>
            </div>
          )}
        </div>
      )}

      {/* Mood board */}
      {item.kind === 'moodboard' && (
        <div className="pt-3 border-t border-[#232834] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-[#CBD5E1] tabular-nums">
              Fotos ({moodPhotos.length}/6)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0C0E12] border border-[#232834]">
            {(['grade', 'colagem'] as const).map((layoutOpt) => {
              const active = (item.moodboardLayout ?? 'grade') === layoutOpt;
              return (
                <button
                  key={layoutOpt}
                  type="button"
                  onClick={() => onUpdateItem(item.id, { moodboardLayout: layoutOpt }, true)}
                  className={`py-1.5 text-[11.5px] font-medium rounded-md transition-colors ${
                    active
                      ? 'bg-[#222834] text-[#F1F5F9]'
                      : 'text-[#8E98A8] hover:text-[#CBD5E1]'
                  }`}
                >
                  {layoutOpt === 'grade' ? 'Grade' : 'Colagem'}
                </button>
              );
            })}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleMoodboardUpload(e.target.files)}
          />
          <button
            type="button"
            disabled={uploading || moodPhotos.length >= 6}
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2 px-3 rounded-lg border border-dashed border-[#E09F3E]/55 bg-[#1F1C16] hover:bg-[#2A241A] disabled:opacity-45 text-[12px] font-medium text-[#FDE68A] flex items-center justify-center gap-1.5 transition-colors"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                {moodPhotos.length >= 6 ? 'Limite atingido (6 fotos)' : 'Adicionar fotos'}
              </>
            )}
          </button>

          {uploadError && <p className="text-[11px] text-red-300">{uploadError}</p>}

          {moodPhotos.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {moodPhotos.map((src, idx) => (
                <div
                  key={idx}
                  className="relative group aspect-square rounded-md overflow-hidden border border-[#232834] bg-[#0C0E12]"
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      const next = moodPhotos.filter((_, i) => i !== idx);
                      onUpdateItem(item.id, { moodboardImages: next }, true);
                    }}
                    title="Remover foto"
                    className="absolute top-1 right-1 p-1 rounded bg-black/75 text-white hover:bg-red-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tipografia (para todos exceto Mood board) */}
      {item.kind !== 'moodboard' && (
        <div className="pt-3 border-t border-[#232834] space-y-2.5">
          <div className="text-[11.5px] font-semibold text-[#CBD5E1]">Tipografia</div>

          <div>
            <label className="block text-[11px] text-[#8E98A8] mb-1">Fonte</label>
            <select
              value={activeFont.family}
              onChange={(e) =>
                onUpdateItem(item.id, { fontFamily: e.target.value }, true)
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-[#0C0E12] border border-[#232834] text-[12px] text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
              style={{ fontFamily: activeFont.cssFamily }}
            >
              {MIND_FONTS.map((f) => (
                <option key={f.id} value={f.family} style={{ fontFamily: f.cssFamily }}>
                  {f.label} — {f.sample}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
              <span>Tamanho</span>
              <span className="font-mono tabular-nums">{item.fontSize}px</span>
            </div>
            <input
              type="range"
              min={11}
              max={96}
              value={item.fontSize}
              onChange={(e) =>
                onUpdateItem(item.id, { fontSize: Number(e.target.value) }, false)
              }
              className="w-full accent-[#E09F3E]"
            />
          </div>

          {(isTextLike || item.kind === 'contagem') && (
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'left', icon: AlignLeft, label: 'Esquerda' },
                  { id: 'center', icon: AlignCenter, label: 'Centralizar' },
                  { id: 'right', icon: AlignRight, label: 'Direita' },
                ] as Array<{ id: TextAlign; icon: typeof AlignLeft; label: string }>
              ).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => onUpdateItem(item.id, { textAlign: id }, true)}
                  className={`py-1.5 rounded border flex items-center justify-center transition-colors ${
                    item.textAlign === id
                      ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                      : 'border-[#232834] bg-[#181C24] text-[#8E98A8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          )}

          {(isTextLike || item.kind === 'metas' || item.kind === 'contagem') && (
            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between text-[12px] text-[#CBD5E1] cursor-pointer">
                <span>Sombra no texto</span>
                <input
                  type="checkbox"
                  checked={Boolean(item.textShadow)}
                  onChange={(e) =>
                    onUpdateItem(item.id, { textShadow: e.target.checked }, true)
                  }
                  className="w-4 h-4 accent-[#E09F3E] rounded"
                />
              </label>

              {(isTextLike || item.kind === 'metas') && (
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[12px] text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(item.textStroke)}
                      onChange={(e) =>
                        onUpdateItem(item.id, { textStroke: e.target.checked }, true)
                      }
                      className="w-4 h-4 accent-[#E09F3E] rounded"
                    />
                    <span>Contorno no texto</span>
                  </label>
                  {item.textStroke && (
                    <input
                      type="color"
                      value={item.textStrokeColor ?? '#000000'}
                      onChange={(e) =>
                        onUpdateItem(item.id, { textStrokeColor: e.target.value }, true)
                      }
                      title="Cor do contorno"
                      className="w-6 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Estilo visual ajustável do cartão (fundo, transparência, borda e cores) */}
      <div className="pt-3 border-t border-[#232834] space-y-2.5">
        <div className="text-[11.5px] font-semibold text-[#CBD5E1]">Estilo visual do cartão</div>

        <div className="grid grid-cols-5 gap-1.5">
          {MIND_COLOR_SWATCHES.map((sw) => (
            <button
              key={sw.name}
              type="button"
              title={sw.name}
              onClick={() =>
                onUpdateItem(
                  item.id,
                  {
                    color: sw.color === 'transparent' ? '#161A22' : sw.color,
                    bgOpacity: sw.color === 'transparent' ? 0 : Math.max(0.75, bgOpacity || 0.88),
                    accentColor: sw.accent,
                    textColor: sw.text,
                    borderWidth: sw.color === 'transparent' ? 0 : Math.max(1, borderWidth),
                  },
                  true,
                )
              }
              className={`h-7 rounded-md border text-[9px] font-medium transition-transform hover:scale-105 ${
                (sw.color === 'transparent' && bgOpacity === 0) ||
                (sw.color !== 'transparent' && item.color === sw.color && bgOpacity > 0)
                  ? 'border-[#E09F3E] ring-1 ring-[#E09F3E]'
                  : 'border-white/15'
              }`}
              style={{
                backgroundColor: sw.color === 'transparent' ? '#0C0E12' : sw.color,
                color: sw.text,
              }}
            >
              {sw.color === 'transparent' ? 'Sem' : ''}
            </button>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
            <span>Opacidade do fundo</span>
            <span className="font-mono tabular-nums">{Math.round(bgOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={bgOpacity}
            onChange={(e) => {
              const val = Number(e.target.value);
              onUpdateItem(
                item.id,
                {
                  bgOpacity: val,
                  color: item.color === 'transparent' ? '#161A22' : item.color,
                },
                false,
              );
            }}
            className="w-full accent-[#E09F3E]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
            <span>Espessura da borda</span>
            <span className="font-mono tabular-nums">{borderWidth.toFixed(1)}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={6}
            step={0.5}
            value={borderWidth}
            onChange={(e) =>
              onUpdateItem(item.id, { borderWidth: Number(e.target.value) }, false)
            }
            className="w-full accent-[#E09F3E]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
            <span>Arredondamento</span>
            <span className="font-mono tabular-nums">{item.borderRadius}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={32}
            step={1}
            value={item.borderRadius}
            onChange={(e) =>
              onUpdateItem(item.id, { borderRadius: Number(e.target.value) }, false)
            }
            className="w-full accent-[#E09F3E]"
          />
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] text-[#8E98A8]">Cor de fundo</span>
            <input
              type="color"
              value={item.color === 'transparent' ? '#161A22' : item.color}
              onChange={(e) =>
                onUpdateItem(
                  item.id,
                  { color: e.target.value, bgOpacity: bgOpacity === 0 ? 0.88 : bgOpacity },
                  true,
                )
              }
              className="w-7 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] text-[#8E98A8]">Cor da borda</span>
            <input
              type="color"
              value={item.borderColor ?? item.accentColor}
              onChange={(e) =>
                onUpdateItem(
                  item.id,
                  { borderColor: e.target.value, borderWidth: Math.max(1, borderWidth) },
                  true,
                )
              }
              className="w-7 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] text-[#8E98A8]">Cor de destaque</span>
            <input
              type="color"
              value={item.accentColor}
              onChange={(e) =>
                onUpdateItem(item.id, { accentColor: e.target.value }, true)
              }
              className="w-7 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] text-[#8E98A8]">Cor do texto</span>
            <input
              type="color"
              value={item.textColor}
              onChange={(e) =>
                onUpdateItem(item.id, { textColor: e.target.value }, true)
              }
              className="w-7 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
