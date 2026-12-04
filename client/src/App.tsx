import { useEffect, useRef, useState } from 'react';
import type { GapItem, Lang } from '@gapmap/shared';
import { Counters } from './components/Counters';
import { LanguageMenu } from './components/LanguageMenu';
import { MapView } from './components/MapView';
import { MOCK_ITEMS } from './data/mockItems';
import { applyChange } from './lib/applyChange';
import type { ThemeMode } from './lib/colors';
import { UI_STRINGS, type UiLang } from './lib/uiStrings';

type SheetSnap = 'peek' | 'half' | 'full';

const SNAP_HEIGHTS_VH: Record<SheetSnap, number> = {
  peek: 22, // Handle + edition header + status filter chips
  half: 52, // Search + item list + top half of map visible
  full: 88, // Full-screen item browsing
};

export default function App() {
  const [lang, setLang] = useState<Lang>('ha');
  const [uiLang, setUiLang] = useState<UiLang>('en');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    return localStorage.getItem('gapmap-theme') === 'light' ? 'light' : 'dark';
  });
  const [items, setItems] = useState(MOCK_ITEMS);
  const [selectedQid, setSelectedQid] = useState<string | null>(null);

  // Mobile bottom sheet state
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('half');
  const [dragHeightVh, setDragHeightVh] = useState<number | null>(null);
  const dragStartRef = useRef<{ y: number; startVh: number } | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('gapmap-theme', theme);
  }, [theme]);

  const t = UI_STRINGS[uiLang];

  // Derive selectedItem from latest items array so live state changes update the popup
  const selectedItem = selectedQid
    ? (items.find((item) => item.qid === selectedQid) ?? null)
    : null;

  function simulateClosedGap() {
    const open = items.filter((item) => item.state[lang] === 'open');
    const pick = open[Math.floor(Math.random() * open.length)];
    if (!pick) return;
    setItems((current) =>
      applyChange(current, {
        type: 'change',
        qid: pick.qid,
        lang,
        state: 'closed',
        at: new Date().toISOString(),
      }),
    );
  }

  // Pointer drag handlers for the mobile bottom-sheet handle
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
    // Drop back to 'half' if user picked an item while sheet was full-screen
    if (item && sheetSnap === 'full') {
      setSheetSnap('half');
    }
  };

  const activeHeightVh = dragHeightVh ?? SNAP_HEIGHTS_VH[sheetSnap];

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">{t.appTitle}</h1>
        <LanguageMenu
          mapLang={lang}
          onMapLangChange={setLang}
          uiLang={uiLang}
          onUiLangChange={setUiLang}
          theme={theme}
          onThemeToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />
      </header>

      <div className="app__body">
        <MapView
          items={items}
          lang={lang}
          uiLang={uiLang}
          theme={theme}
          selectedItem={selectedItem}
          onSelectItem={handleSelectItem}
          selectedRegion={selectedRegion}
          onSelectRegion={(region) => {
            setSelectedRegion(region);
            if (region && sheetSnap === 'full') {
              setSheetSnap('half');
            }
          }}
          resetLabel={t.resetView}
          sheetHeightVh={activeHeightVh}
        />

        <aside
          className={`panel ${dragHeightVh !== null ? 'panel--dragging' : ''}`}
          style={{ '--sheet-height': `${activeHeightVh}dvh` } as React.CSSProperties}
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
            <h2>
              {lang.toUpperCase()} {t.wikipediaSuffix}
            </h2>
            {import.meta.env.DEV && (
              <button type="button" className="button button--sm" onClick={simulateClosedGap}>
                {t.simulateClosed}
              </button>
            )}
          </div>

          <Counters
            items={items}
            lang={lang}
            uiLang={uiLang}
            selectedItem={selectedItem}
            onSelectItem={handleSelectItem}
            selectedRegion={selectedRegion}
            onClearRegion={() => setSelectedRegion(null)}
          />
        </aside>
      </div>
    </div>
  );
}
