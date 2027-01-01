import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Eye,
  EyeOff,
  Link2,
  Lock,
  RotateCcw,
  ScanLine,
  Trash2,
  Unlink2,
  Unlock,
} from 'lucide-react';
import {
  ICON_SIZE_CONFIG,
  RESOLUTIONS,
  SCALE_OPTIONS,
  type GridMetrics,
  type IconSizeId,
  type ResolutionId,
  type ScaleOption,
} from '../config/gridConfig';
import {
  DECOR_COLOR_SWATCHES,
  ZONE_COLOR_SWATCHES,
} from '../data/catalog';
import type {
  BackgroundConfig,
  BackgroundPattern,
  CanvasItem,
  EditorMode,
  WallpaperConfig,
} from '../types/wallpaper';
import { MindInspector } from './MindInspector';

interface RightPanelProps {
  editorMode: EditorMode;
  activeBackground: BackgroundConfig;
  lockZoneOpacity: number;
  config: WallpaperConfig;
  metrics: GridMetrics;
  items: CanvasItem[];
  selectedIds: string[];
  onUpdateConfig: (patch: Partial<WallpaperConfig>) => void;
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void;
  onUpdateLockZoneOpacity: (value: number) => void;
  onCopyDesktopStyle: () => void;
  onSetSelection: (ids: string[]) => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItem>, recordHistory?: boolean) => void;
  onBatchUpdateSelected: (patch: Partial<CanvasItem>, recordHistory?: boolean) => void;
  onResizeZoneCells: (id: string, cols: number, rows: number) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteItem: (id: string) => void;
  onReorderLayer: (id: string, action: 'front' | 'forward' | 'backward' | 'back') => void;
  onOpenCalibration: () => void;
  onResetCalibration: () => void;
}

type PanelTab = 'tela' | 'objeto' | 'camadas';

export const RightPanel: React.FC<RightPanelProps> = ({
  editorMode,
  activeBackground,
  lockZoneOpacity,
  config,
  metrics,
  items,
  selectedIds,
  onUpdateConfig,
  onUpdateBackground,
  onUpdateLockZoneOpacity,
  onCopyDesktopStyle,
  onSetSelection,
  onUpdateItem,
  onBatchUpdateSelected,
  onResizeZoneCells,
  onDeleteSelected,
  onDuplicateSelected,
  onDeleteItem,
  onReorderLayer,
  onOpenCalibration,
  onResetCalibration,
}) => {
  const isLockScreen = editorMode === 'lockscreen';
  const [tab, setTab] = useState<PanelTab>('tela');

  const selectedItems = items.filter((it) => selectedIds.includes(it.id));
  const selectedItem = selectedItems.length === 1 ? selectedItems[0] : null;
  const selectionKey = selectedIds.join(',');

  // Alterna automaticamente para o painel de propriedades quando um objeto é selecionado
  useEffect(() => {
    if (selectedIds.length > 0) {
      setTab('objeto');
    } else if (tab === 'objeto') {
      setTab('tela');
    }
  }, [selectionKey]);

  const layersDesc = [...items].reverse();
  const allLocked = selectedItems.length > 0 && selectedItems.every((it) => it.locked);
  const avgOpacity =
    selectedItems.length > 0
      ? selectedItems.reduce((acc, it) => acc + it.opacity, 0) / selectedItems.length
      : 1;

  return (
    <aside className="w-[292px] shrink-0 h-full bg-[#13161C] border-l border-[#232834] flex flex-col overflow-hidden">
      {/* Abas superiores */}
      <div className="px-4 pt-4 pb-3 border-b border-[#232834]">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0C0E12] border border-[#232834]">
          <button
            type="button"
            onClick={() => setTab('tela')}
            className={`py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'tela' ? 'bg-[#222834] text-[#F1F5F9]' : 'text-[#8E98A8] hover:text-[#CBD5E1]'
            }`}
          >
            Tela
          </button>
          <button
            type="button"
            onClick={() => setTab('objeto')}
            className={`py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'objeto'
                ? 'bg-[#222834] text-[#F1F5F9]'
                : 'text-[#8E98A8] hover:text-[#CBD5E1]'
            }`}
          >
            {selectedIds.length > 1 ? `Seleção (${selectedIds.length})` : 'Objeto'}
          </button>
          <button
            type="button"
            onClick={() => setTab('camadas')}
            className={`py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'camadas'
                ? 'bg-[#222834] text-[#F1F5F9]'
                : 'text-[#8E98A8] hover:text-[#CBD5E1]'
            }`}
          >
            Camadas ({items.length})
          </button>
        </div>
      </div>

      {/* Conteúdo rolável */}
      <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-5">
        {tab === 'tela' && (
          <>
            {/* Resolução */}
            <section>
              <label className="block text-[12px] font-semibold text-[#CBD5E1] mb-2">
                Resolução do monitor
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {RESOLUTIONS.map((res) => {
                  const active = config.resolution === res.id;
                  return (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => onUpdateConfig({ resolution: res.id as ResolutionId })}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                          : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                      }`}
                    >
                      <div className="text-[12px] font-mono tabular-nums font-medium leading-tight">
                        {res.label}
                      </div>
                      <div className="text-[10.5px] text-[#8E98A8] mt-0.5 truncate">
                        {res.aspectLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Escala e ícones (Área de trabalho) / Área do Windows e copiar estilo (Tela de bloqueio) */}
            {!isLockScreen ? (
              <>
                <section>
                  <label className="block text-[12px] font-semibold text-[#CBD5E1] mb-2">
                    Escala do Windows
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SCALE_OPTIONS.map((sc) => {
                      const active = config.scale === sc;
                      return (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => onUpdateConfig({ scale: sc as ScaleOption })}
                          className={`py-2 rounded-lg border text-[12.5px] font-mono tabular-nums font-medium transition-colors ${
                            active
                              ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                              : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                          }`}
                        >
                          {sc}%
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section>
                  <label className="block text-[12px] font-semibold text-[#CBD5E1] mb-2">
                    Tamanho dos ícones
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['pequeno', 'medio', 'grande'] as IconSizeId[]).map((sz) => {
                      const active = config.iconSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onUpdateConfig({ iconSize: sz })}
                          className={`py-2 rounded-lg border text-[12px] font-medium transition-colors ${
                            active
                              ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                              : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                          }`}
                        >
                          {ICON_SIZE_CONFIG[sz].label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="pt-4 border-t border-[#232834] space-y-2.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#8E98A8]">Grade calculada</span>
                    <span className="font-mono tabular-nums text-[#E2E8F0]">
                      {metrics.cols} × {metrics.rows} células
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#8E98A8]">Célula por ícone</span>
                    <span className="font-mono tabular-nums text-[#E2E8F0]">
                      {metrics.cellWidth} × {metrics.cellHeight} px
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#8E98A8]">Barra de tarefas</span>
                    <span className="font-mono tabular-nums text-[#E2E8F0]">
                      {metrics.taskbarHeight} px
                    </span>
                  </div>

                  <div className="pt-2">
                    <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
                      <span>Opacidade da grade</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(config.gridOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={config.gridOpacity}
                      onChange={(e) => onUpdateConfig({ gridOpacity: Number(e.target.value) })}
                      className="w-full accent-[#E09F3E]"
                    />
                  </div>

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-[12px] text-[#CBD5E1]">Mostrar barra do Windows 11</span>
                    <input
                      type="checkbox"
                      checked={config.showTaskbar}
                      onChange={(e) => onUpdateConfig({ showTaskbar: e.target.checked })}
                      className="w-4 h-4 accent-[#E09F3E] rounded"
                    />
                  </label>

                  <div className="pt-2 space-y-1.5">
                    <button
                      type="button"
                      onClick={onOpenCalibration}
                      className="w-full py-2 px-3 rounded-lg border border-[#E09F3E]/55 bg-[#1F1C16] hover:bg-[#2A241A] text-[12px] font-medium text-[#FDE68A] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ScanLine className="w-3.5 h-3.5" />
                      Calibrar com print
                    </button>
                    {config.gridCalibration && (
                      <div className="flex items-center justify-between text-[11px] text-[#7BA891] px-0.5">
                        <span>Calibração personalizada ativa</span>
                        <button
                          type="button"
                          onClick={onResetCalibration}
                          className="text-[#8E98A8] hover:text-[#F1F5F9] underline"
                        >
                          Usar padrão
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              </>
            ) : (
              <section className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={onCopyDesktopStyle}
                  className="w-full py-2 px-3 rounded-lg border border-[#E09F3E]/55 bg-[#1F1C16] hover:bg-[#2A241A] text-[12px] font-medium text-[#FDE68A] transition-colors"
                >
                  Copiar estilo da área de trabalho
                </button>
                <div>
                  <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
                    <span>Opacidade das áreas do Windows</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(lockZoneOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={lockZoneOpacity}
                    onChange={(e) => onUpdateLockZoneOpacity(Number(e.target.value))}
                    className="w-full accent-[#E09F3E]"
                  />
                </div>
                <p className="text-[11.5px] leading-relaxed text-[#8E98A8]">
                  Evite colocar textos importantes atrás do relógio superior ou dos widgets na base.
                </p>
              </section>
            )}

            {/* Fundo do papel de parede */}
            <section className="pt-4 border-t border-[#232834] space-y-3">
              <div className="text-[12px] font-semibold text-[#CBD5E1]">
                {isLockScreen ? 'Fundo da tela de bloqueio' : 'Fundo do papel de parede'}
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0C0E12] border border-[#232834]">
                <button
                  type="button"
                  onClick={() => onUpdateBackground({ mode: 'solido' })}
                  className={`py-1.5 text-[11.5px] font-medium rounded-md transition-colors ${
                    activeBackground.mode === 'solido'
                      ? 'bg-[#222834] text-[#F1F5F9]'
                      : 'text-[#8E98A8]'
                  }`}
                >
                  Cor sólida
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateBackground({ mode: 'gradiente' })}
                  className={`py-1.5 text-[11.5px] font-medium rounded-md transition-colors ${
                    activeBackground.mode === 'gradiente'
                      ? 'bg-[#222834] text-[#F1F5F9]'
                      : 'text-[#8E98A8]'
                  }`}
                >
                  Gradiente
                </button>
              </div>

              {activeBackground.mode === 'solido' ? (
                <label className="flex items-center justify-between text-[12px] text-[#8E98A8]">
                  <span>Cor de fundo</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase text-[#CBD5E1]">
                      {activeBackground.solidColor}
                    </span>
                    <input
                      type="color"
                      value={activeBackground.solidColor}
                      onChange={(e) => onUpdateBackground({ solidColor: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer border border-[#2B3242] bg-transparent p-0"
                    />
                  </div>
                </label>
              ) : (
                <div className="space-y-2.5">
                  <label className="flex items-center justify-between text-[12px] text-[#8E98A8]">
                    <span>Cor inicial</span>
                    <input
                      type="color"
                      value={activeBackground.gradientFrom}
                      onChange={(e) => onUpdateBackground({ gradientFrom: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer border border-[#2B3242] bg-transparent p-0"
                    />
                  </label>
                  <label className="flex items-center justify-between text-[12px] text-[#8E98A8]">
                    <span>Cor final</span>
                    <input
                      type="color"
                      value={activeBackground.gradientTo}
                      onChange={(e) => onUpdateBackground({ gradientTo: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer border border-[#2B3242] bg-transparent p-0"
                    />
                  </label>
                  <div>
                    <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
                      <span>Ângulo</span>
                      <span className="font-mono tabular-nums">
                        {activeBackground.gradientAngle}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={activeBackground.gradientAngle}
                      onChange={(e) =>
                        onUpdateBackground({ gradientAngle: Number(e.target.value) })
                      }
                      className="w-full accent-[#E09F3E]"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11.5px] text-[#8E98A8] mb-1.5">Textura sutil</div>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'nenhum', label: 'Lisa' },
                      { id: 'pontos', label: 'Pontos' },
                      { id: 'linhas', label: 'Linhas' },
                      { id: 'grao', label: 'Grão' },
                    ] as Array<{ id: BackgroundPattern; label: string }>
                  ).map((pat) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => onUpdateBackground({ pattern: pat.id })}
                      className={`py-1.5 rounded border text-[11px] font-medium transition-colors ${
                        activeBackground.pattern === pat.id
                          ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                          : 'border-[#232834] bg-[#181C24] text-[#8E98A8] hover:text-[#CBD5E1]'
                      }`}
                    >
                      {pat.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-[12px] text-[#CBD5E1]">Vinheta nas bordas</span>
                <input
                  type="checkbox"
                  checked={activeBackground.vignette}
                  onChange={(e) => onUpdateBackground({ vignette: e.target.checked })}
                  className="w-4 h-4 accent-[#E09F3E] rounded"
                />
              </label>
            </section>
          </>
        )}

        {tab === 'objeto' &&
          (selectedItems.length === 0 ? (
            <div className="py-12 text-center px-3">
              <p className="text-[13px] font-medium text-[#CBD5E1]">Nenhum objeto selecionado</p>
              <p className="mt-1.5 text-[12px] text-[#8E98A8] leading-relaxed">
                Clique em um objeto ou arraste uma caixa no canvas para selecionar vários e editar
                suas propriedades.
              </p>
            </div>
          ) : selectedItems.length > 1 ? (
            /* Painel de ações em lote para seleção múltipla */
            <div className="space-y-4">
              <div>
                <div className="text-[14px] font-semibold text-[#F1F5F9]">
                  {selectedItems.length} objetos selecionados
                </div>
                <p className="text-[11.5px] text-[#8E98A8] mt-0.5">
                  Use as setas para mover 1px ou Shift+setas para 1 célula.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onBatchUpdateSelected({ locked: !allLocked }, true)}
                  className={`py-2 px-3 rounded-lg border text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                    allLocked
                      ? 'border-[#E09F3E]/60 bg-[#1F1C16] text-[#FDE68A]'
                      : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                  }`}
                >
                  {allLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {allLocked ? 'Destravar' : 'Travar'}
                </button>
                <button
                  type="button"
                  onClick={onDuplicateSelected}
                  className="py-2 px-3 rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#384152] text-[12px] font-medium text-[#CBD5E1] flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Duplicar
                </button>
              </div>

              <button
                type="button"
                onClick={onDeleteSelected}
                className="w-full py-2 px-3 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-[12px] font-medium text-red-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir {selectedItems.length} selecionados
              </button>

              <div className="pt-3 border-t border-[#232834]">
                <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
                  <span>Opacidade do grupo</span>
                  <span className="font-mono tabular-nums">{Math.round(avgOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.02}
                  value={avgOpacity}
                  onChange={(e) =>
                    onBatchUpdateSelected({ opacity: Number(e.target.value) }, false)
                  }
                  className="w-full accent-[#E09F3E]"
                />
              </div>

              <div className="pt-3 border-t border-[#232834] space-y-1.5">
                <div className="text-[11.5px] font-semibold text-[#CBD5E1] mb-2">
                  Itens na seleção
                </div>
                {selectedItems.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => onSetSelection([it.id])}
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#232834] bg-[#181C24] hover:border-[#384152] flex items-center justify-between text-[12px] text-[#E2E8F0] transition-colors"
                  >
                    <span className="truncate">
                      {it.label.trim() ? `${it.name} · ${it.label}` : it.name}
                    </span>
                    {it.locked && <Lock className="w-3 h-3 text-[#E09F3E] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          ) : selectedItem ? (
            <div className="space-y-4">
              {/* Cabeçalho do item selecionado */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#F1F5F9] truncate">
                    {selectedItem.name}
                  </div>
                  <div className="text-[11px] text-[#8E98A8]">
                    {selectedItem.category === 'zonas'
                      ? 'Zona alinhada ao grid'
                      : selectedItem.category === 'mente'
                        ? 'Caixa de texto'
                        : 'Elemento decorativo'}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    title="Duplicar (Ctrl+D)"
                    className="p-1.5 rounded-md border border-[#232834] text-[#8E98A8] hover:text-[#F1F5F9] transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(selectedItem.id)}
                    title="Excluir (Delete)"
                    className="p-1.5 rounded-md border border-[#232834] text-[#8E98A8] hover:text-red-400 hover:border-red-500/40 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Botão explícito Travar / Destravar */}
              <button
                type="button"
                onClick={() =>
                  onUpdateItem(selectedItem.id, { locked: !selectedItem.locked }, true)
                }
                className={`w-full py-1.5 px-3 rounded-lg border text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  selectedItem.locked
                    ? 'border-[#E09F3E]/60 bg-[#1F1C16] text-[#FDE68A]'
                    : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                }`}
              >
                {selectedItem.locked ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    Objeto travado · Destravar
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    Travar posição e tamanho
                  </>
                )}
              </button>

              {/* Posição (X, Y) e Tamanho (L, A) em px */}
              <div className="pt-3 border-t border-[#232834] space-y-2.5">
                <div className="text-[11.5px] font-semibold text-[#CBD5E1]">
                  Posição e tamanho (px)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="block text-[10.5px] text-[#8E98A8] mb-1">X</span>
                    <input
                      type="number"
                      disabled={selectedItem.locked}
                      value={Math.round(selectedItem.x)}
                      onChange={(e) =>
                        onUpdateItem(
                          selectedItem.id,
                          { x: Number(e.target.value) || 0 },
                          true,
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E] disabled:opacity-45"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10.5px] text-[#8E98A8] mb-1">Y</span>
                    <input
                      type="number"
                      disabled={selectedItem.locked}
                      value={Math.round(selectedItem.y)}
                      onChange={(e) =>
                        onUpdateItem(
                          selectedItem.id,
                          { y: Number(e.target.value) || 0 },
                          true,
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E] disabled:opacity-45"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10.5px] text-[#8E98A8] mb-1">Largura</span>
                    <input
                      type="number"
                      min={16}
                      disabled={selectedItem.locked}
                      value={Math.round(selectedItem.width)}
                      onChange={(e) => {
                        const nextW = Math.max(16, Number(e.target.value) || 16);
                        if (selectedItem.image && selectedItem.lockAspectRatio !== false) {
                          const ratio =
                            selectedItem.aspectRatio ??
                            selectedItem.width / Math.max(1, selectedItem.height);
                          onUpdateItem(
                            selectedItem.id,
                            { width: nextW, height: Math.max(12, Math.round(nextW / ratio)) },
                            true,
                          );
                        } else {
                          onUpdateItem(selectedItem.id, { width: nextW }, true);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E] disabled:opacity-45"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10.5px] text-[#8E98A8] mb-1">Altura</span>
                    <input
                      type="number"
                      min={12}
                      disabled={selectedItem.locked}
                      value={Math.round(selectedItem.height)}
                      onChange={(e) => {
                        const nextH = Math.max(12, Number(e.target.value) || 12);
                        if (selectedItem.image && selectedItem.lockAspectRatio !== false) {
                          const ratio =
                            selectedItem.aspectRatio ??
                            selectedItem.width / Math.max(1, selectedItem.height);
                          onUpdateItem(
                            selectedItem.id,
                            { height: nextH, width: Math.max(16, Math.round(nextH * ratio)) },
                            true,
                          );
                        } else {
                          onUpdateItem(selectedItem.id, { height: nextH }, true);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E] disabled:opacity-45"
                    />
                  </label>
                </div>

                {/* Trava de proporção para imagens PNG */}
                {selectedItem.image && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateItem(
                        selectedItem.id,
                        {
                          lockAspectRatio: selectedItem.lockAspectRatio === false,
                          aspectRatio:
                            selectedItem.aspectRatio ??
                            selectedItem.width / Math.max(1, selectedItem.height),
                        },
                        true,
                      )
                    }
                    className={`w-full py-1.5 px-2.5 rounded-md border text-[11.5px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                      selectedItem.lockAspectRatio !== false
                        ? 'border-[#3A4860] bg-[#1A212E] text-[#E2E8F0]'
                        : 'border-[#232834] bg-[#181C24] text-[#8E98A8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {selectedItem.lockAspectRatio !== false ? (
                      <>
                        <Link2 className="w-3.5 h-3.5 text-[#E09F3E]" />
                        Proporção travada
                      </>
                    ) : (
                      <>
                        <Unlink2 className="w-3.5 h-3.5" />
                        Proporção livre (clique para travar)
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Dimensão em células (para Zonas) */}
              {selectedItem.category === 'zonas' && (
                <div className="pt-3 border-t border-[#232834] space-y-2.5">
                  <div className="text-[11.5px] font-semibold text-[#CBD5E1]">
                    Tamanho em células do grid
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10.5px] text-[#8E98A8] mb-1">Colunas</span>
                      <input
                        type="number"
                        min={1}
                        max={metrics.cols}
                        disabled={selectedItem.locked}
                        value={Math.max(1, Math.round(selectedItem.width / metrics.cellWidth))}
                        onChange={(e) => {
                          const cols = Math.max(
                            1,
                            Math.min(metrics.cols, Number(e.target.value) || 1),
                          );
                          const rows = Math.max(
                            1,
                            Math.round(selectedItem.height / metrics.cellHeight),
                          );
                          onResizeZoneCells(selectedItem.id, cols, rows);
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E] disabled:opacity-45"
                      />
                    </div>
                    <div>
                      <span className="block text-[10.5px] text-[#8E98A8] mb-1">Linhas</span>
                      <input
                        type="number"
                        min={1}
                        max={metrics.rows}
                        disabled={selectedItem.locked}
                        value={Math.max(1, Math.round(selectedItem.height / metrics.cellHeight))}
                        onChange={(e) => {
                          const cols = Math.max(
                            1,
                            Math.round(selectedItem.width / metrics.cellWidth),
                          );
                          const rows = Math.max(
                            1,
                            Math.min(metrics.rows, Number(e.target.value) || 1),
                          );
                          onResizeZoneCells(selectedItem.id, cols, rows);
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#0C0E12] border border-[#232834] text-[12px] font-mono tabular-nums text-[#F1F5F9] outline-none focus:border-[#E09F3E] disabled:opacity-45"
                      />
                    </div>
                  </div>
                  {!selectedItem.image && (
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[12px] text-[#8E98A8]">Divisórias internas</span>
                      <input
                        type="checkbox"
                        checked={selectedItem.showCellDividers}
                        onChange={(e) =>
                          onUpdateItem(
                            selectedItem.id,
                            { showCellDividers: e.target.checked },
                            true,
                          )
                        }
                        className="w-4 h-4 accent-[#E09F3E]"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* Rotação e Opacidade */}
              <div className="pt-3 border-t border-[#232834] space-y-3">
                <div>
                  <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
                    <span>Rotação</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={-180}
                        max={180}
                        disabled={selectedItem.locked}
                        value={selectedItem.rotation}
                        onChange={(e) =>
                          onUpdateItem(
                            selectedItem.id,
                            {
                              rotation: Math.max(
                                -180,
                                Math.min(180, Number(e.target.value) || 0),
                              ),
                            },
                            true,
                          )
                        }
                        className="w-14 px-1.5 py-0.5 rounded bg-[#0C0E12] border border-[#232834] text-[11px] font-mono tabular-nums text-[#F1F5F9] text-right outline-none focus:border-[#E09F3E] disabled:opacity-45"
                      />
                      <span className="text-[11px]">°</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    disabled={selectedItem.locked}
                    value={selectedItem.rotation}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { rotation: Number(e.target.value) }, false)
                    }
                    className="w-full accent-[#E09F3E] disabled:opacity-45"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
                    <span>Opacidade</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(selectedItem.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.02}
                    value={selectedItem.opacity}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { opacity: Number(e.target.value) }, false)
                    }
                    className="w-full accent-[#E09F3E]"
                  />
                </div>
              </div>

              {/* Controles especializados para widgets da categoria Mente */}
              {selectedItem.category === 'mente' && !selectedItem.image && (
                <MindInspector item={selectedItem} onUpdateItem={onUpdateItem} />
              )}

              {/* Rótulo / Título (zonas e itens Mente vindos de pacotes PNG) */}
              {(selectedItem.category === 'zonas' ||
                (selectedItem.category === 'mente' && Boolean(selectedItem.image))) && (
                <div className="pt-3 border-t border-[#232834] space-y-2.5">
                  <div>
                    <label className="block text-[11.5px] text-[#8E98A8] mb-1">
                      {selectedItem.category === 'zonas' ? 'Nome da zona' : 'Título curto'}
                    </label>
                    <input
                      type="text"
                      value={selectedItem.label}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { label: e.target.value }, false)
                      }
                      placeholder="Opcional"
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#0C0E12] border border-[#232834] text-[12.5px] text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
                    />
                  </div>
                </div>
              )}

              {/* Filtro de cor para imagens recoloríveis / Paleta para itens vetoriais */}
              {selectedItem.image ? (
                selectedItem.recolorable ? (
                  <div className="pt-3 border-t border-[#232834] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-[#CBD5E1]">
                        Filtro de cor
                      </span>
                      {selectedItem.recolorColor && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateItem(selectedItem.id, { recolorColor: null }, true)
                          }
                          className="text-[11px] text-[#8E98A8] hover:text-[#E09F3E] flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Original
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-6 gap-1.5">
                      {DECOR_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw.name}
                          type="button"
                          title={sw.name}
                          onClick={() =>
                            onUpdateItem(
                              selectedItem.id,
                              { recolorColor: sw.color },
                              true,
                            )
                          }
                          className={`h-7 rounded-md border transition-transform hover:scale-105 ${
                            selectedItem.recolorColor === sw.color
                              ? 'border-[#E09F3E] ring-1 ring-[#E09F3E]'
                              : 'border-white/15'
                          }`}
                          style={{ backgroundColor: sw.color }}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11.5px] text-[#8E98A8]">Cor personalizada</span>
                      <input
                        type="color"
                        value={selectedItem.recolorColor ?? selectedItem.color ?? '#E09F3E'}
                        onChange={(e) =>
                          onUpdateItem(selectedItem.id, { recolorColor: e.target.value }, true)
                        }
                        className="w-7 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
                      />
                    </div>

                    {selectedItem.recolorColor && (
                      <div>
                        <div className="flex items-center justify-between text-[11.5px] text-[#8E98A8] mb-1">
                          <span>Intensidade</span>
                          <span className="font-mono tabular-nums">
                            {Math.round((selectedItem.recolorIntensity ?? 0.82) * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={selectedItem.recolorIntensity ?? 0.82}
                          onChange={(e) =>
                            onUpdateItem(
                              selectedItem.id,
                              { recolorIntensity: Number(e.target.value) },
                              false,
                            )
                          }
                          className="w-full accent-[#E09F3E]"
                        />
                      </div>
                    )}
                  </div>
                ) : null
              ) : selectedItem.category !== 'mente' ? (
                <div className="pt-3 border-t border-[#232834] space-y-2.5">
                  <div className="text-[11.5px] font-semibold text-[#CBD5E1]">Cor</div>
                  {selectedItem.category === 'zonas' && (
                    <div className="grid grid-cols-6 gap-1.5">
                      {ZONE_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw.name}
                          type="button"
                          title={sw.name}
                          onClick={() =>
                            onUpdateItem(
                              selectedItem.id,
                              { color: sw.color, accentColor: sw.accent, textColor: sw.text },
                              true,
                            )
                          }
                          className={`h-7 rounded-md border transition-transform hover:scale-105 ${
                            selectedItem.color === sw.color
                              ? 'border-[#E09F3E] ring-1 ring-[#E09F3E]'
                              : 'border-white/15'
                          }`}
                          style={{ backgroundColor: sw.color }}
                        />
                      ))}
                    </div>
                  )}

                  {selectedItem.category === 'decoracao' && (
                    <div className="grid grid-cols-6 gap-1.5">
                      {DECOR_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw.name}
                          type="button"
                          title={sw.name}
                          onClick={() =>
                            onUpdateItem(
                              selectedItem.id,
                              { color: sw.color, accentColor: sw.accent },
                              true,
                            )
                          }
                          className={`h-7 rounded-md border transition-transform hover:scale-105 ${
                            selectedItem.color === sw.color
                              ? 'border-[#E09F3E] ring-1 ring-[#E09F3E]'
                              : 'border-white/15'
                          }`}
                          style={{ backgroundColor: sw.color }}
                        />
                      ))}
                    </div>
                  )}

                  {selectedItem.kind !== 'moldura' && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11.5px] text-[#8E98A8]">Cor principal</span>
                      <input
                        type="color"
                        value={selectedItem.color === 'transparent' ? '#161A22' : selectedItem.color}
                        onChange={(e) =>
                          onUpdateItem(selectedItem.id, { color: e.target.value }, true)
                        }
                        className="w-7 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] text-[#8E98A8]">Cor de destaque</span>
                    <input
                      type="color"
                      value={selectedItem.accentColor}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { accentColor: e.target.value }, true)
                      }
                      className="w-7 h-6 rounded border border-[#2B3242] bg-transparent cursor-pointer p-0"
                    />
                  </div>
                </div>
              ) : null}

              {/* Ordem das camadas */}
              <div className="pt-3 border-t border-[#232834]">
                <div className="text-[11.5px] font-semibold text-[#CBD5E1] mb-2">
                  Ordem das camadas
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onReorderLayer(selectedItem.id, 'front')}
                    title="Trazer para frente"
                    className="py-1.5 rounded-md border border-[#232834] bg-[#181C24] hover:border-[#384152] flex items-center justify-center text-[#CBD5E1]"
                  >
                    <ArrowUpToLine className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderLayer(selectedItem.id, 'forward')}
                    title="Subir uma camada"
                    className="py-1.5 rounded-md border border-[#232834] bg-[#181C24] hover:border-[#384152] flex items-center justify-center text-[#CBD5E1]"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderLayer(selectedItem.id, 'backward')}
                    title="Descer uma camada"
                    className="py-1.5 rounded-md border border-[#232834] bg-[#181C24] hover:border-[#384152] flex items-center justify-center text-[#CBD5E1]"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderLayer(selectedItem.id, 'back')}
                    title="Enviar para trás"
                    className="py-1.5 rounded-md border border-[#232834] bg-[#181C24] hover:border-[#384152] flex items-center justify-center text-[#CBD5E1]"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : null)}

        {tab === 'camadas' && (
          <div className="space-y-1.5">
            {layersDesc.length === 0 ? (
              <div className="py-12 text-center text-[12.5px] text-[#8E98A8]">
                Nenhum objeto na tela ainda. Arraste um item da barra esquerda.
              </div>
            ) : (
              layersDesc.map((layer) => {
                const isSelected = selectedIds.includes(layer.id);
                const displayLabel = layer.label.trim()
                  ? `${layer.name} · ${layer.label}`
                  : layer.name;
                return (
                  <div
                    key={layer.id}
                    onClick={(e) => {
                      if (e.shiftKey) {
                        onSetSelection(
                          isSelected
                            ? selectedIds.filter((id) => id !== layer.id)
                            : [...selectedIds, layer.id],
                        );
                      } else {
                        onSetSelection([layer.id]);
                      }
                    }}
                    className={`group flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#E09F3E] bg-[#1F1C16]'
                        : 'border-[#232834] bg-[#181C24] hover:border-[#384152]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                      style={{
                        backgroundColor:
                          layer.color === 'transparent' ? layer.accentColor : layer.color,
                      }}
                    />
                    <span
                      className={`flex-1 min-w-0 truncate text-[12px] ${
                        layer.visible ? 'text-[#E2E8F0]' : 'text-[#64748B] line-through'
                      }`}
                    >
                      {displayLabel}
                    </span>
                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onReorderLayer(layer.id, 'forward')}
                        title="Subir camada"
                        className="p-1 text-[#8E98A8] hover:text-[#F1F5F9]"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorderLayer(layer.id, 'backward')}
                        title="Descer camada"
                        className="p-1 text-[#8E98A8] hover:text-[#F1F5F9]"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateItem(layer.id, { locked: !layer.locked }, true)
                        }
                        title={layer.locked ? 'Destravar' : 'Travar'}
                        className={`p-1 ${
                          layer.locked
                            ? 'text-[#E09F3E]'
                            : 'text-[#8E98A8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {layer.locked ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Unlock className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateItem(layer.id, { visible: !layer.visible }, true)
                        }
                        title={layer.visible ? 'Ocultar' : 'Mostrar'}
                        className="p-1 text-[#8E98A8] hover:text-[#F1F5F9]"
                      >
                        {layer.visible ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(layer.id)}
                        title="Excluir"
                        className="p-1 text-[#8E98A8] hover:text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
