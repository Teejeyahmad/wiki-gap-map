import { useEffect, useRef, useState } from 'react';
import { LANGS, LANGUAGE_NAMES, type Lang } from '@gapmap/shared';
import type { ThemeMode } from '../lib/colors';
import { formatLanguageCount, UI_LANGUAGE_LABELS, UI_STRINGS, type UiLang } from '../lib/uiStrings';

interface Props {
  mapLang: Lang;
  onMapLangChange: (lang: Lang) => void;
  uiLang: UiLang;
  onUiLangChange: (lang: UiLang) => void;
  theme: ThemeMode;
  onThemeToggle: () => void;
}

const UI_LANG_CODES = Object.keys(UI_LANGUAGE_LABELS) as UiLang[];

export function LanguageMenu({
  mapLang,
  onMapLangChange,
  uiLang,
  onUiLangChange,
  theme,
  onThemeToggle,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const t = UI_STRINGS[uiLang];
  const isDark = theme === 'dark';

  // Close the Wikimedia language popover on outside click or Escape
  useEffect(() => {
    if (!langDropdownOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLangDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangDropdownOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langDropdownOpen]);

  const handleThemeClick = () => {
    if (
      typeof document !== 'undefined' &&
      'startViewTransition' in document &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      (
        document as Document & { startViewTransition: (cb: () => void) => void }
      ).startViewTransition(() => onThemeToggle());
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
          onClick={() => {
            setMenuOpen(false);
            setLangDropdownOpen(false);
          }}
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
          <div className="lang-menu" role="group" aria-labelledby="map-lang-label">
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

        {/* 2. Wikimedia Vector-style UI Language Switcher */}
        <div className="control-group">
          <span className="control-group__label" id="ui-lang-label">
            {t.uiLangLabel}
          </span>

          <div className="wiki-lang-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className="wiki-lang-trigger"
              aria-haspopup="listbox"
              aria-expanded={langDropdownOpen}
              aria-labelledby="ui-lang-label"
              onClick={() => setLangDropdownOpen((prev) => !prev)}
            >
              {/* Wikimedia Codex '文A' Language Icon */}
              <svg
                className="wiki-lang-trigger__icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7 1.62-4.33L19.12 17h-3.24z" />
              </svg>

              <span className="wiki-lang-trigger__text">
                {formatLanguageCount(uiLang, UI_LANG_CODES.length)}
              </span>

              {/* Downward Chevron */}
              <svg
                className={`wiki-lang-trigger__chevron ${
                  langDropdownOpen ? 'wiki-lang-trigger__chevron--open' : ''
                }`}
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
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {langDropdownOpen && (
              <ul className="wiki-lang-popover" role="listbox" aria-label={t.uiLangLabel}>
                {UI_LANG_CODES.map((code) => {
                  const isSelected = code === uiLang;
                  return (
                    <li key={code} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        className={`wiki-lang-option ${
                          isSelected ? 'wiki-lang-option--selected' : ''
                        }`}
                        onClick={() => {
                          onUiLangChange(code);
                          setLangDropdownOpen(false);
                          setMenuOpen(false);
                        }}
                      >
                        <span className="wiki-lang-option__name">{UI_LANGUAGE_LABELS[code]}</span>
                        <span className="wiki-lang-option__right">
                          <span className="wiki-lang-option__code">{code.toUpperCase()}</span>
                          {isSelected && (
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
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
          <span className="theme-toggle__text">{isDark ? t.themeToLight : t.themeToDark}</span>
        </button>
      </div>
    </>
  );
}
