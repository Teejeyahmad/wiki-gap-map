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

type VisibleState = Exclude<GapState, 'existing'>;
type SortMode = 'sitelinks' | 'alpha';

const STATE_KEYS: readonly VisibleState[] = ['open', 'closed', 'confirmed', 'removed'];
const EDITIONS: readonly Lang[] = ['ha', 'yo', 'ig', 'pcm'];
const BLINDSPOT_MIN_SITELINKS = 15;

const PANEL_MICROCOPY: Record<
  UiLang,
  {
    coverageLabel: string;
    coveredWord: string;
    topStatesTitle: string;
    allCategories: string;
    allZones: string;
    blindspotsLabel: string;
    blindspotsHint: string;
    sortSitelinks: string;
    sortAlpha: string;
    resetFilters: string;
  }
> = {
  en: {
    coverageLabel: 'Coverage',
    coveredWord: 'covered',
    topStatesTitle: 'Top gap states',
    allCategories: 'All',
    allZones: 'All NG',
    blindspotsLabel: 'Blindspots 15+',
    blindspotsHint: 'Entities in 15+ global Wikipedias missing here',
    sortSitelinks: 'Sitelinks ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Reset all filters',
  },
  ha: {
    coverageLabel: 'Cikar shafi',
    coveredWord: 'an rufe',
    topStatesTitle: 'Jihohin da ke da gibi',
    allCategories: 'Duka',
    allZones: 'Duka NG',
    blindspotsLabel: 'Manyan gibi 15+',
    blindspotsHint: 'Abubuwan da ke da shafi 15+ a duniya amma babu a nan',
    sortSitelinks: 'Hanyoyi ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Sake saita tacewa',
  },
  yo: {
    coverageLabel: 'Ìbòrí',
    coveredWord: 'ti parí',
    topStatesTitle: 'Ìpínlẹ̀ tó ní àlàfo',
    allCategories: 'Gbogbo',
    allZones: 'Gbogbo NG',
    blindspotsLabel: 'Àlàfo ńlá 15+',
    blindspotsHint: 'Àwọn àkọọ́lẹ̀ tó wà ní èdè 15+ àgbáyé tó kù níhìn-ín',
    sortSitelinks: 'Ìjápọ̀ ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Tún àlẹ̀mọ́ ṣe',
  },
  ig: {
    coverageLabel: 'Mkpuchi',
    coveredWord: 'emechiri',
    topStatesTitle: 'Steeti nwere oghere',
    allCategories: 'Niile',
    allZones: 'Niile NG',
    blindspotsLabel: 'Oghere ukwu 15+',
    blindspotsHint: 'Isiokwu dị n’asụsụ 15+ nke ụwa mana adịghị ebe a',
    sortSitelinks: 'Njikọ ↓',
    sortAlpha: 'A–Z',
    resetFilters: 'Tọgharia nzacha',
  },
  pcm: {
    coverageLabel: 'Coverage',
    coveredWord: 'don cover',
    topStatesTitle: 'Top gap states',
    allCategories: 'All',
    allZones: 'All NG',
    blindspotsLabel: 'Blindspots 15+',
    blindspotsHint: 'Topics wey get 15+ global Wiki pages but missing here',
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
  const [zoneFilter, setZoneFilter] = useState<GeopoliticalZoneCode | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<VisibleState | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [blindspotsOnly, setBlindspotsOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('sitelinks');
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const t = UI_STRINGS[uiLang];
  const copy = PANEL_MICROCOPY[uiLang];

  // Open gap counts per Nigerian Geopolitical Zone (for the 6-zone bar)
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

  // Counts automatically reflect the active state or geopolitical zone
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

  // High-notability entities (15+ global sitelinks) still missing in active language
  const blindspotCount = useMemo(() => {
    let count = 0;
    for (const item of regionScopedItems) {
      if (item.state[lang] === 'open' && item.sitelinks >= BLINDSPOT_MIN_SITELINKS) {
        count++;
      }
    }
    return count;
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

  // Top 6 states ranked by open gaps (scoped to active zone if selected)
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

  // Top categories available in the current scope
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

  const activeCategory =
    categoryFilter === 'all' || topCategories.some((c) => c.key === categoryFilter)
      ? categoryFilter
      : 'all';

  // Filter by status, blindspots, category, and search query, then sort
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    return regionScopedItems
      .filter((item) => {
        const itemState = item.state[lang];
        if (itemState === 'existing') return false;
        if (blindspotsOnly && (itemState !== 'open' || item.sitelinks < BLINDSPOT_MIN_SITELINKS)) {
          return false;
        }
        if (!blindspotsOnly && statusFilter !== 'all' && itemState !== statusFilter) {
          return false;
        }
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
  }, [regionScopedItems, lang, query, blindspotsOnly, statusFilter, activeCategory, sortMode]);

  const toggleFilter = (state: VisibleState) => {
    setBlindspotsOnly(false);
    setStatusFilter((prev) => (prev === state ? 'all' : state));
  };

  const toggleBlindspots = () => {
    setBlindspotsOnly((prev) => {
      const next = !prev;
      if (next) setStatusFilter('all');
      return next;
    });
  };

  const handleResetAll = () => {
    setQuery('');
    setZoneFilter('all');
    setStatusFilter('all');
    setCategoryFilter('all');
    setBlindspotsOnly(false);
    if (selectedRegion) onClearRegion();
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
    blindspotsOnly ||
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

      {/* 2. Pinned Search Input + Sort Toggle */}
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
            <button type="button" className="panel-search__clear" onClick={handleResetAll}>
              {t.clearSearch}
            </button>
          </div>
        )}
      </div>

      {/* 3. Unified Scroll Area: Zones, Status/Blindspot Filters & Cards */}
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

        {/* 6 Nigerian Geopolitical Zones Strip */}
        {!selectedRegion && (
          <div className="zone-strip" role="group" aria-label="Nigerian Geopolitical Zones">
            <button
              type="button"
              className={`zone-chip ${zoneFilter === 'all' ? 'zone-chip--active' : ''}`}
              aria-pressed={zoneFilter === 'all'}
              onClick={() => setZoneFilter('all')}
            >
              {copy.allZones}
            </button>
            {GEOPOLITICAL_ZONES.map((zone) => {
              const active = zoneFilter === zone.code;
              return (
                <button
                  key={zone.code}
                  type="button"
                  className={`zone-chip ${active ? 'zone-chip--active' : ''}`}
                  aria-pressed={active}
                  title={zone.name}
                  onClick={() => setZoneFilter((prev) => (prev === zone.code ? 'all' : zone.code))}
                >
                  <span className="zone-chip__code">{zone.code}</span>
                  <span className="zone-chip__count">{zoneOpenCounts[zone.code]}</span>
                </button>
              );
            })}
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

        {/* Single-Row Horizontal Status + Global Blindspots Pills */}
        <ul className="counters" role="list">
          <li>
            <button
              type="button"
              className={`counter-btn counter-btn--blindspot ${blindspotsOnly ? 'counter-btn--active' : ''}`}
              aria-pressed={blindspotsOnly}
              title={copy.blindspotsHint}
              onClick={toggleBlindspots}
            >
              <span className="blindspot-marker" aria-hidden="true">
                ◎
              </span>
              <span className="counter-btn__label">{copy.blindspotsLabel}</span>
              <strong className="counter-btn__count">{blindspotCount}</strong>
            </button>
          </li>

          {STATE_KEYS.map((state) => {
            const active = !blindspotsOnly && statusFilter === state;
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

        {/* Interactive Item Cards with 4-Edition Coverage Matrix */}
        <ul className="item-list" role="list">
          {filteredItems.length === 0 ? (
            <li className="item-list__empty-card">
              <p className="item-list__empty-text">{t.noResults}</p>
              {hasActiveFilters && (
                <button type="button" className="item-list__reset-btn" onClick={handleResetAll}>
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
