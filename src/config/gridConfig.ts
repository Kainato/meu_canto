/**
 * Configuração da grade de ícones da área de trabalho do Windows 11.
 *
 * Ajuste os valores abaixo caso queira calibrar com precisão o espaçamento
 * da sua instalação do Windows (os valores base são medidos em pixels
 * lógicos a 100% de escala DPI).
 */

export type ResolutionId = '1920x1080' | '2560x1440' | '3440x1440' | '3840x2160';
export type ScaleOption = 100 | 125 | 150;
export type IconSizeId = 'pequeno' | 'medio' | 'grande';

export interface ResolutionConfig {
  id: ResolutionId;
  label: string;
  aspectLabel: string;
  width: number;
  height: number;
}

/** Resoluções de monitor disponíveis para criação e exportação */
export const RESOLUTIONS: ResolutionConfig[] = [
  { id: '1920x1080', label: '1920 × 1080', aspectLabel: 'Full HD · 16:9', width: 1920, height: 1080 },
  { id: '2560x1440', label: '2560 × 1440', aspectLabel: 'QHD · 16:9', width: 2560, height: 1440 },
  { id: '3440x1440', label: '3440 × 1440', aspectLabel: 'Ultrawide · 21:9', width: 3440, height: 1440 },
  { id: '3840x2160', label: '3840 × 2160', aspectLabel: '4K UHD · 16:9', width: 3840, height: 2160 },
];

/** Opções de escala de exibição do Windows */
export const SCALE_OPTIONS: ScaleOption[] = [100, 125, 150];

export interface IconCellConfig {
  id: IconSizeId;
  label: string;
  /** Largura base da célula em pixels lógicos (escala 100%) */
  baseCellWidth: number;
  /** Altura base da célula em pixels lógicos (escala 100%) */
  baseCellHeight: number;
  /** Tamanho aproximado do desenho do ícone em pixels lógicos (100%) */
  baseIconGlyph: number;
  /** Margem esquerda/superior inicial da grade em pixels lógicos (100%) */
  baseMarginX: number;
  baseMarginY: number;
}

/**
 * Medidas de cada célula de ícone no Windows 11 em escala 100%.
 * Modifique `baseCellWidth` e `baseCellHeight` se o seu Windows usar
 * um IconSpacing/IconVerticalSpacing customizado no Registro.
 */
export const ICON_SIZE_CONFIG: Record<IconSizeId, IconCellConfig> = {
  pequeno: {
    id: 'pequeno',
    label: 'Pequeno',
    baseCellWidth: 76,
    baseCellHeight: 82,
    baseIconGlyph: 32,
    baseMarginX: 12,
    baseMarginY: 10,
  },
  medio: {
    id: 'medio',
    label: 'Médio',
    baseCellWidth: 96,
    baseCellHeight: 104,
    baseIconGlyph: 48,
    baseMarginX: 14,
    baseMarginY: 12,
  },
  grande: {
    id: 'grande',
    label: 'Grande',
    baseCellWidth: 128,
    baseCellHeight: 144,
    baseIconGlyph: 76,
    baseMarginX: 16,
    baseMarginY: 14,
  },
};

/**
 * Configuração da barra de tarefas do Windows 11.
 * A altura real padrão do Windows 11 é 48px em escala 100%.
 */
export const TASKBAR_CONFIG = {
  baseHeight: 48,
  /** Margem de segurança mínima entre a última linha de ícones e a barra */
  bottomSafetyPadding: 6,
};

export interface GridMetrics {
  canvasWidth: number;
  canvasHeight: number;
  scaleFactor: number;
  cellWidth: number;
  cellHeight: number;
  iconGlyph: number;
  marginX: number;
  marginY: number;
  taskbarHeight: number;
  usableHeight: number;
  cols: number;
  rows: number;
  gridWidth: number;
  gridHeight: number;
}

export interface GridCalibrationValues {
  cellWidth: number;
  cellHeight: number;
  marginX: number;
  marginY: number;
}

/**
 * Calcula as dimensões exatas das células e da grade em pixels reais do
 * papel de parede, partindo do canto superior esquerdo acima da barra de tarefas.
 * Quando uma calibração personalizada é informada, ela substitui os valores padrão.
 */
export function calculateGridMetrics(
  resolutionId: ResolutionId,
  scale: ScaleOption,
  iconSize: IconSizeId,
  calibration?: GridCalibrationValues | null,
): GridMetrics {
  const resolution = RESOLUTIONS.find((r) => r.id === resolutionId) ?? RESOLUTIONS[0];
  const cellCfg = ICON_SIZE_CONFIG[iconSize];
  const scaleFactor = scale / 100;

  const cellWidth =
    calibration && calibration.cellWidth >= 32
      ? Math.round(calibration.cellWidth)
      : Math.round(cellCfg.baseCellWidth * scaleFactor);
  const cellHeight =
    calibration && calibration.cellHeight >= 32
      ? Math.round(calibration.cellHeight)
      : Math.round(cellCfg.baseCellHeight * scaleFactor);
  const iconGlyph = Math.round(cellCfg.baseIconGlyph * scaleFactor);
  const marginX =
    calibration && calibration.marginX >= 0
      ? Math.round(calibration.marginX)
      : Math.round(cellCfg.baseMarginX * scaleFactor);
  const marginY =
    calibration && calibration.marginY >= 0
      ? Math.round(calibration.marginY)
      : Math.round(cellCfg.baseMarginY * scaleFactor);
  const taskbarHeight = Math.round(TASKBAR_CONFIG.baseHeight * scaleFactor);
  const bottomPadding = Math.round(TASKBAR_CONFIG.bottomSafetyPadding * scaleFactor);

  const usableWidth = Math.max(cellWidth, resolution.width - marginX * 2);
  const usableHeight = Math.max(cellHeight, resolution.height - taskbarHeight - marginY - bottomPadding);

  const cols = Math.max(1, Math.floor(usableWidth / cellWidth));
  const rows = Math.max(1, Math.floor(usableHeight / cellHeight));

  return {
    canvasWidth: resolution.width,
    canvasHeight: resolution.height,
    scaleFactor,
    cellWidth,
    cellHeight,
    iconGlyph,
    marginX,
    marginY,
    taskbarHeight,
    usableHeight,
    cols,
    rows,
    gridWidth: cols * cellWidth,
    gridHeight: rows * cellHeight,
  };
}

/** Encaixa uma coordenada de posição ao início da célula mais próxima */
export function snapPositionToGrid(
  x: number,
  y: number,
  width: number,
  height: number,
  metrics: GridMetrics,
): { x: number; y: number; col: number; row: number } {
  const spanCols = Math.max(1, Math.round(width / metrics.cellWidth));
  const spanRows = Math.max(1, Math.round(height / metrics.cellHeight));

  const maxCol = Math.max(0, metrics.cols - spanCols);
  const maxRow = Math.max(0, metrics.rows - spanRows);

  const rawCol = Math.round((x - metrics.marginX) / metrics.cellWidth);
  const rawRow = Math.round((y - metrics.marginY) / metrics.cellHeight);

  const col = Math.min(maxCol, Math.max(0, rawCol));
  const row = Math.min(maxRow, Math.max(0, rawRow));

  return {
    x: metrics.marginX + col * metrics.cellWidth,
    y: metrics.marginY + row * metrics.cellHeight,
    col,
    row,
  };
}

/** Converte um retângulo qualquer em coordenadas encaixadas no grid (para zonas) */
export function snapRectToGrid(
  x: number,
  y: number,
  width: number,
  height: number,
  metrics: GridMetrics,
): { x: number; y: number; width: number; height: number; col: number; row: number; colSpan: number; rowSpan: number } {
  const colSpan = Math.min(metrics.cols, Math.max(1, Math.round(width / metrics.cellWidth)));
  const rowSpan = Math.min(metrics.rows, Math.max(1, Math.round(height / metrics.cellHeight)));

  const maxCol = Math.max(0, metrics.cols - colSpan);
  const maxRow = Math.max(0, metrics.rows - rowSpan);

  const rawCol = Math.round((x - metrics.marginX) / metrics.cellWidth);
  const rawRow = Math.round((y - metrics.marginY) / metrics.cellHeight);

  const col = Math.min(maxCol, Math.max(0, rawCol));
  const row = Math.min(maxRow, Math.max(0, rawRow));

  return {
    x: metrics.marginX + col * metrics.cellWidth,
    y: metrics.marginY + row * metrics.cellHeight,
    width: colSpan * metrics.cellWidth,
    height: rowSpan * metrics.cellHeight,
    col,
    row,
    colSpan,
    rowSpan,
  };
}

export function getResolutionConfig(resolutionId: ResolutionId): ResolutionConfig {
  return RESOLUTIONS.find((r) => r.id === resolutionId) ?? RESOLUTIONS[0];
}
