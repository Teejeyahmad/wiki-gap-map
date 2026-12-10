import { LANGS, type Lang } from '@gapmap/shared';

export interface WikiTarget {
  lang: Lang;
  dbname: string;
  domain: string;
  apiUrl: string;
}

export const WIKI_TARGETS: Record<Lang, WikiTarget> = {
  ha: {
    lang: 'ha',
    dbname: 'hawiki',
    domain: 'ha.wikipedia.org',
    apiUrl: 'https://ha.wikipedia.org/w/api.php',
  },
  yo: {
    lang: 'yo',
    dbname: 'yowiki',
    domain: 'yo.wikipedia.org',
    apiUrl: 'https://yo.wikipedia.org/w/api.php',
  },
  ig: {
    lang: 'ig',
    dbname: 'igwiki',
    domain: 'ig.wikipedia.org',
    apiUrl: 'https://ig.wikipedia.org/w/api.php',
  },
  pcm: {
    lang: 'pcm',
    dbname: 'pcmwiki',
    domain: 'pcm.wikipedia.org',
    apiUrl: 'https://pcm.wikipedia.org/w/api.php',
  },
};

/**
 * Optional env override (e.g. WIKI_LANGS=ha for a Hausa-only hackathon run).
 * Defaults to all languages defined in @gapmap/shared.
 */
export const ACTIVE_LANGS: readonly Lang[] = (() => {
  const raw = process.env.WIKI_LANGS;
  if (!raw) return LANGS;

  const parsed = raw
    .split(',')
    .map((s) => s.trim() as Lang)
    .filter((s): s is Lang => LANGS.includes(s));

  return parsed.length > 0 ? parsed : LANGS;
})();

/**
 * Fast O(1) lookup from Wikimedia EventStreams `wiki` field (e.g. "hawiki")
 * back to our app's Lang code ("ha").
 * Also routes "testwiki" -> "ha" when ENABLE_TEST_WIKI=true for live demos.
 */
export const DBNAME_TO_LANG: ReadonlyMap<string, Lang> = (() => {
  const map = new Map<string, Lang>();
  for (const lang of ACTIVE_LANGS) {
    map.set(WIKI_TARGETS[lang].dbname, lang);
  }
  if (process.env.ENABLE_TEST_WIKI === 'true') {
    map.set('testwiki', 'ha');
  }
  return map;
})();

// Wikimedia strictly throttles or blocks generic User-Agent headers
export const WIKIMEDIA_USER_AGENT =
  'WikiGapMap/0.1 (https://github.com/wiki-gap-map; contact@wikigapmap.org) Node.js';