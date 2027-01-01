import type { IconSizeId, ResolutionId, ScaleOption } from '../config/gridConfig';

export type ObjectCategory = 'zonas' | 'mente' | 'decoracao';

export type ZoneKind = 'mesa' | 'prateleira' | 'quadro' | 'gaveta';
export type MindKind =
  | 'texto'
  | 'frase'
  | 'frase-mes'
  | 'metas'
  | 'calendario'
  | 'contagem'
  | 'moodboard'
  | 'foco'
  | 'nota';
export type DecorKind = 'retangulo' | 'circulo' | 'arco' | 'linha' | 'moldura' | 'planta';

export type ItemKind = ZoneKind | MindKind | DecorKind;

export type FontStyle = 'sans' | 'editorial';
export type TextAlign = 'left' | 'center' | 'right';
export type BulletStyle = 'caixa' | 'bolinha' | 'seta' | 'traco' | 'estrela';
export type MoodboardLayout = 'grade' | 'colagem';

export interface CanvasItem {
  id: string;
  category: ObjectCategory;
  kind: ItemKind;
  name: string;
  /** Coordenadas em pixels reais do papel de parede */
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  /** Cor principal da peça */
  color: string;
  /** Cor secundária (borda, detalhe ou texto) */
  accentColor: string;
  /** Cor do texto para rótulos e caixas da categoria Mente */
  textColor: string;
  /** Rótulo de título (opcional para zonas, principal para Mente) */
  label: string;
  /** Texto secundário / corpo da frase */
  body: string;
  /** Lista de metas (uma por item) */
  checklist: string[];
  /** Estilo tipográfico para itens da categoria Mente */
  fontStyle: FontStyle;
  /** Alinhamento de texto */
  textAlign: TextAlign;
  /** Tamanho base da fonte (em px a 1080p) */
  fontSize: number;
  /** Raio de borda relativo */
  borderRadius: number;
  /** Mostrar divisórias internas das células (útil em zonas) */
  showCellDividers: boolean;
  /** Travado contra edição/arraste acidental */
  locked: boolean;
  /** Visível no canvas e na exportação */
  visible: boolean;
  /** URL da imagem PNG transparente (para objetos vindos de pacotes) */
  image?: string;
  /** ID do pacote de estilo de origem */
  packId?: string;
  /** Proporção largura / altura padrão da imagem */
  aspectRatio?: number;
  /** Mantém a proporção ao redimensionar (ativado por padrão em imagens) */
  lockAspectRatio?: boolean;
  /** Permite aplicar filtro de troca de cor */
  recolorable?: boolean;
  /** Cor aplicada pelo filtro (null/undefined = cor original da imagem) */
  recolorColor?: string | null;
  /** Intensidade do filtro de cor (0 a 1) */
  recolorIntensity?: number;
  /** Nome da família Google Font (para Texto livre e widgets Mente) */
  fontFamily?: string;
  /** Ativa sombra de texto */
  textShadow?: boolean;
  /** Ativa contorno de texto */
  textStroke?: boolean;
  /** Cor do contorno de texto */
  textStrokeColor?: string;
  /** Opacidade do fundo do cartão (0 a 1) */
  bgOpacity?: number;
  /** Cor da borda do cartão */
  borderColor?: string;
  /** Espessura da borda em px (base 1080p) */
  borderWidth?: number;
  /** Estilo de marcador para lista de metas */
  bulletStyle?: BulletStyle;
  /** Tema digitado para sugestão da Frase do mês */
  quoteTheme?: string;
  /** Mês (1-12) e ano para o Calendário do mês */
  calendarMonth?: number;
  calendarYear?: number;
  /** Dias destacados no Calendário do mês */
  highlightedDays?: number[];
  /** Nome e data-alvo (YYYY-MM-DD) da Contagem regressiva */
  countdownLabel?: string;
  countdownDate?: string;
  /** Fotos (data URLs) e layout do Mood board */
  moodboardImages?: string[];
  moodboardLayout?: MoodboardLayout;
}

export type BackgroundPattern = 'nenhum' | 'pontos' | 'linhas' | 'grao';

export interface BackgroundConfig {
  mode: 'solido' | 'gradiente';
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  pattern: BackgroundPattern;
  vignette: boolean;
}

export interface GridCalibration {
  cellWidth: number;
  cellHeight: number;
  marginX: number;
  marginY: number;
}

export interface WallpaperConfig {
  resolution: ResolutionId;
  scale: ScaleOption;
  iconSize: IconSizeId;
  showGrid: boolean;
  gridOpacity: number;
  showPreviewIcons: boolean;
  showTaskbar: boolean;
  background: BackgroundConfig;
  gridCalibration?: GridCalibration | null;
}

export interface CatalogEntry {
  id: string;
  category: ObjectCategory;
  kind: ItemKind;
  name: string;
  description: string;
  /** Para zonas, largura/altura em células do grid */
  defaultCols?: number;
  defaultRows?: number;
  /** Para objetos livres (Mente e Decoração), dimensões base em px a 1920x1080 */
  defaultWidth?: number;
  defaultHeight?: number;
  color: string;
  accentColor: string;
  textColor: string;
  label: string;
  body: string;
  checklist: string[];
  fontStyle: FontStyle;
  textAlign: TextAlign;
  fontSize: number;
  borderRadius: number;
  showCellDividers: boolean;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  config: BackgroundConfig;
}

export interface DragPayload {
  source: 'catalog';
  catalogId: string;
}

export interface TemplatePreset {
  id: string;
  name: string;
  subtitle: string;
  background: BackgroundConfig;
  buildItems: (metrics: import('../config/gridConfig').GridMetrics) => CanvasItem[];
}

export type EditorMode = 'desktop' | 'lockscreen';

export interface LockScreenState {
  background: BackgroundConfig;
  items: CanvasItem[];
  showZones: boolean;
  zoneOpacity: number;
  showPreview: boolean;
}

export interface SavedProject {
  id: string;
  name: string;
  updatedAt: number;
  config: WallpaperConfig;
  items: CanvasItem[];
  lockScreen?: LockScreenState;
  thumbnail?: string;
}

export interface PackObject {
  id: string;
  name: string;
  /** Aceita "zonas", "mente", "decoracao" ou rótulos por extenso em packs.json */
  category: ObjectCategory | 'Zonas de ícones' | 'Mente' | 'Decoração';
  image: string;
  defaultCols?: number;
  defaultRows?: number;
  defaultWidth?: number;
  defaultHeight?: number;
  recolorable?: boolean;
  defaultColor?: string;
  description?: string;
}

export interface StylePack {
  id: string;
  name: string;
  cover: string;
  objects: PackObject[];
}

export interface PacksData {
  packs: StylePack[];
}

export function normalizePackCategory(raw: PackObject['category']): ObjectCategory {
  if (raw === 'zonas' || raw === 'Zonas de ícones') return 'zonas';
  if (raw === 'mente' || raw === 'Mente') return 'mente';
  return 'decoracao';
}



