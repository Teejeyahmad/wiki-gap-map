import { useMemo, useRef, useState } from 'react';
import type { GapItem, GapState, Lang } from '@gapmap/shared';
import { UI_STRINGS, formatCategory, type UiLang } from '../lib/uiStrings';
// import { formatCategory, UI_STRINGS, type UiLang } from '../lib/uiStrings';

type VisibleState = Exclude<GapState, 'existing'>;

const STATE_KEYS: readonly VisibleState[] = ['open', 'closed', 'confirmed', 'removed'];

// Normalizes state names across GeoJSON sources (e.g., "Lagos State" -> "lagos", "Federal Capital Territory" -> "fct")
export function normalizeStateName(raw: string): string {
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
  onClearRegion,
  onSearchFocus,
}: Props) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VisibleState | 'all'>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const t = UI_STRINGS[uiLang];

  // Scope base items to the clicked state polygon if one is selected
  const regionScopedItems = useMemo(() => {
    if (!selectedRegion) return items;
    const target = normalizeStateName(selectedRegion);
    return items.filter(
      (item) => item.region !== null && normalizeStateName(item.region) === target,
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

  // Filter by status + search query, sorted by sitelinks descending
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    return regionScopedItems
      .filter((item) => {
        const itemState = item.state[lang];
        if (itemState === 'existing') return false;
        if (statusFilter !== 'all' && itemState !== statusFilter) return false;
        if (!q) return true;

        return (
          item.label.toLowerCase().includes(q) ||
          item.qid.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.region?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.sitelinks - a.sitelinks);
  }, [regionScopedItems, lang, query, statusFilter]);

  const toggleFilter = (state: VisibleState) => {
    setStatusFilter((prev) => (prev === state ? 'all' : state));
  };

  const handleCardClick = (item: GapItem) => {
    searchInputRef.current?.blur();
    onSelectItem(item);
  };

  const totalVisibleInScope = regionScopedItems.length - counts.existing;

  return (
    <div className="panel-content">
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

      {/* Interactive Status Filter Rows */}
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
                <span className="counter-btn__label">
                  <span className="dot" style={{ background: `var(--state-${state})` }} />
                  {t.states[state]}
                </span>
                <strong className="counter-btn__count">{counts[state]}</strong>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Live Search Input */}
      <div className="panel-search">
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

        {(query || statusFilter !== 'all') && (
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
              }}
            >
              {t.clearSearch}
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Interactive Item List */}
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
  );
}
