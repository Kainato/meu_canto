import { calculateGridMetrics } from '../config/gridConfig';
import { buildStudioTemplate, DEFAULT_BACKGROUND } from '../data/catalog';
import type {
  BackgroundConfig,
  CanvasItem,
  LockScreenState,
  SavedProject,
  WallpaperConfig,
} from '../types/wallpaper';
import { renderWallpaperToDataUrl } from './canvasRenderer';

const PROJECTS_STORAGE_KEY = 'meu-canto-projects-v2';
const LEGACY_STORAGE_KEY = 'meu-canto-state-v1';
const ACTIVE_PROJECT_KEY = 'meu-canto-active-project-v2';

export const DEFAULT_CONFIG: WallpaperConfig = {
  resolution: '1920x1080',
  scale: 100,
  iconSize: 'medio',
  showGrid: true,
  gridOpacity: 0.72,
  showPreviewIcons: false,
  showTaskbar: true,
  background: DEFAULT_BACKGROUND,
};

export const createProjectId = (): string =>
  `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

/** Cria uma tela de bloqueio inicial elegante deixando livres as áreas do Windows */
export function createDefaultLockScreen(
  resolution: WallpaperConfig['resolution'] = '1920x1080',
  background: BackgroundConfig = DEFAULT_BACKGROUND,
  withStarterDecor = true,
): LockScreenState {
  const metrics = calculateGridMetrics(resolution, 100, 'medio');
  const s = metrics.canvasWidth / 1920;

  const starterItems: CanvasItem[] = withStarterDecor
    ? [
        {
          id: 'lock-decor-arco-esq',
          category: 'decoracao',
          kind: 'arco',
          name: 'Arco arquitetônico',
          x: Math.round(metrics.canvasWidth * 0.08),
          y: Math.round(metrics.canvasHeight * 0.34),
          width: Math.round(230 * s),
          height: Math.round(350 * s),
          rotation: 0,
          opacity: 0.65,
          color: '#19202B',
          accentColor: '#313C4E',
          textColor: '#FFFFFF',
          label: '',
          body: '',
          checklist: [],
          fontStyle: 'sans',
          textAlign: 'center',
          fontSize: 12,
          borderRadius: 16,
          showCellDividers: false,
          locked: false,
          visible: true,
        },
        {
          id: 'lock-decor-orbe',
          category: 'decoracao',
          kind: 'circulo',
          name: 'Sol / Orbe',
          x: Math.round(metrics.canvasWidth * 0.79),
          y: Math.round(metrics.canvasHeight * 0.28),
          width: Math.round(200 * s),
          height: Math.round(200 * s),
          rotation: 0,
          opacity: 0.24,
          color: '#E09F3E',
          accentColor: '#F3C97A',
          textColor: '#FFFFFF',
          label: '',
          body: '',
          checklist: [],
          fontStyle: 'sans',
          textAlign: 'center',
          fontSize: 12,
          borderRadius: 999,
          showCellDividers: false,
          locked: false,
          visible: true,
        },
        {
          id: 'lock-decor-planta',
          category: 'decoracao',
          kind: 'planta',
          name: 'Ramo minimalista',
          x: Math.round(metrics.canvasWidth * 0.80),
          y: Math.round(metrics.canvasHeight * 0.39),
          width: Math.round(160 * s),
          height: Math.round(220 * s),
          rotation: 5,
          opacity: 0.82,
          color: '#3B5C4B',
          accentColor: '#6E947F',
          textColor: '#FFFFFF',
          label: '',
          body: '',
          checklist: [],
          fontStyle: 'sans',
          textAlign: 'center',
          fontSize: 12,
          borderRadius: 12,
          showCellDividers: false,
          locked: false,
          visible: true,
        },
        {
          id: 'lock-frase-centro',
          category: 'mente',
          kind: 'frase',
          name: 'Frase',
          x: Math.round(metrics.canvasWidth * 0.28),
          y: Math.round(metrics.canvasHeight * 0.45),
          width: Math.round(metrics.canvasWidth * 0.44),
          height: Math.round(130 * s),
          rotation: 0,
          opacity: 1,
          color: 'transparent',
          accentColor: '#E09F3E',
          textColor: '#F1F5F9',
          label: 'Respire fundo',
          body: 'Um passo sereno vale mais que mil pressas.',
          checklist: [],
          fontStyle: 'editorial',
          textAlign: 'center',
          fontSize: 30,
          borderRadius: 12,
          showCellDividers: false,
          locked: false,
          visible: true,
        },
      ]
    : [];

  return {
    background: { ...background },
    items: starterItems,
    showZones: true,
    zoneOpacity: 0.85,
    showPreview: false,
  };
}

export function ensureLockScreen(project: SavedProject): LockScreenState {
  if (project.lockScreen && Array.isArray(project.lockScreen.items)) {
    return {
      background: project.lockScreen.background ?? { ...project.config.background },
      items: project.lockScreen.items,
      showZones: project.lockScreen.showZones ?? true,
      zoneOpacity: project.lockScreen.zoneOpacity ?? 0.85,
      showPreview: project.lockScreen.showPreview ?? false,
    };
  }
  return createDefaultLockScreen(project.config.resolution, project.config.background, true);
}

export function generateProjectThumbnail(
  items: CanvasItem[],
  config: WallpaperConfig,
): string | undefined {
  try {
    const metrics = calculateGridMetrics(config.resolution, config.scale, config.iconSize);
    const thumbScale = Math.min(0.2, 320 / metrics.canvasWidth);
    return renderWallpaperToDataUrl(items, config.background, metrics, thumbScale);
  } catch {
    return undefined;
  }
}

export function createStarterProject(name = 'Meu primeiro canto', useTemplate = true): SavedProject {
  const config: WallpaperConfig = { ...DEFAULT_CONFIG, background: { ...DEFAULT_BACKGROUND } };
  const metrics = calculateGridMetrics(config.resolution, config.scale, config.iconSize);
  const items = useTemplate ? buildStudioTemplate(metrics) : [];
  return {
    id: createProjectId(),
    name,
    updatedAt: Date.now(),
    config,
    items,
    lockScreen: createDefaultLockScreen(config.resolution, config.background, useTemplate),
  };
}

export function loadProjectsState(): { projects: SavedProject[]; activeId: string } {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedProject[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed.map((p) => {
          const normalized: SavedProject = {
            ...p,
            config: { ...DEFAULT_CONFIG, ...p.config },
            items: Array.isArray(p.items) ? p.items : [],
          };
          normalized.lockScreen = ensureLockScreen(normalized);
          return normalized;
        });
        const savedActive = localStorage.getItem(ACTIVE_PROJECT_KEY);
        const activeId =
          savedActive && sanitized.some((p) => p.id === savedActive)
            ? savedActive
            : sanitized[0].id;
        return { projects: sanitized, activeId };
      }
    }
  } catch {
    // Fallback para migração ou novo projeto
  }

  try {
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { config?: WallpaperConfig; items?: CanvasItem[] };
      if (legacy.config && Array.isArray(legacy.items)) {
        const config = { ...DEFAULT_CONFIG, ...legacy.config };
        const migrated: SavedProject = {
          id: createProjectId(),
          name: 'Meu canto',
          updatedAt: Date.now(),
          config,
          items: legacy.items,
          lockScreen: createDefaultLockScreen(config.resolution, config.background, true),
        };
        return { projects: [migrated], activeId: migrated.id };
      }
    }
  } catch {
    // Ignora storage inválido
  }

  const starter = createStarterProject('Estúdio Noturno', true);
  return { projects: [starter], activeId: starter.id };
}

export function persistProjectsState(projects: SavedProject[], activeId: string): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    localStorage.setItem(ACTIVE_PROJECT_KEY, activeId);
  } catch {
    try {
      const slim = projects.map(({ thumbnail: _thumb, ...rest }) => rest);
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(slim));
      localStorage.setItem(ACTIVE_PROJECT_KEY, activeId);
    } catch {
      // Silencioso caso o navegador bloqueie storage
    }
  }
}

export function formatRelativeDate(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 45) return 'Agora mesmo';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Há ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Há ${diffH} h`;
  const date = new Date(timestamp);
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
