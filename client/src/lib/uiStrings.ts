import type { GapState, Lang } from '@gapmap/shared';

export type UiLang = Lang | 'en';

export const UI_LANGUAGE_LABELS: Record<UiLang, string> = {
  en: 'English',
  ha: 'Hausa',
  yo: 'Yorùbá',
  ig: 'Igbo',
  pcm: 'Nigerian Pidgin',
};

export const UI_STRINGS: Record<
  UiLang,
  {
    appTitle: string;
    uiLangLabel: string;
    mapLangLabel: string;
    themeToLight: string;
    themeToDark: string;
    wikipediaSuffix: string;
    searchPlaceholder: string;
    clearSearch: string;
    resetView: string;
    simulateClosed: string;
    noResults: string;
    allItems: string;
    sitelinksLabel: string;
    states: Record<Exclude<GapState, 'existing'>, string>;
    regionLabel: string;
    clearRegion: string;
  }
> = {
  en: {
    appTitle: 'Nigerian Wikipedia gap map',
    uiLangLabel: 'Interface',
    mapLangLabel: 'Wikipedia edition',
    themeToLight: 'Light mode',
    themeToDark: 'Dark mode',
    wikipediaSuffix: 'Wikipedia',
    searchPlaceholder: 'Search title, region, category, or QID…',
    clearSearch: 'Clear',
    resetView: 'Reset view',
    simulateClosed: 'Simulate a closed gap',
    noResults: 'No matching items found.',
    allItems: 'All',
    sitelinksLabel: 'sitelinks',
    states: {
      open: 'Open gaps',
      closed: 'Closed',
      confirmed: 'Confirmed after 7 days',
      removed: 'Removed',
    },
    regionLabel: 'State',
    clearRegion: 'Clear state filter',
  },
  ha: {
    appTitle: 'Taswirar giɓin Wikipedia ta Najeriya',
    uiLangLabel: 'Harshen shafi',
    mapLangLabel: 'Buga na Wikipedia',
    themeToLight: 'Haske',
    themeToDark: 'Duhu',
    wikipediaSuffix: 'Wikipedia',
    searchPlaceholder: 'Nemi suna, jiha, rukuni, ko QID…',
    clearSearch: 'Share',
    resetView: 'Sake saita taswira',
    simulateClosed: 'Kwaikwayi rufe giɓi',
    noResults: 'Ba a sami abin da ya dace ba.',
    allItems: 'Duka',
    sitelinksLabel: 'mahada',
    states: {
      open: 'Giɓi a buɗe',
      closed: 'An rufe',
      confirmed: 'An tabbatar bayan kwana 7',
      removed: 'An cire',
    },
    regionLabel: 'Jiha',
    clearRegion: 'Cire tacewar jiha',
  },
  yo: {
    appTitle: 'Máàpù àlàfo Wikipedia Nàìjíríà',
    uiLangLabel: 'Èdè ojú-òpó',
    mapLangLabel: 'Àtẹ̀jáde Wikipedia',
    themeToLight: 'Ìmọ́lẹ̀',
    themeToDark: 'Òkùnkùn',
    wikipediaSuffix: 'Wikipedia',
    searchPlaceholder: 'Wá orúkọ, ìpínlẹ̀, ẹ̀ka, tàbí QID…',
    clearSearch: 'Nu kúrò',
    resetView: 'Tún máàpù ṣe',
    simulateClosed: 'Ṣàfarawé àlàfo tó ti dí',
    noResults: 'Kò sí nǹkan tó bá a mu.',
    allItems: 'Gbogbo rẹ̀',
    sitelinksLabel: 'àwọn ìjápọ̀',
    states: {
      open: 'Àlàfo tó ṣí',
      closed: 'Ti dí',
      confirmed: 'Ìfìdí múlẹ̀ lẹ́yìn ọjọ́ 7',
      removed: 'Ti yọ kúrò',
    },
    regionLabel: 'Ìpínlẹ̀',
    clearRegion: 'Mú àlẹ̀mọ́ ìpínlẹ̀ kúrò',
  },
  ig: {
    appTitle: 'Maapụ oghere Wikipedia Naịjirịa',
    uiLangLabel: 'Asụsụ ihu',
    mapLangLabel: 'Mbipụta Wikipedia',
    themeToLight: 'Ìhè',
    themeToDark: 'Ọchịchịrị',
    wikipediaSuffix: 'Wikipedia',
    searchPlaceholder: 'Chọọ aha, mpaghara, ụdị, ma ọ bụ QID…',
    clearSearch: 'Hichapụ',
    resetView: 'Tọgharịa maapụ',
    simulateClosed: 'Mechie oghere n’ụzọ nnwale',
    noResults: 'Ahụghị ihe dabara adaba.',
    allItems: 'Niile',
    sitelinksLabel: 'njikọ',
    states: {
      open: 'Oghere mepere',
      closed: 'Emechiri',
      confirmed: 'Ekwenyere (ụbọchị 7)',
      removed: 'Ewepụrụ',
    },
    regionLabel: 'Steeti',
    clearRegion: 'Wepụ nzacha steeti',
  },
  pcm: {
    appTitle: 'Naija Wikipedia gap map',
    uiLangLabel: 'language',
    mapLangLabel: 'Wikipedia edition',
    themeToLight: 'Light mode',
    themeToDark: 'Dark mode',
    wikipediaSuffix: 'Wikipedia',
    searchPlaceholder: 'Find name, state, category, or QID…',
    clearSearch: 'Clear',
    resetView: 'Reset map',
    simulateClosed: 'Test closed gap',
    noResults: 'No item match wetin you find.',
    allItems: 'All',
    sitelinksLabel: 'sitelinks',
    states: {
      open: 'Open gaps',
      closed: 'Closed',
      confirmed: 'Confirm after 7 days',
      removed: 'Removed',
    },
    regionLabel: 'State',
    clearRegion: 'Comot state filter',
  },
};

export function formatLanguageCount(uiLang: UiLang, count: number): string {
  switch (uiLang) {
    case 'ha':
      return `Harsuna ${count}`;
    case 'yo':
      return `Èdè ${count}`;
    case 'ig':
      return `Asụsụ ${count}`;
    default:
      return `${count} languages`;
  }
}
