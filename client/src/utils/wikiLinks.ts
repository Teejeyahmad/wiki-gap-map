import type { GapItem, Lang } from '@gapmap/shared';

const WIKI_DOMAINS: Record<Lang, string> = {
  ha: 'ha.wikipedia.org',
  yo: 'yo.wikipedia.org',
  ig: 'ig.wikipedia.org',
  pcm: 'pcm.wikipedia.org',
};

function extractTitleFromWikiUrl(url?: string): string | null {
  if (typeof url !== 'string' || !url) return null;
  const match = url.match(/\/wiki\/(.+)$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1] || '');
  } catch {
    return match[1] || null;
  }
}

/** Exact English reference article URL (falls back to Wikidata QID redirect). */
export function getEnglishArticleUrl(item: GapItem): string {
  if (typeof item.enUrl === 'string' && item.enUrl) {
    return item.enUrl;
  }
  return `https://www.wikidata.org/wiki/Special:GoToLinkedPage/enwiki/${encodeURIComponent(item.qid ?? '')}`;
}

/** Exact localized article URL when present, or search fallback when open. */
export function getTargetArticleUrl(item: GapItem, lang: Lang): string {
  const localizedUrl = item.urls?.[lang];
  if (typeof localizedUrl === 'string' && localizedUrl) {
    return localizedUrl;
  }
  const state = item.state?.[lang] ?? 'open';
  if (state !== 'open' && item.qid) {
    return `https://www.wikidata.org/wiki/Special:GoToLinkedPage/${lang}wiki/${encodeURIComponent(item.qid)}`;
  }
  return `https://${WIKI_DOMAINS[lang]}/w/index.php?search=${encodeURIComponent(item.label ?? '')}`;
}

/**
 * Edit / Translate URL:
 * - Existing/closed article: opens ?action=edit on its exact localized page title.
 * - Open gap: opens Content Translation preloaded with the exact English article title.
 */
export function getEditButtonUrl(item: GapItem, lang: Lang): string {
  const existingUrl = item.urls?.[lang];
  if (typeof existingUrl === 'string' && existingUrl) {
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

  const safeLabel =
    typeof item.label === 'string' && item.label ? item.label : (item.qid ?? 'Article');
  const slug = encodeURIComponent(safeLabel.replace(/ /g, '_'));
  return `https://${WIKI_DOMAINS[lang]}/w/index.php?title=${slug}&action=edit`;
}

function describeCategoryNoun(category: string, lang: Lang): string {
  const c = (category ?? '').trim().toLowerCase();

  if (c.includes('hospital') || c.includes('clinic') || c.includes('health')) {
    return {
      ha: 'asibiti ne',
      yo: 'ilé-ìwòsàn kan',
      ig: 'ụlọ ọgwụ',
      pcm: 'hospital',
    }[lang];
  }

  if (c.includes('university') || c.includes('college') || c.includes('polytechnic')) {
    return {
      ha: 'babbar makarantar gaba da sakandare ce',
      yo: 'ilé-ẹ̀kọ́ gíga kan',
      ig: 'ụlọ akwụkwọ dị elu',
      pcm: 'higher institution',
    }[lang];
  }

  if (c.includes('school')) {
    return {
      ha: 'makaranta ce',
      yo: 'ilé-ìwé kan',
      ig: 'ụlọ akwụkwọ',
      pcm: 'school',
    }[lang];
  }

  if (c.includes('river') || c.includes('stream') || c.includes('lake') || c.includes('lagoon')) {
    return {
      ha: 'kogi ne',
      yo: 'odò kan',
      ig: 'osimiri',
      pcm: 'river',
    }[lang];
  }

  if (c.includes('airport') || c.includes('airstrip')) {
    return {
      ha: 'filin jirgin sama ne',
      yo: 'pápákọ̀ òfurufú kan',
      ig: 'ọdụ ụgbọ elu',
      pcm: 'airport',
    }[lang];
  }

  if (c.includes('stadium') || c.includes('sports')) {
    return {
      ha: 'filin wasa ne',
      yo: 'pápá ìṣeré kan',
      ig: 'ámá egwuregwu',
      pcm: 'stadium',
    }[lang];
  }

  if (c.includes('market')) {
    return {
      ha: 'kasuwa ce',
      yo: 'ọjà kan',
      ig: 'ahịa',
      pcm: 'market',
    }[lang];
  }

  return {
    ha: 'wuri ne',
    yo: 'ibùdó kan',
    ig: 'ebe',
    pcm: 'place',
  }[lang];
}

function formatRegionClause(region: string | undefined, lang: Lang): string {
  const clean = region?.trim();
  if (!clean) {
    return {
      ha: 'a ƙasar [[Najeriya]]',
      yo: 'ní orílẹ̀-èdè [[Nàìjíríà]]',
      ig: 'na [[Naịjirịa]]',
      pcm: 'for [[Nigeria]]',
    }[lang];
  }

  const isFct = /^fct$/i.test(clean) || /federal capital/i.test(clean);
  if (isFct) {
    return {
      ha: 'a [[Babban Birnin Tarayya, Abuja|Abuja]], [[Najeriya]]',
      yo: 'ní [[Abuja]], [[Nàìjíríà]]',
      ig: 'na [[Abuja]], [[Naịjirịa]]',
      pcm: 'for [[Abuja]], [[Nigeria]]',
    }[lang];
  }

  return {
    ha: `a [[Jihar ${clean}]], [[Najeriya]]`,
    yo: `ní [[Ìpínlẹ̀ ${clean}]], [[Nàìjíríà]]`,
    ig: `na [[Steeti ${clean}]], [[Naịjirịa]]`,
    pcm: `for [[${clean} State]], [[Nigeria]]`,
  }[lang];
}

/**
 * Generates an idiomatic Wikitext starter stub in Hausa, Yorùbá, Igbo, or Pidgin
 * prefilled with Wikidata QID citation, English reference link, and coordinates.
 */
export function buildStarterStub(item: GapItem, lang: Lang): string {
  const noun = describeCategoryNoun(item.category, lang);
  const location = formatRegionClause(item.region, lang);
  const enTitle = extractTitleFromWikiUrl(item.enUrl);

  const citation = item.enUrl
    ? `<ref>{{Cite Q|${item.qid}}} — [[:en:${enTitle ?? item.label}|English Wikipedia]]</ref>`
    : `<ref>{{Cite Q|${item.qid}}}</ref>`;

  const coordLine =
    Number.isFinite(item.lat) && Number.isFinite(item.lng)
      ? `\n\n{{Coord|${item.lat.toFixed(4)}|${item.lng.toFixed(4)}|display=title}}`
      : '';

  if (lang === 'ha') {
    return `'''${item.label}''' ${noun} da ke ${location}.${citation}\n\n== Manazarta ==\n{{Reflist}}${coordLine}\n\n{{Nigeria-stub}}`;
  }

  if (lang === 'yo') {
    return `'''${item.label}''' jẹ́ ${noun} tí ó wà ${location}.${citation}\n\n== Àwọn ìtọ́kasí ==\n{{Reflist}}${coordLine}\n\n{{Nigeria-stub}}`;
  }

  if (lang === 'ig') {
    return `'''${item.label}''' bụ ${noun} dị ${location}.${citation}\n\n== Nrụtụaka ==\n{{Reflist}}${coordLine}\n\n{{Nigeria-stub}}`;
  }

  return `'''${item.label}''' na ${noun} wey dey ${location}.${citation}\n\n== References ==\n{{Reflist}}${coordLine}\n\n{{Nigeria-stub}}`;
}

/** Copies the generated Wikitext starter stub to the user's clipboard. */
export async function copyStarterStub(item: GapItem, lang: Lang): Promise<boolean> {
  const stub = buildStarterStub(item, lang);

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(stub);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = stub;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }

  return false;
}
