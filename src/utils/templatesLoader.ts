import { calculateGridMetrics, snapRectToGrid, type GridMetrics } from '../config/gridConfig';
import { createItemId } from '../data/catalog';
import { MONTH_NAMES_PT } from '../data/mindWidgets';
import type {
  BackgroundConfig,
  BulletStyle,
  CanvasItem,
  MindKind,
  StylePack,
  WallpaperConfig,
} from '../types/wallpaper';
import { instantiatePackObject, resolvePublicAssetPath } from './packsLoader';
import { createDefaultLockScreen, createProjectId } from './projectsStorage';

export interface TemplateZoneDef {
  packObjectId: string;
  label: string;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  recolorColor?: string | null;
  recolorIntensity?: number;
  textColor?: string;
}

export interface TemplateDecorDef {
  packObjectId: string;
  xPct: number;
  yPct: number;
  wPct: number;
  recolorColor?: string | null;
  recolorIntensity?: number;
  opacity?: number;
  rotation?: number;
}

export interface TemplateMindDef {
  kind: MindKind;
  label: string;
  body?: string;
  checklist?: string[];
  bulletStyle?: BulletStyle;
  quoteTheme?: string;
  countdownLabel?: string;
  daysAhead?: number;
  fontFamily?: string;
  fontSize?: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  bgColor?: string;
  bgOpacity?: number;
  borderColor?: string;
  borderWidth?: number;
  textColor?: string;
  accentColor?: string;
}

export interface WallpaperTemplateDef {
  id: string;
  name: string;
  subtitle: string;
  packId: string;
  accentColor: string;
  background: BackgroundConfig;
  zones: TemplateZoneDef[];
  decor: TemplateDecorDef[];
  mind?: TemplateMindDef;
}

interface TemplatesPayload {
  templates: WallpaperTemplateDef[];
}

export interface IconAreaOption {
  id: string;
  label: string;
  hint: string;
  preferredPackObjectId: string;
  defaultCols: number;
  defaultRows: number;
}

export const ICON_AREA_OPTIONS: IconAreaOption[] = [
  {
    id: 'trabalho',
    label: 'Trabalho',
    hint: 'Documentos, reuniões e apps',
    preferredPackObjectId: 'ex-mesa',
    defaultCols: 3,
    defaultRows: 2,
  },
  {
    id: 'estudos',
    label: 'Estudos',
    hint: 'Aulas, PDFs e leituras',
    preferredPackObjectId: 'ex-quadro',
    defaultCols: 3,
    defaultRows: 2,
  },
  {
    id: 'jogos',
    label: 'Jogos',
    hint: 'Atalhos e launchers',
    preferredPackObjectId: 'ex-prateleira',
    defaultCols: 4,
    defaultRows: 1,
  },
  {
    id: 'pessoal',
    label: 'Pessoal',
    hint: 'Fotos, finanças e rotina',
    preferredPackObjectId: 'ex-gaveta',
    defaultCols: 2,
    defaultRows: 3,
  },
  {
    id: 'projetos',
    label: 'Projetos',
    hint: 'Pastas ativas e entregas',
    preferredPackObjectId: 'ex-quadro',
    defaultCols: 3,
    defaultRows: 2,
  },
  {
    id: 'midia',
    label: 'Mídia',
    hint: 'Música, vídeo e downloads',
    preferredPackObjectId: 'ex-prateleira',
    defaultCols: 3,
    defaultRows: 1,
  },
];

/** Carrega `/templates.json` dinamicamente, no mesmo formato editável de `/packs.json` */
export async function loadWallpaperTemplates(): Promise<WallpaperTemplateDef[]> {
  try {
    const res = await fetch(resolvePublicAssetPath('templates.json'), { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as TemplatesPayload;
    if (!data || !Array.isArray(data.templates)) return [];
    return data.templates;
  } catch {
    return [];
  }
}

function buildMindItemFromDef(
  mind: TemplateMindDef,
  metrics: GridMetrics,
): CanvasItem {
  const now = new Date();
  const futureDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + (mind.daysAhead ?? 21),
  );
  const isoFuture = `${futureDate.getFullYear()}-${String(futureDate.getMonth() + 1).padStart(2, '0')}-${String(futureDate.getDate()).padStart(2, '0')}`;

  return {
    id: createItemId(),
    category: 'mente',
    kind: mind.kind,
    name:
      mind.kind === 'metas'
        ? 'Metas'
        : mind.kind === 'frase-mes'
          ? 'Frase do mês'
          : mind.kind === 'calendario'
            ? 'Calendário do mês'
            : mind.kind === 'contagem'
              ? 'Contagem regressiva'
              : mind.kind === 'moodboard'
                ? 'Mood board'
                : 'Texto livre',
    x: Math.round(metrics.canvasWidth * mind.xPct),
    y: Math.round(metrics.canvasHeight * mind.yPct),
    width: Math.round(metrics.canvasWidth * mind.wPct),
    height: Math.round(metrics.canvasHeight * mind.hPct),
    rotation: 0,
    opacity: 1,
    color: mind.bgColor ?? '#161A22',
    bgOpacity: mind.bgOpacity ?? 0.86,
    borderColor: mind.borderColor ?? '#3A4354',
    borderWidth: mind.borderWidth ?? 1,
    accentColor: mind.accentColor ?? '#E09F3E',
    textColor: mind.textColor ?? '#F1F5F9',
    label:
      mind.kind === 'frase-mes' && !mind.label
        ? `Frase de ${MONTH_NAMES_PT[now.getMonth()].toLowerCase()}`
        : mind.label,
    body: mind.body ?? '',
    checklist: mind.checklist ? [...mind.checklist] : [],
    bulletStyle: mind.bulletStyle ?? 'caixa',
    quoteTheme: mind.quoteTheme ?? 'foco e calma',
    calendarMonth: now.getMonth() + 1,
    calendarYear: now.getFullYear(),
    highlightedDays: mind.kind === 'calendario' ? [Math.min(28, now.getDate())] : undefined,
    countdownLabel: mind.countdownLabel,
    countdownDate: mind.kind === 'contagem' ? isoFuture : undefined,
    moodboardImages: mind.kind === 'moodboard' ? [] : undefined,
    moodboardLayout: mind.kind === 'moodboard' ? 'grade' : undefined,
    fontStyle: 'sans',
    fontFamily: mind.fontFamily ?? 'Plus Jakarta Sans',
    textAlign: mind.kind === 'contagem' || mind.kind === 'texto' ? 'center' : 'left',
    fontSize: mind.fontSize ?? 16,
    textShadow: mind.kind === 'texto' || mind.kind === 'contagem',
    textStroke: false,
    textStrokeColor: '#000000',
    borderRadius: 14,
    showCellDividers: false,
    locked: false,
    visible: true,
  };
}

function buildDecorItemsFromTemplate(
  tpl: WallpaperTemplateDef,
  pack: StylePack | undefined,
  metrics: GridMetrics,
): CanvasItem[] {
  if (!pack) return [];
  const items: CanvasItem[] = [];
  for (const dec of tpl.decor) {
    const obj = pack.objects.find((o) => o.id === dec.packObjectId);
    if (!obj) continue;
    const base = instantiatePackObject(pack, obj, metrics);
    const ratio = base.aspectRatio ?? base.width / Math.max(1, base.height);
    const targetW = Math.round(metrics.canvasWidth * dec.wPct);
    const targetH = Math.max(16, Math.round(targetW / Math.max(0.1, ratio)));
    items.push({
      ...base,
      x: Math.round(metrics.canvasWidth * dec.xPct),
      y: Math.round(metrics.canvasHeight * dec.yPct),
      width: targetW,
      height: targetH,
      opacity: dec.opacity ?? 0.85,
      rotation: dec.rotation ?? 0,
      recolorColor: dec.recolorColor ?? null,
      recolorIntensity: dec.recolorIntensity ?? 0.82,
    });
  }
  return items;
}

/** Constrói um projeto completo a partir de um template do templates.json */
export function buildProjectFromTemplate(
  tpl: WallpaperTemplateDef,
  packs: StylePack[],
  configOverride?: Partial<Pick<WallpaperConfig, 'resolution' | 'scale' | 'iconSize'>>,
) {
  const resolution = configOverride?.resolution ?? '1920x1080';
  const scale = configOverride?.scale ?? 100;
  const iconSize = configOverride?.iconSize ?? 'medio';
  const metrics = calculateGridMetrics(resolution, scale, iconSize);
  const pack = packs.find((p) => p.id === tpl.packId) ?? packs[0];

  const config: WallpaperConfig = {
    resolution,
    scale,
    iconSize,
    showGrid: true,
    gridOpacity: 0.72,
    showPreviewIcons: false,
    showTaskbar: true,
    background: { ...tpl.background },
  };

  const items: CanvasItem[] = [];

  // Decoração ao fundo
  items.push(...buildDecorItemsFromTemplate(tpl, pack, metrics));

  // Zonas encaixadas no grid a partir do pacote de estilo
  if (pack) {
    for (const z of tpl.zones) {
      const obj = pack.objects.find((o) => o.id === z.packObjectId);
      if (!obj) continue;
      const base = instantiatePackObject(pack, obj, metrics);
      const safeCol = Math.max(0, Math.min(metrics.cols - 1, z.col));
      const safeRow = Math.max(0, Math.min(metrics.rows - 1, z.row));
      const w = Math.min(metrics.cols - safeCol, Math.max(1, z.colSpan)) * metrics.cellWidth;
      const h = Math.min(metrics.rows - safeRow, Math.max(1, z.rowSpan)) * metrics.cellHeight;
      const snapped = snapRectToGrid(
        metrics.marginX + safeCol * metrics.cellWidth,
        metrics.marginY + safeRow * metrics.cellHeight,
        w,
        h,
        metrics,
      );
      items.push({
        ...base,
        x: snapped.x,
        y: snapped.y,
        width: snapped.width,
        height: snapped.height,
        label: z.label,
        textColor: z.textColor ?? '#F1F5F9',
        recolorColor: z.recolorColor ?? null,
        recolorIntensity: z.recolorIntensity ?? 0.82,
      });
    }
  }

  // Widget Mente característico do template
  if (tpl.mind) {
    items.push(buildMindItemFromDef(tpl.mind, metrics));
  }

  const lockScreen = createDefaultLockScreen(resolution, config.background, true);
  lockScreen.items = lockScreen.items.map((it) => {
    if (it.category === 'mente') {
      return { ...it, accentColor: tpl.accentColor };
    }
    if (it.kind === 'circulo') {
      return { ...it, color: tpl.accentColor, accentColor: '#FFFFFF' };
    }
    return it;
  });

  return {
    id: createProjectId(),
    name: tpl.name,
    updatedAt: Date.now(),
    config,
    items,
    lockScreen,
  };
}

/** Constrói um projeto personalizado com base nas 3 respostas do assistente inicial */
export function buildProjectFromWizard(params: {
  resolution: WallpaperConfig['resolution'];
  scale: WallpaperConfig['scale'];
  iconSize: WallpaperConfig['iconSize'];
  template: WallpaperTemplateDef;
  selectedAreaIds: string[];
  packs: StylePack[];
}) {
  const { resolution, scale, iconSize, template, selectedAreaIds, packs } = params;
  const metrics = calculateGridMetrics(resolution, scale, iconSize);
  const pack = packs.find((p) => p.id === template.packId) ?? packs[0];

  const config: WallpaperConfig = {
    resolution,
    scale,
    iconSize,
    showGrid: true,
    gridOpacity: 0.72,
    showPreviewIcons: false,
    showTaskbar: true,
    background: { ...template.background },
  };

  const items: CanvasItem[] = [];
  items.push(...buildDecorItemsFromTemplate(template, pack, metrics));

  // Posiciona automaticamente as áreas escolhidas em colunas limpas à esquerda
  const chosenAreas = ICON_AREA_OPTIONS.filter((a) => selectedAreaIds.includes(a.id));
  if (pack && chosenAreas.length > 0) {
    let curCol = 1;
    let curRow = 1;
    let maxColInBand = 0;

    chosenAreas.forEach((area, idx) => {
      const obj =
        pack.objects.find((o) => o.id === area.preferredPackObjectId) ??
        pack.objects.find((o) => o.category === 'zonas');
      if (!obj) return;

      const base = instantiatePackObject(pack, obj, metrics);
      const colSpan = Math.min(Math.max(2, area.defaultCols), Math.max(2, Math.floor(metrics.cols * 0.34)));
      const rowSpan = Math.min(Math.max(1, area.defaultRows), Math.max(1, Math.floor(metrics.rows * 0.34)));

      if (curRow + rowSpan > metrics.rows - 1) {
        curRow = 1;
        curCol = Math.min(metrics.cols - colSpan, curCol + maxColInBand + 1);
        maxColInBand = 0;
      }

      const snapped = snapRectToGrid(
        metrics.marginX + curCol * metrics.cellWidth,
        metrics.marginY + curRow * metrics.cellHeight,
        colSpan * metrics.cellWidth,
        rowSpan * metrics.cellHeight,
        metrics,
      );

      const zoneStyle = template.zones[idx % Math.max(1, template.zones.length)];
      items.push({
        ...base,
        x: snapped.x,
        y: snapped.y,
        width: snapped.width,
        height: snapped.height,
        label: area.label,
        textColor: zoneStyle?.textColor ?? '#F1F5F9',
        recolorColor: obj.recolorable ? zoneStyle?.recolorColor ?? template.accentColor : null,
        recolorIntensity: zoneStyle?.recolorIntensity ?? 0.82,
      });

      curRow += rowSpan + 1;
      maxColInBand = Math.max(maxColInBand, colSpan);
    });
  }

  if (template.mind) {
    items.push(buildMindItemFromDef(template.mind, metrics));
  }

  const lockScreen = createDefaultLockScreen(resolution, config.background, true);
  lockScreen.items = lockScreen.items.map((it) => {
    if (it.category === 'mente') return { ...it, accentColor: template.accentColor };
    if (it.kind === 'circulo') return { ...it, color: template.accentColor, accentColor: '#FFFFFF' };
    return it;
  });

  return {
    id: createProjectId(),
    name: `${template.name} · Meu Canto`,
    updatedAt: Date.now(),
    config,
    items,
    lockScreen,
  };
}
