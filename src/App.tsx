import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Brightness, THEMES } from './theme';
import {
  DocumentModel,
  PageItem,
  RightPanelTab,
  ScreenMode,
  ToolId,
  Unit,
  ViewOptions,
} from './model/types';
import { createBlankDocument, createSampleMagazine, PLACEHOLDER_TEXT } from './model/sample';
import { exportDocumentJson, exportSpreadPng, exportSpreadSvg } from './model/export';
import { TopBar } from './components/TopBar';
import { ToolBar } from './components/ToolBar';
import { CanvasStage } from './components/CanvasStage';
import { RightPanels } from './components/RightPanels';
import { StatusBar } from './components/StatusBar';
import { ExportDialog, NewDocumentDialog, StartScreen } from './components/Dialogs';
import {
  ActiveWorkspace,
  compareVersions,
  computeLauncherView,
  DEFAULT_INSTALLED_VERSIONS,
  fetchLatestGitHubRelease,
  InstalledVersionsMap,
  LatestReleaseInfo,
  LAUNCHER_ICON_SRC,
  LAUNCHER_VERSION,
  LauncherRowState,
  MANAGED_APPS,
  pickWindowsReleaseAsset,
  readWorkspaceFromLocation,
  SelfUpdateState,
  SuiteAppId,
} from './launcher/types';
import { PatronusLauncher } from './launcher/PatronusLauncher';
import { LoginScreen } from './launcher/LoginScreen';
import { PatronusPdfWorkspace, PatronusPhotoWorkspace } from './launcher/SuiteMiniApps';
import {
  AuthAndLicenseResult,
  createEmptyLicenseMap,
  fetchUserLicenses,
  LicenseMap,
  signOutFromSupabase,
  UserSession,
} from './launcher/auth';

const STORAGE_THEME_KEY = 'patronusdesign.brightness';
const STORAGE_INSTALLED_KEY = 'patronuslauncher.installed.v0214';

function createInitialRows(): Record<SuiteAppId, LauncherRowState> {
  return {
    design: { loading: true, view: null, progress: null, note: null },
    pdf: { loading: true, view: null, progress: null, note: null },
    photo: { loading: true, view: null, progress: null, note: null },
  };
}

function cloneDoc(doc: DocumentModel): DocumentModel {
  return JSON.parse(JSON.stringify(doc)) as DocumentModel;
}

export function App() {
  const [brightness, setBrightness] = useState<Brightness>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY) as Brightness | null;
      if (saved && saved in THEMES) return saved;
    } catch {
      // ignore storage errors
    }
    return 'mediumDark';
  });

  const theme = THEMES[brightness];

  const [activeWorkspace, setActiveWorkspace] = useState<ActiveWorkspace>(() =>
    readWorkspaceFromLocation()
  );

  useEffect(() => {
    const onHashChange = () => {
      setActiveWorkspace(readWorkspaceFromLocation());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const appMeta = MANAGED_APPS.find((a) => a.id === activeWorkspace);
    document.title = appMeta ? appMeta.name : 'Patronus Creative Suite';
    const iconHref = appMeta ? appMeta.iconSrc : LAUNCHER_ICON_SRC;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = iconHref;
  }, [activeWorkspace]);
  const [installedVersions, setInstalledVersions] = useState<InstalledVersionsMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_INSTALLED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<InstalledVersionsMap>;
        return {
          design:
            typeof parsed.design === 'string' || parsed.design === null
              ? parsed.design
              : DEFAULT_INSTALLED_VERSIONS.design,
          pdf:
            typeof parsed.pdf === 'string' || parsed.pdf === null
              ? parsed.pdf
              : DEFAULT_INSTALLED_VERSIONS.pdf,
          photo:
            typeof parsed.photo === 'string' || parsed.photo === null
              ? parsed.photo
              : DEFAULT_INSTALLED_VERSIONS.photo,
        };
      }
    } catch {
      // ignore storage errors
    }
    return { ...DEFAULT_INSTALLED_VERSIONS };
  });

  const installedRef = useRef<InstalledVersionsMap>(installedVersions);
  installedRef.current = installedVersions;

  const [launcherRows, setLauncherRows] = useState<Record<SuiteAppId, LauncherRowState>>(createInitialRows);
  const [latestReleases, setLatestReleases] = useState<Record<SuiteAppId, LatestReleaseInfo | null>>({
    design: null,
    pdf: null,
    photo: null,
  });
  const [selfUpdateState, setSelfUpdateState] = useState<SelfUpdateState>({ kind: 'unknown' });
  const [launcherWorking, setLauncherWorking] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INSTALLED_KEY, JSON.stringify(installedVersions));
    } catch {
      // ignore storage errors
    }
  }, [installedVersions]);

  const [session, setSession] = useState<UserSession | null>(null);
  const [licenses, setLicenses] = useState<LicenseMap>(createEmptyLicenseMap);
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const sessionRef = useRef<UserSession | null>(session);
  sessionRef.current = session;

  const isDesktopHost = typeof window !== 'undefined' && Boolean(window.patronusDesktop);

  useEffect(() => {
    const bridge = window.patronusDesktop;
    if (!bridge) return;
    const unsubscribe = bridge.onInstallProgress(({ appId, label, fraction }) => {
      setLauncherRows((prev) => ({
        ...prev,
        [appId]: {
          ...prev[appId],
          progress: { label, fraction },
        },
      }));
    });
    return unsubscribe;
  }, []);

  const refreshLauncher = useCallback((forceRefresh = false) => {
    setLauncherRows((prev) => ({
      design: { ...prev.design, loading: true },
      pdf: { ...prev.pdf, loading: true },
      photo: { ...prev.photo, loading: true },
    }));

    const activeSession = sessionRef.current;
    if (activeSession && !activeSession.previewMode) {
      void fetchUserLicenses(activeSession)
        .then((nextLicenses) => {
          setLicenses(nextLicenses);
          setLicenseError(null);
        })
        .catch((err: unknown) => {
          setLicenseError(
            err instanceof Error ? err.message : 'Unable to refresh license entitlements.'
          );
        });
    }

    const syncInstalled = window.patronusDesktop
      ? window.patronusDesktop.detectInstalled().then((detected) => {
          setInstalledVersions(detected);
          installedRef.current = detected;
        })
      : Promise.resolve();

    void syncInstalled.finally(() => {
      MANAGED_APPS.forEach((app) => {
        void fetchLatestGitHubRelease(app.repo, forceRefresh)
          .then((release) => {
            setLatestReleases((prev) => ({ ...prev, [app.id]: release }));
            const installed = installedRef.current[app.id];
            const view = computeLauncherView(app, installed, release);
            setLauncherRows((prev) => ({
              ...prev,
              [app.id]: {
                ...prev[app.id],
                loading: false,
                view: { ok: true, value: view },
              },
            }));

            // Mirror check_self() against darcon2k12345/designcraft
            if (app.id === 'design' && release) {
              const launcherAsset = release.assets.find(
                (a) =>
                  a.name.startsWith('patronus-launcher-') &&
                  !a.name.includes('-cli-') &&
                  a.name.endsWith('.exe')
              );
              if (launcherAsset && compareVersions(release.version, LAUNCHER_VERSION) > 0) {
                setSelfUpdateState({
                  kind: 'available',
                  version: release.version,
                  downloadUrl: launcherAsset.browserDownloadUrl,
                });
              } else {
                setSelfUpdateState({ kind: 'unknown' });
              }
            }
          })
          .catch((err: unknown) => {
            const message = err instanceof Error ? err.message : String(err);
            setLauncherRows((prev) => ({
              ...prev,
              [app.id]: {
                ...prev[app.id],
                loading: false,
                view: { ok: false, error: message },
              },
            }));
          });
      });
    });
  }, []);

  const handleAuthenticated = useCallback(
    (result: AuthAndLicenseResult) => {
      setSession(result.session);
      sessionRef.current = result.session;
      setLicenses(result.licenses);
      setLicenseError(null);
      refreshLauncher(true);
    },
    [refreshLauncher]
  );

  const handleSignOut = useCallback(() => {
    const current = sessionRef.current;
    setSession(null);
    sessionRef.current = null;
    setLicenses(createEmptyLicenseMap());
    setLicenseError(null);
    void signOutFromSupabase(current);
  }, []);

  useEffect(() => {
    if (session) {
      refreshLauncher(false);
    }
  }, [session, refreshLauncher]);

  const [docs, setDocs] = useState<DocumentModel[]>(() => [createSampleMagazine()]);
  const [activeDocId, setActiveDocId] = useState<string>('doc-sample-quarterly');
  const [history, setHistory] = useState<{ past: DocumentModel[]; future: DocumentModel[] }>({
    past: [],
    future: [],
  });

  const [activeTool, setActiveTool] = useState<ToolId>('selection');
  const [selectedIds, setSelectedIds] = useState<string[]>(['s1-body-right']);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightPanelTab>('properties');
  const [strokeFront, setStrokeFront] = useState(false);

  const [zoom, setZoom] = useState(0.76);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [screenMode, setScreenMode] = useState<ScreenMode>('normal');
  const [viewOptions, setViewOptions] = useState<ViewOptions>({
    frameEdges: true,
    rulers: true,
    guides: true,
    smartGuides: true,
    baselineGrid: false,
    hiddenCharacters: false,
    textThreads: true,
  });

  const [showStartScreen, setShowStartScreen] = useState(false);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const fileJsonInputRef = useRef<HTMLInputElement | null>(null);
  const fileImageInputRef = useRef<HTMLInputElement | null>(null);

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeDocId) || docs[0],
    [docs, activeDocId]
  );

  const activeSpread = activeDoc.spreads[activeDoc.activeSpreadIndex] || activeDoc.spreads[0];
  const selectedItem =
    selectedIds.length === 1
      ? activeSpread.items.find((i) => i.id === selectedIds[0])
      : undefined;

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THEME_KEY, brightness);
    } catch {
      // ignore
    }
  }, [brightness]);

  // Fit active spread nicely into viewport on initial load or spread change
  const fitSpread = useCallback(() => {
    const el = viewportRef.current;
    if (!el || !activeSpread) return;
    const vw = el.clientWidth - 64;
    const vh = el.clientHeight - 64;
    const sw = activeSpread.pages.length * activeDoc.pageWidth;
    const sh = activeDoc.pageHeight;
    if (vw > 0 && vh > 0) {
      const nextZoom = Math.min(1.25, Math.max(0.3, Math.min(vw / sw, vh / sh)));
      setZoom(Math.round(nextZoom * 100) / 100);
      setPan({ x: 0, y: 0 });
    }
  }, [activeDoc.pageWidth, activeDoc.pageHeight, activeSpread]);

  useEffect(() => {
    if (activeWorkspace !== 'design') return;
    const timer = setTimeout(fitSpread, 60);
    return () => clearTimeout(timer);
  }, [activeWorkspace, activeDocId, activeDoc.activeSpreadIndex, fitSpread]);

  const mutateActiveDoc = useCallback(
    (updater: (draft: DocumentModel) => DocumentModel, recordHistory = true) => {
      setDocs((prevDocs) =>
        prevDocs.map((d) => {
          if (d.id !== activeDoc.id) return d;
          if (recordHistory) {
            setHistory((h) => ({
              past: [...h.past.slice(-29), cloneDoc(d)],
              future: [],
            }));
          }
          return updater(cloneDoc(d));
        })
      );
    },
    [activeDoc.id]
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      setDocs((prevDocs) => prevDocs.map((d) => (d.id === activeDoc.id ? previous : d)));
      return {
        past: h.past.slice(0, -1),
        future: [cloneDoc(activeDoc), ...h.future],
      };
    });
    flashStatus('Undo');
  }, [activeDoc, flashStatus]);

  const handleRedo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      setDocs((prevDocs) => prevDocs.map((d) => (d.id === activeDoc.id ? next : d)));
      return {
        past: [...h.past, cloneDoc(activeDoc)],
        future: h.future.slice(1),
      };
    });
    flashStatus('Redo');
  }, [activeDoc, flashStatus]);

  const handleUpdateItem = useCallback(
    (id: string, patch: Partial<PageItem>, recordHistory = true) => {
      mutateActiveDoc((draft) => {
        const sp = draft.spreads[draft.activeSpreadIndex];
        if (!sp) return draft;
        sp.items = sp.items.map((it) => (it.id === id ? { ...it, ...patch } : it));
        return draft;
      }, recordHistory);
    },
    [mutateActiveDoc]
  );

  const handleCreateItem = useCallback(
    (item: PageItem) => {
      mutateActiveDoc((draft) => {
        const sp = draft.spreads[draft.activeSpreadIndex];
        if (!sp) return draft;
        sp.items.push(item);
        return draft;
      }, true);
      setSelectedIds([item.id]);
      setActiveTool('selection');
      flashStatus(`Created ${item.name}`);
    },
    [mutateActiveDoc, flashStatus]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    mutateActiveDoc((draft) => {
      const sp = draft.spreads[draft.activeSpreadIndex];
      if (!sp) return draft;
      sp.items = sp.items.filter((i) => !selectedIds.includes(i.id) || i.locked);
      return draft;
    }, true);
    setSelectedIds([]);
    setEditingTextId(null);
    flashStatus('Deleted selection');
  }, [selectedIds, mutateActiveDoc, flashStatus]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const newIds: string[] = [];
    mutateActiveDoc((draft) => {
      const sp = draft.spreads[draft.activeSpreadIndex];
      if (!sp) return draft;
      const clones: PageItem[] = [];
      sp.items.forEach((it) => {
        if (selectedIds.includes(it.id)) {
          const cid = `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          newIds.push(cid);
          clones.push({
            ...it,
            id: cid,
            name: `${it.name} copy`,
            x: it.x + 18,
            y: it.y + 18,
            threadNextId: undefined,
            threadPrevId: undefined,
          });
        }
      });
      sp.items.push(...clones);
      return draft;
    }, true);
    if (newIds.length) setSelectedIds(newIds);
    flashStatus('Duplicated selection');
  }, [selectedIds, mutateActiveDoc, flashStatus]);

  const handleBringToFront = useCallback(() => {
    if (selectedIds.length === 0) return;
    mutateActiveDoc((draft) => {
      const sp = draft.spreads[draft.activeSpreadIndex];
      const stay = sp.items.filter((i) => !selectedIds.includes(i.id));
      const move = sp.items.filter((i) => selectedIds.includes(i.id));
      sp.items = [...stay, ...move];
      return draft;
    }, true);
  }, [selectedIds, mutateActiveDoc]);

  const handleSendToBack = useCallback(() => {
    if (selectedIds.length === 0) return;
    mutateActiveDoc((draft) => {
      const sp = draft.spreads[draft.activeSpreadIndex];
      const stay = sp.items.filter((i) => !selectedIds.includes(i.id));
      const move = sp.items.filter((i) => selectedIds.includes(i.id));
      sp.items = [...move, ...stay];
      return draft;
    }, true);
  }, [selectedIds, mutateActiveDoc]);

  const handleToggleLockSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    mutateActiveDoc((draft) => {
      const sp = draft.spreads[draft.activeSpreadIndex];
      sp.items = sp.items.map((i) => (selectedIds.includes(i.id) ? { ...i, locked: !i.locked } : i));
      return draft;
    }, true);
  }, [selectedIds, mutateActiveDoc]);

  const handleFillPlaceholder = useCallback(() => {
    if (!selectedItem || selectedItem.kind !== 'text') return;
    handleUpdateItem(
      selectedItem.id,
      { text: `${PLACEHOLDER_TEXT}\n\n${PLACEHOLDER_TEXT}` },
      true
    );
    flashStatus('Filled with placeholder text');
  }, [selectedItem, handleUpdateItem, flashStatus]);

  const handleApplySwatch = useCallback(
    (swatchName: string) => {
      if (!selectedItem) return;
      if (strokeFront) {
        handleUpdateItem(
          selectedItem.id,
          { stroke: swatchName, strokeWeight: swatchName === '[None]' ? 0 : Math.max(1, selectedItem.strokeWeight) },
          true
        );
      } else {
        handleUpdateItem(selectedItem.id, { fill: swatchName }, true);
      }
      flashStatus(`Applied ${swatchName} to ${strokeFront ? 'stroke' : 'fill'}`);
    },
    [selectedItem, strokeFront, handleUpdateItem, flashStatus]
  );

  const handleApplyParagraphStyle = useCallback(
    (styleName: string) => {
      if (!selectedItem || selectedItem.kind !== 'text') return;
      const st = activeDoc.paragraphStyles.find((s) => s.name === styleName);
      if (!st) return;
      handleUpdateItem(
        selectedItem.id,
        {
          paragraphStyle: st.name,
          fontFamily: st.fontFamily,
          fontWeight: st.fontWeight,
          fontStyle: st.fontStyle,
          fontSize: st.fontSize,
          leading: st.leading,
          tracking: st.tracking,
          textAlign: st.align,
          textColor: st.color,
          textColorTint: st.colorTint ?? 1,
          uppercase: st.uppercase ?? false,
          firstLineIndent: st.firstLineIndent ?? 0,
          ruleBelow: st.ruleBelow,
        },
        true
      );
      flashStatus(`Applied paragraph style "${st.name}"`);
    },
    [selectedItem, activeDoc.paragraphStyles, handleUpdateItem, flashStatus]
  );

  const handleAddPage = useCallback(() => {
    mutateActiveDoc((draft) => {
      const total = draft.spreads.reduce((s, sp) => s + sp.pages.length, 0);
      const nextNum = total + 1;
      const last = draft.spreads[draft.spreads.length - 1];
      if (draft.facingPages && last && last.pages.length === 1 && last.pages[0].side === 'left') {
        last.pages.push({
          id: `page-${nextNum}`,
          number: nextNum,
          side: 'right',
          useParent: true,
        });
      } else {
        draft.spreads.push({
          id: `spread-${Date.now()}`,
          pages: [
            {
              id: `page-${nextNum}`,
              number: nextNum,
              side: draft.facingPages ? 'left' : 'right',
              useParent: true,
            },
          ],
          items: [],
        });
        draft.activeSpreadIndex = draft.spreads.length - 1;
      }
      return draft;
    }, true);
    flashStatus('Added page');
  }, [mutateActiveDoc, flashStatus]);

  const handleSelectSpread = useCallback(
    (idx: number) => {
      mutateActiveDoc((draft) => {
        draft.activeSpreadIndex = Math.max(0, Math.min(draft.spreads.length - 1, idx));
        return draft;
      }, false);
      setSelectedIds([]);
      setEditingTextId(null);
    },
    [mutateActiveDoc]
  );

  const handleOpenSample = useCallback(() => {
    const existing = docs.find((d) => d.id === 'doc-sample-quarterly');
    if (existing) {
      setActiveDocId(existing.id);
    } else {
      const sample = createSampleMagazine();
      setDocs((prev) => [...prev, sample]);
      setActiveDocId(sample.id);
    }
    setShowStartScreen(false);
    setSelectedIds(['s1-body-right']);
    flashStatus('Opened sample magazine');
  }, [docs, flashStatus]);

  const handleCreateDoc = useCallback(
    (opts: {
      title: string;
      width: number;
      height: number;
      pages: number;
      facingPages: boolean;
      columns?: number;
      bleed?: number;
    }) => {
      const newDoc = createBlankDocument(opts);
      setDocs((prev) => [...prev, newDoc]);
      setActiveDocId(newDoc.id);
      setSelectedIds([]);
      setShowNewDialog(false);
      setShowStartScreen(false);
      flashStatus(`Created "${newDoc.title}"`);
    },
    [flashStatus]
  );

  const handleCloseDoc = useCallback(
    (id: string) => {
      setDocs((prev) => {
        const rest = prev.filter((d) => d.id !== id);
        if (rest.length === 0) {
          const fallback = createSampleMagazine();
          setActiveDocId(fallback.id);
          setShowStartScreen(true);
          return [fallback];
        }
        if (id === activeDocId) {
          setActiveDocId(rest[0].id);
        }
        return rest;
      });
    },
    [activeDocId]
  );

  const handlePlaceImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      if (selectedItem && selectedItem.kind === 'graphic') {
        handleUpdateItem(selectedItem.id, { imageSrc: dataUrl, imageName: file.name, name: file.name }, true);
      } else {
        handleCreateItem({
          id: `img-${Date.now()}`,
          kind: 'graphic',
          name: file.name,
          layerId: activeDoc.layers[0]?.id || 'layer-1',
          x: 64,
          y: 80,
          width: 300,
          height: 220,
          rotation: 0,
          fill: '[None]',
          fillTint: 1,
          stroke: '[None]',
          strokeWeight: 0,
          strokeTint: 1,
          opacity: 1,
          dropShadow: false,
          cornerStyle: 'none',
          cornerRadius: 0,
          locked: false,
          visible: true,
          wrapMode: 'none',
          wrapOffset: 0,
          imageSrc: dataUrl,
          imageName: file.name,
        });
      }
      flashStatus(`Placed ${file.name}`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleOpenJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as DocumentModel;
        if (parsed && Array.isArray(parsed.spreads) && parsed.spreads.length > 0) {
          const loaded: DocumentModel = { ...parsed, id: `doc-${Date.now()}` };
          setDocs((prev) => [...prev, loaded]);
          setActiveDocId(loaded.id);
          setSelectedIds([]);
          setShowStartScreen(false);
          flashStatus(`Opened ${loaded.title}`);
        }
      } catch {
        flashStatus('Could not parse document file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Global keyboard shortcuts (active inside Patronus Design studio)
  useEffect(() => {
    if (activeWorkspace !== 'design') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (inInput) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        fitSpread();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom((z) => Math.min(3, Math.round(z * 1.15 * 100) / 100));
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(0.25, Math.round((z / 1.15) * 100) / 100));
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        fileImageInputRef.current?.click();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setShowExportDialog(true);
        return;
      }

      if (inInput || editingTextId) {
        if (e.key === 'Escape') setEditingTextId(null);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'v') setActiveTool('selection');
      else if (key === 'a') setActiveTool('directSelect');
      else if (key === 't') setActiveTool('type');
      else if (key === 'f') setActiveTool('rectFrame');
      else if (key === 'm') setActiveTool('rect');
      else if (key === 'l') setActiveTool('ellipse');
      else if (key === '\\') setActiveTool('line');
      else if (key === 'p') setActiveTool('pen');
      else if (key === 'i') setActiveTool('eyedropper');
      else if (key === 'h') setActiveTool('hand');
      else if (key === 'z') setActiveTool('zoom');
      else if (key === 'w') setScreenMode((m) => (m === 'normal' ? 'preview' : 'normal'));
      else if (key === 'x' && !e.shiftKey) setStrokeFront((v) => !v);
      else if (key === 'x' && e.shiftKey && selectedItem) {
        handleUpdateItem(selectedItem.id, { fill: selectedItem.stroke, stroke: selectedItem.fill }, true);
      } else if (key === 'd' && selectedItem) {
        handleUpdateItem(selectedItem.id, { fill: '[None]', stroke: '[Black]', strokeWeight: 1 }, true);
      } else if (key === '/' && selectedItem) {
        handleApplySwatch('[None]');
      } else if (key === 'delete' || key === 'backspace') {
        e.preventDefault();
        handleDeleteSelected();
      } else if (
        selectedItem &&
        !selectedItem.locked &&
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
        handleUpdateItem(selectedItem.id, { x: selectedItem.x + dx, y: selectedItem.y + dy }, true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeWorkspace,
    editingTextId,
    selectedItem,
    handleUndo,
    handleRedo,
    fitSpread,
    handleUpdateItem,
    handleApplySwatch,
    handleDeleteSelected,
  ]);

  // Launcher actions mirroring gui.rs Command::Install, Command::Launch, Command::UpdateSelf
  const handleLauncherInstallOrUpdate = useCallback(
    (appId: SuiteAppId) => {
      const app = MANAGED_APPS.find((a) => a.id === appId);
      const release = latestReleases[appId];
      if (!app || !release || launcherWorking) return;

      if (!sessionRef.current || !licenses[appId]?.licensed) {
        setLauncherRows((prev) => ({
          ...prev,
          [appId]: {
            ...prev[appId],
            note: {
              message: `An active license for ${app.name} is required to download or update.`,
              isError: true,
            },
          },
        }));
        return;
      }

      const previousVersion = installedRef.current[appId];
      const desktop = window.patronusDesktop;

      if (desktop) {
        const asset = pickWindowsReleaseAsset(app, release, true);
        if (!asset) {
          setLauncherRows((prev) => ({
            ...prev,
            [appId]: {
              ...prev[appId],
              note: {
                message: `${app.name}: no Windows package was attached to release ${release.version}.`,
                isError: true,
              },
            },
          }));
          return;
        }

        setLauncherWorking(true);
        setLauncherRows((prev) => ({
          ...prev,
          [appId]: {
            ...prev[appId],
            note: null,
            progress: { label: 'Starting…', fraction: null },
          },
        }));

        void desktop
          .installApp({
            appId,
            url: asset.browserDownloadUrl,
            fileName: asset.name,
            version: release.version,
          })
          .then(() => {
            const nextInstalled = release.version;
            setInstalledVersions((prev) => {
              const updated = { ...prev, [appId]: nextInstalled };
              installedRef.current = updated;
              return updated;
            });
            const updatedView = computeLauncherView(app, nextInstalled, release);
            const message = previousVersion
              ? `Updated ${app.name} ${previousVersion} to ${nextInstalled}.`
              : `Installed ${app.name} ${nextInstalled}.`;
            setLauncherRows((prev) => ({
              ...prev,
              [appId]: {
                loading: false,
                view: { ok: true, value: updatedView },
                progress: null,
                note: { message, isError: false },
              },
            }));
          })
          .catch((err: unknown) => {
            setLauncherRows((prev) => ({
              ...prev,
              [appId]: {
                ...prev[appId],
                progress: null,
                note: {
                  message: err instanceof Error ? err.message : String(err),
                  isError: true,
                },
              },
            }));
          })
          .finally(() => {
            setLauncherWorking(false);
          });
        return;
      }

      // Browser mode: trigger direct download of the real Windows installer asset from GitHub Releases
      const browserAsset = pickWindowsReleaseAsset(app, release, false);
      if (browserAsset?.browserDownloadUrl) {
        const link = document.createElement('a');
        link.href = browserAsset.browserDownloadUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.download = browserAsset.name;
        link.click();
      }

      setLauncherWorking(true);
      setLauncherRows((prev) => ({
        ...prev,
        [appId]: {
          ...prev[appId],
          note: null,
          progress: { label: 'Starting…', fraction: null },
        },
      }));

      const phases: Array<{ delay: number; label: string; fraction: number | null }> = [
        { delay: 180, label: 'Downloading… 22%', fraction: 0.22 },
        { delay: 440, label: 'Downloading… 58%', fraction: 0.58 },
        { delay: 720, label: 'Downloading… 94%', fraction: 0.94 },
        { delay: 940, label: 'Verifying the download…', fraction: null },
        { delay: 1200, label: 'Installing…', fraction: null },
      ];

      phases.forEach((step) => {
        setTimeout(() => {
          setLauncherRows((prev) => ({
            ...prev,
            [appId]: {
              ...prev[appId],
              progress: { label: step.label, fraction: step.fraction },
            },
          }));
        }, step.delay);
      });

      setTimeout(() => {
        const nextInstalled = release.version;
        setInstalledVersions((prev) => {
          const updated = { ...prev, [appId]: nextInstalled };
          installedRef.current = updated;
          return updated;
        });

        const updatedView = computeLauncherView(app, nextInstalled, release);
        const message = previousVersion
          ? `Updated ${app.name} ${previousVersion} to ${nextInstalled}.`
          : `Installed ${app.name} ${nextInstalled}.`;

        setLauncherRows((prev) => ({
          ...prev,
          [appId]: {
            loading: false,
            view: { ok: true, value: updatedView },
            progress: null,
            note: { message, isError: false },
          },
        }));
        setLauncherWorking(false);
      }, 1500);
    },
    [latestReleases, launcherWorking, licenses]
  );

  const handleLaunchApp = useCallback(
    (appId: SuiteAppId) => {
      const app = MANAGED_APPS.find((a) => a.id === appId);
      if (!app) return;

      if (!sessionRef.current || !licenses[appId]?.licensed) {
        setLauncherRows((prev) => ({
          ...prev,
          [appId]: {
            ...prev[appId],
            note: {
              message: `An active license for ${app.name} is required to open this app.`,
              isError: true,
            },
          },
        }));
        return;
      }

      const desktop = window.patronusDesktop;
      if (desktop) {
        void desktop.launchApp(appId).then((res) => {
          setLauncherRows((prev) => ({
            ...prev,
            [appId]: {
              ...prev[appId],
              note: res.ok
                ? { message: `Started ${app.name}.`, isError: false }
                : { message: res.error || `Couldn't start ${app.name}.`, isError: true },
            },
          }));
        });
        return;
      }

      setLauncherRows((prev) => ({
        ...prev,
        [appId]: {
          ...prev[appId],
          note: {
            message:
              appId === 'design'
                ? `Started ${app.name}.`
                : `Downloading latest ${app.name} Windows installer.`,
            isError: false,
          },
        },
      }));
    },
    [licenses]
  );

  const handleReturnToLauncher = useCallback(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setActiveWorkspace('launcher');
  }, []);

  const handleSelfUpdate = useCallback(() => {
    if (selfUpdateState.kind !== 'available') return;
    const { downloadUrl } = selfUpdateState;
    setLauncherWorking(true);
    setSelfUpdateState({ kind: 'working', label: 'Starting…', fraction: null });
    setTimeout(() => {
      setSelfUpdateState({ kind: 'working', label: 'Downloading… 100%', fraction: 1 });
    }, 300);
    setTimeout(() => {
      setLauncherWorking(false);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      setSelfUpdateState({ kind: 'restarting' });
    }, 700);
  }, [selfUpdateState]);

  const handleSearchCommand = (cmd: string) => {
    if (cmd === 'new') setShowNewDialog(true);
    else if (cmd === 'sample') handleOpenSample();
    else if (cmd === 'place') fileImageInputRef.current?.click();
    else if (cmd === 'export') setShowExportDialog(true);
    else if (cmd === 'preview') setScreenMode((m) => (m === 'normal' ? 'preview' : 'normal'));
    else if (cmd === 'fit') fitSpread();
    else if (cmd === 'addPage') handleAddPage();
    else if (cmd === 'placeholder') handleFillPlaceholder();
    else if (cmd === 'baseline')
      setViewOptions((v) => ({ ...v, baselineGrid: !v.baselineGrid }));
  };

  const preflightErrors = useMemo(() => {
    let errors = 0;
    activeDoc.spreads.forEach((sp) => {
      sp.items.forEach((it) => {
        if (it.kind === 'graphic' && !it.imageSrc) errors += 1;
      });
    });
    return errors;
  }, [activeDoc]);

  const unitsOrder: Unit[] = ['picas', 'pt', 'in', 'mm'];

  if (activeWorkspace === 'launcher') {
    if (!session) {
      return <LoginScreen onAuthenticated={handleAuthenticated} />;
    }
    return (
      <PatronusLauncher
        session={session}
        licenses={licenses}
        licenseError={licenseError}
        rows={launcherRows}
        releases={latestReleases}
        selfState={selfUpdateState}
        working={launcherWorking}
        isDesktopHost={isDesktopHost}
        onRefresh={() => refreshLauncher(true)}
        onInstallOrUpdate={handleLauncherInstallOrUpdate}
        onLaunch={handleLaunchApp}
        onUpdateSelf={handleSelfUpdate}
        onSignOut={handleSignOut}
      />
    );
  }

  if (activeWorkspace === 'photo') {
    return (
      <PatronusPhotoWorkspace
        theme={theme}
        onBackToLauncher={handleReturnToLauncher}
      />
    );
  }

  if (activeWorkspace === 'pdf') {
    return (
      <PatronusPdfWorkspace
        theme={theme}
        onBackToLauncher={handleReturnToLauncher}
      />
    );
  }

  return (
    <div
      className="w-screen h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.panel, color: theme.text }}
    >
      {/* Hidden File Inputs */}
      <input
        ref={fileJsonInputRef}
        type="file"
        accept=".json,.pdoc.json"
        className="hidden"
        onChange={handleOpenJsonFile}
      />
      <input
        ref={fileImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePlaceImageFile}
      />

      {/* Top Application Bar + Menu + Document Tabs */}
      <TopBar
        theme={theme}
        brightness={brightness}
        onChangeBrightness={setBrightness}
        docs={docs}
        activeDocId={activeDoc.id}
        onSelectDoc={(id) => {
          setActiveDocId(id);
          setSelectedIds([]);
          setEditingTextId(null);
        }}
        onCloseDoc={handleCloseDoc}
        onBackToLauncher={handleReturnToLauncher}
        onShowStartScreen={() => setShowStartScreen(true)}
        onNewDocument={() => setShowNewDialog(true)}
        onOpenSample={handleOpenSample}
        onOpenJson={() => fileJsonInputRef.current?.click()}
        onPlaceImage={() => fileImageInputRef.current?.click()}
        onExportDialog={() => setShowExportDialog(true)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onDuplicateSelected={handleDuplicateSelected}
        onDeleteSelected={handleDeleteSelected}
        onSelectAll={() => setSelectedIds(activeSpread.items.map((i) => i.id))}
        onAddPage={handleAddPage}
        onFillPlaceholder={handleFillPlaceholder}
        onBringToFront={handleBringToFront}
        onSendToBack={handleSendToBack}
        onToggleLockSelected={handleToggleLockSelected}
        viewOptions={viewOptions}
        onToggleViewOption={(key) => setViewOptions((v) => ({ ...v, [key]: !v[key] }))}
        screenMode={screenMode}
        onSetScreenMode={setScreenMode}
        zoom={zoom}
        onSetZoom={setZoom}
        onFitSpread={fitSpread}
        onSetUnits={(u) =>
          mutateActiveDoc((d) => {
            d.units = u;
            return d;
          }, false)
        }
        onSearchCommand={handleSearchCommand}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <ToolBar
          theme={theme}
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          swatches={activeDoc.swatches}
          fillSwatch={selectedItem?.fill ?? '[None]'}
          strokeSwatch={selectedItem?.stroke ?? '[Black]'}
          strokeFront={strokeFront}
          onToggleStrokeFront={setStrokeFront}
          onSwapFillStroke={() => {
            if (!selectedItem) return;
            handleUpdateItem(selectedItem.id, { fill: selectedItem.stroke, stroke: selectedItem.fill }, true);
          }}
          onDefaultFillStroke={() => {
            if (!selectedItem) return;
            handleUpdateItem(selectedItem.id, { fill: '[None]', stroke: '[Black]', strokeWeight: 1 }, true);
          }}
          onApplyNone={() => handleApplySwatch('[None]')}
          viewOptions={viewOptions}
          onToggleViewOption={(key) => setViewOptions((v) => ({ ...v, [key]: !v[key] }))}
          screenMode={screenMode}
          onSetScreenMode={setScreenMode}
        />

        <CanvasStage
          theme={theme}
          doc={activeDoc}
          spread={activeSpread}
          zoom={zoom}
          pan={pan}
          onPanChange={setPan}
          onZoomChange={setZoom}
          activeTool={activeTool}
          selectedIds={selectedIds}
          onSelectIds={setSelectedIds}
          editingTextId={editingTextId}
          onSetEditingTextId={setEditingTextId}
          onUpdateItem={handleUpdateItem}
          onCreateItem={handleCreateItem}
          onSampleColor={(item) => {
            if (selectedItem && selectedItem.id !== item.id) {
              handleUpdateItem(selectedItem.id, { fill: item.fill, stroke: item.stroke }, true);
              flashStatus(`Sampled style from ${item.name}`);
            } else {
              setSelectedIds([item.id]);
            }
          }}
          viewOptions={viewOptions}
          screenMode={screenMode}
          viewportRef={viewportRef}
        />

        <RightPanels
          theme={theme}
          doc={activeDoc}
          spread={activeSpread}
          activeTab={rightTab}
          onSelectTab={setRightTab}
          selectedItem={selectedItem}
          onSelectIds={setSelectedIds}
          onUpdateItem={handleUpdateItem}
          onApplyParagraphStyle={handleApplyParagraphStyle}
          onApplySwatch={handleApplySwatch}
          onAddSwatch={(name, hex) => {
            mutateActiveDoc((d) => {
              if (!d.swatches.some((s) => s.name === name)) {
                d.swatches.push({ name, kind: 'color', hex });
              }
              return d;
            }, true);
            flashStatus(`Added swatch "${name}"`);
          }}
          onSelectSpread={handleSelectSpread}
          onAddPage={handleAddPage}
          onDeleteSpread={(idx) => {
            mutateActiveDoc((d) => {
              if (d.spreads.length <= 1) return d;
              d.spreads.splice(idx, 1);
              d.activeSpreadIndex = Math.min(d.activeSpreadIndex, d.spreads.length - 1);
              return d;
            }, true);
            setSelectedIds([]);
          }}
          onToggleLayerVisible={(layerId) =>
            mutateActiveDoc((d) => {
              d.layers = d.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l));
              return d;
            }, false)
          }
          onToggleLayerLocked={(layerId) =>
            mutateActiveDoc((d) => {
              d.layers = d.layers.map((l) => (l.id === layerId ? { ...l, locked: !l.locked } : l));
              return d;
            }, false)
          }
          onAddLayer={() =>
            mutateActiveDoc((d) => {
              const colors = ['#4f99e8', '#e85d75', '#52b788', '#f4a261', '#9b5de5'];
              d.layers.push({
                id: `layer-${Date.now()}`,
                name: `Layer ${d.layers.length + 1}`,
                color: colors[d.layers.length % colors.length],
                visible: true,
                locked: false,
              });
              return d;
            }, true)
          }
          onBringToFront={handleBringToFront}
          onSendToBack={handleSendToBack}
          onToggleLockSelected={handleToggleLockSelected}
          onFillPlaceholder={handleFillPlaceholder}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
          onPlaceImage={() => fileImageInputRef.current?.click()}
          strokeFront={strokeFront}
          onToggleStrokeFront={setStrokeFront}
        />
      </div>

      {/* Bottom Status Bar */}
      <StatusBar
        theme={theme}
        doc={activeDoc}
        zoom={zoom}
        onSetZoom={setZoom}
        onFitSpread={fitSpread}
        onSelectSpread={handleSelectSpread}
        onCycleUnits={() =>
          mutateActiveDoc((d) => {
            const idx = unitsOrder.indexOf(d.units);
            d.units = unitsOrder[(idx + 1) % unitsOrder.length];
            return d;
          }, false)
        }
        preflightErrors={preflightErrors}
        statusMessage={statusMessage}
      />

      {/* Modals */}
      {showStartScreen && (
        <StartScreen
          theme={theme}
          onOpenSample={handleOpenSample}
          onNewDocument={() => {
            setShowStartScreen(false);
            setShowNewDialog(true);
          }}
          onCreatePreset={(preset) => handleCreateDoc(preset)}
          onOpenJson={() => fileJsonInputRef.current?.click()}
          onDismiss={() => setShowStartScreen(false)}
          hasOpenDoc={docs.length > 0}
        />
      )}

      {showNewDialog && (
        <NewDocumentDialog
          theme={theme}
          onClose={() => setShowNewDialog(false)}
          onCreate={handleCreateDoc}
        />
      )}

      {showExportDialog && (
        <ExportDialog
          theme={theme}
          doc={activeDoc}
          onClose={() => setShowExportDialog(false)}
          onExportPng={() => {
            void exportSpreadPng(activeDoc, activeSpread);
            flashStatus('Exported PNG');
          }}
          onExportSvg={() => {
            exportSpreadSvg(activeDoc, activeSpread);
            flashStatus('Exported SVG');
          }}
          onExportJson={() => {
            exportDocumentJson(activeDoc);
            flashStatus('Saved .pdoc.json');
          }}
        />
      )}
    </div>
  );
}

export default App;
