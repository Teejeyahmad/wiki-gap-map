import { useMemo, useRef, useState } from 'react';
import type { GapItem, GapState, Lang } from '@gapmap/shared';
import { UI_STRINGS, formatCategory, type UiLang } from '../lib/uiStrings';

type VisibleState = Exclude<GapState, 'existing'>;
type SortMode = 'sitelinks' | 'alpha';

const STATE_KEYS: readonly VisibleState[] = ['open', 'closed', 'confirmed', 'removed'];

const PANEL_MICROCOPY: Record<
  UiLang,
  {
    coverageLabel: string;
    coveredWord: string;
    topStatesTitle: string;
    allCategories: string;
    sortSitelinks: string;
    sortAlpha: string;
  }
> = {
  en: {
    coverageLabel: 'Coverage',
    coveredWord: 'covered',
    topStatesTitle: 'Top gap states',
    allCategories: 'All',
    sortSitelinks: 'Sitelinks ↓',
    sortAlpha: 'A–Z',
  },
  ha: {
    coverageLabel: 'Cikar shafi',
    coveredWord: 'an rufe',
    topStatesTitle: 'Jihohin da ke da gibi',
    allCategories: 'Duka',
    sortSitelinks: 'Hanyoyi ↓',
    sortAlpha: 'A–Z',
  },
  yo: {
    coverageLabel: 'Ìbòrí',
    coveredWord: 'ti parí',
    topStatesTitle: 'Ìpínlẹ̀ tó ní àlàfo',
    allCategories: 'Gbogbo',
    sortSitelinks: 'Ìjápọ̀ ↓',
    sortAlpha: 'A–Z',
  },
  ig: {
    coverageLabel: 'Mkpuchi',
    coveredWord: 'emechiri',
    topStatesTitle: 'Steeti nwere oghere',
    allCategories: 'Niile',
    sortSitelinks: 'Njikọ ↓',
    sortAlpha: 'A–Z',
  },
  pcm: {
    coverageLabel: 'Coverage',
    coveredWord: 'don cover',
    topStatesTitle: 'Top gap states',
    allCategories: 'All',
    sortSitelinks: 'Sitelinks ↓',
    sortAlpha: 'A–Z',
  },
};

// Normalizes state names across GeoJSON sources (e.g., "Lagos State" -> "lagos", "Federal Capital Territory" -> "fct")
export function normalizeStateName(raw?: string | null): string {
  if (!raw) return '';

  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+state$/i, '')
    .replace(/\s+/g, ' ');

  if (
    cleaned === 'federal capital territory' ||
    cleaned === 'abuja federal capital territory' ||
    cleaned === 'fct' ||
    cleaned === 'abuja' ||
    cleaned === 'fct abuja'
  ) {
    return 'fct';
  }

  return cleaned;
}

interface Props {
  items: readonly GapItem[];
  lang: Lang;
  uiLang: UiLang;
  selectedItem: GapItem | null;
  onSelectItem: (item: GapItem) => void;
  selectedRegion: string | null;
  onSelectRegion?: (region: string) => void;
  onClearRegion: () => void;
  onSearchFocus?: () => void;
}

export function Counters({
  items,
  lang,
  uiLang,
  selectedItem,
  onSelectItem,
  selectedRegion,
  onSelectRegion,
  onClearRegion,
  onSearchFocus,
}: Props) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VisibleState | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('sitelinks');
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const t = UI_STRINGS[uiLang];
  const copy = PANEL_MICROCOPY[uiLang];

  // Scope base items to the clicked state polygon if one is selected
  const regionScopedItems = useMemo(() => {
    if (!selectedRegion) return items;
    const target = normalizeStateName(selectedRegion);
    return items.filter(
      (item) => Boolean(item.region) && normalizeStateName(item.region) === target,
    );
  }, [items, selectedRegion]);

  // Counts automatically reflect the active state filter
  const counts = useMemo(() => {
    const result: Record<GapState, number> = {
      open: 0,
      closed: 0,
      confirmed: 0,
      removed: 0,
      existing: 0,
    };
    for (const item of regionScopedItems) result[item.state[lang]]++;
    return result;
  }, [regionScopedItems, lang]);

  // Coverage percentages for the slim segmented Wikimedia progress bar
  const coverageStats = useMemo(() => {
    const covered = counts.existing + counts.closed;
    const confirmed = counts.confirmed;
    const open = counts.open;
    const denominator = covered + confirmed + open;

    if (denominator === 0) {
      return { percent: 0, coveredPct: 0, confirmedPct: 0, openPct: 0 };
    }

    const coveredPct = (covered / denominator) * 100;
    const confirmedPct = (confirmed / denominator) * 100;
    const openPct = (open / denominator) * 100;
    const percent = Math.round(((covered + confirmed) / denominator) * 1000) / 10;

    return { percent, coveredPct, confirmedPct, openPct };
  }, [counts]);

  // Top 6 states ranked by open gaps in the active Wikipedia edition
  const topGapStates = useMemo(() => {
    const map = new Map<string, { label: string; open: number; total: number }>();

    for (const item of items) {
      if (!item.region) continue;
      const key = normalizeStateName(item.region);
      if (!key) continue;

      const entry = map.get(key) ?? { label: item.region.trim(), open: 0, total: 0 };
      const st = item.state[lang];
      if (st !== 'removed') entry.total++;
      if (st === 'open') entry.open++;
      map.set(key, entry);
    }

    return Array.from(map.values())
      .filter((entry) => entry.open > 0)
      .sort((a, b) => b.open - a.open)
      .slice(0, 6);
  }, [items, lang]);

  // Top categories available in the current region scope
  const topCategories = useMemo(() => {
    const freq = new Map<string, number>();
    for (const item of regionScopedItems) {
      if (item.state[lang] === 'existing') continue;
      const cat = item.category.trim().toLowerCase();
      if (!cat) continue;
      freq.set(cat, (freq.get(cat) ?? 0) + 1);
    }

    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([cat, count]) => ({ key: cat, count }));
  }, [regionScopedItems, lang]);

  // Reset category filter if switching states removes that category
  const activeCategory =
    categoryFilter === 'all' || topCategories.some((c) => c.key === categoryFilter)
      ? categoryFilter
      : 'all';

  // Filter by status, category, and search query, then sort
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    return regionScopedItems
      .filter((item) => {
        const itemState = item.state[lang];
        if (itemState === 'existing') return false;
        if (statusFilter !== 'all' && itemState !== statusFilter) return false;
        if (activeCategory !== 'all' && item.category.trim().toLowerCase() !== activeCategory) {
          return false;
        }
        if (!q) return true;

        return (
          item.label.toLowerCase().includes(q) ||
          item.qid.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.region?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) =>
        sortMode === 'alpha' ? a.label.localeCompare(b.label) : b.sitelinks - a.sitelinks,
      );
  }, [regionScopedItems, lang, query, statusFilter, activeCategory, sortMode]);

  const toggleFilter = (state: VisibleState) => {
    setStatusFilter((prev) => (prev === state ? 'all' : state));
  };

  const handleCardClick = (item: GapItem) => {
    onSelectItem({ ...item });
    searchInputRef.current?.blur();
  };

  const totalVisibleInScope = regionScopedItems.length - counts.existing;
  const hasActiveFilters = Boolean(query) || statusFilter !== 'all' || activeCategory !== 'all';

  return (
    <div className="panel-content">
      {/* 1. Compact Coverage + Top States Strip */}
      <div className="coverage-strip">
        <div className="coverage-strip__top">
          <span className="coverage-strip__stat">
            <span className="coverage-strip__scope">
              {selectedRegion ? selectedRegion : copy.coverageLabel}:
            </span>{' '}
            <strong>{coverageStats.percent}%</strong> {copy.coveredWord}
          </span>

          {!selectedRegion && topGapStates.length > 0 && (
            <button
              type="button"
              className={`leaderboard-pill-btn ${showLeaderboard ? 'leaderboard-pill-btn--open' : ''}`}
              aria-expanded={showLeaderboard}
              onClick={() => setShowLeaderboard((prev) => !prev)}
            >
              <span>{copy.topStatesTitle}</span>
              <span aria-hidden="true">{showLeaderboard ? '▴' : '▾'}</span>
            </button>
          )}
        </div>

        <div
          className="coverage-bar"
          role="img"
          aria-label={`${coverageStats.percent}% ${copy.coveredWord}`}
        >
          <span
            className="coverage-bar__seg coverage-bar__seg--closed"
            style={{ width: `${coverageStats.coveredPct}%` }}
          />
          <span
            className="coverage-bar__seg coverage-bar__seg--confirmed"
            style={{ width: `${coverageStats.confirmedPct}%` }}
          />
          <span
            className="coverage-bar__seg coverage-bar__seg--open"
            style={{ width: `${coverageStats.openPct}%` }}
          />
        </div>
      </div>

      {/* 2. Pinned Search Input + Sort Toggle (Always Visible at Top) */}
      <div className="panel-search">
        <div className="panel-search__row">
          <div className="panel-search__field">
            <input
              ref={searchInputRef}
              type="search"
              className="panel-search__input"
              value={query}
              onFocus={onSearchFocus}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
            />
            {query && (
              <button
                type="button"
                className="panel-search__inline-clear"
                aria-label={t.clearSearch}
                onClick={() => {
                  setQuery('');
                  searchInputRef.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </div>

          <button
            type="button"
            className="sort-toggle-btn"
            onClick={() => setSortMode((prev) => (prev === 'sitelinks' ? 'alpha' : 'sitelinks'))}
            title="Toggle sort order"
          >
            {sortMode === 'sitelinks' ? copy.sortSitelinks : copy.sortAlpha}
          </button>
        </div>

        {hasActiveFilters && (
          <div className="panel-search__meta">
            <span>
              {filteredItems.length} / {totalVisibleInScope}
            </span>
            <button
              type="button"
              className="panel-search__clear"
              onClick={() => {
                setQuery('');
                setStatusFilter('all');
                setCategoryFilter('all');
              }}
            >
              {t.clearSearch}
            </button>
          </div>
        )}
      </div>

      {/* 3. Unified Scroll Area: Filters + Item List Move Smoothly Together */}
      <div className="panel-scroll-area">
        {/* Active State Polygon Filter Banner */}
        {selectedRegion && (
          <div className="region-filter-banner" role="status">
            <span className="region-filter-banner__text">
              <span className="region-filter-banner__label">{t.regionLabel}:</span>{' '}
              <strong>{selectedRegion}</strong>
            </span>
            <button
              type="button"
              className="region-filter-banner__clear"
              onClick={onClearRegion}
              aria-label={t.clearRegion}
              title={t.clearRegion}
            >
              ×
            </button>
          </div>
        )}

        {/* Expandable Top Gap States Grid */}
        {!selectedRegion && showLeaderboard && topGapStates.length > 0 && (
          <div className="leaderboard__grid">
            {topGapStates.map((st) => (
              <button
                key={st.label}
                type="button"
                className="leaderboard__chip"
                onClick={() => {
                  onSelectRegion?.(st.label);
                  setShowLeaderboard(false);
                }}
                disabled={!onSelectRegion}
              >
                <span className="leaderboard__state">{st.label}</span>
                <span className="leaderboard__badge">{st.open}</span>
              </button>
            ))}
          </div>
        )}

        {/* Single-Row Horizontal Status Filter Pills */}
        <ul className="counters" role="list">
          {STATE_KEYS.map((state) => {
            const active = statusFilter === state;
            return (
              <li key={state}>
                <button
                  type="button"
                  className={`counter-btn ${active ? 'counter-btn--active' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleFilter(state)}
                >
                  <span className="dot" style={{ background: `var(--state-${state})` }} />
                  <span className="counter-btn__label">{t.states[state]}</span>
                  <strong className="counter-btn__count">{counts[state]}</strong>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Single-Row Horizontal Category Filter Pills */}
        {topCategories.length > 0 && (
          <div className="category-strip" role="group" aria-label="Filter by category">
            <button
              type="button"
              className={`category-chip ${activeCategory === 'all' ? 'category-chip--active' : ''}`}
              aria-pressed={activeCategory === 'all'}
              onClick={() => setCategoryFilter('all')}
            >
              {copy.allCategories}
            </button>
            {topCategories.map(({ key, count }) => (
              <button
                key={key}
                type="button"
                className={`category-chip ${activeCategory === key ? 'category-chip--active' : ''}`}
                aria-pressed={activeCategory === key}
                onClick={() => setCategoryFilter((prev) => (prev === key ? 'all' : key))}
              >
                <span>{formatCategory(key, uiLang)}</span>
                <span className="category-chip__count">{count}</span>
              </button>
            ))}
          </div>
        )}

        {/* Interactive Item Cards */}
        <ul className="item-list" role="list">
          {filteredItems.length === 0 ? (
            <li className="item-list__empty">{t.noResults}</li>
          ) : (
            filteredItems.map((item) => {
              const itemState = item.state[lang];
              const isSelected = selectedItem?.qid === item.qid;

              return (
                <li key={item.qid}>
                  <button
                    type="button"
                    className={`item-card ${isSelected ? 'item-card--selected' : ''}`}
                    onClick={() => handleCardClick(item)}
                  >
                    <div className="item-card__top">
                      <span className="item-card__title">
                        <span className="dot" style={{ background: `var(--state-${itemState})` }} />
                        {item.label}
                      </span>
                      <span className="item-card__qid">{item.qid}</span>
                    </div>

                    <div className="item-card__meta">
                      {item.category && (
                        <span className="item-card__tag">
                          {formatCategory(item.category, uiLang)}
                        </span>
                      )}
                      {item.region && <span className="item-card__region">· {item.region}</span>}
                      <span className="item-card__sitelinks">
                        {item.sitelinks} {t.sitelinksLabel}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
