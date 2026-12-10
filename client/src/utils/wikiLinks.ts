import type { GapItem, Lang } from '@gapmap/shared';

const WIKI_DOMAINS: Record<Lang, string> = {
  ha: 'ha.wikipedia.org',
  yo: 'yo.wikipedia.org',
  ig: 'ig.wikipedia.org',
  pcm: 'pcm.wikipedia.org',
};

function extractTitleFromWikiUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/\/wiki\/(.+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

/** Exact English reference article URL (falls back to Wikidata QID redirect). */
export function getEnglishArticleUrl(item: GapItem): string {
  return (
    item.enUrl ??
    `https://www.wikidata.org/wiki/Special:GoToLinkedPage/enwiki/${item.qid}`
  );
}

/** Exact localized article URL when present, or search fallback when open. */
export function getTargetArticleUrl(item: GapItem, lang: Lang): string {
  if (item.urls?.[lang]) {
    return item.urls[lang]!;
  }
  if (item.state[lang] !== 'open') {
    return `https://www.wikidata.org/wiki/Special:GoToLinkedPage/${lang}wiki/${item.qid}`;
  }
  return `https://${WIKI_DOMAINS[lang]}/w/index.php?search=${encodeURIComponent(item.label)}`;
}

/**
 * Edit / Translate URL:
 * - Existing/closed article: opens ?action=edit on its exact localized page title.
 * - Open gap: opens Content Translation preloaded with the exact English article title.
 */
export function getEditButtonUrl(item: GapItem, lang: Lang): string {
  const existingUrl = item.urls?.[lang];
  if (existingUrl) {
    return `${existingUrl}?action=edit`;
  }

  const exactEnTitle = extractTitleFromWikiUrl(item.enUrl);
  if (exactEnTitle) {
    const params = new URLSearchParams({
      page: exactEnTitle,
      from: 'en',
      to: lang,
    });
    return `https://${WIKI_DOMAINS[lang]}/wiki/Special:ContentTranslation?${params.toString()}`;
  }

  const slug = encodeURIComponent(item.label.replace(/ /g, '_'));
  return `https://${WIKI_DOMAINS[lang]}/w/index.php?title=${slug}&action=edit`;
}