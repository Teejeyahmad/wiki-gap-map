import { useEffect, useRef, useState } from 'react';
import { LANGS, LANGUAGE_NAMES, type Lang } from '@gapmap/shared';
import type { ThemeMode } from '../lib/colors';
import { UI_LANGUAGE_LABELS, UI_STRINGS, type UiLang } from '../lib/uiStrings';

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
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [editionDropdownOpen, setEditionDropdownOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);
  const editionDropdownRef = useRef<HTMLDivElement>(null);

  const t = UI_STRINGS[uiLang];
  const isDark = theme === 'dark';

  // Close either popover on outside pointerdown or Escape
  useEffect(() => {
    if (!langDropdownOpen && !editionDropdownOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (langDropdownRef.current && !langDropdownRef.current.contains(target)) {
        setLangDropdownOpen(false);
      }
      if (editionDropdownRef.current && !editionDropdownRef.current.contains(target)) {
        setEditionDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangDropdownOpen(false);
        setEditionDropdownOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langDropdownOpen, editionDropdownOpen]);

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
      {/* 1. Desktop 1-Tap Wikipedia Edition Segmented Bar (Hidden on Mobile) */}
      <div className="edition-switcher" role="group" aria-label={t.mapLangLabel}>
        {LANGS.map((lang) => {
          const isActive = lang === mapLang;
          return (
            <button
              key={lang}
              type="button"
              className={`edition-pill ${isActive ? 'edition-pill--active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onMapLangChange(lang)}
            >
              <span className="edition-pill__code">{lang.toUpperCase()}</span>
              <span className="edition-pill__name">{LANGUAGE_NAMES[lang]}</span>
            </button>
          );
        })}
      </div>

      {/* 2. Right-Aligned Utility Dock (Mobile Edition Dropdown + UI Language Icon + Theme Icon) */}
      <div className="header-utilities">
        {/* Compact Wikipedia Edition Dropdown (Mobile Only) */}
        <div className="mobile-edition-dropdown" ref={editionDropdownRef}>
          <button
            type="button"
            className="mobile-edition-trigger"
            aria-haspopup="listbox"
            aria-expanded={editionDropdownOpen}
            aria-label={t.mapLangLabel}
            title={t.mapLangLabel}
            onClick={() => {
              setEditionDropdownOpen((prev) => !prev);
              setLangDropdownOpen(false);
            }}
          >
            <span className="mobile-edition-trigger__code">{mapLang.toUpperCase()}</span>
            <svg
              className={`wiki-lang-trigger__chevron ${
                editionDropdownOpen ? 'wiki-lang-trigger__chevron--open' : ''
              }`}
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {editionDropdownOpen && (
            <ul
              className="wiki-lang-popover mobile-edition-popover"
              role="listbox"
              aria-label={t.mapLangLabel}
            >
              {LANGS.map((lang) => {
                const isSelected = lang === mapLang;
                return (
                  <li key={lang} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      className={`wiki-lang-option ${
                        isSelected ? 'wiki-lang-option--selected' : ''
                      }`}
                      onClick={() => {
                        onMapLangChange(lang);
                        setEditionDropdownOpen(false);
                      }}
                    >
                      <span className="wiki-lang-option__name">{LANGUAGE_NAMES[lang]}</span>
                      <span className="wiki-lang-option__right">
                        <span className="wiki-lang-option__code">{lang.toUpperCase()}</span>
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

        {/* UI Language Dropdown */}
        <div className="wiki-lang-dropdown" ref={langDropdownRef}>
          <button
            type="button"
            className="wiki-lang-trigger"
            aria-haspopup="listbox"
            aria-expanded={langDropdownOpen}
            aria-label={t.uiLangLabel}
            title={t.uiLangLabel}
            onClick={() => {
              setLangDropdownOpen((prev) => !prev);
              setEditionDropdownOpen(false);
            }}
          >
            {/* Wikimedia Codex '文A' Language Icon */}
            <svg
              className="wiki-lang-trigger__icon"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7 1.62-4.33L19.12 17h-3.24z" />
            </svg>

            <span className="wiki-lang-trigger__label">{UI_LANGUAGE_LABELS[uiLang]}</span>
            <span className="wiki-lang-trigger__short">{uiLang.toUpperCase()}</span>

            <svg
              className={`wiki-lang-trigger__chevron ${
                langDropdownOpen ? 'wiki-lang-trigger__chevron--open' : ''
              }`}
              width="13"
              height="13"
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

        {/* Theme Icon Toggle */}
        <button
          type="button"
          className="theme-toggle"
          data-theme-state={theme}
          onClick={handleThemeClick}
          aria-label={isDark ? t.themeToLight : t.themeToDark}
          title={isDark ? t.themeToLight : t.themeToDark}
        >
          <span className="theme-toggle__icon" aria-hidden="true">
            {isDark ? (
              <svg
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
            ) : (
              <svg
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
            )}
          </span>
          <span className="theme-toggle__text">{isDark ? t.themeToLight : t.themeToDark}</span>
        </button>
      </div>
    </>
  );
}