import { useEffect, useState } from 'react';
import { UI_STRINGS, formatSplashLoaded, type UiLang } from '../lib/uiStrings';
import { BrandLogo } from './BrandLogo';

interface LoadingScreenProps {
  isLoading: boolean;
  itemCount: number;
  uiLang?: UiLang;
}

export function LoadingScreen({
  isLoading,
  itemCount,
  uiLang = 'en',
}: LoadingScreenProps) {
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  const t = UI_STRINGS[uiLang];

  useEffect(() => {
    const timer = window.setTimeout(() => setMinDelayDone(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  const visible = isLoading || !minDelayDone;

  useEffect(() => {
    if (visible) return;
    const exitTimer = window.setTimeout(() => setUnmounted(true), 420);
    return () => window.clearTimeout(exitTimer);
  }, [visible]);

  if (unmounted) return null;

  return (
    <div
      className={`splash-screen ${visible ? 'splash-screen--visible' : 'splash-screen--hidden'}`}
      role="status"
      aria-live="polite"
      aria-label={t.appTitle}
    >
      <div className="splash-screen__backdrop" />

      <div className="splash-screen__card">
        <div className="splash-screen__pulse-ring" aria-hidden="true" />
        <BrandLogo size="lg" />

        <p className="splash-screen__tagline">{t.splashTagline}</p>

        <div className="splash-screen__progress" aria-hidden="true">
          <div className="splash-screen__progress-bar" />
        </div>

        <span className="splash-screen__status">
          {itemCount > 0 ? formatSplashLoaded(uiLang, itemCount) : t.splashConnecting}
        </span>
      </div>
    </div>
  );
}