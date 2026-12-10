import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, type GapItem, type Lang } from '@gapmap/shared';
import { BrandLogo } from './components/BrandLogo';
import { Counters } from './components/Counters';
import { LanguageMenu } from './components/LanguageMenu';
import { LiveActivityToast, type LiveClosureEvent } from './components/LiveActivityToast';
import { LoadingScreen } from './components/LoadingScreen';
import { MapView } from './components/MapView';
import { MOCK_ITEMS } from './data/mockItems';
import { applyChange } from './lib/applyChange';
import type { ThemeMode } from './lib/colors';
import { UI_STRINGS, type UiLang } from './lib/uiStrings';

type SheetSnap = 'peek' | 'half' | 'full';

const SNAP_HEIGHTS_VH: Record<SheetSnap, number> = {
  peek: 22,
  half: 52,
  full: 88,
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

  // Mobile bottom sheet state
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('half');
  const [dragHeightVh, setDragHeightVh] = useState<number | null>(null);
  const dragStartRef = useRef<{ y: number; startVh: number } | null>(null);

  const t = UI_STRINGS[uiLang];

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
    if (region && sheetSnap === 'full') {
      setSheetSnap('half');
    }
  };

  const activeHeightVh = dragHeightVh ?? SNAP_HEIGHTS_VH[sheetSnap];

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

        <LanguageMenu
          mapLang={lang}
          onMapLangChange={setLang}
          uiLang={uiLang}
          onUiLangChange={setUiLang}
          theme={theme}
          onThemeToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />
      </header>

      <div
        className="app__body"
        style={{ '--sheet-height': `${activeHeightVh}dvh` } as React.CSSProperties}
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
          resetLabel={t.resetView}
          sheetHeightVh={activeHeightVh}
        />

        <LiveActivityToast
          event={liveEvent}
          uiLang={uiLang}
          onInspect={(item) => {
            setLang(liveEvent?.edition ?? lang);
            handleSelectItem(item);
          }}
          onDismiss={() => setLiveEvent(null)}
        />

        <aside className={`panel ${dragHeightVh !== null ? 'panel--dragging' : ''}`}>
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
            onSearchFocus={() => {
              if (sheetSnap === 'peek') setSheetSnap('half');
            }}
          />
        </aside>
      </div>
    </div>
  );
}
