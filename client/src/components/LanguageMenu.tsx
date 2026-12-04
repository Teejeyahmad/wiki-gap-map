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

export function LanguageMenu({
  mapLang,
  onMapLangChange,
  uiLang,
  onUiLangChange,
  theme,
  onThemeToggle,
}: Props) {
  const t = UI_STRINGS[uiLang];
  const isDark = theme === 'dark';

  const handleThemeClick = () => {
    // Smooth GPU-composited crossfade via View Transitions API (with instant fallback)
    if (
      typeof document !== 'undefined' &&
      'startViewTransition' in document &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      (
        document as Document & { startViewTransition: (cb: () => void) => void }
      ).startViewTransition(() => {
        onThemeToggle();
      });
    } else {
      onThemeToggle();
    }
  };

  return (
    <div className="header-controls">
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
              onClick={() => onMapLangChange(lang)}
            >
              {LANGUAGE_NAMES[lang]}
            </button>
          ))}
        </div>
      </div>

      {/* 2. UI Text Language Dropdown */}
      <div className="control-group">
        <label className="control-group__label" htmlFor="ui-lang-select">
          {t.uiLangLabel}
        </label>
        <select
          id="ui-lang-select"
          className="ui-select"
          value={uiLang}
          onChange={(e) => onUiLangChange(e.target.value as UiLang)}
        >
          {(Object.keys(UI_LANGUAGE_LABELS) as UiLang[]).map((code) => (
            <option key={code} value={code}>
              {UI_LANGUAGE_LABELS[code]}
            </option>
          ))}
        </select>
      </div>

      {/* 3. Modern Animated Theme Toggle */}
      <button
        type="button"
        className="theme-toggle"
        data-theme-state={theme}
        onClick={handleThemeClick}
        aria-label={isDark ? t.themeToLight : t.themeToDark}
        title={isDark ? t.themeToLight : t.themeToDark}
      >
        <span className="theme-toggle__icon" aria-hidden="true">
          {/* Sun Icon (shown in dark mode to switch to light) */}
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
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>

          {/* Moon Icon (shown in light mode to switch to dark) */}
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
  );
}
