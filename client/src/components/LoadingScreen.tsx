import { useEffect, useRef, useState } from 'react';
import type { UiLang } from '../lib/uiStrings';

interface Props {
  isLoading: boolean;
  itemCount?: number;
  uiLang?: UiLang;
}

const MIN_DISPLAY_MS = 3000;
const EXIT_FADE_MS = 650;

const SPLASH_COPY: Record<
  UiLang,
  {
    subtitle: string;
    loadingStatus: string;
    readyStatus: (count: number) => string;
  }
> = {
  en: {
    subtitle: 'Nigerian Knowledge Coverage Atlas',
    loadingStatus: 'Calibrating survey coordinates & Wikidata…',
    readyStatus: (count) => `Loaded ${count.toLocaleString()} entities across 36 states & FCT`,
  },
  ha: {
    subtitle: 'Taswirar Cikar Ilimin Najeriya',
    loadingStatus: 'Ana daidaita taswira da bayanan Wikidata…',
    readyStatus: (count) => `An shirya abubuwa ${count.toLocaleString()} a jihohi 36 da FCT`,
  },
  yo: {
    subtitle: 'Àwòrán Ìbòrí Ìmọ̀ Nàìjíríà',
    loadingStatus: 'Ń ṣètò àwòrán ilẹ̀ àti dátà Wikidata…',
    readyStatus: (count) => `Àkọọ́lẹ̀ ${count.toLocaleString()} ti ṣetán ní ìpínlẹ̀ 36 àti FCT`,
  },
  ig: {
    subtitle: 'Maapụ Mkpuchi Amamihe Naịjirịa',
    loadingStatus: 'Na-ahazi nhazi maapụ na data Wikidata…',
    readyStatus: (count) => `E tinyere isiokwu ${count.toLocaleString()} n’ofe steeti 36 na FCT`,
  },
  pcm: {
    subtitle: 'Nigeria Wikipedia Knowledge Map',
    loadingStatus: 'De set survey map & Wikidata records…',
    readyStatus: (count) => `Don load ${count.toLocaleString()} places across 36 states & FCT`,
  },
};

export function LoadingScreen({ isLoading, itemCount = 0, uiLang = 'en' }: Props) {
  const mountedAtRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : Date.now(),
  );
  const [exiting, setExiting] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  const copy = SPLASH_COPY[uiLang] ?? SPLASH_COPY.en;

  useEffect(() => {
    if (isLoading) return;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsed = now - mountedAtRef.current;
    const remainingHold = Math.max(0, MIN_DISPLAY_MS - elapsed);

    let unmountTimer: number | null = null;
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
      unmountTimer = window.setTimeout(() => {
        setUnmounted(true);
      }, EXIT_FADE_MS);
    }, remainingHold);

    return () => {
      window.clearTimeout(exitTimer);
      if (unmountTimer !== null) {
        window.clearTimeout(unmountTimer);
      }
    };
  }, [isLoading]);

  if (unmounted) return null;

  return (
    <div
      className={`splash-screen ${exiting ? 'splash-screen--hidden' : 'splash-screen--visible'}`}
      role="status"
      aria-live="polite"
      aria-busy={!exiting}
    >
      <div className="splash-screen__backdrop" aria-hidden="true" />

      <div className="splash-screen__stage">
        {/* Centered Cartographic Beacon */}
        <div className="splash-beacon" aria-hidden="true">
          <span className="splash-beacon__ring splash-beacon__ring--outer" />
          <span className="splash-beacon__ring splash-beacon__ring--inner" />
          <div className="splash-beacon__core">
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none">
              <circle
                cx="16"
                cy="16"
                r="12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeDasharray="2.5 2.5"
                opacity="0.55"
              />
              <path
                d="M16 6.5C11.86 6.5 8.5 9.86 8.5 14C8.5 19.35 16 26 16 26C16 26 23.5 19.35 23.5 14C23.5 9.86 20.14 6.5 16 6.5Z"
                fill="currentColor"
                fillOpacity="0.16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="14" r="2.75" fill="var(--state-closed)" />
            </svg>
          </div>
        </div>

        {/* Crisp Editorial Title */}
        <h1 className="splash-screen__title">
          WikiNaija <em>Atlas</em>
        </h1>
        <p className="splash-screen__subtitle">{copy.subtitle}</p>

        {/* 4 Nigerian Wikipedia Editions Indicator */}
        <div className="splash-editions" aria-hidden="true">
          <span className="splash-editions__pill">HA</span>
          <span className="splash-editions__dot">·</span>
          <span className="splash-editions__pill">YO</span>
          <span className="splash-editions__dot">·</span>
          <span className="splash-editions__pill">IG</span>
          <span className="splash-editions__dot">·</span>
          <span className="splash-editions__pill">PCM</span>
        </div>

        {/* Sleek Hairline Sweep */}
        <div className="splash-screen__progress" aria-hidden="true">
          <div className="splash-screen__progress-bar" />
        </div>

        <p className="splash-screen__status">
          {!isLoading && itemCount > 0 ? copy.readyStatus(itemCount) : copy.loadingStatus}
        </p>
      </div>
    </div>
  );
}