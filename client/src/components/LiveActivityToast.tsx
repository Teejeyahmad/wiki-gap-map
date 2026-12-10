import { useEffect, useState } from 'react';
import type { GapItem, Lang } from '@gapmap/shared';
import type { UiLang } from '../lib/uiStrings';

export interface LiveClosureEvent {
  id: number;
  item: GapItem;
  edition: Lang;
}

interface LiveActivityToastProps {
  event: LiveClosureEvent | null;
  uiLang: UiLang;
  onInspect: (item: GapItem) => void;
  onDismiss: () => void;
}

const TOAST_COPY: Record<UiLang, { badge: string; action: string; dismissLabel: string }> = {
  en: {
    badge: 'Gap closed live',
    action: 'Locate',
    dismissLabel: 'Dismiss notification',
  },
  ha: {
    badge: 'An rufe gibi yanzu',
    action: 'Nuna',
    dismissLabel: 'Rufe sanarwa',
  },
  yo: {
    badge: 'Àlàfo ti tì báyìí',
    action: 'Wò ó',
    dismissLabel: 'Pa ìfitónilétí tì',
  },
  ig: {
    badge: 'Emechiri oghere ugbu a',
    action: 'Chọta',
    dismissLabel: 'Wepụ ọkwa',
  },
  pcm: {
    badge: 'Gap don close live',
    action: 'Show pin',
    dismissLabel: 'Close alert',
  },
};

export function LiveActivityToast({ event, uiLang, onInspect, onDismiss }: LiveActivityToastProps) {
  const [paused, setPaused] = useState(false);
  const copy = TOAST_COPY[uiLang];

  useEffect(() => {
    if (!event || paused) return;
    const timer = window.setTimeout(onDismiss, 6_500);
    return () => window.clearTimeout(timer);
  }, [event, paused, onDismiss]);

  if (!event) return null;

  return (
    <div
      className="live-toast"
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span className="live-toast__pulse" aria-hidden="true" />

      <div className="live-toast__body">
        <div className="live-toast__meta">
          <span className="live-toast__edition">{event.edition.toUpperCase()}</span>
          <span className="live-toast__badge">{copy.badge}</span>
        </div>
        <div className="live-toast__title">{event.item.label}</div>
      </div>

      <button
        type="button"
        className="live-toast__action"
        onClick={() => {
          onInspect(event.item);
          onDismiss();
        }}
      >
        {copy.action}
      </button>

      <button
        type="button"
        className="live-toast__close"
        onClick={onDismiss}
        aria-label={copy.dismissLabel}
      >
        ×
      </button>
    </div>
  );
}
