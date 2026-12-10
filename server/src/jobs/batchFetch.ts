import type { GapItem, GapState, Lang } from '@gapmap/shared';
import { ACTIVE_LANGS, WIKI_TARGETS, WIKIMEDIA_USER_AGENT } from '../config/wikis.js';
import { gapStore } from '../store/gapStore.js';
import { normalizeNigerianRegion } from '../geo/nigeriaRegion.js';
const SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const MAX_CONCURRENCY = 1;
const REQUEST_TIMEOUT_MS = 25_000;

interface CategoryBucket {
  category: string;
  wikidataClass: string;
  minSitelinks: number;
  limit: number;
}

// Targeted queries finish in ~1-2s each and map directly to frontend CATEGORY_LABELS keys
const CATEGORY_BUCKETS: readonly CategoryBucket[] = [
  { category: 'settlement', wikidataClass: 'wd:Q486972', minSitelinks: 3, limit: 250 },
  { category: 'university', wikidataClass: 'wd:Q3918', minSitelinks: 2, limit: 250 },
  { category: 'hospital', wikidataClass: 'wd:Q16917', minSitelinks: 2, limit: 100 },
  { category: 'river', wikidataClass: 'wd:Q4022', minSitelinks: 2, limit: 220 },
  { category: 'museum', wikidataClass: 'wd:Q33506', minSitelinks: 2, limit: 180 },
  { category: 'national park', wikidataClass: 'wd:Q46169', minSitelinks: 2, limit: 180 },
  { category: 'airport', wikidataClass: 'wd:Q1248784', minSitelinks: 2, limit: 180 },
  { category: 'stadium', wikidataClass: 'wd:Q483110', minSitelinks: 2, limit: 180 },
  { category: 'landmark', wikidataClass: 'wd:Q570116', minSitelinks: 2, limit: 250 },
];

interface SparqlBinding {
  item?: { value: string };
  label?: { value: string };
  lat?: { value: string };
  lng?: { value: string };
  sitelinks?: { value: string };
  regionLabel?: { value: string };
  [key: string]: { value: string } | undefined;
}

/**
 * Normalizes Wikidata administrative names ("Lagos State", "Federal Capital Territory")
 * to match the exact shapeName values in client/public/data/nigeria-states.geojson.
 */
// function normalizeNigerianRegion(raw?: string): string | null {
//   if (!raw) {
//     console.log('region empty');
//     return null;
//   }
//   // const cleaned = raw.replace(/\s+State$/i, '').trim();
//   const cleaned = raw.trim();
//   // if (!cleaned) return null;

//   // if (/federal capital territory|abuja/i.test(cleaned)) {
//   //   return 'FCT';
//   // }
//   return cleaned;
// }

function buildSparqlQuery(bucket: CategoryBucket): string {
  const optionalArticles = ACTIVE_LANGS.map((lang) => {
    const domain = WIKI_TARGETS[lang].domain;
    return `OPTIONAL { ?article_${lang} schema:about ?item ; schema:isPartOf <https://${domain}/> . }`;
  }).join('\n      ');

  // Keep items that are missing in AT LEAST ONE target Nigerian language
  const missingInAtLeastOneLang = ACTIVE_LANGS.map((lang) => `!BOUND(?article_${lang})`).join(
    ' || ',
  );

  // const articleSelects = ACTIVE_LANGS.map(
  //   (lang) => `(SAMPLE(?article_${lang}) AS ?has_${lang})`,
  // ).join(' ');

  // return `
  //   SELECT ?item ?label ?lat ?lng ?sitelinks (SAMPLE(?adminName) AS ?regionLabel) ${articleSelects}
  //   WHERE {
  const articleSelects = ACTIVE_LANGS.map(
    (lang) => `(SAMPLE(?article_${lang}) AS ?url_${lang})`,
  ).join(' ');

  return `
  SELECT ?item ?label ?lat ?lng ?sitelinks
         (SAMPLE(?adminName) AS ?regionLabel)
         (SAMPLE(?enArticle) AS ?enUrl)
         ${articleSelects}
  WHERE {
      ?item wdt:P17 wd:Q1033 ;
            wdt:P31/wdt:P279* ${bucket.wikidataClass} ;
            rdfs:label ?label ;
            wikibase:sitelinks ?sitelinks ;
            p:P625/psv:P625 [
              wikibase:geoLatitude ?lat ;
              wikibase:geoLongitude ?lng
            ] .

      # Confirm an English Wikipedia article exists as a translation source
      ?enArticle schema:about ?item ;
                 schema:isPartOf <https://en.wikipedia.org/> .

      FILTER(LANG(?label) = "en")
      FILTER(?sitelinks >= ${bucket.minSitelinks})
      FILTER(?lat >= 4.0 && ?lat <= 14.0 && ?lng >= 2.5 && ?lng <= 15.0)

      OPTIONAL {
        ?item wdt:P131 ?admin .
        ?admin wdt:P31 wd:Q465842 ;
               rdfs:label ?adminName .
        FILTER(LANG(?adminName) = "en")
      }

      ${optionalArticles}
      FILTER(${missingInAtLeastOneLang})
    }
    GROUP BY ?item ?label ?lat ?lng ?sitelinks
    ORDER BY DESC(?sitelinks)
    LIMIT ${bucket.limit}
  `;
}

async function queryBucketWithRetry(bucket: CategoryBucket, attempts = 2): Promise<GapItem[]> {
  const sparql = buildSparqlQuery(bucket);
  const url = `${SPARQL_ENDPOINT}?query=${encodeURIComponent(sparql)}`;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/sparql-results+json',
          'User-Agent': WIKIMEDIA_USER_AGENT,
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const payload = (await response.json()) as {
        results?: { bindings?: SparqlBinding[] };
      };
      const bindings = payload.results?.bindings ?? [];

      const items: GapItem[] = [];
      for (const row of bindings) {
        const qid = row.item?.value.split('/').pop();
        const label = row.label?.value;
        const lat = Number(row.lat?.value);
        const lng = Number(row.lng?.value);
        const sitelinks = Number(row.sitelinks?.value ?? 0);

        if (!qid || !label || !Number.isFinite(lat) || !Number.isFinite(lng)) {
          continue;
        }

        const urls: Partial<Record<Lang, string>> = {};
        const state = Object.fromEntries(
          ACTIVE_LANGS.map((lang): [Lang, GapState] => {
            const articleUrl = row[`url_${lang}`]?.value;
            if (articleUrl) {
              urls[lang] = articleUrl;
            }
            return [lang, articleUrl ? 'closed' : 'open'];
          }),
        ) as Record<Lang, GapState>;

        items.push({
          qid,
          label,
          category: bucket.category,
          lat,
          lng,
          region: normalizeNigerianRegion(row.regionLabel?.value, lat, lng),
          sitelinks,
          enUrl: row.enUrl?.value,
          urls,
          state,
        });
      }

      return items;
    } catch (err) {
      if (attempt === attempts) {
        console.warn(`[batchFetch] bucket "${bucket.category}" failed:`, (err as Error).message);
        return [];
      }
      // Brief backoff before retry
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }

  return [];
}

/**
 * Bounded concurrency worker pool: runs at most `concurrency` async tasks at once.
 */
async function runWithConcurrency<T, R>(
  tasks: readonly T[],
  concurrency: number,
  worker: (task: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(tasks.length);
  let nextIndex = 0;

  async function consume() {
    while (nextIndex < tasks.length) {
      const currentIndex = nextIndex++;
      results[currentIndex] = await worker(tasks[currentIndex]);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => consume());
  await Promise.all(workers);
  return results;
}

let isBatchRunning = false;

export async function runBatchDiscovery(): Promise<{
  skipped?: boolean;
  fetched: number;
  added: number;
  updated: number;
}> {
  if (isBatchRunning) {
    return { skipped: true, fetched: 0, added: 0, updated: 0 };
  }

  isBatchRunning = true;
  const startedAt = Date.now();

  try {
    console.log(
      `[batchFetch] querying Wikidata across ${CATEGORY_BUCKETS.length} buckets (concurrency=${MAX_CONCURRENCY})...`,
    );

    const bucketResults = await runWithConcurrency(CATEGORY_BUCKETS, MAX_CONCURRENCY, (bucket) =>
      queryBucketWithRetry(bucket),
    );

    // Deduplicate across overlapping buckets (keep highest-priority category)
    const deduped = new Map<string, GapItem>();
    for (const items of bucketResults) {
      for (const item of items) {
        if (!deduped.has(item.qid)) {
          deduped.set(item.qid, item);
        }
      }
    }

    const uniqueItems = Array.from(deduped.values());
    const { added, updated } = gapStore.upsertBatch(uniqueItems);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);

    console.log(
      `[batchFetch] completed in ${elapsedSec}s: ${uniqueItems.length} unique entities (${added} added, ${updated} updated)`,
    );

    return { fetched: uniqueItems.length, added, updated };
  } finally {
    isBatchRunning = false;
  }
}
