import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, type GapItem, type Lang } from '@gapmap/shared';
import { BrandLogo } from './components/BrandLogo';
import { Counters, type SortMode, type VisibleState } from './components/Counters';
import { HowToUseModal } from './components/HowToUseModal';
import { LanguageMenu } from './components/LanguageMenu';
import { LiveActivityToast, type LiveClosureEvent } from './components/LiveActivityToast';
import { LoadingScreen } from './components/LoadingScreen';
import { MapAiCopilot, type CopilotMapAction } from './components/MapAiCopilot';
import { MapView } from './components/MapView';
import { MOCK_ITEMS } from './data/mockItems';
import { applyChange } from './lib/applyChange';
import type { ThemeMode } from './lib/colors';
import { HOW_TO_USE_STRINGS } from './lib/howToUseStrings';
import type { GeopoliticalZoneCode } from './lib/nigerianZones';
import { UI_STRINGS, type UiLang } from './lib/uiStrings';

type SheetSnap = 'peek' | 'half' | 'full';

const SNAP_HEIGHTS_VH: Record<SheetSnap, number> = {
  peek: 22,
  half: 52,
  full: 88,
};

const PANEL_MICRO_LABELS: Record<
  UiLang,
  {
    expandPanel: string;
    shrinkPanel: string;
    hidePanel: string;
    showPanel: string;
  }
> = {
  en: {
    expandPanel: 'Expand panel',
    shrinkPanel: 'Default width',
    hidePanel: 'Hide panel',
    showPanel: 'Show list',
  },
  ha: {
    expandPanel: 'Faɗaɗa gefe',
    shrinkPanel: 'Maida girma',
    hidePanel: 'Ɓoye gefe',
    showPanel: 'Nuna jerin',
  },
  yo: {
    expandPanel: 'Fẹ̀ pánẹ́lì',
    shrinkPanel: 'Ìwọ̀n àtẹ̀yìnwá',
    hidePanel: 'Pa pánẹ́lì mọ́',
    showPanel: 'Fi àtòjọ hàn',
  },
  ig: {
    expandPanel: 'Gbasaa ogwe',
    shrinkPanel: 'Obosara mbụ',
    hidePanel: 'Zoo ogwe',
    showPanel: 'Gosi ndepụta',
  },
  pcm: {
    expandPanel: 'Widen panel',
    shrinkPanel: 'Normal width',
    hidePanel: 'Hide panel',
    showPanel: 'Show list',
  },
};

function isValidLang(value: unknown): value is Lang {
  return typeof value === 'string' && LANGS.includes(value as Lang);
}

export default function App() {
  const [lang, setLang] = useState<Lang>('ha');
  const [uiLang, setUiLang] = useState<UiLang>('en');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    return localStorage.getItem('gapmap-theme') === 'dark' ? 'dark' : 'light';
  });
  const [items, setItems] = useState<GapItem[]>(MOCK_ITEMS);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [selectedQid, setSelectedQid] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [liveEvent, setLiveEvent] = useState<LiveClosureEvent | null>(null);

  // Lifted filter & sort states shared between Counters and MapAiCopilot
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState<GeopoliticalZoneCode | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<VisibleState | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('sitelinks');

  // How to Use modal state
  const [isGuideOpen, setIsGuideOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#how-to-use',
  );

  // Side panel visibility & desktop width state
  const [isPanelHidden, setIsPanelHidden] = useState(false);
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);

  // Mobile bottom sheet state
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('half');
  const [dragHeightVh, setDragHeightVh] = useState<number | null>(null);
  const dragStartRef = useRef<{ y: number; startVh: number } | null>(null);

  const t = UI_STRINGS[uiLang];
  const panelCopy = PANEL_MICRO_LABELS[uiLang];
  const guideCopy = HOW_TO_USE_STRINGS[uiLang] ?? HOW_TO_USE_STRINGS.en;

  // Sync light/dark theme attribute and localStorage
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('gapmap-theme', theme);
  }, [theme]);

  // Keep browser tab title translated
  useEffect(() => {
    document.title = `${t.appTitle} — ${t.brandSubtitle}`;
  }, [t.appTitle, t.brandSubtitle]);

  // Hydrate initial items from backend + subscribe to live WebSocket updates
  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | null = null;
    let retryTimer: number | null = null;
    let retryDelay = 1_000;

    fetch('/api/items')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((serverItems: GapItem[]) => {
        if (!disposed && Array.isArray(serverItems) && serverItems.length > 0) {
          setItems(serverItems);
        }
      })
      .catch(() => {
        // Keep MOCK_ITEMS fallback if backend server is unreachable
      })
      .finally(() => {
        if (!disposed) {
          setIsLoading(false);
        }
      });

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      socket = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        retryDelay = 1_000;
        setIsLiveConnected(true);
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(String(event.data));
          if (msg?.type === 'snapshot' && Array.isArray(msg.items)) {
            setItems(msg.items);
          } else if (msg?.type === 'change') {
            setItems((current) => {
              const next = applyChange(current, msg);
              const qid: unknown = msg.qid;
              const edition: unknown = msg.lang;

              if (typeof qid === 'string' && isValidLang(edition)) {
                const prevItem = current.find((it) => it.qid === qid);
                const nextItem = next.find((it) => it.qid === qid);

                if (
                  nextItem &&
                  prevItem?.state[edition] !== 'closed' &&
                  nextItem.state[edition] === 'closed'
                ) {
                  setLiveEvent({
                    id: Date.now(),
                    item: nextItem,
                    edition,
                  });
                }
              }

              return next;
            });
          }
        } catch {
          // Ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        setIsLiveConnected(false);
        retryTimer = window.setTimeout(() => {
          retryDelay = Math.min(15_000, retryDelay * 2);
          connect();
        }, retryDelay);
      };

      ws.onerror = () => {
        // Browser triggers onclose immediately afterward
      };
    };

    const startTimer = window.setTimeout(connect, 0);

    return () => {
      disposed = true;
      window.clearTimeout(startTimer);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    };
  }, []);

  const selectedItem = selectedQid
    ? (items.find((item) => item.qid === selectedQid) ?? null)
    : null;

  const totalVisibleGaps = useMemo(
    () => items.filter((item) => item.state[lang] !== 'existing').length,
    [items, lang],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      y: e.clientY,
      startVh: SNAP_HEIGHTS_VH[sheetSnap],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const deltaY = dragStartRef.current.y - e.clientY;
    const deltaVh = (deltaY / window.innerHeight) * 100;
    const nextVh = Math.min(90, Math.max(16, dragStartRef.current.startVh + deltaVh));
    setDragHeightVh(nextVh);
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current) return;
    const currentVh = dragHeightVh ?? SNAP_HEIGHTS_VH[sheetSnap];
    dragStartRef.current = null;
    setDragHeightVh(null);

    const snaps: SheetSnap[] = ['peek', 'half', 'full'];
    const closest = snaps.reduce((best, candidate) =>
      Math.abs(SNAP_HEIGHTS_VH[candidate] - currentVh) < Math.abs(SNAP_HEIGHTS_VH[best] - currentVh)
        ? candidate
        : best,
    );
    setSheetSnap(closest);
  };

  const cycleSnap = () => {
    setSheetSnap((prev) => (prev === 'peek' ? 'half' : prev === 'half' ? 'full' : 'half'));
  };

  const handleSelectItem = (item: GapItem | null) => {
    setSelectedQid(item ? item.qid : null);
    if (item && sheetSnap === 'full') {
      setSheetSnap('half');
    }
  };

  const handleSelectRegion = (region: string | null) => {
    setSelectedRegion(region);
    if (region) {
      setZoneFilter('all');
      setIsPanelHidden(false);
      if (sheetSnap === 'full') {
        setSheetSnap('half');
      }
    }
  };

  const handleApplyCopilotAction = (action: CopilotMapAction) => {
    if (action.lang) {
      setLang(action.lang);
    }

    if (action.focusQid) {
      // Clear regional/text filters so the target pin renders and opens its Monograph Card cleanly
      setSelectedRegion(null);
      setZoneFilter('all');
      setCategoryFilter('all');
      setStatusFilter('all');
      setSearchQuery('');
      setSelectedQid(action.focusQid);
      if (sheetSnap === 'full') {
        setSheetSnap('half');
      }
      return;
    }

    setSelectedQid(null);

    if (action.region !== undefined) {
      setSelectedRegion(action.region);
      if (action.region) {
        setZoneFilter('all');
      }
    }

    if (action.zone !== undefined) {
      setZoneFilter(action.zone);
      if (action.zone !== 'all' && action.region === undefined) {
        setSelectedRegion(null);
      }
    }

    if (action.category !== undefined) {
      setCategoryFilter(action.category);
    }

    if (action.status !== undefined) {
      setStatusFilter(action.status);
    }

    if (action.sortMode) {
      setSortMode(action.sortMode);
    }

    if (action.searchQuery !== undefined) {
      setSearchQuery(action.searchQuery);
    }
  };

  const handleResetAllFilters = () => {
    setSearchQuery('');
    setZoneFilter('all');
    setStatusFilter('all');
    setCategoryFilter('all');
    setSelectedRegion(null);
    setSelectedQid(null);
  };

  const rawSheetVh = dragHeightVh ?? SNAP_HEIGHTS_VH[sheetSnap];
  const effectiveSheetVh = isPanelHidden ? 0 : rawSheetVh;
  const desktopPanelWidthPx = isPanelHidden ? 0 : isPanelExpanded ? 480 : 340;

  return (
    <div className="app">
      <LoadingScreen isLoading={isLoading} itemCount={items.length} uiLang={uiLang} />

      <header className="app__header">
        <div className="app__brand">
          <BrandLogo size="sm" showSubtitle subtitle={t.brandSubtitle} />
          <span
            className={`live-pill ${isLiveConnected ? 'live-pill--online' : ''}`}
            title={isLiveConnected ? 'Connected to Wikimedia EventStreams' : 'Reconnecting…'}
          >
            <span className="live-pill__dot" aria-hidden="true" />
            <span>LIVE</span>
          </span>
        </div>

        <div className="app__header-right">
          <button
            type="button"
            className="guide-trigger-btn"
            onClick={() => setIsGuideOpen(true)}
            aria-label={guideCopy.triggerLabel}
          >
            <span className="guide-trigger-btn__icon" aria-hidden="true">
              ?
            </span>
            <span className="guide-trigger-btn__label">{guideCopy.triggerLabel}</span>
          </button>

          <LanguageMenu
            mapLang={lang}
            onMapLangChange={setLang}
            uiLang={uiLang}
            onUiLangChange={setUiLang}
            theme={theme}
            onThemeToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          />
        </div>
      </header>

      <div
        className={`app__body ${isPanelHidden ? 'app__body--panel-hidden' : ''} ${
          isPanelExpanded ? 'app__body--panel-expanded' : ''
        }`}
        style={
          {
            '--sheet-height': `${effectiveSheetVh}dvh`,
            '--panel-width': `${desktopPanelWidthPx}px`,
          } as React.CSSProperties
        }
      >
        <MapView
          items={items}
          lang={lang}
          uiLang={uiLang}
          theme={theme}
          selectedItem={selectedItem}
          onSelectItem={handleSelectItem}
          selectedRegion={selectedRegion}
          onSelectRegion={handleSelectRegion}
          selectedZone={zoneFilter}
          onSelectZone={setZoneFilter}
          resetLabel={t.resetView}
          sheetHeightVh={effectiveSheetVh}
        />

        <MapAiCopilot
          activeLang={lang}
          uiLang={uiLang}
          selectedRegion={selectedRegion}
          onApplyAction={handleApplyCopilotAction}
          onUndoAction={handleResetAllFilters}
        />

        <LiveActivityToast
          event={liveEvent}
          uiLang={uiLang}
          onInspect={(item) => {
            setLang(liveEvent?.edition ?? lang);
            setIsPanelHidden(false);
            handleSelectItem(item);
          }}
          onDismiss={() => setLiveEvent(null)}
        />

        {isPanelHidden ? (
          <button
            type="button"
            className="panel-restore-fab"
            onClick={() => setIsPanelHidden(false)}
            aria-label={panelCopy.showPanel}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M15 3v18" />
            </svg>
            <span>{panelCopy.showPanel}</span>
            <span className="panel-restore-fab__badge">
              {lang.toUpperCase()} · {totalVisibleGaps}
            </span>
          </button>
        ) : (
          <aside
            className={`panel ${isPanelExpanded ? 'panel--expanded' : ''} ${
              dragHeightVh !== null ? 'panel--dragging' : ''
            }`}
          >
            {/* Mobile Drag Handle */}
            <div
              className="panel__drag-zone"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onClick={cycleSnap}
              role="button"
              tabIndex={0}
              aria-label="Resize side panel"
            >
              <span className="panel__drag-pill" />
            </div>

            <div className="panel__header">
              <div className="panel__header-title">
                <h2>
                  {lang.toUpperCase()} {t.wikipediaSuffix}
                </h2>
                <span className="panel__total-badge">{totalVisibleGaps}</span>
              </div>

              <div className="panel__window-actions">
                <button
                  type="button"
                  className="panel-action-btn panel-action-btn--desktop"
                  onClick={() => setIsPanelExpanded((prev) => !prev)}
                  aria-pressed={isPanelExpanded}
                  aria-label={isPanelExpanded ? panelCopy.shrinkPanel : panelCopy.expandPanel}
                  title={isPanelExpanded ? panelCopy.shrinkPanel : panelCopy.expandPanel}
                >
                  {isPanelExpanded ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="4 14 10 14 10 20" />
                      <polyline points="20 10 14 10 14 4" />
                      <line x1="14" x2="21" y1="10" y2="3" />
                      <line x1="3" x2="10" y1="21" y2="14" />
                    </svg>
                  ) : (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="15 3 21 3 21 9" />
                      <polyline points="9 21 3 21 3 15" />
                      <line x1="21" x2="14" y1="3" y2="10" />
                      <line x1="3" x2="10" y1="21" y2="14" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  className="panel-action-btn"
                  onClick={() => setIsPanelHidden(true)}
                  aria-label={panelCopy.hidePanel}
                  title={panelCopy.hidePanel}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <Counters
              items={items}
              lang={lang}
              uiLang={uiLang}
              selectedItem={selectedItem}
              onSelectItem={handleSelectItem}
              selectedRegion={selectedRegion}
              onSelectRegion={(region) => handleSelectRegion(region)}
              onClearRegion={() => setSelectedRegion(null)}
              query={searchQuery}
              onQueryChange={setSearchQuery}
              zoneFilter={zoneFilter}
              onZoneFilterChange={setZoneFilter}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              sortMode={sortMode}
              onSortModeChange={setSortMode}
              onResetAll={handleResetAllFilters}
              onSearchFocus={() => {
                if (sheetSnap === 'peek') setSheetSnap('half');
              }}
            />
          </aside>
        )}
      </div>

      <HowToUseModal
        isOpen={isGuideOpen}
        uiLang={uiLang}
        onUiLangChange={setUiLang}
        onClose={() => {
          setIsGuideOpen(false);
          if (window.location.hash === '#how-to-use') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />
    </div>
  );
}