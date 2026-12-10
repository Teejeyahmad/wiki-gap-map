import { useEffect, useMemo, useState } from 'react';
import type { GapItem, Lang } from '@gapmap/shared';
import { getGeopoliticalZone } from '../lib/nigerianZones';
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

const AUTO_DISMISS_MS = 6_500;

const LEDGER_COPY: Record<
  UiLang,
  {
    badge: string;
    action: string;
    dismissLabel: string;
  }
> = {
  en: {
    badge: 'Article created',
    action: 'Inspect pin',
    dismissLabel: 'Dismiss EventStreams entry',
  },
  ha: {
    badge: 'An ƙirƙiri maƙala',
    action: 'Nuna wuri',
    dismissLabel: 'Rufe sanarwa',
  },
  yo: {
    badge: 'Àkọọ́lẹ̀ tuntun',
    action: 'Wò ó lórí máàpù',
    dismissLabel: 'Pa ìfitónilétí tì',
  },
  ig: {
    badge: 'E mepụtara isiokwu',
    action: 'Lee na maapụ',
    dismissLabel: 'Wepụ ọkwa',
  },
  pcm: {
    badge: 'New page don land',
    action: 'Show pin',
    dismissLabel: 'Close alert',
  },
};

function formatWatTimestamp(epochMs: number): string {
  const safeTs = Number.isFinite(epochMs) && epochMs > 1_000_000_000_000 ? epochMs : Date.now();
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(safeTs));
  } catch {
    return new Date(safeTs).toISOString().slice(11, 19);
  }
}

export function LiveActivityToast({ event, uiLang, onInspect, onDismiss }: LiveActivityToastProps) {
  const [paused, setPaused] = useState(false);
  const copy = LEDGER_COPY[uiLang] ?? LEDGER_COPY.en;

  useEffect(() => {
    setPaused(false);
  }, [event?.id]);

  useEffect(() => {
    if (!event || paused) return;
    const timer = window.setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [event, paused, onDismiss]);

  const watTime = useMemo(() => (event ? formatWatTimestamp(event.id) : ''), [event]);

  if (!event) return null;

  const zone = getGeopoliticalZone(event.item.region);
  const locationTag = event.item.region ? `${event.item.region}${zone ? ` · ${zone}` : ''}` : null;

  return (
    <div
      className={`live-toast ${paused ? 'live-toast--paused' : ''}`}
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="live-toast__body">
        <div className="live-toast__meta">
          <span className="live-toast__edition">{event.edition}.wikipedia</span>
          <span className="live-toast__badge">{copy.badge}</span>
          <span className="live-toast__time">{watTime} WAT</span>
        </div>

        <div className="live-toast__title">{event.item.label}</div>

        <div className="live-toast__submeta">
          {event.item.qid && <span className="live-toast__qid">{event.item.qid}</span>}
          {locationTag && (
            <>
              <span aria-hidden="true">·</span>
              <span>{locationTag}</span>
            </>
          )}
        </div>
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

      <div className="live-toast__timer" aria-hidden="true">
        <span
          key={event.id}
          className="live-toast__timer-bar"
          style={{ animationDuration: `${AUTO_DISMISS_MS}ms` }}
        />
      </div>
    </div>
  );
}
