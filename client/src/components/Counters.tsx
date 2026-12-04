import { useMemo, useState } from 'react';
import type { GapItem, GapState, Lang } from '@gapmap/shared';
import { UI_STRINGS, type UiLang } from '../lib/uiStrings';

type VisibleState = Exclude<GapState, 'existing'>;

const STATE_KEYS: readonly VisibleState[] = [
  'open',
  'closed',
  'confirmed',
  'removed',
];

interface Props {
  items: readonly GapItem[];
  lang: Lang;
  uiLang: UiLang;
  selectedItem: GapItem | null;
  onSelectItem: (item: GapItem) => void;
}

export function Counters({
  items,
  lang,
  uiLang,
  selectedItem,
  onSelectItem,
}: Props) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VisibleState | 'all'>('all');
  const t = UI_STRINGS[uiLang];

  // Count items per state for the selected Wikipedia edition
  const counts = useMemo(() => {
    const result: Record<GapState, number> = {
      open: 0,
      closed: 0,
      confirmed: 0,
      removed: 0,
      existing: 0,
    };
    for (const item of items) result[item.state[lang]]++;
    return result;
  }, [items, lang]);

  // Filter & sort items (exclude 'existing' since they are not drawn on the map)
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    return items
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
  }, [items, lang, query, statusFilter]);

  const toggleFilter = (state: VisibleState) => {
    setStatusFilter((prev) => (prev === state ? 'all' : state));
  };

  return (
    <div className="panel-content">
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
                  <span
                    className="dot"
                    style={{ background: `var(--state-${state})` }}
                  />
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
        <input
          type="search"
          className="panel-search__input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
        />
        {(query || statusFilter !== 'all') && (
          <div className="panel-search__meta">
            <span>
              {filteredItems.length} / {items.length - counts.existing}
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
                  onClick={() => onSelectItem(item)}
                >
                  <div className="item-card__top">
                    <span className="item-card__title">
                      <span
                        className="dot"
                        style={{ background: `var(--state-${itemState})` }}
                      />
                      {item.label}
                    </span>
                    <span className="item-card__qid">{item.qid}</span>
                  </div>

                  <div className="item-card__meta">
                    <span className="item-card__tag">{item.category}</span>
                    {item.region && (
                      <span className="item-card__region">· {item.region}</span>
                    )}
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