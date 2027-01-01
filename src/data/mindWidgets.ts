import type { GridMetrics } from '../config/gridConfig';
import { createItemId } from '../data/catalog';
import type { BulletStyle, CanvasItem, MindKind } from '../types/wallpaper';

export interface MindFontOption {
  id: string;
  label: string;
  family: string;
  cssFamily: string;
  weight: string;
  style?: 'normal' | 'italic';
  sample: string;
}

/** 8 fontes variadas do Google Fonts carregadas em index.html */
export const MIND_FONTS: MindFontOption[] = [
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    family: 'Plus Jakarta Sans',
    cssFamily: '"Plus Jakarta Sans", sans-serif',
    weight: '500',
    sample: 'Limpa',
  },
  {
    id: 'fraunces',
    label: 'Fraunces',
    family: 'Fraunces',
    cssFamily: '"Fraunces", serif',
    weight: '400',
    style: 'italic',
    sample: 'Editorial',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    family: 'Playfair Display',
    cssFamily: '"Playfair Display", serif',
    weight: '600',
    sample: 'Clássica',
  },
  {
    id: 'outfit',
    label: 'Outfit',
    family: 'Outfit',
    cssFamily: '"Outfit", sans-serif',
    weight: '500',
    sample: 'Geométrica',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    family: 'Caveat',
    cssFamily: '"Caveat", cursive',
    weight: '700',
    sample: 'Manuscrita',
  },
  {
    id: 'bebas',
    label: 'Bebas Neue',
    family: 'Bebas Neue',
    cssFamily: '"Bebas Neue", sans-serif',
    weight: '400',
    sample: 'CONDENSADA',
  },
  {
    id: 'jetbrains',
    label: 'JetBrains Mono',
    family: 'JetBrains Mono',
    cssFamily: '"JetBrains Mono", monospace',
    weight: '500',
    sample: 'Técnica',
  },
  {
    id: 'lora',
    label: 'Lora',
    family: 'Lora',
    cssFamily: '"Lora", serif',
    weight: '400',
    style: 'italic',
    sample: 'Literária',
  },
];

export function resolveMindFont(fontFamily?: string, fallbackStyle?: 'sans' | 'editorial'): MindFontOption {
  if (fontFamily) {
    const found = MIND_FONTS.find((f) => f.family === fontFamily || f.id === fontFamily);
    if (found) return found;
  }
  return fallbackStyle === 'editorial' ? MIND_FONTS[1] : MIND_FONTS[0];
}

export const BULLET_STYLES: Array<{ id: BulletStyle; label: string; glyph: string }> = [
  { id: 'caixa', label: 'Caixa', glyph: '□' },
  { id: 'bolinha', label: 'Ponto', glyph: '•' },
  { id: 'seta', label: 'Seta', glyph: '→' },
  { id: 'traco', label: 'Traço', glyph: '—' },
  { id: 'estrela', label: 'Estrela', glyph: '★' },
];

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const WEEKDAY_SHORT_PT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function getCalendarDays(year: number, month: number): {
  daysInMonth: number;
  startWeekday: number;
  cells: Array<number | null>;
} {
  const safeMonth = Math.max(1, Math.min(12, month));
  const safeYear = Math.max(1970, Math.min(2100, year));
  const startWeekday = new Date(safeYear, safeMonth - 1, 1).getDay();
  const daysInMonth = new Date(safeYear, safeMonth, 0).getDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return { daysInMonth, startWeekday, cells };
}

export function calculateCountdownInfo(targetDateStr?: string): {
  days: number;
  headline: string;
  subtitle: string;
} {
  if (!targetDateStr) {
    return { days: 0, headline: '—', subtitle: 'Defina uma data' };
  }
  const parts = targetDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return { days: 0, headline: '—', subtitle: 'Data inválida' };
  }

  const [y, m, d] = parts;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(y, m - 1, d);
  const diffDays = Math.round((targetUtc - todayUtc) / 86400000);

  if (diffDays === 0) {
    return { days: 0, headline: 'É hoje!', subtitle: 'O dia chegou' };
  }
  if (diffDays === 1) {
    return { days: 1, headline: '1', subtitle: 'falta 1 dia' };
  }
  if (diffDays > 1) {
    return { days: diffDays, headline: String(diffDays), subtitle: `faltam ${diffDays} dias` };
  }
  const past = Math.abs(diffDays);
  return {
    days: diffDays,
    headline: String(past),
    subtitle: past === 1 ? 'passou 1 dia' : `passaram ${past} dias`,
  };
}

export function formatShortDatePt(dateStr?: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export interface MindWidgetTemplate {
  id: string;
  kind: MindKind;
  name: string;
  description: string;
  defaultWidth: number;
  defaultHeight: number;
}

export const MIND_WIDGETS: MindWidgetTemplate[] = [
  {
    id: 'mw-texto',
    kind: 'texto',
    name: 'Texto livre',
    description: '8 fontes, sombra e contorno',
    defaultWidth: 420,
    defaultHeight: 120,
  },
  {
    id: 'mw-frase-mes',
    kind: 'frase-mes',
    name: 'Frase do mês',
    description: 'Sugestão de frases com Gemini',
    defaultWidth: 440,
    defaultHeight: 165,
  },
  {
    id: 'mw-metas',
    kind: 'metas',
    name: 'Metas',
    description: 'Até 5 itens e marcadores',
    defaultWidth: 340,
    defaultHeight: 245,
  },
  {
    id: 'mw-calendario',
    kind: 'calendario',
    name: 'Calendário do mês',
    description: 'Destaque datas importantes',
    defaultWidth: 330,
    defaultHeight: 300,
  },
  {
    id: 'mw-contagem',
    kind: 'contagem',
    name: 'Contagem regressiva',
    description: 'Calcula dias até o evento',
    defaultWidth: 280,
    defaultHeight: 165,
  },
  {
    id: 'mw-moodboard',
    kind: 'moodboard',
    name: 'Mood board',
    description: '1 a 6 fotos em grade ou colagem',
    defaultWidth: 400,
    defaultHeight: 290,
  },
];

export function instantiateMindWidget(
  template: MindWidgetTemplate,
  metrics: GridMetrics,
  position?: { x: number; y: number },
): CanvasItem {
  const s = metrics.canvasWidth / 1920;
  const width = Math.round(template.defaultWidth * s);
  const height = Math.round(template.defaultHeight * s);
  const now = new Date();
  const futureDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
  const isoFuture = `${futureDate.getFullYear()}-${String(futureDate.getMonth() + 1).padStart(2, '0')}-${String(futureDate.getDate()).padStart(2, '0')}`;

  const base: CanvasItem = {
    id: createItemId(),
    category: 'mente',
    kind: template.kind,
    name: template.name,
    x: position?.x ?? Math.round((metrics.canvasWidth - width) / 2),
    y: position?.y ?? Math.round((metrics.canvasHeight - height) / 2),
    width,
    height,
    rotation: 0,
    opacity: 1,
    color: '#161A22',
    accentColor: '#E09F3E',
    textColor: '#F1F5F9',
    label: '',
    body: '',
    checklist: [],
    fontStyle: 'sans',
    fontFamily: 'Plus Jakarta Sans',
    textAlign: 'left',
    fontSize: 16,
    textShadow: false,
    textStroke: false,
    textStrokeColor: '#000000',
    borderRadius: 14,
    bgOpacity: 0.88,
    borderColor: '#3A4354',
    borderWidth: 1,
    showCellDividers: false,
    locked: false,
    visible: true,
  };

  switch (template.kind) {
    case 'texto':
      return {
        ...base,
        bgOpacity: 0,
        borderWidth: 0,
        body: 'Seu texto aqui',
        fontFamily: 'Playfair Display',
        fontSize: 42,
        textAlign: 'center',
        textShadow: true,
      };
    case 'frase-mes':
      return {
        ...base,
        label: `Frase de ${MONTH_NAMES_PT[now.getMonth()].toLowerCase()}`,
        body: 'Presença em cada passo, leveza em cada escolha.',
        quoteTheme: 'foco e calma',
        fontFamily: 'Fraunces',
        fontSize: 24,
        textAlign: 'left',
      };
    case 'metas':
      return {
        ...base,
        label: 'Metas do mês',
        checklist: [
          'Manter rotina de estudos diária',
          'Concluir meu projeto principal',
          'Cuidar do sono e da leitura',
        ],
        bulletStyle: 'caixa',
        fontSize: 15,
      };
    case 'calendario':
      return {
        ...base,
        calendarMonth: now.getMonth() + 1,
        calendarYear: now.getFullYear(),
        highlightedDays: [Math.min(28, now.getDate())],
        fontSize: 13,
      };
    case 'contagem':
      return {
        ...base,
        countdownLabel: 'Próxima viagem',
        countdownDate: isoFuture,
        textAlign: 'center',
        fontSize: 16,
      };
    case 'moodboard':
      return {
        ...base,
        label: 'Inspiração',
        moodboardImages: [],
        moodboardLayout: 'grade',
        fontSize: 13,
      };
    default:
      return base;
  }
}

/** Comprime levemente uma foto enviada pelo usuário para caber no localStorage */
export function compressMoodboardPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        const maxDim = 640;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function hexWithAlpha(hex: string, alpha: number): string {
  if (!hex || hex === 'transparent' || alpha <= 0) return 'rgba(0,0,0,0)';
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

/** Retorna cor de texto com bom contraste sobre um fundo hexadecimal */
export function getContrastText(hex: string): string {
  const clean = (hex || '').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return '#0C0E12';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#0C0E12' : '#FFFFFF';
}

export interface NormalizedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Calcula posições normalizadas (0..1) para 1 a 6 fotos em grade ou colagem */
export function getMoodboardRects(
  count: number,
  layout: 'grade' | 'colagem',
  gap = 0.03,
): NormalizedRect[] {
  const n = Math.max(0, Math.min(6, count));
  if (n === 0) return [];

  if (layout === 'colagem') {
    if (n === 1) return [{ x: 0.04, y: 0.04, w: 0.92, h: 0.92 }];
    if (n === 2)
      return [
        { x: 0, y: 0.04, w: 0.58, h: 0.86 },
        { x: 0.52, y: 0.18, w: 0.48, h: 0.78 },
      ];
    if (n === 3)
      return [
        { x: 0, y: 0, w: 0.56, h: 0.94 },
        { x: 0.59, y: 0, w: 0.41, h: 0.44 },
        { x: 0.59, y: 0.48, w: 0.41, h: 0.52 },
      ];
    if (n === 4)
      return [
        { x: 0, y: 0, w: 0.58, h: 0.56 },
        { x: 0.61, y: 0.06, w: 0.39, h: 0.44 },
        { x: 0.04, y: 0.6, w: 0.38, h: 0.4 },
        { x: 0.45, y: 0.54, w: 0.55, h: 0.46 },
      ];
    if (n === 5)
      return [
        { x: 0, y: 0, w: 0.5, h: 0.58 },
        { x: 0.53, y: 0, w: 0.47, h: 0.36 },
        { x: 0.53, y: 0.4, w: 0.22, h: 0.6 },
        { x: 0.78, y: 0.4, w: 0.22, h: 0.6 },
        { x: 0, y: 0.62, w: 0.5, h: 0.38 },
      ];
    return [
      { x: 0, y: 0, w: 0.44, h: 0.56 },
      { x: 0.47, y: 0, w: 0.25, h: 0.34 },
      { x: 0.75, y: 0, w: 0.25, h: 0.48 },
      { x: 0.47, y: 0.38, w: 0.25, h: 0.62 },
      { x: 0, y: 0.6, w: 0.44, h: 0.4 },
      { x: 0.75, y: 0.52, w: 0.25, h: 0.48 },
    ];
  }

  // Grade organizada
  const cols = n === 1 ? 1 : n === 2 ? 2 : n === 3 ? 3 : n === 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const cellW = (1 - gap * (cols - 1)) / cols;
  const cellH = (1 - gap * (rows - 1)) / rows;
  const rects: NormalizedRect[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    rects.push({
      x: c * (cellW + gap),
      y: r * (cellH + gap),
      w: cellW,
      h: cellH,
    });
  }
  return rects;
}

