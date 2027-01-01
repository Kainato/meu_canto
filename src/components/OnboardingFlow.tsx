import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  LayoutGrid,
  Monitor,
  Palette,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import {
  calculateGridMetrics,
  ICON_SIZE_CONFIG,
  RESOLUTIONS,
  SCALE_OPTIONS,
  type IconSizeId,
  type ResolutionId,
  type ScaleOption,
} from '../config/gridConfig';
import type { StylePack } from '../types/wallpaper';
import {
  ICON_AREA_OPTIONS,
  type WallpaperTemplateDef,
} from '../utils/templatesLoader';

export type OnboardingStage = 'welcome' | 'templates' | 'wizard';

interface OnboardingFlowProps {
  initialStage?: OnboardingStage;
  canClose: boolean;
  templates: WallpaperTemplateDef[];
  templatesLoading: boolean;
  packs: StylePack[];
  onClose: () => void;
  onStartFromTemplate: (tpl: WallpaperTemplateDef) => void;
  onCompleteWizard: (params: {
    resolution: ResolutionId;
    scale: ScaleOption;
    iconSize: IconSizeId;
    template: WallpaperTemplateDef;
    selectedAreaIds: string[];
  }) => void;
}

/** Prévia visual proporcional de um template (fundo + zonas no grid + widget Mente) */
const TemplateMiniPreview: React.FC<{ tpl: WallpaperTemplateDef }> = ({ tpl }) => {
  const bg =
    tpl.background.mode === 'gradiente'
      ? `linear-gradient(${tpl.background.gradientAngle}deg, ${tpl.background.gradientFrom}, ${tpl.background.gradientTo})`
      : tpl.background.solidColor;

  return (
    <div
      className="relative w-full aspect-video overflow-hidden rounded-lg border border-white/10"
      style={{ background: bg }}
    >
      {/* Grade sutil */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
          backgroundSize: '10% 14%',
        }}
      />

      {/* Decoração (orbe/arco sutil) */}
      {tpl.decor.slice(0, 2).map((d, idx) => (
        <div
          key={idx}
          className="absolute pointer-events-none rounded-full"
          style={{
            left: `${d.xPct * 100}%`,
            top: `${d.yPct * 100}%`,
            width: `${d.wPct * 100}%`,
            height: `${Math.min(48, d.wPct * 135)}%`,
            backgroundColor: d.recolorColor ?? tpl.accentColor,
            opacity: Math.max(0.18, Math.min(0.48, d.opacity ?? 0.3)),
          }}
        />
      ))}

      {/* Zonas de ícones */}
      {tpl.zones.map((z, idx) => {
        const left = (z.col / 15) * 100;
        const top = (z.row / 9) * 100;
        const width = (z.colSpan / 15) * 100;
        const height = (z.rowSpan / 9) * 100;
        return (
          <div
            key={idx}
            className="absolute rounded-[3px] border px-1 py-0.5 flex items-start overflow-hidden"
            style={{
              left: `${Math.min(82, left)}%`,
              top: `${Math.min(76, top)}%`,
              width: `${Math.min(42, width)}%`,
              height: `${Math.min(42, height)}%`,
              backgroundColor: z.recolorColor ? `${z.recolorColor}bb` : 'rgba(130, 98, 66, 0.52)',
              borderColor: `${tpl.accentColor}88`,
            }}
          >
            <span className="text-[7px] font-medium text-white/85 truncate leading-none">
              {z.label}
            </span>
          </div>
        );
      })}

      {/* Widget Mente */}
      {tpl.mind && (
        <div
          className="absolute rounded-[3px] border px-1 py-0.5 flex flex-col justify-center overflow-hidden"
          style={{
            left: `${tpl.mind.xPct * 100}%`,
            top: `${tpl.mind.yPct * 100}%`,
            width: `${tpl.mind.wPct * 100}%`,
            height: `${tpl.mind.hPct * 100}%`,
            backgroundColor:
              (tpl.mind.bgOpacity ?? 0.85) > 0.1
                ? `${tpl.mind.bgColor ?? '#11161C'}cc`
                : 'transparent',
            borderColor:
              (tpl.mind.borderWidth ?? 1) > 0 ? `${tpl.accentColor}77` : 'transparent',
          }}
        >
          <span
            className="text-[6.5px] font-semibold truncate leading-tight"
            style={{ color: tpl.accentColor }}
          >
            {tpl.mind.label || 'Texto'}
          </span>
          <span className="w-2/3 h-[2px] rounded-full bg-white/40 mt-1" />
          <span className="w-1/2 h-[2px] rounded-full bg-white/25 mt-0.5" />
        </div>
      )}

      {/* Barra de tarefas simulada */}
      <div className="absolute inset-x-0 bottom-0 h-[8%] bg-black/55 border-t border-white/10 flex items-center justify-center gap-1">
        <span className="w-1.5 h-1 rounded-[1px] bg-white/50" />
        <span className="w-1.5 h-1 rounded-[1px] bg-white/35" />
        <span className="w-1.5 h-1 rounded-[1px] bg-white/35" />
      </div>
    </div>
  );
};

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialStage = 'welcome',
  canClose,
  templates,
  templatesLoading,
  packs,
  onClose,
  onStartFromTemplate,
  onCompleteWizard,
}) => {
  const [stage, setStage] = useState<OnboardingStage>(initialStage);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [showWindowsHelp, setShowWindowsHelp] = useState(false);

  // Respostas do assistente
  const [resolution, setResolution] = useState<ResolutionId>('1920x1080');
  const [scale, setScale] = useState<ScaleOption>(100);
  const [iconSize, setIconSize] = useState<IconSizeId>('medio');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([
    'trabalho',
    'estudos',
    'pessoal',
  ]);

  const effectiveTemplate = useMemo(() => {
    if (selectedTemplateId) {
      const found = templates.find((t) => t.id === selectedTemplateId);
      if (found) return found;
    }
    return templates[0] ?? null;
  }, [templates, selectedTemplateId]);

  const metrics = useMemo(
    () => calculateGridMetrics(resolution, scale, iconSize),
    [resolution, scale, iconSize],
  );

  const getPackName = (packId: string) =>
    packs.find((p) => p.id === packId)?.name ?? 'Estúdio Exemplo';

  const toggleArea = (areaId: string) => {
    setSelectedAreaIds((prev) => {
      if (prev.includes(areaId)) {
        if (prev.length === 1) return prev; // mantém ao menos 1 área
        return prev.filter((id) => id !== areaId);
      }
      return [...prev, areaId];
    });
  };

  const openWizard = (presetTemplateId?: string) => {
    if (presetTemplateId) setSelectedTemplateId(presetTemplateId);
    setWizardStep(1);
    setStage('wizard');
  };

  const handleFinishWizard = () => {
    if (!effectiveTemplate) return;
    onCompleteWizard({
      resolution,
      scale,
      iconSize,
      template: effectiveTemplate,
      selectedAreaIds,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0C0E12] text-[#F1F5F9] flex flex-col overflow-hidden">
      {/* Textura arquitetônica sutil no fundo */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 0%, rgba(224,159,62,0.09) 0%, transparent 55%), linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 48px 48px, 48px 48px',
        }}
      />

      {/* Topo limpo */}
      <header className="relative z-10 h-16 px-6 flex items-center justify-between border-b border-[#1D222D]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#E09F3E]/15 border border-[#E09F3E]/45 flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#E09F3E]" />
          </div>
          <span className="text-[16px] font-bold tracking-tight text-[#F1F5F9]">Meu Canto</span>
        </div>

        {canClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#232834] bg-[#13161C] hover:border-[#3A4354] text-[12px] font-medium text-[#CBD5E1] hover:text-[#F1F5F9] flex items-center gap-1.5 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Voltar ao editor
          </button>
        )}
      </header>

      {/* Corpo central rolável */}
      <main className="relative z-10 flex-1 overflow-y-auto custom-scroll flex flex-col">
        {/* === 1. TELA INICIAL === */}
        {stage === 'welcome' && (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 max-w-5xl w-full mx-auto">
            <div className="text-center max-w-2xl">
              <h1 className="text-[36px] sm:text-[44px] font-bold tracking-tight text-[#F1F5F9] leading-[1.12]">
                Organize sua área de trabalho com calma e estilo
              </h1>
              <p className="mt-4 text-[15px] text-[#9AA4B4] leading-relaxed">
                Crie papéis de parede feitos sob medida para o grid de ícones do seu Windows, com
                zonas alinhadas, frases, metas e tela de bloqueio combinando.
              </p>
            </div>

            {/* Duas escolhas principais */}
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
              <button
                type="button"
                onClick={() => openWizard()}
                className="group text-left p-6 rounded-2xl border border-[#E09F3E]/50 bg-[#15181F] hover:bg-[#1B1E24] hover:border-[#E09F3E] transition-all flex flex-col gap-4 shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
              >
                <div className="w-11 h-11 rounded-xl bg-[#E09F3E]/15 border border-[#E09F3E]/40 flex items-center justify-center text-[#E09F3E]">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[18px] font-semibold text-[#F1F5F9] flex items-center justify-between gap-2">
                    Começar do zero
                    <ArrowRight className="w-4 h-4 text-[#E09F3E] group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="mt-1.5 text-[13px] text-[#9AA4B4] leading-relaxed">
                    Responda 3 perguntas rápidas sobre seu monitor, estilo e áreas de ícones para
                    montar a base ideal.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStage('templates')}
                className="group text-left p-6 rounded-2xl border border-[#232834] bg-[#13161C] hover:bg-[#181C24] hover:border-[#3A4354] transition-all flex flex-col gap-4 shadow-[0_18px_50px_rgba(0,0,0,0.35)]"
              >
                <div className="w-11 h-11 rounded-xl bg-[#1D2330] border border-[#2F384A] flex items-center justify-center text-[#CBD5E1]">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[18px] font-semibold text-[#F1F5F9] flex items-center justify-between gap-2">
                    Escolher um template
                    <ArrowRight className="w-4 h-4 text-[#8E98A8] group-hover:text-[#F1F5F9] group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="mt-1.5 text-[13px] text-[#9AA4B4] leading-relaxed">
                    Comece com um dos {templates.length || 6} cenários prontos com zonas já
                    posicionadas e paleta harmonizada.
                  </p>
                </div>
              </button>
            </div>

            {/* Faixa sutil com prévias dos estilos */}
            {templates.length > 0 && (
              <div className="mt-12 w-full max-w-4xl">
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 opacity-80">
                  {templates.slice(0, 6).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => openWizard(tpl.id)}
                      className="group text-left space-y-1.5 transition-opacity hover:opacity-100"
                    >
                      <TemplateMiniPreview tpl={tpl} />
                      <div className="text-[11px] font-medium text-[#8E98A8] group-hover:text-[#F1F5F9] text-center truncate">
                        {tpl.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* === 2. GALERIA DE TEMPLATES === */}
        {stage === 'templates' && (
          <div className="w-full max-w-6xl mx-auto px-6 py-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setStage('welcome')}
                  className="text-[12px] text-[#8E98A8] hover:text-[#F1F5F9] flex items-center gap-1.5 mb-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Voltar
                </button>
                <h2 className="text-[26px] font-bold tracking-tight text-[#F1F5F9]">
                  Escolha um template pronto
                </h2>
                <p className="text-[13.5px] text-[#9AA4B4]">
                  Todos já vêm com pacote de estilo aplicado, zonas alinhadas ao grid e widget Mente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openWizard()}
                className="px-4 py-2 rounded-lg border border-[#2B3242] bg-[#13161C] hover:border-[#E09F3E]/60 text-[12.5px] font-medium text-[#E2E8F0] transition-colors"
              >
                Usar assistente de 3 passos
              </button>
            </div>

            {templatesLoading ? (
              <div className="py-20 text-center text-[13px] text-[#8E98A8]">
                Carregando templates...
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pb-8">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-xl border border-[#232834] bg-[#13161C] hover:border-[#E09F3E]/65 transition-all p-3.5 flex flex-col gap-3"
                  >
                    <TemplateMiniPreview tpl={tpl} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-semibold text-[#F1F5F9] truncate">
                          {tpl.name}
                        </h3>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                          style={{ backgroundColor: tpl.accentColor }}
                        />
                      </div>
                      <p className="mt-1 text-[12px] text-[#9AA4B4] leading-snug">{tpl.subtitle}</p>
                      <div className="mt-2 text-[11px] text-[#64748B] tabular-nums">
                        Pacote: {getPackName(tpl.packId)} · {tpl.zones.length} zonas
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openWizard(tpl.id)}
                        className="py-2 px-2.5 rounded-lg border border-[#2B3242] bg-[#181C24] hover:border-[#3E485C] text-[12px] font-medium text-[#CBD5E1] transition-colors"
                      >
                        Personalizar
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartFromTemplate(tpl)}
                        className="py-2 px-2.5 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] text-[#0C0E12] text-[12px] font-semibold transition-colors"
                      >
                        Usar agora
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === 3. ASSISTENTE DE 3 PASSOS === */}
        {stage === 'wizard' && (
          <div className="w-full max-w-4xl mx-auto px-6 py-8 flex-1 flex flex-col">
            {/* Barra de passos */}
            <div className="flex items-center justify-between gap-4 mb-6">
              <button
                type="button"
                onClick={() => {
                  if (wizardStep === 1) setStage('welcome');
                  else setWizardStep((s) => (s === 3 ? 2 : 1));
                }}
                className="text-[12.5px] text-[#8E98A8] hover:text-[#F1F5F9] flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {wizardStep === 1 ? 'Início' : 'Passo anterior'}
              </button>

              <div className="flex items-center gap-2 text-[12px]">
                {[
                  { n: 1 as const, label: 'Monitor', icon: Monitor },
                  { n: 2 as const, label: 'Estilo', icon: Palette },
                  { n: 3 as const, label: 'Áreas', icon: LayoutGrid },
                ].map(({ n, label, icon: Icon }, idx) => {
                  const active = wizardStep === n;
                  const done = wizardStep > n;
                  return (
                    <React.Fragment key={n}>
                      {idx > 0 && (
                        <span
                          className={`w-6 h-px ${done || active ? 'bg-[#E09F3E]/60' : 'bg-[#232834]'}`}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setWizardStep(n)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                          active
                            ? 'text-[#FDE68A] bg-[#1F1C16] border border-[#E09F3E]/55'
                            : done
                              ? 'text-[#CBD5E1] hover:text-[#F1F5F9]'
                              : 'text-[#64748B]'
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5 text-[#E09F3E]" /> : <Icon className="w-3.5 h-3.5" />}
                        <span className="font-medium">{n}. {label}</span>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Cartão do passo ativo */}
            <div className="flex-1 rounded-2xl border border-[#232834] bg-[#13161C] p-6 sm:p-8 flex flex-col">
              {/* PASSO 1: Resolução, escala e ícones */}
              {wizardStep === 1 && (
                <div className="space-y-6 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[24px] font-bold tracking-tight text-[#F1F5F9]">
                        Como está configurado seu Windows?
                      </h2>
                      <p className="mt-1 text-[13.5px] text-[#9AA4B4]">
                        Usamos essas medidas para encaixar cada zona exatamente onde seus ícones ficam.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowWindowsHelp((v) => !v)}
                      className="px-3 py-1.5 rounded-lg border border-[#2B3242] bg-[#181C24] hover:border-[#E09F3E]/60 text-[12px] font-medium text-[#FDE68A] flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Como descobrir isso?
                    </button>
                  </div>

                  {/* Guia inline de como descobrir no Windows */}
                  {showWindowsHelp && (
                    <div className="rounded-xl border border-[#E09F3E]/40 bg-[#1B1813] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
                      <div>
                        <div className="font-semibold text-[#FDE68A] mb-1">
                          Resolução e escala
                        </div>
                        <p className="text-[#CBD5E1] leading-relaxed">
                          Pressione <span className="font-mono text-white">Win + I</span> para abrir
                          as Configurações → <strong>Sistema</strong> → <strong>Tela</strong>. Veja os
                          campos <em>Resolução de tela</em> e <em>Escala</em>.
                        </p>
                      </div>
                      <div>
                        <div className="font-semibold text-[#FDE68A] mb-1">
                          Tamanho dos ícones
                        </div>
                        <p className="text-[#CBD5E1] leading-relaxed">
                          Clique com o botão direito em um espaço vazio da área de trabalho →{' '}
                          <strong>Exibir</strong>. O item marcado indica se está em <em>Pequenos</em>,{' '}
                          <em>Médios</em> ou <em>Grandes</em>.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-5">
                    <div>
                      <label className="block text-[12.5px] font-semibold text-[#CBD5E1] mb-2">
                        Resolução da tela
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {RESOLUTIONS.map((res) => {
                          const active = resolution === res.id;
                          return (
                            <button
                              key={res.id}
                              type="button"
                              onClick={() => setResolution(res.id)}
                              className={`p-3 rounded-xl border text-left transition-colors ${
                                active
                                  ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                                  : 'border-[#232834] bg-[#0C0E12] text-[#CBD5E1] hover:border-[#3A4354]'
                              }`}
                            >
                              <div className="font-mono tabular-nums text-[13.5px] font-semibold">
                                {res.label}
                              </div>
                              <div className="text-[11px] text-[#8E98A8] mt-0.5">
                                {res.aspectLabel}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-[12.5px] font-semibold text-[#CBD5E1] mb-2">
                          Escala do Windows
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {SCALE_OPTIONS.map((sc) => {
                            const active = scale === sc;
                            return (
                              <button
                                key={sc}
                                type="button"
                                onClick={() => setScale(sc)}
                                className={`py-2.5 rounded-xl border font-mono tabular-nums text-[13.5px] font-semibold transition-colors ${
                                  active
                                    ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                                    : 'border-[#232834] bg-[#0C0E12] text-[#CBD5E1] hover:border-[#3A4354]'
                                }`}
                              >
                                {sc}%
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12.5px] font-semibold text-[#CBD5E1] mb-2">
                          Tamanho dos ícones
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['pequeno', 'medio', 'grande'] as IconSizeId[]).map((sz) => {
                            const active = iconSize === sz;
                            return (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => setIconSize(sz)}
                                className={`py-2.5 rounded-xl border text-[13px] font-medium transition-colors ${
                                  active
                                    ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                                    : 'border-[#232834] bg-[#0C0E12] text-[#CBD5E1] hover:border-[#3A4354]'
                                }`}
                              >
                                {ICON_SIZE_CONFIG[sz].label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="text-[12px] text-[#8E98A8] bg-[#0C0E12] border border-[#232834] rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                      <span>Grade calculada para o seu monitor</span>
                      <span className="font-mono text-[#E2E8F0]">
                        {metrics.cols} × {metrics.rows} células ({metrics.cellWidth} ×{' '}
                        {metrics.cellHeight} px)
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* PASSO 2: Estilo preferido */}
              {wizardStep === 2 && (
                <div className="space-y-5 flex-1">
                  <div>
                    <h2 className="text-[24px] font-bold tracking-tight text-[#F1F5F9]">
                      Qual estilo combina mais com você?
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[#9AA4B4]">
                      Você poderá trocar cores, fontes e objetos a qualquer momento no editor.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {templates.map((tpl) => {
                      const active = effectiveTemplate?.id === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setSelectedTemplateId(tpl.id)}
                          className={`text-left rounded-xl border p-3 transition-all flex flex-col gap-2.5 ${
                            active
                              ? 'border-[#E09F3E] bg-[#1B1813] ring-1 ring-[#E09F3E]/60'
                              : 'border-[#232834] bg-[#0C0E12] hover:border-[#3A4354]'
                          }`}
                        >
                          <TemplateMiniPreview tpl={tpl} />
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold text-[#F1F5F9] truncate">
                                {tpl.name}
                              </div>
                              <div className="text-[11px] text-[#8E98A8] truncate mt-0.5">
                                {tpl.subtitle}
                              </div>
                            </div>
                            {active && (
                              <div className="w-5 h-5 rounded-full bg-[#E09F3E] text-[#0C0E12] flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PASSO 3: Áreas de ícones */}
              {wizardStep === 3 && (
                <div className="space-y-5 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[24px] font-bold tracking-tight text-[#F1F5F9]">
                        Quais áreas de ícones você quer criar?
                      </h2>
                      <p className="mt-1 text-[13.5px] text-[#9AA4B4]">
                        Escolha de 1 a 6 áreas. Já vamos posicioná-las encaixadas no seu grid.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11.5px]">
                      <button
                        type="button"
                        onClick={() => setSelectedAreaIds(['trabalho', 'pessoal'])}
                        className="px-2.5 py-1 rounded-md border border-[#232834] bg-[#0C0E12] hover:border-[#3A4354] text-[#CBD5E1]"
                      >
                        2 áreas
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedAreaIds(['trabalho', 'estudos', 'pessoal'])}
                        className="px-2.5 py-1 rounded-md border border-[#232834] bg-[#0C0E12] hover:border-[#3A4354] text-[#CBD5E1]"
                      >
                        3 áreas
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedAreaIds([
                            'trabalho',
                            'estudos',
                            'jogos',
                            'pessoal',
                            'projetos',
                          ])
                        }
                        className="px-2.5 py-1 rounded-md border border-[#232834] bg-[#0C0E12] hover:border-[#3A4354] text-[#CBD5E1]"
                      >
                        5 áreas
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {ICON_AREA_OPTIONS.map((area) => {
                      const active = selectedAreaIds.includes(area.id);
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => toggleArea(area.id)}
                          className={`text-left p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                            active
                              ? 'border-[#E09F3E] bg-[#1F1C16]'
                              : 'border-[#232834] bg-[#0C0E12] hover:border-[#3A4354]'
                          }`}
                        >
                          <div>
                            <div
                              className={`text-[14px] font-semibold ${
                                active ? 'text-[#FDE68A]' : 'text-[#F1F5F9]'
                              }`}
                            >
                              {area.label}
                            </div>
                            <div className="mt-1 text-[11.5px] text-[#8E98A8]">{area.hint}</div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                              active
                                ? 'bg-[#E09F3E] border-[#E09F3E] text-[#0C0E12]'
                                : 'border-[#3A4354]'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Resumo das escolhas */}
                  <div className="rounded-xl border border-[#232834] bg-[#0C0E12] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#9AA4B4] tabular-nums">
                    <span>
                      Monitor: <strong className="text-[#F1F5F9] font-mono">{resolution.replace('x', '×')}</strong> ({scale}%)
                    </span>
                    <span>
                      Estilo: <strong className="text-[#F1F5F9]">{effectiveTemplate?.name ?? '—'}</strong>
                    </span>
                    <span>
                      Áreas: <strong className="text-[#FDE68A]">{selectedAreaIds.length}</strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Rodapé de navegação do assistente */}
              <div className="mt-8 pt-5 border-t border-[#232834] flex items-center justify-between gap-3">
                <span className="text-[12px] text-[#64748B] tabular-nums">
                  Passo {wizardStep} de 3
                </span>

                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => (s === 1 ? 2 : 3))}
                    className="px-5 py-2.5 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] text-[#0C0E12] text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    Continuar
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!effectiveTemplate}
                    onClick={handleFinishWizard}
                    className="px-5 py-2.5 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] disabled:opacity-50 text-[#0C0E12] text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    Montar meu canto
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
