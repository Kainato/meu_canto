import type { GridMetrics } from '../config/gridConfig';
import { createItemId } from '../data/catalog';
import {
  normalizePackCategory,
  type CanvasItem,
  type PackObject,
  type PacksData,
  type StylePack,
} from '../types/wallpaper';

/**
 * Carrega `/packs.json` dinamicamente (sem precisar recompilar o app ao
 * adicionar novos pacotes ou trocar imagens PNG em `public/packs/`).
 */
export async function loadStylePacks(): Promise<StylePack[]> {
  try {
    const res = await fetch('/packs.json', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as PacksData;
    if (!data || !Array.isArray(data.packs)) return [];
    return data.packs;
  } catch {
    return [];
  }
}

/** Instancia um objeto vindo de um pacote de estilo para o canvas */
export function instantiatePackObject(
  pack: StylePack,
  obj: PackObject,
  metrics: GridMetrics,
  position?: { x: number; y: number },
): CanvasItem {
  const category = normalizePackCategory(obj.category);
  const resScale = metrics.canvasWidth / 1920;

  let width = Math.round((obj.defaultWidth ?? 280) * resScale);
  let height = Math.round((obj.defaultHeight ?? 200) * resScale);

  if (category === 'zonas') {
    const cols = Math.min(metrics.cols, Math.max(1, obj.defaultCols ?? 3));
    const rows = Math.min(metrics.rows, Math.max(1, obj.defaultRows ?? 2));
    width = cols * metrics.cellWidth;
    height = rows * metrics.cellHeight;
  }

  const aspectRatio = height > 0 ? width / height : 1;

  return {
    id: createItemId(),
    category,
    kind: category === 'zonas' ? 'mesa' : category === 'mente' ? 'frase' : 'retangulo',
    name: obj.name,
    x: position?.x ?? metrics.marginX + metrics.cellWidth,
    y: position?.y ?? metrics.marginY + metrics.cellHeight,
    width,
    height,
    rotation: 0,
    opacity: 1,
    color: obj.defaultColor ?? '#2B3242',
    accentColor: '#E09F3E',
    textColor: '#F1F5F9',
    label: category === 'zonas' ? obj.name : '',
    body: '',
    checklist: [],
    fontStyle: 'sans',
    textAlign: 'left',
    fontSize: 13,
    borderRadius: 0,
    showCellDividers: false,
    locked: false,
    visible: true,
    image: obj.image,
    packId: pack.id,
    aspectRatio,
    lockAspectRatio: true,
    recolorable: Boolean(obj.recolorable),
    recolorColor: null,
    recolorIntensity: 0.82,
  };
}
