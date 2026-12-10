import type { Lang } from '@gapmap/shared';
import { ACTIVE_LANGS, WIKIMEDIA_USER_AGENT, WIKI_TARGETS } from '../config/wikis.js';
import { gapStore } from '../store/gapStore.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SWEEP_INTERVAL_MS = 60 * 60 * 1000; // Hourly

interface WikibaseEntityResponse {
  entities?: Record<
    string,
    {
      missing?: boolean;
      sitelinks?: Record<string, { title?: string }>;
    }
  >;
}

/**
 * Checks whether `qid` still has an active sitelink on `lang`'s Wikipedia edition.
 */
async function hasActiveSitelink(qid: string, lang: Lang): Promise<boolean> {
  const dbname = WIKI_TARGETS[lang].dbname;
  const url = new URL('https://www.wikidata.org/w/api.php');
  url.searchParams.set('action', 'wbgetentities');
  url.searchParams.set('ids', qid);
  url.searchParams.set('props', 'sitelinks');
  url.searchParams.set('sitefilter', dbname);
  url.searchParams.set('format', 'json');

  const response = await fetch(url, {
    headers: { 'User-Agent': WIKIMEDIA_USER_AGENT },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Wikidata API HTTP ${response.status}`);
  }

  const data = (await response.json()) as WikibaseEntityResponse;
  const entity = data.entities?.[qid];
  if (!entity || entity.missing) return false;

  return Boolean(entity.sitelinks?.[dbname]?.title);
}

export async function runConfirmationSweep(): Promise<{
  checked: number;
  confirmed: number;
  reopened: number;
}> {
  const now = Date.now();
  let checked = 0;
  let confirmed = 0;
  let reopened = 0;

  for (const item of gapStore.getAllStored()) {
    for (const lang of ACTIVE_LANGS) {
      if (item.state[lang] !== 'closed') continue;

      const closedIso = item.closedAt?.[lang];
      if (!closedIso) continue;

      const ageMs = now - Date.parse(closedIso);
      if (!Number.isFinite(ageMs) || ageMs < SEVEN_DAYS_MS) continue;

      checked++;
      try {
        const stillExists = await hasActiveSitelink(item.qid, lang);
        if (stillExists) {
          if (gapStore.transition(item.qid, lang, 'confirmed')) {
            confirmed++;
          }
        } else if (gapStore.transition(item.qid, lang, 'open', { force: true })) {
          reopened++;
        }
      } catch (err) {
        console.warn(`[confirmSweep] failed checking ${item.qid} (${lang}):`, (err as Error).message);
      }

      // Gentle pacing against Wikidata API
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  if (checked > 0) {
    console.log(
      `[confirmSweep] checked=${checked}, confirmed=${confirmed}, reopened=${reopened}`
    );
  }

  return { checked, confirmed, reopened };
}

class ConfirmSweepScheduler {
  private timer: NodeJS.Timeout | null = null;

  start(): void {
    if (this.timer) return;
    // Run shortly after boot, then hourly
    const initial = setTimeout(() => void runConfirmationSweep(), 15_000);
    initial.unref();

    this.timer = setInterval(() => {
      void runConfirmationSweep();
    }, SWEEP_INTERVAL_MS);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const confirmSweepScheduler = new ConfirmSweepScheduler();