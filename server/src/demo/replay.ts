import { LANGS, type GapItem, type GapState, type Lang } from '@gapmap/shared';
import { gapStore } from '../store/gapStore.js';

export interface ReplayOptions {
  lang?: Lang;
  intervalMs?: number;
  limit?: number;
}

class ReplayController {
  private timer: NodeJS.Timeout | null = null;
  private replayedQids: Array<{ qid: string; lang: Lang }> = [];

  get isRunning(): boolean {
    return this.timer !== null;
  }

  start(options: ReplayOptions = {}): {
    started: boolean;
    queued: number;
    lang: Lang;
    intervalMs: number;
  } {
    this.stop();

    const lang: Lang = options.lang ?? 'ha';
    const intervalMs = Math.max(250, options.intervalMs ?? 1500);
    const limit = Math.max(1, Math.min(50, options.limit ?? 8));

    const candidates = gapStore
      .getSnapshot()
      .filter((item) => item.state[lang] === 'open')
      .slice(0, limit)
      .map((item) => item.qid);

    if (candidates.length === 0) {
      return { started: false, queued: 0, lang, intervalMs };
    }

    let cursor = 0;

    const step = () => {
      if (cursor >= candidates.length) {
        this.timer = null;
        return;
      }

      const qid = candidates[cursor++];
      const event = gapStore.transition(qid, lang, 'closed');
      if (event) {
        this.replayedQids.push({ qid, lang });
      }

      if (cursor < candidates.length) {
        this.timer = setTimeout(step, intervalMs);
      } else {
        this.timer = null;
      }
    };

    // Fire the first transition quickly so the presenter sees immediate feedback
    this.timer = setTimeout(step, 300);

    return {
      started: true,
      queued: candidates.length,
      lang,
      intervalMs,
    };
  }

  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  reset(): number {
    this.stop();
    let restored = 0;
    for (const { qid, lang } of this.replayedQids) {
      const event = gapStore.transition(qid, lang, 'open', { force: true });
      if (event) restored++;
    }
    this.replayedQids = [];
    return restored;
  }
}

export const replayController = new ReplayController();

/**
 * Seeds a small starter dataset ONLY when gaps.json is empty so you can test
 * the server + WebSocket map flow before running Step 3's Wikidata batch job.
 */
export function seedStarterItemsIfEmpty(): number {
  if (gapStore.size > 0) return 0;

  const starter: ReadonlyArray<readonly [string, string, number, number, string, string, number]> =
    [
      ['Q733997', 'Aso Rock', 9.0833, 7.5361, 'FCT', 'landmark', 34],
      ['Q3510738', 'National Arts Theatre', 6.4767, 3.3692, 'Lagos', 'landmark', 19],
      ['Q5559560', 'Gidan Makama Museum', 11.9958, 8.5167, 'Kano', 'museum', 12],
      ['Q5139772', 'Cocoa House', 7.3878, 3.8792, 'Oyo', 'landmark', 16],
      ['Q6348963', 'Kajuru Castle', 10.3175, 7.6744, 'Kaduna', 'landmark', 9],
      ['Q1458504', 'University of Port Harcourt', 4.9069, 6.9175, 'Rivers', 'university', 25],
      ['Q18391802', 'Ngwo Pine Forest', 6.425, 7.4286, 'Enugu', 'national park', 7],
      ['Q7079886', 'Ogbunike Caves', 6.1853, 6.8764, 'Anambra', 'landmark', 15],
      ['Q1421495', 'Kainji Dam', 9.8617, 4.6131, 'Niger', 'landmark', 27],
      ['Q640819', 'Yankari National Park', 9.75, 10.5, 'Bauchi', 'national park', 33],
      ['Q743898', 'Osun-Osogbo Sacred Grove', 7.7564, 4.5522, 'Osun', 'landmark', 52],
      ['Q5575436', 'Gobarau Minaret', 12.9908, 7.6017, 'Katsina', 'landmark', 14],
    ];

  const items: GapItem[] = starter.map(
    ([qid, label, lat, lng, region, category, sitelinks], idx) => ({
      qid,
      label,
      lat,
      lng,
      region,
      category,
      sitelinks,
      state: Object.fromEntries(
        LANGS.map((lang, langIdx): [Lang, GapState] => [
          lang,
          (idx + langIdx) % 5 === 0 ? 'closed' : 'open',
        ]),
      ) as Record<Lang, GapState>,
    }),
  );

  return gapStore.upsertBatch(items).added;
}
