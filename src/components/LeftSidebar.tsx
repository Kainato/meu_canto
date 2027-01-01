import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Hourglass,
  ImagePlus,
  Images,
  ListChecks,
  Plus,
  Quote,
  Rows3,
  Search,
  ShieldCheck,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { MEUS_OBJETOS_PACK_ID } from '../utils/customObjectsStorage';
import { BACKGROUND_PRESETS, TEMPLATES } from '../data/catalog';
import { MIND_WIDGETS, type MindWidgetTemplate } from '../data/mindWidgets';
import {
  normalizePackCategory,
  type BackgroundConfig,
  type EditorMode,
  type MindKind,
  type ObjectCategory,
  type PackObject,
  type StylePack,
  type TemplatePreset,
} from '../types/wallpaper';

interface LeftSidebarProps {
  editorMode: EditorMode;
  packs: StylePack[];
  packsLoading: boolean;
  background: BackgroundConfig;
  onAddPackObject: (pack: StylePack, obj: PackObject) => void;
  onAddMindWidget: (template: MindWidgetTemplate) => void;
  onApplyBackground: (bg: BackgroundConfig) => void;
  onApplyTemplate: (template: TemplatePreset) => void;
  onOpenImportObject: () => void;
  onDeleteCustomObject: (objectId: string) => void;
  onOpenLegal: (tab: 'privacidade' | 'termos' | 'dados') => void;
}

const MIND_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  texto: Type,
  'frase-mes': Quote,
  metas: ListChecks,
  calendario: CalendarDays,
  contagem: Hourglass,
  moodboard: Images,
};

function renderMindIcon(kind: MindKind) {
  const Icon = MIND_ICONS[kind] ?? Type;
  return <Icon className="w-4 h-4 text-[#E09F3E]" />;
}

type CategoryFilter = 'todas' | ObjectCategory;

const CATEGORY_OPTIONS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'zonas', label: 'Zonas' },
  { id: 'mente', label: 'Mente' },
  { id: 'decoracao', label: 'Decoração' },
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  editorMode,
  packs,
  packsLoading,
  background,
  onAddPackObject,
  onAddMindWidget,
  onApplyBackground,
  onApplyTemplate,
  onOpenImportObject,
  onDeleteCustomObject,
  onOpenLegal,
}) => {
  const isLockScreen = editorMode === 'lockscreen';
  const [selectedPackId, setSelectedPackId] = useState<string>('todos');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeCategory: CategoryFilter =
    isLockScreen && selectedCategory === 'zonas' ? 'todas' : selectedCategory;

  const visibleCategories = isLockScreen
    ? CATEGORY_OPTIONS.filter((c) => c.id !== 'zonas')
    : CATEGORY_OPTIONS;

  const activePack = useMemo(
    () => (selectedPackId === 'todos' ? null : packs.find((p) => p.id === selectedPackId) ?? null),
    [packs, selectedPackId],
  );

  useEffect(() => {
    if (selectedPackId !== 'todos' && !packs.some((p) => p.id === selectedPackId)) {
      setSelectedPackId('todos');
    }
  }, [packs, selectedPackId]);

  const filteredObjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list: Array<{ pack: StylePack; obj: PackObject; category: ObjectCategory }> = [];

    for (const pack of packs) {
      if (selectedPackId !== 'todos' && pack.id !== selectedPackId) continue;
      for (const obj of pack.objects) {
        const cat = normalizePackCategory(obj.category);
        if (isLockScreen && cat === 'zonas') continue;
        if (activeCategory !== 'todas' && cat !== activeCategory) continue;
        if (
          query &&
          !obj.name.toLowerCase().includes(query) &&
          !pack.name.toLowerCase().includes(query)
        ) {
          continue;
        }
        list.push({ pack, obj, category: cat });
      }
    }
    return list;
  }, [packs, selectedPackId, activeCategory, searchQuery, isLockScreen]);

  const handleDragStart = (e: React.DragEvent, pack: StylePack, obj: PackObject) => {
    e.dataTransfer.setData(
      'application/x-meucanto-pack-item',
      JSON.stringify({ packId: pack.id, objectId: obj.id }),
    );
    e.dataTransfer.effectAllowed = 'copy';
    (window as unknown as { __meucantoPackDrag?: { packId: string; objectId: string } }).__meucantoPackDrag = {
      packId: pack.id,
      objectId: obj.id,
    };
  };

  const filteredMindWidgets = useMemo(() => {
    if (activeCategory !== 'todas' && activeCategory !== 'mente') return [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return MIND_WIDGETS;
    return MIND_WIDGETS.filter(
      (mw) =>
        mw.name.toLowerCase().includes(query) ||
        mw.description.toLowerCase().includes(query) ||
        'mente'.includes(query),
    );
  }, [activeCategory, searchQuery]);

  const handleMindDragStart = (e: React.DragEvent, tpl: MindWidgetTemplate) => {
    e.dataTransfer.setData('application/x-meucanto-mind-widget', tpl.id);
    e.dataTransfer.effectAllowed = 'copy';
    (window as unknown as { __meucantoMindDrag?: string }).__meucantoMindDrag = tpl.id;
  };

  const handleDragEnd = () => {
    delete (window as unknown as { __meucantoPackDrag?: { packId: string; objectId: string } })
      .__meucantoPackDrag;
    delete (window as unknown as { __meucantoMindDrag?: string }).__meucantoMindDrag;
  };

  return (
    <aside className="w-[288px] shrink-0 h-full bg-[#13161C] border-r border-[#232834] flex flex-col overflow-hidden">
      {/* Cabeçalho e filtros */}
      <div className="px-4 pt-4 pb-3 border-b border-[#232834] space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="text-[13px] font-semibold text-[#F1F5F9]">Pacotes de estilo</div>
          <span className="text-[11px] font-mono tabular-nums text-[#8E98A8]">
            {filteredObjects.length + filteredMindWidgets.length}{' '}
            {filteredObjects.length + filteredMindWidgets.length === 1 ? 'item' : 'itens'}
          </span>
        </div>

        {/* Botão para enviar imagem própria para Meus objetos */}
        <button
          type="button"
          onClick={onOpenImportObject}
          className="w-full py-1.5 px-3 rounded-lg border border-[#E09F3E]/45 bg-[#1B1812] hover:border-[#E09F3E] hover:bg-[#231F16] text-[12px] font-medium text-[#FDE68A] flex items-center justify-center gap-1.5 transition-colors"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#E09F3E]" />
          Adicionar em Meus objetos
        </button>

        {/* Busca por nome */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar objeto..."
            className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[#0C0E12] border border-[#232834] text-[12px] text-[#F1F5F9] placeholder:text-[#64748B] outline-none focus:border-[#E09F3E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#CBD5E1]"
              aria-label="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filtro por pacote (com mini capa) */}
        <div className="space-y-1.5">
          <label className="block text-[11px] text-[#8E98A8]">Pacote</label>
          <select
            value={selectedPackId}
            onChange={(e) => setSelectedPackId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0E12] border border-[#232834] text-[12px] text-[#F1F5F9] outline-none focus:border-[#E09F3E]"
          >
            <option value="todos">Todos os pacotes ({packs.length})</option>
            {packs.map((pack) => (
              <option key={pack.id} value={pack.id}>
                {pack.name} ({pack.objects.length})
              </option>
            ))}
          </select>

          {/* Capa visual do pacote selecionado */}
          {activePack && activePack.cover && (
            <div className="rounded-lg overflow-hidden border border-[#232834] bg-[#0C0E12] relative">
              <img
                src={activePack.cover}
                alt={`Capa do pacote ${activePack.name}`}
                className="w-full h-20 object-cover block"
              />
              <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-black/85 to-transparent text-[11.5px] font-medium text-white truncate">
                {activePack.name}
              </div>
            </div>
          )}
        </div>

        {/* Filtro por categoria */}
        <div
          className={`grid gap-1 p-1 rounded-lg bg-[#0C0E12] border border-[#232834] ${
            isLockScreen ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {visibleCategories.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`py-1 px-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-[#222834] text-[#F1F5F9]'
                    : 'text-[#8E98A8] hover:text-[#CBD5E1]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grade de widgets Mente e objetos PNG do(s) pacote(s) */}
      <div className="flex-1 overflow-y-auto custom-scroll px-4 py-3 space-y-4">
        {filteredMindWidgets.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8E98A8]">
                Mente · Widgets
              </span>
              <span className="text-[10.5px] font-mono tabular-nums text-[#64748B]">
                {filteredMindWidgets.length}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {filteredMindWidgets.map((mw) => (
                <button
                  key={mw.id}
                  type="button"
                  draggable
                  onDragStart={(e) => handleMindDragStart(e, mw)}
                  onDragEnd={handleDragEnd}
                  onClick={() => onAddMindWidget(mw)}
                  className="group w-full text-left rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#E09F3E]/60 hover:bg-[#1E232D] px-2.5 py-2 flex items-center gap-2.5 transition-all active:scale-[0.99]"
                  title="Arraste para o canvas ou clique para adicionar"
                >
                  <div className="w-8 h-8 rounded-md bg-[#0C0E12] border border-[#232834] flex items-center justify-center shrink-0">
                    {renderMindIcon(mw.kind)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-medium text-[#F1F5F9] truncate">{mw.name}</div>
                    <div className="text-[10.5px] text-[#8E98A8] truncate">{mw.description}</div>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-[#8E98A8] group-hover:text-[#E09F3E] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {packsLoading ? (
          <div className="py-10 text-center text-[12px] text-[#8E98A8]">
            Carregando pacotes...
          </div>
        ) : filteredObjects.length === 0 && filteredMindWidgets.length === 0 ? (
          <div className="py-10 text-center px-2">
            <p className="text-[12.5px] font-medium text-[#CBD5E1]">Nenhum objeto encontrado</p>
            <p className="mt-1 text-[11.5px] text-[#8E98A8]">
              Tente outro nome, pacote ou categoria.
            </p>
          </div>
        ) : filteredObjects.length > 0 ? (
          <div className="space-y-2">
            {filteredMindWidgets.length > 0 && (
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8E98A8]">
                Pacotes PNG
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              {filteredObjects.map(({ pack, obj, category }) => {
                const isCustom = pack.id === MEUS_OBJETOS_PACK_ID;
                const isConfirming = confirmDeleteId === obj.id;
                return (
                  <div
                    key={`${pack.id}-${obj.id}`}
                    className="relative group"
                    onMouseLeave={() => {
                      if (isConfirming) setConfirmDeleteId(null);
                    }}
                  >
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, pack, obj)}
                      onDragEnd={handleDragEnd}
                      onClick={() => onAddPackObject(pack, obj)}
                      className="w-full text-left rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#E09F3E]/60 hover:bg-[#1E232D] p-2 flex flex-col gap-2 transition-all active:scale-[0.98]"
                      title={obj.description ?? 'Arraste para o canvas ou clique para adicionar'}
                    >
                      {/* Fundo xadrez sutil para destacar transparência do PNG */}
                      <div
                        className="w-full h-20 rounded-[6px] border border-white/5 flex items-center justify-center p-1.5 overflow-hidden"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, #12151C 25%, transparent 25%), linear-gradient(-45deg, #12151C 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #12151C 75%), linear-gradient(-45deg, transparent 75%, #12151C 75%)',
                          backgroundSize: '12px 12px',
                          backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                          backgroundColor: '#161A22',
                        }}
                      >
                        <img
                          src={obj.image}
                          alt={obj.name}
                          draggable={false}
                          className="max-w-full max-h-full object-contain pointer-events-none"
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="text-[12px] font-medium text-[#F1F5F9] flex items-center justify-between gap-1">
                          <span className="truncate">{obj.name}</span>
                          <Plus className="w-3.5 h-3.5 text-[#8E98A8] group-hover:text-[#E09F3E] shrink-0" />
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-[#8E98A8] truncate tabular-nums">
                          {category === 'zonas'
                            ? `${obj.defaultCols ?? 3}×${obj.defaultRows ?? 2} células`
                            : category === 'mente'
                              ? 'Mente'
                              : 'Decoração'}
                          {obj.recolorable ? ' · Cor' : ''}
                          {isCustom ? ' · Meu' : ''}
                        </div>
                      </div>
                    </button>

                    {isCustom && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isConfirming) {
                            onDeleteCustomObject(obj.id);
                            setConfirmDeleteId(null);
                          } else {
                            setConfirmDeleteId(obj.id);
                          }
                        }}
                        title={
                          isConfirming
                            ? 'Clique novamente para remover'
                            : 'Remover de Meus objetos'
                        }
                        aria-label={`Remover ${obj.name}`}
                        className={`absolute top-3 right-3 rounded-md border flex items-center gap-1 transition-all ${
                          isConfirming
                            ? 'px-1.5 py-0.5 bg-red-600 border-red-400 text-white text-[10px] font-medium opacity-100'
                            : 'p-1 bg-[#0C0E12]/85 border-[#2A3140] text-[#94A3B8] hover:text-red-300 hover:border-red-500/50 opacity-0 group-hover:opacity-100 focus:opacity-100'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                        {isConfirming && <span>Remover?</span>}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Fundos prontos e modelos iniciais (recolhível para manter foco nos pacotes) */}
        <div className="pt-3 border-t border-[#232834]">
          <button
            type="button"
            onClick={() => setShowExtras((v) => !v)}
            className="w-full flex items-center justify-between text-[12px] font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] py-1"
          >
            <span className="flex items-center gap-1.5">
              <Rows3 className="w-3.5 h-3.5 text-[#8E98A8]" />
              Fundos e modelos
            </span>
            {showExtras ? (
              <ChevronDown className="w-3.5 h-3.5 text-[#8E98A8]" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[#8E98A8]" />
            )}
          </button>

          {showExtras && (
            <div className="mt-2.5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {BACKGROUND_PRESETS.map((preset) => {
                  const isActive =
                    background.mode === preset.config.mode &&
                    background.solidColor === preset.config.solidColor &&
                    background.gradientFrom === preset.config.gradientFrom &&
                    background.gradientTo === preset.config.gradientTo;
                  const previewBg =
                    preset.config.mode === 'gradiente'
                      ? `linear-gradient(${preset.config.gradientAngle}deg, ${preset.config.gradientFrom}, ${preset.config.gradientTo})`
                      : preset.config.solidColor;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyBackground(preset.config)}
                      className={`rounded-lg border p-1.5 text-left transition-colors ${
                        isActive
                          ? 'border-[#E09F3E] bg-[#1D222D]'
                          : 'border-[#232834] bg-[#181C24] hover:border-[#394152]'
                      }`}
                    >
                      <div
                        className="h-8 rounded-[5px] border border-white/10"
                        style={{ background: previewBg }}
                      />
                      <div className="mt-1 px-0.5 text-[10.5px] font-medium text-[#CBD5E1] truncate">
                        {preset.name}
                      </div>
                    </button>
                  );
                })}
              </div>

              {!isLockScreen && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#8E98A8] flex items-center gap-1.5">
                    <Archive className="w-3 h-3" />
                    Modelos iniciais
                  </div>
                  {TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onApplyTemplate(tpl)}
                      className="w-full px-3 py-2 rounded-lg border border-[#232834] bg-[#161921] hover:border-[#394152] hover:bg-[#1C202A] text-left transition-colors"
                    >
                      <div className="text-[12px] font-medium text-[#E2E8F0]">{tpl.name}</div>
                      <div className="text-[11px] text-[#8E98A8]">{tpl.subtitle}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Rodapé legal discreto (LGPD / Termos / Meus dados) */}
      <div className="shrink-0 px-4 py-2.5 border-t border-[#232834] bg-[#0F1218] flex items-center justify-between gap-2 text-[11px] text-[#8E98A8]">
        <button
          type="button"
          onClick={() => onOpenLegal('privacidade')}
          className="inline-flex items-center gap-1.5 hover:text-[#F1F5F9] transition-colors truncate"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#E09F3E] shrink-0" />
          <span className="truncate">Privacidade e Termos</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenLegal('dados')}
          className="hover:text-[#E09F3E] transition-colors whitespace-nowrap shrink-0"
        >
          Meus dados
        </button>
      </div>
    </aside>
  );
};
