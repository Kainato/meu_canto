import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Grid3x3,
  LayoutTemplate,
  Lock,
  Monitor,
  Redo2,
  Undo2,
} from 'lucide-react';
import { ConsentBanner } from './components/ConsentBanner';
import { ExportModal } from './components/ExportModal';
import { GridCalibrationModal } from './components/GridCalibrationModal';
import { ImportObjectModal } from './components/ImportObjectModal';
import { LegalPrivacyModal, type LegalTab } from './components/LegalPrivacyModal';
import { LeftSidebar } from './components/LeftSidebar';
import { OnboardingFlow, type OnboardingStage } from './components/OnboardingFlow';
import { ProjectsModal } from './components/ProjectsModal';
import { RightPanel } from './components/RightPanel';
import { WorkspaceCanvas } from './components/WorkspaceCanvas';
import { calculateGridMetrics, snapRectToGrid } from './config/gridConfig';
import { createItemId } from './data/catalog';
import { instantiateMindWidget, type MindWidgetTemplate } from './data/mindWidgets';
import type {
  BackgroundConfig,
  CanvasItem,
  EditorMode,
  LockScreenState,
  PackObject,
  SavedProject,
  StylePack,
  TemplatePreset,
  WallpaperConfig,
} from './types/wallpaper';
import { renderWallpaperToDataUrlAsync } from './utils/canvasRenderer';
import {
  buildCustomObjectsPack,
  loadCustomObjects,
  saveCustomObjects,
} from './utils/customObjectsStorage';
import {
  loadConsentRecord,
  saveConsentRecord,
  type ConsentRecord,
} from './utils/privacyStorage';
import { instantiatePackObject, loadStylePacks } from './utils/packsLoader';
import {
  createStarterProject,
  ensureLockScreen,
  generateProjectThumbnail,
  loadProjectsState,
  persistProjectsState,
} from './utils/projectsStorage';
import {
  buildProjectFromTemplate,
  buildProjectFromWizard,
  loadWallpaperTemplates,
  type WallpaperTemplateDef,
} from './utils/templatesLoader';

const HISTORY_LIMIT = 60;
const ONBOARDING_DONE_KEY = 'meu-canto-onboarding-done-v1';

function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

function markOnboardingDone(): void {
  try {
    localStorage.setItem(ONBOARDING_DONE_KEY, '1');
  } catch {
    // Ignora storage bloqueado
  }
}

type HistoryMap = Record<EditorMode, CanvasItem[][]>;

function cloneItems(list: CanvasItem[]): CanvasItem[] {
  return list.map((it) => ({
    ...it,
    checklist: [...it.checklist],
    highlightedDays: it.highlightedDays ? [...it.highlightedDays] : undefined,
    moodboardImages: it.moodboardImages ? [...it.moodboardImages] : undefined,
  }));
}

export default function App() {
  const initialState = useMemo(() => loadProjectsState(), []);
  const [projects, setProjects] = useState<SavedProject[]>(initialState.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialState.activeId);
  const [editorMode, setEditorMode] = useState<EditorMode>('desktop');

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId],
  );

  const [config, setConfig] = useState<WallpaperConfig>(activeProject.config);
  const [desktopItems, setDesktopItems] = useState<CanvasItem[]>(activeProject.items);
  const [lockScreen, setLockScreen] = useState<LockScreenState>(() =>
    ensureLockScreen(activeProject),
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pastMap, setPastMap] = useState<HistoryMap>({ desktop: [], lockscreen: [] });
  const [futureMap, setFutureMap] = useState<HistoryMap>({ desktop: [], lockscreen: [] });
  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [manualZoom, setManualZoom] = useState<number>(0.6);
  const [showProjectsModal, setShowProjectsModal] = useState(false);
  const [styleCopiedHint, setStyleCopiedHint] = useState(false);
  const [packs, setPacks] = useState<StylePack[]>([]);
  const [packsLoading, setPacksLoading] = useState(true);
  const [customObjects, setCustomObjects] = useState<PackObject[]>(() => loadCustomObjects());
  const [showImportObjectModal, setShowImportObjectModal] = useState(false);
  const [consentRecord, setConsentRecord] = useState<ConsentRecord | null>(() =>
    loadConsentRecord(),
  );
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(null);
  const [templates, setTemplates] = useState<WallpaperTemplateDef[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() => hasCompletedOnboarding());
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !hasCompletedOnboarding());
  const [onboardingStage, setOnboardingStage] = useState<OnboardingStage>('welcome');
  const [showCalibrationModal, setShowCalibrationModal] = useState(false);
  const [exportResult, setExportResult] = useState<{
    desktopUrl: string;
    lockScreenUrl: string;
    width: number;
    height: number;
    initialChoice: 'desktop' | 'lockscreen' | 'both';
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Carrega public/packs.json e public/templates.json dinamicamente
  useEffect(() => {
    let active = true;
    loadStylePacks().then((loaded) => {
      if (active) {
        setPacks(loaded);
        setPacksLoading(false);
      }
    });
    loadWallpaperTemplates().then((loaded) => {
      if (active) {
        setTemplates(loaded);
        setTemplatesLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isLockScreen = editorMode === 'lockscreen';
  const activeItems = isLockScreen ? lockScreen.items : desktopItems;
  const activeBackground = isLockScreen ? lockScreen.background : config.background;
  const currentPast = pastMap[editorMode];
  const currentFuture = futureMap[editorMode];

  const customObjectsPack = useMemo(
    () => buildCustomObjectsPack(customObjects),
    [customObjects],
  );
  const allPacks = useMemo(
    () => (customObjectsPack ? [customObjectsPack, ...packs] : packs),
    [customObjectsPack, packs],
  );

  const handleSaveCustomObject = useCallback(
    (obj: PackObject): { ok: boolean; error?: string } => {
      const next = [obj, ...customObjects];
      const saved = saveCustomObjects(next);
      if (!saved.ok) return saved;
      setCustomObjects(next);
      return { ok: true };
    },
    [customObjects],
  );

  const handleDeleteCustomObject = useCallback(
    (objectId: string) => {
      setCustomObjects((prev) => {
        const next = prev.filter((o) => o.id !== objectId);
        saveCustomObjects(next);
        return next;
      });
    },
    [],
  );

  const handleSaveConsent = useCallback((record: ConsentRecord) => {
    saveConsentRecord(record);
    setConsentRecord(record);
  }, []);

  const handleAllDataDeleted = useCallback(() => {
    const fresh = createStarterProject('Meu primeiro canto', true);
    setProjects([fresh]);
    setActiveProjectId(fresh.id);
    setConfig(fresh.config);
    setDesktopItems(fresh.items);
    setLockScreen(ensureLockScreen(fresh));
    setCustomObjects([]);
    setSelectedIds([]);
    setPastMap({ desktop: [], lockscreen: [] });
    setFutureMap({ desktop: [], lockscreen: [] });
    setConsentRecord(null);
    setLegalModalTab(null);
    setOnboardingDone(false);
    setShowOnboarding(false);
  }, []);

  const metrics = useMemo(
    () =>
      calculateGridMetrics(
        config.resolution,
        config.scale,
        config.iconSize,
        config.gridCalibration,
      ),
    [config.resolution, config.scale, config.iconSize, config.gridCalibration],
  );

  const modeRef = useRef(editorMode);
  modeRef.current = editorMode;
  const desktopItemsRef = useRef(desktopItems);
  desktopItemsRef.current = desktopItems;
  const lockScreenRef = useRef(lockScreen);
  lockScreenRef.current = lockScreen;
  const configRef = useRef(config);
  configRef.current = config;
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;
  const activeProjectIdRef = useRef(activeProjectId);
  activeProjectIdRef.current = activeProjectId;

  const setActiveItems = useCallback((updater: (prev: CanvasItem[]) => CanvasItem[]) => {
    if (modeRef.current === 'lockscreen') {
      setLockScreen((prev) => ({ ...prev, items: updater(prev.items) }));
    } else {
      setDesktopItems(updater);
    }
  }, []);

  // Salvamento automático das duas telas no localStorage
  useEffect(() => {
    setProjects((prev) => {
      const updated = prev.map((p) =>
        p.id === activeProjectId
          ? { ...p, config, items: desktopItems, lockScreen, updatedAt: Date.now() }
          : p,
      );
      persistProjectsState(updated, activeProjectId);
      return updated;
    });
  }, [config, desktopItems, lockScreen, activeProjectId]);

  const recordHistory = useCallback(() => {
    const mode = modeRef.current;
    const snapshot = cloneItems(
      mode === 'lockscreen' ? lockScreenRef.current.items : desktopItemsRef.current,
    );
    setPastMap((prev) => ({
      ...prev,
      [mode]: [...prev[mode].slice(-(HISTORY_LIMIT - 1)), snapshot],
    }));
    setFutureMap((prev) => ({ ...prev, [mode]: [] }));
  }, []);

  const refreshActiveThumbnail = useCallback(() => {
    const thumb = generateProjectThumbnail(desktopItemsRef.current, configRef.current);
    if (!thumb) return;
    setProjects((prev) => {
      const updated = prev.map((p) =>
        p.id === activeProjectIdRef.current ? { ...p, thumbnail: thumb } : p,
      );
      persistProjectsState(updated, activeProjectIdRef.current);
      return updated;
    });
  }, []);

  // Trocar entre abas Área de trabalho / Tela de bloqueio
  const handleSwitchMode = (nextMode: EditorMode) => {
    if (nextMode === editorMode) return;
    setEditorMode(nextMode);
    setSelectedIds([]);
  };

  // Reencaixa zonas da Área de trabalho e reescala Tela de bloqueio quando a resolução muda
  const handleUpdateConfig = useCallback((patch: Partial<WallpaperConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      const gridChanged =
        patch.resolution !== undefined ||
        patch.scale !== undefined ||
        patch.iconSize !== undefined ||
        patch.gridCalibration !== undefined;
      if (gridChanged) {
        const oldMetrics = calculateGridMetrics(
          prev.resolution,
          prev.scale,
          prev.iconSize,
          prev.gridCalibration,
        );
        const tempNextMetrics = calculateGridMetrics(
          next.resolution,
          next.scale,
          next.iconSize,
          next.gridCalibration,
        );
        const rx = tempNextMetrics.canvasWidth / oldMetrics.canvasWidth;
        const ry = tempNextMetrics.canvasHeight / oldMetrics.canvasHeight;

        if (
          patch.resolution !== undefined &&
          prev.gridCalibration &&
          patch.gridCalibration === undefined
        ) {
          next.gridCalibration = {
            cellWidth: Math.max(40, Math.round(prev.gridCalibration.cellWidth * rx)),
            cellHeight: Math.max(40, Math.round(prev.gridCalibration.cellHeight * ry)),
            marginX: Math.max(0, Math.round(prev.gridCalibration.marginX * rx)),
            marginY: Math.max(0, Math.round(prev.gridCalibration.marginY * ry)),
          };
        }

        const newMetrics = calculateGridMetrics(
          next.resolution,
          next.scale,
          next.iconSize,
          next.gridCalibration,
        );

        setDesktopItems((current) =>
          current.map((it) => {
            if (it.category === 'zonas') {
              const col = Math.round((it.x - oldMetrics.marginX) / oldMetrics.cellWidth);
              const row = Math.round((it.y - oldMetrics.marginY) / oldMetrics.cellHeight);
              const colSpan = Math.max(1, Math.round(it.width / oldMetrics.cellWidth));
              const rowSpan = Math.max(1, Math.round(it.height / oldMetrics.cellHeight));
              const snapped = snapRectToGrid(
                newMetrics.marginX + col * newMetrics.cellWidth,
                newMetrics.marginY + row * newMetrics.cellHeight,
                colSpan * newMetrics.cellWidth,
                rowSpan * newMetrics.cellHeight,
                newMetrics,
              );
              return {
                ...it,
                x: snapped.x,
                y: snapped.y,
                width: snapped.width,
                height: snapped.height,
              };
            }
            return {
              ...it,
              x: Math.round(it.x * rx),
              y: Math.round(it.y * ry),
              width: Math.round(it.width * rx),
              height: Math.round(it.height * ry),
            };
          }),
        );

        if (patch.resolution !== undefined) {
          setLockScreen((curr) => ({
            ...curr,
            items: curr.items.map((it) => ({
              ...it,
              x: Math.round(it.x * rx),
              y: Math.round(it.y * ry),
              width: Math.round(it.width * rx),
              height: Math.round(it.height * ry),
            })),
          }));
        }
      }
      return next;
    });
  }, []);

  const handleUpdateBackground = useCallback((patch: Partial<BackgroundConfig>) => {
    if (modeRef.current === 'lockscreen') {
      setLockScreen((prev) => ({
        ...prev,
        background: { ...prev.background, ...patch },
      }));
    } else {
      setConfig((prev) => ({
        ...prev,
        background: { ...prev.background, ...patch },
      }));
    }
  }, []);

  // Copiar fundo e paleta de cores da Área de trabalho para a Tela de bloqueio
  const handleCopyDesktopStyle = useCallback(() => {
    recordHistory();
    const deskBg = configRef.current.background;
    const sampleMind = desktopItemsRef.current.find((it) => it.category === 'mente');
    const sampleDecor = desktopItemsRef.current.find(
      (it) => it.category === 'decoracao' && it.kind !== 'linha',
    );
    const sampleZone = desktopItemsRef.current.find((it) => it.category === 'zonas');

    setLockScreen((prev) => ({
      ...prev,
      background: { ...deskBg },
      items: prev.items.map((it) => {
        if (it.category === 'mente' && sampleMind) {
          return {
            ...it,
            accentColor: sampleMind.accentColor,
            textColor: sampleMind.textColor,
          };
        }
        if (it.category === 'decoracao') {
          if (it.kind === 'circulo' && sampleMind) {
            return { ...it, color: sampleMind.accentColor, accentColor: sampleMind.textColor };
          }
          if ((it.kind === 'arco' || it.kind === 'retangulo') && (sampleDecor || sampleZone)) {
            return {
              ...it,
              color: sampleZone?.color ?? sampleDecor?.color ?? it.color,
              accentColor: sampleZone?.accentColor ?? sampleDecor?.accentColor ?? it.accentColor,
            };
          }
        }
        return it;
      }),
    }));

    setStyleCopiedHint(true);
    setTimeout(() => setStyleCopiedHint(false), 1800);
  }, [recordHistory]);

  const handleUpdateItem = useCallback(
    (id: string, patch: Partial<CanvasItem>, saveHistory = false) => {
      if (saveHistory) recordHistory();
      if (Object.keys(patch).length === 0) return;
      setActiveItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    },
    [recordHistory, setActiveItems],
  );

  const handleBatchUpdateSelected = useCallback(
    (patch: Partial<CanvasItem>, saveHistory = false) => {
      const sel = selectedIdsRef.current;
      if (sel.length === 0) return;
      if (saveHistory) recordHistory();
      setActiveItems((prev) => prev.map((it) => (sel.includes(it.id) ? { ...it, ...patch } : it)));
    },
    [recordHistory, setActiveItems],
  );

  const handleBatchMove = useCallback(
    (updates: Array<{ id: string; x: number; y: number }>) => {
      const map = new Map(updates.map((u) => [u.id, u]));
      setActiveItems((prev) =>
        prev.map((it) => {
          const u = map.get(it.id);
          return u ? { ...it, x: u.x, y: u.y } : it;
        }),
      );
    },
    [setActiveItems],
  );

  const handleResizeZoneCells = useCallback(
    (id: string, cols: number, rows: number) => {
      recordHistory();
      setActiveItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          const snapped = snapRectToGrid(
            it.x,
            it.y,
            cols * metrics.cellWidth,
            rows * metrics.cellHeight,
            metrics,
          );
          return {
            ...it,
            x: snapped.x,
            y: snapped.y,
            width: snapped.width,
            height: snapped.height,
          };
        }),
      );
    },
    [metrics, recordHistory, setActiveItems],
  );

  const handleAddPackObject = useCallback(
    (pack: StylePack, obj: PackObject, dropX?: number, dropY?: number) => {
      const mode = modeRef.current;
      const list =
        mode === 'lockscreen' ? lockScreenRef.current.items : desktopItemsRef.current;
      recordHistory();
      const offset = (list.length % 5) * 28;
      let item = instantiatePackObject(pack, obj, metrics);

      item = {
        ...item,
        x:
          dropX !== undefined
            ? dropX
            : mode === 'desktop' && item.category === 'zonas'
              ? metrics.marginX + (list.length % 3) * metrics.cellWidth
              : Math.round(metrics.canvasWidth * 0.42 + offset),
        y:
          dropY !== undefined
            ? dropY
            : mode === 'desktop' && item.category === 'zonas'
              ? metrics.marginY + (list.length % 3) * metrics.cellHeight
              : Math.round(metrics.canvasHeight * (mode === 'lockscreen' ? 0.44 : 0.32) + offset),
      };

      if (mode === 'desktop' && item.category === 'zonas') {
        const snapped = snapRectToGrid(item.x, item.y, item.width, item.height, metrics);
        item = {
          ...item,
          x: snapped.x,
          y: snapped.y,
          width: snapped.width,
          height: snapped.height,
        };
      }

      setActiveItems((prev) => [...prev, item]);
      setSelectedIds([item.id]);
    },
    [metrics, recordHistory, setActiveItems],
  );

  const handleAddMindWidget = useCallback(
    (template: MindWidgetTemplate, dropX?: number, dropY?: number) => {
      const mode = modeRef.current;
      const list =
        mode === 'lockscreen' ? lockScreenRef.current.items : desktopItemsRef.current;
      recordHistory();
      const offset = (list.length % 5) * 26;
      const s = metrics.canvasWidth / 1920;
      const defaultW = Math.round(template.defaultWidth * s);
      const defaultH = Math.round(template.defaultHeight * s);
      const pos = {
        x:
          dropX !== undefined
            ? dropX
            : Math.round((metrics.canvasWidth - defaultW) / 2 + offset),
        y:
          dropY !== undefined
            ? dropY
            : Math.round(metrics.canvasHeight * (mode === 'lockscreen' ? 0.36 : 0.28) + offset),
      };
      const item = instantiateMindWidget(template, metrics, pos);
      setActiveItems((prev) => [...prev, item]);
      setSelectedIds([item.id]);
    },
    [metrics, recordHistory, setActiveItems],
  );

  const handleDeleteItem = useCallback(
    (id: string) => {
      recordHistory();
      setActiveItems((prev) => prev.filter((it) => it.id !== id));
      setSelectedIds((cur) => cur.filter((cid) => cid !== id));
    },
    [recordHistory, setActiveItems],
  );

  const handleDeleteSelected = useCallback(() => {
    const sel = selectedIdsRef.current;
    if (sel.length === 0) return;
    recordHistory();
    setActiveItems((prev) => prev.filter((it) => !sel.includes(it.id)));
    setSelectedIds([]);
  }, [recordHistory, setActiveItems]);

  const handleDuplicateSelected = useCallback(() => {
    const sel = selectedIdsRef.current;
    if (sel.length === 0) return;
    const list =
      modeRef.current === 'lockscreen' ? lockScreenRef.current.items : desktopItemsRef.current;
    const targets = list.filter((it) => sel.includes(it.id));
    if (targets.length === 0) return;

    recordHistory();
    const copies: CanvasItem[] = targets.map((target) => ({
      ...target,
      id: createItemId(),
      checklist: [...target.checklist],
      highlightedDays: target.highlightedDays ? [...target.highlightedDays] : undefined,
      moodboardImages: target.moodboardImages ? [...target.moodboardImages] : undefined,
      locked: false,
      x: Math.round(
        target.x +
          (modeRef.current === 'desktop' && target.category === 'zonas'
            ? metrics.cellWidth
            : 28),
      ),
      y: Math.round(
        target.y +
          (modeRef.current === 'desktop' && target.category === 'zonas'
            ? metrics.cellHeight
            : 28),
      ),
    }));
    setActiveItems((prev) => [...prev, ...copies]);
    setSelectedIds(copies.map((c) => c.id));
  }, [metrics, recordHistory, setActiveItems]);

  const handleReorderLayer = useCallback(
    (id: string, action: 'front' | 'forward' | 'backward' | 'back') => {
      recordHistory();
      setActiveItems((prev) => {
        const idx = prev.findIndex((it) => it.id === id);
        if (idx === -1) return prev;
        const copy = [...prev];
        const [item] = copy.splice(idx, 1);
        if (action === 'front') copy.push(item);
        else if (action === 'back') copy.unshift(item);
        else if (action === 'forward') copy.splice(Math.min(copy.length, idx + 1), 0, item);
        else if (action === 'backward') copy.splice(Math.max(0, idx - 1), 0, item);
        return copy;
      });
    },
    [recordHistory, setActiveItems],
  );

  const handleApplyTemplate = useCallback(
    (template: TemplatePreset) => {
      recordHistory();
      setConfig((prev) => ({
        ...prev,
        background: { ...template.background },
      }));
      setDesktopItems(template.buildItems(metrics));
      setSelectedIds([]);
    },
    [metrics, recordHistory],
  );

  const handleUndo = useCallback(() => {
    const mode = modeRef.current;
    setPastMap((prev) => {
      const stack = prev[mode];
      if (stack.length === 0) return prev;
      const previous = stack[stack.length - 1];
      const currentSnapshot = cloneItems(
        mode === 'lockscreen' ? lockScreenRef.current.items : desktopItemsRef.current,
      );
      setFutureMap((f) => ({
        ...f,
        [mode]: [currentSnapshot, ...f[mode].slice(0, HISTORY_LIMIT - 1)],
      }));
      if (mode === 'lockscreen') {
        setLockScreen((ls) => ({ ...ls, items: previous }));
      } else {
        setDesktopItems(previous);
      }
      setSelectedIds((cur) => cur.filter((id) => previous.some((it) => it.id === id)));
      return { ...prev, [mode]: stack.slice(0, -1) };
    });
  }, []);

  const handleRedo = useCallback(() => {
    const mode = modeRef.current;
    setFutureMap((prev) => {
      const stack = prev[mode];
      if (stack.length === 0) return prev;
      const next = stack[0];
      const currentSnapshot = cloneItems(
        mode === 'lockscreen' ? lockScreenRef.current.items : desktopItemsRef.current,
      );
      setPastMap((p) => ({
        ...p,
        [mode]: [...p[mode].slice(-(HISTORY_LIMIT - 1)), currentSnapshot],
      }));
      if (mode === 'lockscreen') {
        setLockScreen((ls) => ({ ...ls, items: next }));
      } else {
        setDesktopItems(next);
      }
      setSelectedIds((cur) => cur.filter((id) => next.some((it) => it.id === id)));
      return { ...prev, [mode]: stack.slice(1) };
    });
  }, []);

  // Gerenciamento de projetos salvos
  const handleOpenProjectsModal = () => {
    refreshActiveThumbnail();
    setShowProjectsModal(true);
  };

  const applyProjectToState = (proj: SavedProject) => {
    setActiveProjectId(proj.id);
    setConfig(proj.config);
    setDesktopItems(proj.items);
    setLockScreen(ensureLockScreen(proj));
    setSelectedIds([]);
    setPastMap({ desktop: [], lockscreen: [] });
    setFutureMap({ desktop: [], lockscreen: [] });
    setZoomMode('fit');
  };

  const handleOpenProject = (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target || id === activeProjectId) return;
    applyProjectToState(target);
  };

  const handleCreateProject = (name: string, withTemplate: boolean) => {
    const newProj = createStarterProject(name, withTemplate);
    newProj.thumbnail = generateProjectThumbnail(newProj.items, newProj.config);
    setProjects((prev) => {
      const updated = [newProj, ...prev];
      persistProjectsState(updated, newProj.id);
      return updated;
    });
    applyProjectToState(newProj);
  };

  const commitNewProject = (newProj: SavedProject) => {
    markOnboardingDone();
    setOnboardingDone(true);
    setShowOnboarding(false);
    setEditorMode('desktop');
    newProj.thumbnail = generateProjectThumbnail(newProj.items, newProj.config);
    setProjects((prev) => {
      const updated = [newProj, ...prev];
      persistProjectsState(updated, newProj.id);
      return updated;
    });
    applyProjectToState(newProj);
  };

  const handleStartFromTemplate = (tpl: WallpaperTemplateDef) => {
    const newProj = buildProjectFromTemplate(tpl, packs);
    commitNewProject(newProj);
  };

  const handleCompleteWizard = (params: {
    resolution: WallpaperConfig['resolution'];
    scale: WallpaperConfig['scale'];
    iconSize: WallpaperConfig['iconSize'];
    template: WallpaperTemplateDef;
    selectedAreaIds: string[];
  }) => {
    const newProj = buildProjectFromWizard({ ...params, packs });
    commitNewProject(newProj);
  };

  const handleRenameProject = (id: string, name: string) => {
    setProjects((prev) => {
      const updated = prev.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p));
      persistProjectsState(updated, activeProjectId);
      return updated;
    });
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => {
      let remaining = prev.filter((p) => p.id !== id);
      if (remaining.length === 0) {
        remaining = [createStarterProject('Novo canto', false)];
      }
      if (id === activeProjectId) {
        const nextActive = remaining[0];
        applyProjectToState(nextActive);
        persistProjectsState(remaining, nextActive.id);
      } else {
        persistProjectsState(remaining, activeProjectId);
      }
      return remaining;
    });
  };

  // Atalhos de teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (mod && key === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (mod && key === 'd' && selectedIdsRef.current.length > 0) {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }

      if (e.key === 'Escape') {
        setSelectedIds([]);
        setExportResult(null);
        setShowProjectsModal(false);
        setShowImportObjectModal(false);
        setLegalModalTab(null);
        return;
      }

      const sel = selectedIdsRef.current;
      if (sel.length === 0) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      const stepX = e.shiftKey ? metrics.cellWidth : 1;
      const stepY = e.shiftKey ? metrics.cellHeight : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -stepX;
      else if (e.key === 'ArrowRight') dx = stepX;
      else if (e.key === 'ArrowUp') dy = -stepY;
      else if (e.key === 'ArrowDown') dy = stepY;
      else return;

      const currentList =
        modeRef.current === 'lockscreen' ? lockScreenRef.current.items : desktopItemsRef.current;
      const hasUnlocked = currentList.some((it) => sel.includes(it.id) && !it.locked);
      if (!hasUnlocked) return;

      e.preventDefault();
      recordHistory();
      setActiveItems((prev) =>
        prev.map((it) =>
          sel.includes(it.id) && !it.locked
            ? { ...it, x: Math.round(it.x + dx), y: Math.round(it.y + dy) }
            : it,
        ),
      );
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    metrics,
    handleUndo,
    handleRedo,
    handleDeleteSelected,
    handleDuplicateSelected,
    recordHistory,
    setActiveItems,
  ]);

  const handleExportPng = async () => {
    setIsExporting(true);
    try {
      const [desktopUrl, lockScreenUrl] = await Promise.all([
        renderWallpaperToDataUrlAsync(
          desktopItemsRef.current,
          configRef.current.background,
          metrics,
          1,
        ),
        renderWallpaperToDataUrlAsync(
          lockScreenRef.current.items,
          lockScreenRef.current.background,
          metrics,
          1,
        ),
      ]);
      setExportResult({
        desktopUrl,
        lockScreenUrl,
        width: metrics.canvasWidth,
        height: metrics.canvasHeight,
        initialChoice: modeRef.current === 'lockscreen' ? 'lockscreen' : 'desktop',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleZoomChange = useCallback((mode: 'fit' | 'manual', zoomValue: number) => {
    setZoomMode(mode);
    setManualZoom(zoomValue);
  }, []);

  return (
    <div className="h-full w-full flex flex-col bg-[#0C0E12] text-[#F1F5F9] overflow-hidden">
      {/* Barra superior com abas Área de trabalho | Tela de bloqueio */}
      <header className="h-14 shrink-0 px-4 bg-[#13161C] border-b border-[#232834] flex items-center justify-between gap-3">
        {/* Marca + Meus projetos */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-6 h-6 rounded-md bg-[#E09F3E]/15 border border-[#E09F3E]/40 flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#E09F3E]" />
            </div>
            <h1 className="text-[15.5px] font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0">
              Meu Canto
            </h1>
          </div>

          <span className="h-5 w-px bg-[#232834] shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={handleOpenProjectsModal}
            className="px-2.5 py-1.5 rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#384152] text-[12px] font-medium text-[#CBD5E1] hover:text-[#F1F5F9] flex items-center gap-1.5 transition-colors whitespace-nowrap max-w-[165px]"
            title="Gerenciar projetos salvos"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#E09F3E] shrink-0" />
            <span className="truncate">{activeProject?.name ?? 'Meus projetos'}</span>
          </button>
        </div>

        {/* Abas de modo (Área de trabalho / Tela de bloqueio) */}
        <div
          className="flex items-center p-0.5 rounded-lg bg-[#0C0E12] border border-[#232834] shrink-0"
          role="tablist"
          aria-label="Modo de edição"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isLockScreen}
            onClick={() => handleSwitchMode('desktop')}
            className={`px-3 py-1.5 rounded-md text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              !isLockScreen
                ? 'bg-[#222834] text-[#F1F5F9]'
                : 'text-[#8E98A8] hover:text-[#CBD5E1]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            Área de trabalho
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isLockScreen}
            onClick={() => handleSwitchMode('lockscreen')}
            className={`px-3 py-1.5 rounded-md text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              isLockScreen
                ? 'bg-[#222834] text-[#F1F5F9]'
                : 'text-[#8E98A8] hover:text-[#CBD5E1]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Tela de bloqueio
          </button>
        </div>

        {/* Ferramentas do editor + Exportar */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-lg bg-[#0C0E12] border border-[#232834] p-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={currentPast.length === 0}
              title={`Desfazer (Ctrl+Z) · ${currentPast.length} ações`}
              className="p-1.5 rounded-md text-[#CBD5E1] hover:bg-[#1E232D] disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={currentFuture.length === 0}
              title={`Refazer (Ctrl+Y) · ${currentFuture.length} ações`}
              className="p-1.5 rounded-md text-[#CBD5E1] hover:bg-[#1E232D] disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {!isLockScreen ? (
            <>
              <button
                type="button"
                onClick={() => handleUpdateConfig({ showGrid: !config.showGrid })}
                className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  config.showGrid
                    ? 'border-[#3A4860] bg-[#1A212E] text-[#E2E8F0]'
                    : 'border-[#232834] bg-[#181C24] text-[#8E98A8] hover:text-[#E2E8F0]'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                {config.showGrid ? 'Ocultar grid' : 'Mostrar grid'}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleUpdateConfig({ showPreviewIcons: !config.showPreviewIcons })
                }
                className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  config.showPreviewIcons
                    ? 'border-[#E09F3E]/70 bg-[#1F1C16] text-[#FDE68A]'
                    : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                }`}
              >
                {config.showPreviewIcons ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                Prévia
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCopyDesktopStyle}
                title="Copiar fundo e cores da Área de trabalho"
                className="px-2.5 py-1.5 rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#E09F3E]/55 text-[12px] font-medium text-[#CBD5E1] hover:text-[#FDE68A] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5 text-[#E09F3E]" />
                {styleCopiedHint ? 'Estilo copiado!' : 'Copiar estilo'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setLockScreen((prev) => ({ ...prev, showZones: !prev.showZones }))
                }
                className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  lockScreen.showZones
                    ? 'border-[#3A4860] bg-[#1A212E] text-[#E2E8F0]'
                    : 'border-[#232834] bg-[#181C24] text-[#8E98A8] hover:text-[#E2E8F0]'
                }`}
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                {lockScreen.showZones ? 'Ocultar áreas' : 'Mostrar áreas'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setLockScreen((prev) => ({ ...prev, showPreview: !prev.showPreview }))
                }
                className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  lockScreen.showPreview
                    ? 'border-[#E09F3E]/70 bg-[#1F1C16] text-[#FDE68A]'
                    : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                }`}
              >
                {lockScreen.showPreview ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                Prévia
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleExportPng}
            disabled={isExporting}
            className="ml-1 px-3.5 py-1.5 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] disabled:opacity-60 text-[#0C0E12] text-[12.5px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Gerando...' : 'Exportar'}
          </button>
        </div>
      </header>

      {/* Área de trabalho em 3 colunas */}
      <main className="flex-1 min-h-0 flex overflow-hidden">
        <LeftSidebar
          editorMode={editorMode}
          packs={allPacks}
          packsLoading={packsLoading}
          background={activeBackground}
          onAddPackObject={(pack, obj) => handleAddPackObject(pack, obj)}
          onAddMindWidget={(tpl) => handleAddMindWidget(tpl)}
          onApplyBackground={(bg) => handleUpdateBackground(bg)}
          onApplyTemplate={handleApplyTemplate}
          onOpenImportObject={() => setShowImportObjectModal(true)}
          onDeleteCustomObject={handleDeleteCustomObject}
          onOpenLegal={(tab) => setLegalModalTab(tab)}
        />

        <WorkspaceCanvas
          editorMode={editorMode}
          packs={allPacks}
          background={activeBackground}
          showLockZones={lockScreen.showZones}
          lockZoneOpacity={lockScreen.zoneOpacity}
          showLockPreview={lockScreen.showPreview}
          items={activeItems}
          selectedIds={selectedIds}
          config={config}
          metrics={metrics}
          zoomMode={zoomMode}
          manualZoom={manualZoom}
          onZoomChange={handleZoomChange}
          onSetSelection={setSelectedIds}
          onRecordHistory={recordHistory}
          onUpdateItem={handleUpdateItem}
          onBatchMove={handleBatchMove}
          onDropPackObject={(pack, obj, x, y) => handleAddPackObject(pack, obj, x, y)}
          onDropMindWidget={(tpl, x, y) => handleAddMindWidget(tpl, x, y)}
        />

        <RightPanel
          editorMode={editorMode}
          activeBackground={activeBackground}
          lockZoneOpacity={lockScreen.zoneOpacity}
          config={config}
          metrics={metrics}
          items={activeItems}
          selectedIds={selectedIds}
          onUpdateConfig={handleUpdateConfig}
          onUpdateBackground={handleUpdateBackground}
          onUpdateLockZoneOpacity={(value) =>
            setLockScreen((prev) => ({ ...prev, zoneOpacity: value }))
          }
          onCopyDesktopStyle={handleCopyDesktopStyle}
          onSetSelection={setSelectedIds}
          onUpdateItem={handleUpdateItem}
          onBatchUpdateSelected={handleBatchUpdateSelected}
          onResizeZoneCells={handleResizeZoneCells}
          onDeleteSelected={handleDeleteSelected}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteItem={handleDeleteItem}
          onReorderLayer={handleReorderLayer}
          onOpenCalibration={() => setShowCalibrationModal(true)}
          onResetCalibration={() => handleUpdateConfig({ gridCalibration: null })}
        />
      </main>

      {/* Tela Meus projetos */}
      {showProjectsModal && (
        <ProjectsModal
          projects={projects}
          activeProjectId={activeProjectId}
          onClose={() => setShowProjectsModal(false)}
          onOpenProject={handleOpenProject}
          onCreateProject={handleCreateProject}
          onOpenTemplates={() => {
            setOnboardingStage('templates');
            setShowOnboarding(true);
          }}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
        />
      )}

      {/* Experiência de primeiro uso (tela inicial, galeria de templates e assistente) */}
      {showOnboarding && (
        <OnboardingFlow
          initialStage={onboardingStage}
          canClose={onboardingDone}
          templates={templates}
          templatesLoading={templatesLoading}
          packs={packs}
          onClose={() => setShowOnboarding(false)}
          onStartFromTemplate={handleStartFromTemplate}
          onCompleteWizard={handleCompleteWizard}
        />
      )}

      {/* Modal de calibração precisa do grid com print */}
      {showCalibrationModal && (
        <GridCalibrationModal
          metrics={metrics}
          currentCalibration={config.gridCalibration}
          onClose={() => setShowCalibrationModal(false)}
          onApplyCalibration={(calibration) =>
            handleUpdateConfig({ gridCalibration: calibration, showGrid: true })
          }
        />
      )}

      {/* Modal de importação para Meus objetos */}
      {showImportObjectModal && (
        <ImportObjectModal
          defaultCategory={isLockScreen ? 'decoracao' : 'zonas'}
          onClose={() => setShowImportObjectModal(false)}
          onSaveObject={handleSaveCustomObject}
        />
      )}

      {/* Modal de privacidade, termos, licenças e direitos LGPD */}
      {legalModalTab && (
        <LegalPrivacyModal
          initialTab={legalModalTab}
          consentRecord={consentRecord}
          onSaveConsent={handleSaveConsent}
          onAllDataDeleted={handleAllDataDeleted}
          onClose={() => setLegalModalTab(null)}
        />
      )}

      {/* Aviso discreto de privacidade e armazenamento local (exibido até o usuário decidir) */}
      {!consentRecord && !showOnboarding && (
        <ConsentBanner
          onSaveConsent={handleSaveConsent}
          onOpenLegal={(tab) => setLegalModalTab(tab)}
        />
      )}

      {/* Modal de exportação (Área de trabalho, Tela de bloqueio ou ZIP) */}
      {exportResult && (
        <ExportModal
          projectName={activeProject?.name ?? 'Meu Canto'}
          initialChoice={exportResult.initialChoice}
          width={exportResult.width}
          height={exportResult.height}
          desktopUrl={exportResult.desktopUrl}
          lockScreenUrl={exportResult.lockScreenUrl}
          onClose={() => setExportResult(null)}
        />
      )}
    </div>
  );
}
