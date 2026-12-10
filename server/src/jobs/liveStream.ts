// import type { Lang } from '@gapmap/shared';
// import { DBNAME_TO_LANG, WIKIMEDIA_USER_AGENT, WIKI_TARGETS } from '../config/wikis.js';
// import { gapStore } from '../store/gapStore.js';

// const EVENT_STREAMS_URL = 'https://stream.wikimedia.org/v2/stream/recentchange';
// const RETRY_DELAYS_MS = [30_000, 120_000, 300_000, 900_000] as const; // 30s, 2m, 5m, 15m

// interface SanitizedNewPageEvent {
//   wiki: string;
//   lang: Lang;
//   title: string;
// }
// interface WikibaseLookupResponse {
//   entities?: Record<
//     string,
//     {
//       id?: string;
//       missing?: string;
//     }
//   >;
// }
// // interface MediaWikiPagePropsResponse {
// //   query?: {
// //     pages?: Record<
// //       string,
// //       {
// //         missing?: boolean;
// //         pageprops?: {
// //           wikibase_item?: string;
// //         };
// //       }
// //     >;
// //   };
// // }

// /**
//  * Queries a language edition's MediaWiki API (or test.wikipedia.org when testing)
//  * to check if `title` currently resolves to a page linked to a Wikidata QID.
//  */
// export async function lookupPageQid(
//   lang: Lang,
//   title: string,
//   wikiDbname?: string,
// ): Promise<string | null> {
//   const isTest = wikiDbname === 'testwiki';
//   const wikidataApi = isTest
//     ? 'https://test.wikidata.org/w/api.php'
//     : 'https://www.wikidata.org/w/api.php';
//   const siteDbname = isTest ? 'testwiki' : WIKI_TARGETS[lang].dbname;

//   const url = new URL(wikidataApi);
//   url.searchParams.set('action', 'wbgetentities');
//   url.searchParams.set('sites', siteDbname);
//   url.searchParams.set('titles', title);
//   url.searchParams.set('props', 'info');
//   url.searchParams.set('format', 'json');

//   const response = await fetch(url, {
//     headers: { 'User-Agent': WIKIMEDIA_USER_AGENT },
//     signal: AbortSignal.timeout(10_000),
//   });

//   if (!response.ok) {
//     throw new Error(`Wikidata API HTTP ${response.status}`);
//   }

//   const data = (await response.json()) as WikibaseLookupResponse;
//   const entities = Object.values(data.entities ?? {});
//   const match = entities.find((entity) => entity.id && entity.missing === undefined);

//   return match?.id ?? null;
// }

// class LiveStreamWorker {
//   private abortController: AbortController | null = null;
//   private reconnectTimer: NodeJS.Timeout | null = null;
//   private readonly pendingRetries = new Map<string, NodeJS.Timeout>();
//   private lastEventId: string | null = null;
//   private running = false;
//   private connected = false;

//   get isConnected(): boolean {
//     return this.connected;
//   }

//   get pendingRetryCount(): number {
//     return this.pendingRetries.size;
//   }

//   start(): void {
//     if (this.running) return;
//     this.running = true;
//     void this.connectLoop();
//   }

//   stop(): void {
//     this.running = false;
//     this.connected = false;

//     if (this.reconnectTimer) {
//       clearTimeout(this.reconnectTimer);
//       this.reconnectTimer = null;
//     }

//     this.abortController?.abort();
//     this.abortController = null;

//     for (const timer of this.pendingRetries.values()) {
//       clearTimeout(timer);
//     }
//     this.pendingRetries.clear();
//   }

//   private async connectLoop(): Promise<void> {
//     let backoffMs = 2_000;

//     while (this.running) {
//       this.abortController = new AbortController();

//       try {
//         const headers: Record<string, string> = {
//           Accept: 'text/event-stream',
//           'User-Agent': WIKIMEDIA_USER_AGENT,
//         };
//         if (this.lastEventId) {
//           headers['Last-Event-ID'] = this.lastEventId;
//         }

//         const response = await fetch(EVENT_STREAMS_URL, {
//           headers,
//           signal: this.abortController.signal,
//         });

//         if (!response.ok || !response.body) {
//           throw new Error(`EventStreams HTTP ${response.status}`);
//         }

//         this.connected = true;
//         backoffMs = 2_000;
//         console.log('[liveStream] connected to Wikimedia EventStreams');

//         await this.consumeSseStream(response.body);
//       } catch (err) {
//         if (!this.running || (err as Error).name === 'AbortError') {
//           break;
//         }
//         console.warn('[liveStream] stream disconnected:', (err as Error).message);
//       } finally {
//         this.connected = false;
//       }

//       if (!this.running) break;

//       await new Promise<void>((resolve) => {
//         this.reconnectTimer = setTimeout(() => {
//           this.reconnectTimer = null;
//           resolve();
//         }, backoffMs);
//       });
//       backoffMs = Math.min(30_000, backoffMs * 2);
//     }
//   }

//   private async consumeSseStream(body: ReadableStream<Uint8Array>): Promise<void> {
//     const reader = body.getReader();
//     const decoder = new TextDecoder('utf-8');
//     let buffer = '';
//     let currentEventId: string | null = null;

//     try {
//       while (this.running) {
//         const { value, done } = await reader.read();
//         if (done) break;

//         buffer += decoder.decode(value, { stream: true });
//         let newlineIndex: number;

//         while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
//           const line = buffer.slice(0, newlineIndex).replace(/\r$/, '');
//           buffer = buffer.slice(newlineIndex + 1);

//           if (line.startsWith('id: ')) {
//             currentEventId = line.slice(4).trim();
//           } else if (line.startsWith('data: ')) {
//             if (currentEventId) {
//               this.lastEventId = currentEventId;
//             }
//             this.handleRawJsonLine(line.slice(6));
//           } else if (line === '') {
//             currentEventId = null;
//           }
//         }
//       }
//     } finally {
//       reader.releaseLock();
//     }
//   }

//   /**
//    * Parses the event and immediately strips all editor PII (username, comment, user ID),
//    * keeping only target wiki, language, and main-namespace page title.
//    */
//   private handleRawJsonLine(rawJson: string): void {
//     let parsed: Record<string, unknown>;
//     try {
//       parsed = JSON.parse(rawJson) as Record<string, unknown>;
//     } catch {
//       return;
//     }

//     const wiki = typeof parsed.wiki === 'string' ? parsed.wiki : '';
//     const lang = DBNAME_TO_LANG.get(wiki);
//     if (!lang) return;

//     if (parsed.type !== 'new' || parsed.namespace !== 0) return;
//     if (typeof parsed.title !== 'string' || !parsed.title) return;

//     const event: SanitizedNewPageEvent = {
//       wiki,
//       lang,
//       title: parsed.title,
//     };

//     void this.resolveAndTransition(event, 0);
//   }

//   private async resolveAndTransition(event: SanitizedNewPageEvent, attempt: number): Promise<void> {
//     const key = `${event.wiki}:${event.title}`;

//     try {
//       const qid = await lookupPageQid(event.lang, event.title, event.wiki);

//       if (qid) {
//         this.pendingRetries.delete(key);
//         if (!gapStore.has(qid)) {
//           console.log(`[liveStream] resolved ${key} -> ${qid}, but ${qid} is not in gapStore`);
//           return;
//         }

//         const domain =
//           event.wiki === 'testwiki' ? 'test.wikipedia.org' : WIKI_TARGETS[event.lang].domain;
//         const slug = encodeURIComponent(event.title.replace(/ /g, '_'));
//         const articleUrl = `https://${domain}/wiki/${slug}`;

//         const change = gapStore.transition(qid, event.lang, 'closed', {
//           url: articleUrl,
//         });

//         if (change) {
//           console.log(`[liveStream] gap closed: ${qid} (${event.lang}) -> "${event.title}"`);
//         } else {
//           console.log(`[liveStream] ${qid} (${event.lang}) already closed/existing; skipped`);
//         }
//         return;
//       }
//     } catch (err) {
//       console.warn(`[liveStream] QID lookup failed for ${key}:`, (err as Error).message);
//     }

//     // Not linked to a Wikidata QID yet—schedule next backoff retry if attempts remain
//     if (!this.running || attempt >= RETRY_DELAYS_MS.length) {
//       this.pendingRetries.delete(key);
//       return;
//     }

//     const existingTimer = this.pendingRetries.get(key);
//     if (existingTimer) clearTimeout(existingTimer);

//     const delayMs = RETRY_DELAYS_MS[attempt];
//     console.log(
//       `[liveStream] no QID yet for ${key}; retrying in ${delayMs / 1000}s (attempt ${attempt + 1}/${RETRY_DELAYS_MS.length})`,
//     );

//     const timer = setTimeout(() => {
//       this.pendingRetries.delete(key);
//       void this.resolveAndTransition(event, attempt + 1);
//     }, delayMs);

//     this.pendingRetries.set(key, timer);
//   }
// }

// export const liveStreamWorker = new LiveStreamWorker();
import type { Lang } from '@gapmap/shared';
import { DBNAME_TO_LANG, WIKIMEDIA_USER_AGENT, WIKI_TARGETS } from '../config/wikis.js';
import { gapStore } from '../store/gapStore.js';

const EVENT_STREAMS_URL = 'https://stream.wikimedia.org/v2/stream/recentchange';
const RETRY_DELAYS_MS = [30_000, 120_000, 300_000, 900_000] as const; // 30s, 2m, 5m, 15m

interface RecentChangePayload {
  type?: string;
  wiki?: string;
  title?: string;
  namespace?: number;
  bot?: boolean;
}

interface SanitizedNewPageEvent {
  wiki: string;
  lang: Lang;
  title: string;
}

interface WikibaseLookupResponse {
  entities?: Record<
    string,
    {
      id?: string;
      missing?: string;
    }
  >;
}

export async function lookupPageQid(
  lang: Lang,
  title: string,
  wikiDbname?: string,
): Promise<string | null> {
  const isTest = wikiDbname === 'testwiki';
  const wikidataApi = isTest
    ? 'https://test.wikidata.org/w/api.php'
    : 'https://www.wikidata.org/w/api.php';
  const siteDbname = isTest ? 'testwiki' : WIKI_TARGETS[lang].dbname;

  const url = new URL(wikidataApi);
  url.searchParams.set('action', 'wbgetentities');
  url.searchParams.set('sites', siteDbname);
  url.searchParams.set('titles', title);
  url.searchParams.set('props', 'info');
  url.searchParams.set('format', 'json');

  const response = await fetch(url, {
    headers: { 'User-Agent': WIKIMEDIA_USER_AGENT },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Wikidata API HTTP ${response.status}`);
  }

  const data = (await response.json()) as WikibaseLookupResponse;
  const entities = Object.values(data.entities ?? {});
  const match = entities.find((entity) => entity.id && entity.missing === undefined);

  return match?.id ?? null;
}

class LiveStreamWorker {
  private running = false;
  private abortController: AbortController | null = null;
  private readonly pendingRetries = new Map<string, NodeJS.Timeout>();

  start(): void {
    if (this.running) return;
    this.running = true;
    void this.connectLoop();
  }

  stop(): void {
    this.running = false;
    this.abortController?.abort();
    this.abortController = null;

    for (const timer of this.pendingRetries.values()) {
      clearTimeout(timer);
    }
    this.pendingRetries.clear();
  }

  private async connectLoop(): Promise<void> {
    let backoffMs = 1_000;

    while (this.running) {
      this.abortController = new AbortController();

      try {
        const response = await fetch(EVENT_STREAMS_URL, {
          headers: {
            Accept: 'text/event-stream',
            'User-Agent': WIKIMEDIA_USER_AGENT,
          },
          signal: this.abortController.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`EventStreams HTTP ${response.status}`);
        }

        backoffMs = 1_000;
        const trackedWikis = Array.from(DBNAME_TO_LANG.keys()).join(', ');
        console.log(`[liveStream] connected (tracking: ${trackedWikis})`);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (this.running) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            this.handleSseFrame(frame);
          }
        }
      } catch (err) {
        if (!this.running) return;
        console.warn(
          `[liveStream] disconnected (${(err as Error).message}); reconnecting in ${backoffMs / 1000}s`,
        );
        await new Promise((r) => setTimeout(r, backoffMs));
        backoffMs = Math.min(backoffMs * 2, 30_000);
      }
    }
  }

  private handleSseFrame(frame: string): void {
    const dataLines = frame
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim());

    if (dataLines.length === 0) return;

    let payload: RecentChangePayload;
    try {
      payload = JSON.parse(dataLines.join('\n')) as RecentChangePayload;
    } catch {
      return;
    }

    const wiki = payload.wiki ?? '';
    if (wiki === 'testwiki') {
      console.log(
        `[liveStream] [testwiki] type=${payload.type} ns=${payload.namespace} bot=${payload.bot} title="${payload.title}"`,
      );
    }

    const lang = DBNAME_TO_LANG.get(wiki);
    if (!lang) return;
    if (payload.type !== 'new' || payload.namespace !== 0 || payload.bot) return;
    if (!payload.title) return;

    void this.resolveAndTransition({ wiki, lang, title: payload.title }, 0);
  }

  private async resolveAndTransition(event: SanitizedNewPageEvent, attempt: number): Promise<void> {
    const key = `${event.wiki}:${event.title}`;

    try {
      const qid = await lookupPageQid(event.lang, event.title, event.wiki);
      console.log(`[liveStream] lookup ${key} -> ${qid ?? 'null'}`);

      if (qid) {
        this.pendingRetries.delete(key);

        if (!gapStore.has(qid)) {
          console.log(
            `[liveStream] ${qid} is NOT in gapStore (seed it via POST /api/demo/seed-qid first)`,
          );
          return;
        }

        const domain =
          event.wiki === 'testwiki' ? 'test.wikipedia.org' : WIKI_TARGETS[event.lang].domain;
        const slug = encodeURIComponent(event.title.replace(/ /g, '_'));
        const articleUrl = `https://${domain}/wiki/${slug}`;

        const change = gapStore.transition(qid, event.lang, 'closed', {
          url: articleUrl,
        });

        if (change) {
          console.log(`[liveStream] gap closed: ${qid} (${event.lang}) -> "${event.title}"`);
        } else {
          console.log(`[liveStream] ${qid} (${event.lang}) already closed; skipped`);
        }
        return;
      }
    } catch (err) {
      console.warn(`[liveStream] QID lookup failed for ${key}:`, (err as Error).message);
    }

    if (!this.running || attempt >= RETRY_DELAYS_MS.length) {
      this.pendingRetries.delete(key);
      return;
    }

    const existingTimer = this.pendingRetries.get(key);
    if (existingTimer) clearTimeout(existingTimer);

    const delayMs = RETRY_DELAYS_MS[attempt];
    console.log(
      `[liveStream] no QID yet for ${key}; retrying in ${delayMs / 1000}s (attempt ${attempt + 1}/${RETRY_DELAYS_MS.length})`,
    );

    const timer = setTimeout(() => {
      this.pendingRetries.delete(key);
      void this.resolveAndTransition(event, attempt + 1);
    }, delayMs);

    this.pendingRetries.set(key, timer);
  }
}

export const liveStreamWorker = new LiveStreamWorker();
