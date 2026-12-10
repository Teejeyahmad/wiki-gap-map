import { EventEmitter } from 'node:events';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GapItem, GapState, Lang } from '@gapmap/shared';

export interface GapChangeEvent {
  type: 'change';
  qid: string;
  lang: Lang;
  state: GapState;
  at: string;
}

export interface StoredGapItem extends GapItem {
  closedAt?: Partial<Record<Lang, string>>;
  updatedAt: string;
}

interface PersistedFile {
  version: 1;
  savedAt: string;
  items: StoredGapItem[];
}

const ALLOWED_TRANSITIONS: Record<GapState, readonly GapState[]> = {
  open: ['closed', 'removed'],
  closed: ['confirmed', 'removed'],
  confirmed: ['removed'],
  removed: [],
  existing: ['removed'],
};

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_STORE_PATH = resolve(__dirname, '../../data/gaps.json');

export class GapStore extends EventEmitter {
  private readonly items = new Map<string, StoredGapItem>();
  private readonly filePath: string;
  private saveTimer: NodeJS.Timeout | null = null;
  private isWriting = false;
  private pendingWrite = false;

  constructor(filePath = DEFAULT_STORE_PATH) {
    super();
    this.filePath = filePath;
  }

  /**
   * Loads existing snapshot from disk on boot so closedAt timestamps
   * and closed gaps survive server restarts.
   */
  async load(): Promise<number> {
    try {
      const raw = await readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as PersistedFile;
      if (!Array.isArray(parsed.items)) return 0;

      this.items.clear();
      for (const item of parsed.items) {
        this.items.set(item.qid, item);
      }
      return this.items.size;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        return 0;
      }
      throw err;
    }
  }

  has(qid: string): boolean {
    return this.items.has(qid);
  }

  get(qid: string): StoredGapItem | undefined {
    return this.items.get(qid);
  }

  get size(): number {
    return this.items.size;
  }

  /**
   * Returns clean GapItem[] stripped of server-only timestamps for GET /api/items.
   */
  getSnapshot(): GapItem[] {
    return Array.from(this.items.values()).map(
      ({ closedAt: _c, updatedAt: _u, ...publicItem }) => ({
        ...publicItem,
        state: { ...publicItem.state },
      }),
    );
  }

  /**
   * Returns internal records (including closedAt) for the 7-day confirmation sweeper.
   */
  getAllStored(): StoredGapItem[] {
    return Array.from(this.items.values());
  }

  /**
   * Merges items from Job 1 (batch SPARQL discovery).
   * Preserves local 'closed' / 'confirmed' progress if an item already exists
   * and Wikidata sitelinks haven't propagated yet.
   */
  upsertBatch(incoming: readonly GapItem[]): { added: number; updated: number } {
    const now = new Date().toISOString();
    let added = 0;
    let updated = 0;

    for (const next of incoming) {
      const prev = this.items.get(next.qid);
      if (!prev) {
        this.items.set(next.qid, {
          ...next,
          state: { ...next.state },
          updatedAt: now,
        });
        added++;
        continue;
      }

      const mergedState = { ...prev.state };
      for (const lang of Object.keys(next.state) as Lang[]) {
        const current = prev.state[lang];
        const discovered = next.state[lang];

        // Never regress a live-matched closed/confirmed gap back to 'open'
        if ((current === 'closed' || current === 'confirmed') && discovered === 'open') {
          continue;
        }
        mergedState[lang] = discovered;
      }

      this.items.set(next.qid, {
        ...prev,
        label: next.label,
        category: next.category,
        lat: next.lat,
        lng: next.lng,
        region: next.region ?? prev.region,
        sitelinks: next.sitelinks,
        state: mergedState,
        updatedAt: now,
      });
      updated++;
    }

    if (added > 0 || updated > 0) {
      this.scheduleSave();
    }
    return { added, updated };
  }

  /**
   * Single entry point for all state changes (live stream, 7-day sweep, or replay demo).
   * Emits a 'change' event only when a valid transition actually occurs.
   */

  transition(
    qid: string,
    lang: Lang,
    nextState: GapState,
    options: { force?: boolean; at?: string } = {},
  ): GapChangeEvent | null {
    const existing = this.items.get(qid);
    if (!existing) return null;

    const currentState = existing.state[lang];
    if (currentState === nextState) return null;

    if (!options.force && !ALLOWED_TRANSITIONS[currentState].includes(nextState)) {
      return null;
    }

    const at = options.at ?? new Date().toISOString();
    const nextClosedAt = { ...(existing.closedAt ?? {}) };

    if (nextState === 'closed') {
      nextClosedAt[lang] = at;
    } else if (nextState === 'open') {
      delete nextClosedAt[lang];
    }

    const updated: StoredGapItem = {
      ...existing,
      state: {
        ...existing.state,
        [lang]: nextState,
      },
      closedAt: nextClosedAt,
      updatedAt: at,
    };

    this.items.set(qid, updated);
    this.scheduleSave();

    const event: GapChangeEvent = {
      type: 'change',
      qid,
      lang,
      state: nextState,
      at,
    };

    this.emit('change', event);
    return event;
  }

  /**
   * Debounces disk writes by 250ms so bursts from batch upserts or replay mode
   * coalesce into a single atomic filesystem write.
   */
  private scheduleSave(): void {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.flushToDisk();
    }, 250);
  }

  async flushToDisk(): Promise<void> {
    if (this.isWriting) {
      this.pendingWrite = true;
      return;
    }

    this.isWriting = true;
    try {
      await mkdir(dirname(this.filePath), { recursive: true });
      const payload: PersistedFile = {
        version: 1,
        savedAt: new Date().toISOString(),
        items: Array.from(this.items.values()),
      };
      const tmpPath = `${this.filePath}.tmp`;
      await writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
      await rename(tmpPath, this.filePath);
    } finally {
      this.isWriting = false;
      if (this.pendingWrite) {
        this.pendingWrite = false;
        void this.flushToDisk();
      }
    }
  }
}

export const gapStore = new GapStore();
