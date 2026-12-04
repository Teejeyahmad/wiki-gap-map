import { useState } from 'react';
import { LANGS, LANGUAGE_NAMES, type Lang } from '@gapmap/shared';
import type { ThemeMode } from '../lib/colors';
import {
  UI_LANGUAGE_LABELS,
  UI_STRINGS,
  type UiLang,
} from '../lib/uiStrings';

interface Props {
  mapLang: Lang;
  onMapLangChange: (lang: Lang) => void;
  uiLang: UiLang;
  onUiLangChange: (lang: UiLang) => void;
  theme: ThemeMode;
  onThemeToggle: () => void;
}

export function LanguageMenu({
  mapLang,
  onMapLangChange,
  uiLang,
  onUiLangChange,
  theme,
  onThemeToggle,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = UI_STRINGS[uiLang];
  const isDark = theme === 'dark';

  const handleThemeClick = () => {
    if (
      typeof document !== 'undefined' &&
      'startViewTransition' in document &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      (document as Document & { startViewTransition: (cb: () => void) => void })
        .startViewTransition(() => onThemeToggle());
    } else {
      onThemeToggle();
    }
  };

  return (
    <>
      {/* Mobile-only compact trigger (active edition pill + hamburger toggle) */}
      <div className="mobile-header-actions">
        <span className="mobile-edition-badge">{mapLang.toUpperCase()}</span>
        <button
          type="button"
          className="mobile-menu-btn"
          aria-expanded={menuOpen}
          aria-controls="header-controls-drawer"
          aria-label="Toggle controls menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Backdrop on mobile when menu drawer is open */}
      {menuOpen && (
        <div
          className="mobile-menu-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Controls: inline on desktop, collapsible slide-down drawer on mobile */}
      <div
        id="header-controls-drawer"
        className={`header-controls ${menuOpen ? 'header-controls--open' : ''}`}
      >
        {/* 1. Map Data Language (Wikipedia edition buttons) */}
        <div className="control-group">
          <span className="control-group__label" id="map-lang-label">
            {t.mapLangLabel}
          </span>
          <div
            className="lang-menu"
            role="group"
            aria-labelledby="map-lang-label"
          >
            {LANGS.map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={lang === mapLang}
                onClick={() => {
                  onMapLangChange(lang);
                  setMenuOpen(false);
                }}
              >
                {LANGUAGE_NAMES[lang]}
              </button>
            ))}
          </div>
        </div>

        {/* 2. UI Text Language Pills (overflow-free on both desktop and mobile) */}
        <div className="control-group">
          <span className="control-group__label" id="ui-lang-label">
            {t.uiLangLabel}
          </span>
          <div
            className="ui-lang-pills"
            role="group"
            aria-labelledby="ui-lang-label"
          >
            {(Object.keys(UI_LANGUAGE_LABELS) as UiLang[]).map((code) => (
              <button
                key={code}
                type="button"
                className="ui-lang-pill"
                aria-pressed={code === uiLang}
                onClick={() => {
                  onUiLangChange(code);
                  setMenuOpen(false);
                }}
              >
                {UI_LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Animated Light / Dark Theme Toggle */}
        <button
          type="button"
          className="theme-toggle"
          data-theme-state={theme}
          onClick={handleThemeClick}
          aria-label={isDark ? t.themeToLight : t.themeToDark}
        >
          <span className="theme-toggle__icon" aria-hidden="true">
            <svg
              className="theme-icon theme-icon--sun"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
            <svg
              className="theme-icon theme-icon--moon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          </span>
          <span className="theme-toggle__text">
            {isDark ? t.themeToLight : t.themeToDark}
          </span>
        </button>
      </div>
    </>
  );
}