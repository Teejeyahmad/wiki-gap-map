import { useMemo, useRef, useState } from 'react';
import type { GapItem, GapState, Lang } from '@gapmap/shared';
import { UI_STRINGS, formatCategory, type UiLang } from '../lib/uiStrings';
import {
  GEOPOLITICAL_ZONES,
  getGeopoliticalZone,
  getZoneName,
  normalizeStateName,
  type GeopoliticalZoneCode,
} from '../lib/nigerianZones';

export { normalizeStateName };

export type VisibleState = Exclude<GapState, 'existing'>;
export type SortMode = 'sitelinks' | 'alpha';

const STATE_KEYS: readonly VisibleState[] = ['open', 'closed', 'confirmed', 'removed'];
const EDITIONS: readonly Lang[] = ['ha', 'yo', 'ig', 'pcm'];

const PANEL_MICROCOPY: Record<
  UiLang,
  {
    coverageLabel: string;
    coveredWord: string;
    topStatesTitle: string;
    allCategories: string;
    allZones: string;
    zoneFilterAria: string;
    categoryFilterAria: string;
    sortSitelinks: string;
    sortAlpha: string;
    resetFilters: string;
  }
> = {
  en: {
    coverageLabel: 'Coverage',
    coveredWord: 'covered',
    topStatesTitle: 'Top gap states',
    allCategories: 'All categories',
    allZones: 'All zones',
    zoneFilterAria: 'Filter by geopolitical zone',
    categoryFilterAria: 'Filter by category',
    sortSitelinks: 'Sitelinks ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Reset all filters',
  },
  ha: {
    coverageLabel: 'Cikar shafi',
    coveredWord: 'an rufe',
    topStatesTitle: 'Jihohin da ke da gibi',
    allCategories: 'Duka rukunai',
    allZones: 'Duka yankuna',
    zoneFilterAria: 'Tace ta yanki',
    categoryFilterAria: 'Tace ta rukuni',
    sortSitelinks: 'Hanyoyi ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Sake saita tacewa',
  },
  yo: {
    coverageLabel: 'Ìbòrí',
    coveredWord: 'ti parí',
    topStatesTitle: 'Ìpínlẹ̀ tó ní àlàfo',
    allCategories: 'Gbogbo ẹ̀ka',
    allZones: 'Gbogbo agbègbè',
    zoneFilterAria: 'Ṣe àlẹ̀mọ́ ní agbègbè',
    categoryFilterAria: 'Ṣe àlẹ̀mọ́ ní ẹ̀ka',
    sortSitelinks: 'Ìjápọ̀ ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Tún àlẹ̀mọ́ ṣe',
  },
  ig: {
    coverageLabel: 'Mkpuchi',
    coveredWord: 'emechiri',
    topStatesTitle: 'Steeti nwere oghere',
    allCategories: 'Ụdị niile',
    allZones: 'Mpaghara niile',
    zoneFilterAria: 'Kpochaa site na mpaghara',
    categoryFilterAria: 'Kpochaa site na ụdị',
    sortSitelinks: 'Njikọ ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Tọgharia nzacha',
  },
  pcm: {
    coverageLabel: 'Coverage',
    coveredWord: 'don cover',
    topStatesTitle: 'Top gap states',
    allCategories: 'All categories',
    allZones: 'All zones',
    zoneFilterAria: 'Filter by geopolitical zone',
    categoryFilterAria: 'Filter by category',
    sortSitelinks: 'Sitelinks ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Reset all filters',
  },
};

function getEditionChipModifier(state: GapState): string {
  if (state === 'existing' || state === 'closed') return 'covered';
  if (state === 'confirmed') return 'confirmed';
  if (state === 'open') return 'open';
  return 'removed';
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
  query: string;
  onQueryChange: (value: string) => void;
  zoneFilter: GeopoliticalZoneCode | 'all';
  onZoneFilterChange: (zone: GeopoliticalZoneCode | 'all') => void;
  statusFilter: VisibleState | 'all';
  onStatusFilterChange: (status: VisibleState | 'all') => void;
  categoryFilter: string;
  onCategoryFilterChange: (category: string) => void;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
  onResetAll: () => void;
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
  query,
  onQueryChange,
  zoneFilter,
  onZoneFilterChange,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  sortMode,
  onSortModeChange,
  onResetAll,
  onSearchFocus,
}: Props) {
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const t = UI_STRINGS[uiLang];
  const copy = PANEL_MICROCOPY[uiLang];

  // Open gap counts per Nigerian Geopolitical Zone
  const zoneOpenCounts = useMemo(() => {
    const result: Record<GeopoliticalZoneCode, number> = {
      NC: 0,
      NE: 0,
      NW: 0,
      SE: 0,
      SS: 0,
      SW: 0,
    };

    for (const item of items) {
      if (item.state[lang] !== 'open') continue;
      const zone = getGeopoliticalZone(item.region);
      if (zone) result[zone]++;
    }

    return result;
  }, [items, lang]);

  // Scope base items to clicked map state OR selected geopolitical zone
  const regionScopedItems = useMemo(() => {
    if (selectedRegion) {
      const target = normalizeStateName(selectedRegion);
      return items.filter(
        (item) => Boolean(item.region) && normalizeStateName(item.region) === target,
      );
    }

    if (zoneFilter !== 'all') {
      return items.filter((item) => getGeopoliticalZone(item.region) === zoneFilter);
    }

    return items;
  }, [items, selectedRegion, zoneFilter]);

  // Counts reflect active state or geopolitical zone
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

  // Coverage percentages for the segmented survey bar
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

  // Top 6 states ranked by open gaps
  const topGapStates = useMemo(() => {
    const map = new Map<string, { label: string; open: number; total: number }>();

    for (const item of items) {
      if (!item.region) continue;
      if (zoneFilter !== 'all' && getGeopoliticalZone(item.region) !== zoneFilter) {
        continue;
      }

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
  }, [items, lang, zoneFilter]);

  // All categories available in the current scope
  const availableCategories = useMemo(() => {
    const freq = new Map<string, number>();
    for (const item of regionScopedItems) {
      if (item.state[lang] === 'existing') continue;
      const cat = item.category?.trim().toLowerCase();
      if (!cat) continue;
      freq.set(cat, (freq.get(cat) ?? 0) + 1);
    }

    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => ({ key: cat, count }));
  }, [regionScopedItems, lang]);

  const activeCategory =
    categoryFilter === 'all' || availableCategories.some((c) => c.key === categoryFilter)
      ? categoryFilter
      : 'all';

  // Filter by status, category, and search query, then sort
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    return regionScopedItems
      .filter((item) => {
        const itemState = item.state[lang];
        if (itemState === 'existing') return false;
        if (statusFilter !== 'all' && itemState !== statusFilter) {
          return false;
        }
        if (
          activeCategory !== 'all' &&
          (item.category ?? '').trim().toLowerCase() !== activeCategory
        ) {
          return false;
        }
        if (!q) return true;

        return (
          item.label.toLowerCase().includes(q) ||
          item.qid.toLowerCase().includes(q) ||
          (item.category ?? '').toLowerCase().includes(q) ||
          (item.region?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) =>
        sortMode === 'alpha' ? a.label.localeCompare(b.label) : b.sitelinks - a.sitelinks,
      );
  }, [regionScopedItems, lang, query, statusFilter, activeCategory, sortMode]);

  const toggleStatusFilter = (state: VisibleState) => {
    onStatusFilterChange(statusFilter === state ? 'all' : state);
  };

  const handleCardClick = (item: GapItem) => {
    onSelectItem({ ...item });
    searchInputRef.current?.blur();
  };

  const totalVisibleInScope = regionScopedItems.length - counts.existing;
  const activeScopeLabel = selectedRegion
    ? selectedRegion
    : zoneFilter !== 'all'
      ? getZoneName(zoneFilter)
      : copy.coverageLabel;

  const selectedRegionZone = selectedRegion ? getGeopoliticalZone(selectedRegion) : null;

  const hasActiveFilters =
    Boolean(query) ||
    statusFilter !== 'all' ||
    activeCategory !== 'all' ||
    (!selectedRegion && zoneFilter !== 'all');

  return (
    <div className="panel-content">
      {/* 1. Compact Coverage + Top States Strip */}
      <div className="coverage-strip">
        <div className="coverage-strip__top">
          <span className="coverage-strip__stat">
            <span className="coverage-strip__scope">{activeScopeLabel}:</span>{' '}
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

      {/* 2. Pinned Search Bar */}
      <div className="panel-search">
        <div className="panel-search__field">
          <input
            ref={searchInputRef}
            type="search"
            className="panel-search__input"
            value={query}
            onFocus={onSearchFocus}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
          />
          {query && (
            <button
              type="button"
              className="panel-search__inline-clear"
              aria-label={t.clearSearch}
              onClick={() => {
                onQueryChange('');
                searchInputRef.current?.focus();
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 3. Unified Scroll Area: Status Pills, Dropdown Filter Row & Item Cards */}
      <div className="panel-scroll-area">
        {/* Active State Polygon Filter Banner */}
        {selectedRegion && (
          <div className="region-filter-banner" role="status">
            <span className="region-filter-banner__text">
              <span className="region-filter-banner__label">{t.regionLabel}:</span>{' '}
              <strong>{selectedRegion}</strong>
              {selectedRegionZone && (
                <span className="region-filter-banner__zone"> · {selectedRegionZone}</span>
              )}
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

        {/* 4 Core Wikimedia Gap Status Pills */}
        <ul className="counters" role="list">
          {STATE_KEYS.map((state) => {
            const active = statusFilter === state;
            return (
              <li key={state}>
                <button
                  type="button"
                  className={`counter-btn ${active ? 'counter-btn--active' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleStatusFilter(state)}
                >
                  <span className="dot" style={{ background: `var(--state-${state})` }} />
                  <span className="counter-btn__label">{t.states[state]}</span>
                  <strong className="counter-btn__count">{counts[state]}</strong>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Clean 1-Row Dropdown Toolbar (Zone + Category + Sort) */}
        <div
          className={`filter-toolbar ${selectedRegion ? 'filter-toolbar--no-zone' : ''}`}
          role="group"
          aria-label="Filter and sort gap items"
        >
          {!selectedRegion && (
            <select
              className="filter-select"
              value={zoneFilter}
              onChange={(e) => onZoneFilterChange(e.target.value as GeopoliticalZoneCode | 'all')}
              aria-label={copy.zoneFilterAria}
            >
              <option value="all">{copy.allZones}</option>
              {GEOPOLITICAL_ZONES.map((zone) => (
                <option key={zone.code} value={zone.code}>
                  {zone.name} ({zoneOpenCounts[zone.code]})
                </option>
              ))}
            </select>
          )}

          <select
            className="filter-select"
            value={activeCategory}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            aria-label={copy.categoryFilterAria}
          >
            <option value="all">{copy.allCategories}</option>
            {availableCategories.map(({ key, count }) => (
              <option key={key} value={key}>
                {formatCategory(key, uiLang)} ({count})
              </option>
            ))}
          </select>

          <button
            type="button"
            className="sort-toggle-btn"
            onClick={() => onSortModeChange(sortMode === 'sitelinks' ? 'alpha' : 'sitelinks')}
            title="Toggle sort order"
          >
            {sortMode === 'sitelinks' ? copy.sortSitelinks : copy.sortAlpha}
          </button>
        </div>

        {/* Active Filter Summary + Reset */}
        {hasActiveFilters && (
          <div className="panel-search__meta">
            <span>
              {filteredItems.length} / {totalVisibleInScope}
            </span>
            <button type="button" className="panel-search__clear" onClick={onResetAll}>
              {t.clearSearch}
            </button>
          </div>
        )}

        {/* Interactive Item Cards with 4-Edition Coverage Matrix */}
        <ul className="item-list" role="list">
          {filteredItems.length === 0 ? (
            <li className="item-list__empty-card">
              <p className="item-list__empty-text">{t.noResults}</p>
              {hasActiveFilters && (
                <button type="button" className="item-list__reset-btn" onClick={onResetAll}>
                  {copy.resetFilters}
                </button>
              )}
            </li>
          ) : (
            filteredItems.map((item) => {
              const itemState = item.state[lang];
              const isSelected = selectedItem?.qid === item.qid;
              const zone = getGeopoliticalZone(item.region);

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
                      {item.region && (
                        <span className="item-card__region">
                          · {item.region}
                          {zone ? ` (${zone})` : ''}
                        </span>
                      )}
                      <span className="item-card__sitelinks">
                        {item.sitelinks} {t.sitelinksLabel}
                      </span>
                    </div>

                    {/* 4-Edition Cross-Language Coverage Matrix */}
                    <div
                      className="edition-matrix"
                      aria-label="Coverage across Nigerian Wikipedias"
                    >
                      {EDITIONS.map((ed) => {
                        const edState = item.state[ed];
                        const mod = getEditionChipModifier(edState);
                        const isCurrent = ed === lang;

                        return (
                          <span
                            key={ed}
                            className={`edition-matrix__cell edition-matrix__cell--${mod} ${
                              isCurrent ? 'edition-matrix__cell--current' : ''
                            }`}
                          >
                            {ed.toUpperCase()}
                          </span>
                        );
                      })}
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