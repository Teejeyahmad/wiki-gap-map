import { useEffect, useState } from 'react';
import { UI_STRINGS, formatSplashLoaded, type UiLang } from '../lib/uiStrings';
import { BrandLogo } from './BrandLogo';

interface LoadingScreenProps {
  isLoading: boolean;
  itemCount: number;
  uiLang?: UiLang;
}

export function LoadingScreen({ isLoading, itemCount, uiLang = 'en' }: LoadingScreenProps) {
  const [unmounted, setUnmounted] = useState(!isLoading);
  const t = UI_STRINGS[uiLang];

  useEffect(() => {
    if (isLoading) {
      setUnmounted(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setUnmounted(true);
      return;
    }

    const exitTimer = window.setTimeout(() => setUnmounted(true), 220);
    return () => window.clearTimeout(exitTimer);
  }, [isLoading]);

  if (unmounted) return null;

  return (
    <div
      className={`splash-screen ${isLoading ? 'splash-screen--visible' : 'splash-screen--hidden'}`}
      role="status"
      aria-live="polite"
      aria-label={t.appTitle}
    >
      <div className="splash-screen__backdrop" />

      <div className="splash-screen__card">
        <div className="splash-screen__plate-id" aria-hidden="true">
          <span>NG-ATLAS</span>
          <span>4°N–14°N · 3°E–15°E</span>
        </div>

        <BrandLogo size="lg" />

        <p className="splash-screen__tagline">{t.splashTagline}</p>

        <div
          className="splash-screen__progress"
          role="progressbar"
          aria-valuetext={t.splashConnecting}
        >
          <div className="splash-screen__progress-bar" />
        </div>

        <span className="splash-screen__status">
          {itemCount > 0 ? formatSplashLoaded(uiLang, itemCount) : t.splashConnecting}
        </span>
      </div>
    </div>
  );
}
