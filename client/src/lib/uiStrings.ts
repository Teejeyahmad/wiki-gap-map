export type UiLang = 'en' | 'ha' | 'yo' | 'ig' | 'pcm';

export const UI_LANGUAGE_LABELS: Record<UiLang, string> = {
  en: 'English',
  ha: 'Hausa',
  yo: 'Yorùbá',
  ig: 'Igbo',
  pcm: 'Naijá Pidgin',
};

export interface UiStringSet {
  appTitle: string;
  brandSubtitle: string;
  splashTagline: string;
  splashConnecting: string;
  mapLangLabel: string;
  uiLangLabel: string;
  themeToLight: string;
  themeToDark: string;
  wikipediaSuffix: string;
  simulateClosed: string;
  resetView: string;
  searchPlaceholder: string;
  clearSearch: string;
  noResults: string;
  sitelinksLabel: string;
  regionLabel: string;
  clearRegion: string;
  editArticle: string;
  states: {
    open: string;
    closed: string;
    confirmed: string;
    removed: string;
  };
}

export const UI_STRINGS: Record<UiLang, UiStringSet> = {
  en: {
    appTitle: 'WikiNaija Atlas',
    brandSubtitle: 'Nigerian Language Coverage · Live',
    splashTagline: 'Mapping Nigeria’s knowledge gaps across Hausa, Yorùbá, Igbo & Pidgin',
    splashConnecting: 'Connecting to Wikidata & Wikimedia EventStreams…',
    mapLangLabel: 'Wikipedia edition',
    uiLangLabel: 'Interface',
    themeToLight: 'Light mode',
    themeToDark: 'Dark mode',
    wikipediaSuffix: 'Wikipedia',
    simulateClosed: 'Simulate closed gap',
    resetView: 'Reset view',
    searchPlaceholder: 'Search items, QID, state...',
    clearSearch: 'Clear',
    noResults: 'No matching gaps found.',
    sitelinksLabel: 'sitelinks',
    regionLabel: 'State',
    clearRegion: 'Clear state filter',
    editArticle: 'Edit',
    states: {
      open: 'Open gap',
      closed: 'Closed',
      confirmed: 'Confirmed after 7 days',
      removed: 'Removed',
    },
  },
  ha: {
    appTitle: 'WikiNaija Atlas',
    brandSubtitle: 'Taswirar Harsunan Najeriya · Kai Tsaye',
    splashTagline: 'Taswirar gibin ilimin Najeriya a Hausa, Yorùbá, Igbo da Pidgin',
    splashConnecting: 'Ana haɗawa da Wikidata da Wikimedia EventStreams…',
    mapLangLabel: 'Shafin Wikipedia',
    uiLangLabel: 'Harshen shafi',
    themeToLight: 'Hasken rana',
    themeToDark: 'Yanayin dare',
    wikipediaSuffix: 'Wikipedia',
    simulateClosed: 'Gwada rufe gibi',
    resetView: 'Sake saita kallo',
    searchPlaceholder: 'Nemo abubuwa, QID, jiha...',
    clearSearch: 'Share',
    noResults: 'Ba a sami gibi da ya dace ba.',
    sitelinksLabel: 'hanyoyin shafi',
    regionLabel: 'Jiha',
    clearRegion: 'Cire tacewar jiha',
    editArticle: 'Gyara',
    states: {
      open: 'Budadden gibi',
      closed: 'An rufe',
      confirmed: 'An tabbatar bayan kwana 7',
      removed: 'An cire',
    },
  },
  yo: {
    appTitle: 'WikiNaija Atlas',
    brandSubtitle: 'Àkójọpọ̀ Èdè Nàìjíríà · Lọ́wọ́lọ́wọ́',
    splashTagline: 'Ṣíṣe àwòrán àlàfo ìmọ̀ Nàìjíríà ní Hausa, Yorùbá, Igbo àti Pidgin',
    splashConnecting: 'Ń so pọ̀ mọ́ Wikidata àti Wikimedia EventStreams…',
    mapLangLabel: 'Ẹ̀dà Wikipedia',
    uiLangLabel: 'Èdè ojú-òpó',
    themeToLight: 'Ìmọ́lẹ̀',
    themeToDark: 'Òkùnkùn',
    wikipediaSuffix: 'Wikipedia',
    simulateClosed: 'Ṣe àfarawé àlàfo tí a ti',
    resetView: 'Tún ìwò ṣe',
    searchPlaceholder: 'Wá ohun, QID, ìpínlẹ̀...',
    clearSearch: 'Nu kúrò',
    noResults: 'Kò sí àlàfo tó bá a mu.',
    sitelinksLabel: 'ìjápọ̀ ojú-ewé',
    regionLabel: 'Ìpínlẹ̀',
    clearRegion: 'Mú àlẹ̀mọ́ ìpínlẹ̀ kúrò',
    editArticle: 'Ṣàtúnṣe',
    states: {
      open: 'Àlàfo ṣíṣí',
      closed: 'Ti tì',
      confirmed: 'Ìfìdí múlẹ̀ lẹ́yìn ọjọ́ 7',
      removed: 'Ti yọ kúrò',
    },
  },
  ig: {
    appTitle: 'WikiNaija Atlas',
    brandSubtitle: 'Mkpuchi Asụsụ Naịjirịa · N’oge Ugbu A',
    splashTagline: 'Ịdepụta oghere amamihe Naịjirịa n’asụsụ Hausa, Yorùbá, Igbo na Pidgin',
    splashConnecting: 'Na-ejikọta na Wikidata na Wikimedia EventStreams…',
    mapLangLabel: 'Mbipụta Wikipedia',
    uiLangLabel: 'Asụsụ ihu',
    themeToLight: 'Ọnọdụ ìhè',
    themeToDark: 'Ọnọdụ ọchịchịrị',
    wikipediaSuffix: 'Wikipedia',
    simulateClosed: 'Mechie oghere nlereanya',
    resetView: 'Tọgharịa nlele',
    searchPlaceholder: 'Chọọ ihe, QID, steeti...',
    clearSearch: 'Hichapụ',
    noResults: 'Ahụghị oghere dabara adaba.',
    sitelinksLabel: 'njikọ saịtị',
    regionLabel: 'Steeti',
    clearRegion: 'Wepụ nzacha steeti',
    editArticle: 'Dezie',
    states: {
      open: 'Oghere mepere',
      closed: 'Emechiri',
      confirmed: 'Ekwenyere (ụbọchị 7)',
      removed: 'Ewepụrụ',
    },
  },
  pcm: {
    appTitle: 'WikiNaija Atlas',
    brandSubtitle: 'Naija Language Coverage · Live',
    splashTagline: 'Dey map Naija knowledge gap for Hausa, Yorùbá, Igbo & Pidgin',
    splashConnecting: 'Dey connect to Wikidata & Wikimedia EventStreams…',
    mapLangLabel: 'Wikipedia edition',
    uiLangLabel: 'App language',
    themeToLight: 'Light mode',
    themeToDark: 'Dark mode',
    wikipediaSuffix: 'Wikipedia',
    simulateClosed: 'Test closed gap',
    resetView: 'Reset map view',
    searchPlaceholder: 'Search item, QID, state...',
    clearSearch: 'Clear',
    noResults: 'No gap match wetin you search.',
    sitelinksLabel: 'sitelinks',
    regionLabel: 'State',
    clearRegion: 'Comot state filter',
    editArticle: 'Edit',
    states: {
      open: 'Open gap',
      closed: 'Don close',
      confirmed: 'Confirm after 7 days',
      removed: 'Don comot',
    },
  },
};

export function formatSplashLoaded(uiLang: UiLang, count: number): string {
  const formatted = count.toLocaleString();
  switch (uiLang) {
    case 'ha':
      return `An loda wurare ${formatted} a jihohi 36 da FCT`;
    case 'yo':
      return `A ti gbé ohun ${formatted} wọlé jákèjádò ìpínlẹ̀ 36 àti FCT`;
    case 'ig':
      return `Ebudatala ihe ${formatted} n’ofe steeti 36 na FCT`;
    case 'pcm':
      return `Don load ${formatted} places across 36 states & FCT`;
    default:
      return `Loaded ${formatted} entities across 36 states & FCT`;
  }
}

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

const CATEGORY_LABELS: Record<string, Record<UiLang, string>> = {
  // Settlements & Administrative Divisions
  settlement: {
    en: 'Town / City',
    ha: 'Gari',
    yo: 'Ìlú',
    ig: 'Obodo',
    pcm: 'Town / Area',
  },
  'human settlement': {
    en: 'Town / City',
    ha: 'Gari',
    yo: 'Ìlú',
    ig: 'Obodo',
    pcm: 'Town / Area',
  },
  city: {
    en: 'City',
    ha: 'Birni',
    yo: 'Ìlú Ńlá',
    ig: 'Obodo Ukwu',
    pcm: 'Big City',
  },
  town: {
    en: 'Town',
    ha: 'Gari',
    yo: 'Ìlú',
    ig: 'Obodo',
    pcm: 'Town',
  },
  village: {
    en: 'Village',
    ha: 'Ƙauye',
    yo: 'Abúlé',
    ig: 'Ime obodo',
    pcm: 'Village',
  },
  'local government area': {
    en: 'Local Gov. Area',
    ha: 'Ƙaramar Hukuma',
    yo: 'Ìjọba Ìbílẹ̀',
    ig: 'Ọchịchị Ime Obodo',
    pcm: 'Local Gov. Area',
  },
  lga: {
    en: 'Local Gov. Area',
    ha: 'Ƙaramar Hukuma',
    yo: 'Ìjọba Ìbílẹ̀',
    ig: 'Ọchịchị Ime Obodo',
    pcm: 'Local Gov. Area',
  },
  district: {
    en: 'District / Area',
    ha: 'Yanki / Unguwa',
    yo: 'Agbègbè',
    ig: 'Mpaghara',
    pcm: 'Area / District',
  },
  neighborhood: {
    en: 'Neighborhood',
    ha: 'Unguwa',
    yo: 'Àdúgbò',
    ig: 'Ogbe',
    pcm: 'Area / Hood',
  },
  suburb: {
    en: 'Suburb',
    ha: 'Unguwa',
    yo: 'Àdúgbò',
    ig: 'Ogbe',
    pcm: 'Area',
  },
  emirate: {
    en: 'Emirate / Kingdom',
    ha: 'Masarauta',
    yo: 'Ilẹ̀ Ọba',
    ig: 'Ala Eze',
    pcm: 'Emirate / Kingdom',
  },
  kingdom: {
    en: 'Kingdom',
    ha: 'Masarauta',
    yo: 'Ilẹ̀ Ọba',
    ig: 'Ala Eze',
    pcm: 'Kingdom',
  },

  // Education, Libraries & Research
  school: {
    en: 'School',
    ha: 'Makaranta',
    yo: 'Ilé-ìwé',
    ig: 'Ụlọ akwụkwọ',
    pcm: 'School',
  },
  'primary school': {
    en: 'Primary School',
    ha: 'Makarantar Firamare',
    yo: 'Ilé-ìwé Alákọ̀ọ́bẹ̀rẹ̀',
    ig: 'Ụlọ Akwụkwọ Praịmarị',
    pcm: 'Primary School',
  },
  'secondary school': {
    en: 'Secondary School',
    ha: 'Makarantar Sakandare',
    yo: 'Ilé-ìwé Girama',
    ig: 'Ụlọ Akwụkwọ Sekọndrị',
    pcm: 'Secondary School',
  },
  university: {
    en: 'University',
    ha: 'Jamiʼa',
    yo: 'Yunifásítì',
    ig: 'Mahadum',
    pcm: 'University',
  },
  college: {
    en: 'College / Polytechnic',
    ha: 'Kwaleji',
    yo: 'Kọ́lẹ́ẹ̀jì',
    ig: 'Kọleji',
    pcm: 'College / Poly',
  },
  polytechnic: {
    en: 'Polytechnic',
    ha: 'Kwalejin Kimiyya',
    yo: 'Politékíníkì',
    ig: 'Politeknik',
    pcm: 'Polytechnic',
  },
  'educational institution': {
    en: 'Educational Institution',
    ha: 'Cibiyar Ilimi',
    yo: 'Ilé-ẹ̀kọ́',
    ig: 'Ụlọ Mmụta',
    pcm: 'School / Institute',
  },
  'research institute': {
    en: 'Research Institute',
    ha: 'Cibiyar Bincike',
    yo: 'Ilé-iṣẹ́ Ìwádìí',
    ig: 'Ụlọ Nnyocha',
    pcm: 'Research Center',
  },
  library: {
    en: 'Library',
    ha: 'Ɗakin Karatu',
    yo: 'Ilé-ìkàwé',
    ig: 'Ọ́bá Akwụkwọ',
    pcm: 'Library',
  },

  // Healthcare
  hospital: {
    en: 'Hospital',
    ha: 'Asibiti',
    yo: 'Ilé-ìwòsàn',
    ig: 'Ụlọ ọgwụ',
    pcm: 'Hospital',
  },
  'teaching hospital': {
    en: 'Teaching Hospital',
    ha: 'Asibitin Koyarwa',
    yo: 'Ilé-ìwòsàn Ìkọ́ni',
    ig: 'Ụlọ Ọgwụ Nkuzi',
    pcm: 'Teaching Hospital',
  },
  clinic: {
    en: 'Health Center',
    ha: 'Cibiyar Lafiya',
    yo: 'Ilé Ìtọ́jú Ìlera',
    ig: 'Ụlọ Ahụike',
    pcm: 'Health Center',
  },
  'health facility': {
    en: 'Health Center',
    ha: 'Cibiyar Lafiya',
    yo: 'Ilé Ìtọ́jú Ìlera',
    ig: 'Ụlọ Ahụike',
    pcm: 'Health Center',
  },

  // Landmarks, Heritage & Culture
  landmark: {
    en: 'Landmark',
    ha: 'Alamar Wuri',
    yo: 'Àmì Ilẹ̀',
    ig: 'Ebe Pụrụ Iche',
    pcm: 'Famous Place',
  },
  monument: {
    en: 'Monument',
    ha: 'Abin Tunawa',
    yo: 'Ohun Ìrántí',
    ig: 'Ihe Ncheta',
    pcm: 'Monument',
  },
  memorial: {
    en: 'Memorial',
    ha: 'Abin Tunawa',
    yo: 'Ohun Ìrántí',
    ig: 'Ihe Ncheta',
    pcm: 'Memorial',
  },
  statue: {
    en: 'Statue / Monument',
    ha: 'Mutum-mutumi',
    yo: 'Ère',
    ig: 'Ihe Ọkpụkpụ',
    pcm: 'Statue',
  },
  museum: {
    en: 'Museum',
    ha: 'Gidan Tarihi',
    yo: 'Ilé Ìṣẹ̀ǹbáyé',
    ig: 'Ụlọ Ngosi Ihe Mgbe Ochie',
    pcm: 'Museum',
  },
  'heritage site': {
    en: 'Heritage Site',
    ha: 'Wurin Tarihi',
    yo: 'Ibùdó Àṣà',
    ig: 'Ebe Omenala',
    pcm: 'Heritage Place',
  },
  'world heritage site': {
    en: 'World Heritage Site',
    ha: 'Wurin Tarihin Duniya',
    yo: 'Ibùdó Àṣà Àgbáyé',
    ig: 'Ebe Omenala Ụwa',
    pcm: 'World Heritage Place',
  },
  'archaeological site': {
    en: 'Archaeological Site',
    ha: 'Wurin Binciken Tarihi',
    yo: 'Ibùdó Ìwádìí Ìṣẹ̀ǹbáyé',
    ig: 'Ebe Nnyocha Mgbe Ochie',
    pcm: 'Ancient Site',
  },
  palace: {
    en: 'Palace',
    ha: 'Fada',
    yo: 'Ààfin',
    ig: 'Obí Eze',
    pcm: 'Palace',
  },
  castle: {
    en: 'Castle / Fort',
    ha: 'Ganuwa / Kagara',
    yo: 'Odi Alágbára',
    ig: 'Ụlọ Elu Mgbochi',
    pcm: 'Castle / Fort',
  },
  fort: {
    en: 'Fort',
    ha: 'Kagara',
    yo: 'Odi Alágbára',
    ig: 'Ebe Mgbochi',
    pcm: 'Fort',
  },
  theatre: {
    en: 'Cultural Center',
    ha: 'Gidan Alʼadu',
    yo: 'Ilé Àṣà',
    ig: 'Ụlọ Omenala',
    pcm: 'Cultural Center',
  },
  'cultural center': {
    en: 'Cultural Center',
    ha: 'Gidan Alʼadu',
    yo: 'Ilé Àṣà',
    ig: 'Ụlọ Omenala',
    pcm: 'Cultural Center',
  },

  // Religion & Worship
  mosque: {
    en: 'Mosque',
    ha: 'Masallaci',
    yo: 'Mọ́sálásí',
    ig: 'Ụlọ Alakụba',
    pcm: 'Mosque',
  },
  church: {
    en: 'Church',
    ha: 'Coci',
    yo: 'Ṣọ́ọ̀ṣì',
    ig: 'Ụlọ Ụka',
    pcm: 'Church',
  },
  cathedral: {
    en: 'Cathedral',
    ha: 'Babban Coci',
    yo: 'Katídírà',
    ig: 'Katidral',
    pcm: 'Cathedral',
  },
  shrine: {
    en: 'Sacred Site',
    ha: 'Wurin Ibada na Gargajiya',
    yo: 'Ojúbọ / Igbó Ìmọlẹ̀',
    ig: 'Arụsị / Oké Ọhịa',
    pcm: 'Shrine / Sacred Place',
  },
  'sacred grove': {
    en: 'Sacred Grove',
    ha: 'Kurmi Mai Tsarki',
    yo: 'Igbó Ìmọlẹ̀',
    ig: 'Oké Ọhịa Nsọ',
    pcm: 'Sacred Forest',
  },

  // Natural & Geographic Features
  river: {
    en: 'River',
    ha: 'Kogi',
    yo: 'Odò',
    ig: 'Osimiri',
    pcm: 'River',
  },
  stream: {
    en: 'Stream',
    ha: 'Ƙaramin Kogi',
    yo: 'Odò Kékeré',
    ig: 'Mmiri Nta',
    pcm: 'Stream',
  },
  lake: {
    en: 'Lake / Lagoon',
    ha: 'Tafki',
    yo: 'Adágún Odò',
    ig: 'Ọdọ Mmiri',
    pcm: 'Lake / Lagoon',
  },
  lagoon: {
    en: 'Lagoon',
    ha: 'Tafkin Teku',
    yo: 'Ọ̀sà',
    ig: 'Ọdọ Mmiri',
    pcm: 'Lagoon',
  },
  reservoir: {
    en: 'Reservoir',
    ha: 'Tafkin Ruwa',
    yo: 'Adágún Omi',
    ig: 'Ebe Nchekwa Mmiri',
    pcm: 'Reservoir',
  },
  waterfall: {
    en: 'Waterfall',
    ha: 'Magudanar Ruwa',
    yo: 'Ìṣàn Omi Òkè',
    ig: 'Nsụda Mmiri',
    pcm: 'Waterfall',
  },
  spring: {
    en: 'Spring',
    ha: 'Maɓuɓɓugar Ruwa',
    yo: 'Orísun Omi',
    ig: 'Isi Mmiri',
    pcm: 'Water Spring',
  },
  mountain: {
    en: 'Mountain / Hill',
    ha: 'Dutse',
    yo: 'Òkè',
    ig: 'Ugwu',
    pcm: 'Mountain / Hill',
  },
  hill: {
    en: 'Hill / Rock',
    ha: 'Tudun Dutse',
    yo: 'Òkè',
    ig: 'Ugwu Nta',
    pcm: 'Hill / Rock',
  },
  rock: {
    en: 'Rock / Peak',
    ha: 'Dutse',
    yo: 'Àpáta',
    ig: 'Nkume Ukwu',
    pcm: 'Big Rock',
  },
  cave: {
    en: 'Cave',
    ha: 'Kogo',
    yo: 'Ihò Àpáta',
    ig: 'Ọgba',
    pcm: 'Cave',
  },
  island: {
    en: 'Island',
    ha: 'Tsibiri',
    yo: 'Erékùṣù',
    ig: 'Agwaetiti',
    pcm: 'Island',
  },
  beach: {
    en: 'Beach',
    ha: 'Bakin Teku',
    yo: 'Etí Òkun',
    ig: 'Ụsọ Osimiri',
    pcm: 'Beach',
  },
  'national park': {
    en: 'Park / Reserve',
    ha: 'Gidan Namun Daji',
    yo: 'Ọgbà Ìpamọ́ Ẹranko',
    ig: 'Ogige Nchekwa',
    pcm: 'National Park',
  },
  'nature reserve': {
    en: 'Nature Reserve',
    ha: 'Wurin Kiyaye Namun Daji',
    yo: 'Ibùdó Ìpamọ́ Àdánidá',
    ig: 'Ebe Nchekwa Okike',
    pcm: 'Nature Reserve',
  },
  'game reserve': {
    en: 'Game Reserve',
    ha: 'Dajin Namun Daji',
    yo: 'Ọgbà Ìpamọ́ Ẹranko',
    ig: 'Ogige Anụ Ọhịa',
    pcm: 'Game Reserve',
  },
  forest: {
    en: 'Forest',
    ha: 'Daji',
    yo: 'Igbó',
    ig: 'Ọhịa',
    pcm: 'Forest',
  },
  wetland: {
    en: 'Wetland',
    ha: 'Fadama',
    yo: 'Ilẹ̀ Àbàtà',
    ig: 'Ala Mmiri',
    pcm: 'Wetland / Swamp',
  },

  // Transport & Infrastructure
  airport: {
    en: 'Airport',
    ha: 'Filin Jirgin Sama',
    yo: 'Pápákọ̀ Òfurufú',
    ig: 'Ọdụ Ụgbọ Elu',
    pcm: 'Airport',
  },
  airstrip: {
    en: 'Airstrip',
    ha: 'Ƙaramin Filin Jirgin Sama',
    yo: 'Pápákọ̀ Òfurufú Kékeré',
    ig: 'Obere Ọdụ Ụgbọ Elu',
    pcm: 'Airstrip',
  },
  'railway station': {
    en: 'Train Station',
    ha: 'Tashar Jirgin Ƙasa',
    yo: 'Ibùdó Ojú-irin',
    ig: 'Ọdụ Ụgbọ Okporo Ígwè',
    pcm: 'Train Station',
  },
  seaport: {
    en: 'Seaport',
    ha: 'Tashar Jirgin Ruwa',
    yo: 'Èbúté Ọkọ̀ Ojú-omi',
    ig: 'Ọdụ Ụgbọ Mmiri',
    pcm: 'Seaport',
  },
  port: {
    en: 'Port / Harbor',
    ha: 'Tashar Jirgin Ruwa',
    yo: 'Èbúté',
    ig: 'Ọdụ Ụgbọ Mmiri',
    pcm: 'Port',
  },
  bridge: {
    en: 'Bridge',
    ha: 'Gada',
    yo: 'Afárá',
    ig: 'Àkwà Mmiri',
    pcm: 'Bridge',
  },
  dam: {
    en: 'Dam',
    ha: 'Madatsar Ruwa',
    yo: 'Ìdènà Omi',
    ig: 'Ihe Mgbochi Mmiri',
    pcm: 'Dam',
  },
  'power station': {
    en: 'Power Station',
    ha: 'Tashar Wutar Lantarki',
    yo: 'Ibùdó Iná Mọ̀nàmọ́ná',
    ig: 'Ụlọ Ọrụ Ọkụ Eletrik',
    pcm: 'Power Station',
  },
  road: {
    en: 'Road / Highway',
    ha: 'Babbar Hanya',
    yo: 'Òpópónà',
    ig: 'Okporo Ụzọ',
    pcm: 'Express / Road',
  },
  highway: {
    en: 'Highway',
    ha: 'Babbar Hanya',
    yo: 'Òpópónà Ńlá',
    ig: 'Okporo Ụzọ Ukwu',
    pcm: 'Expressway',
  },

  // Sports, Recreation & Hospitality
  stadium: {
    en: 'Stadium',
    ha: 'Filin Wasa',
    yo: 'Pápá Ìṣeré',
    ig: 'Ámá Egwuregwu',
    pcm: 'Stadium',
  },
  'sports venue': {
    en: 'Sports Venue',
    ha: 'Filin Wasanni',
    yo: 'Ibùdó Ìṣeré',
    ig: 'Ebe Egwuregwu',
    pcm: 'Sports Center',
  },
  park: {
    en: 'Park / Garden',
    ha: 'Wurin Shakatawa',
    yo: 'Ọgbà Ìtura',
    ig: 'Ogige Ntụrụndụ',
    pcm: 'Park / Garden',
  },
  zoo: {
    en: 'Zoo',
    ha: 'Gidan Zoo',
    yo: 'Ọgbà Ẹranko',
    ig: 'Ogige Anụmanụ',
    pcm: 'Zoo',
  },
  hotel: {
    en: 'Hotel / Resort',
    ha: 'Otal',
    yo: 'Ilé Ìtura',
    ig: 'Ụlọ Nkwari Akụ',
    pcm: 'Hotel',
  },
  resort: {
    en: 'Resort',
    ha: 'Wurin Hutu',
    yo: 'Ibùdó Ìsinmi',
    ig: 'Ebe Ezumike',
    pcm: 'Resort',
  },

  // Commerce, Civic, Industry & Agriculture
  market: {
    en: 'Market',
    ha: 'Kasuwa',
    yo: 'Ọjà',
    ig: 'Ahịa',
    pcm: 'Market',
  },
  'shopping mall': {
    en: 'Shopping Mall',
    ha: 'Babban Shago',
    yo: 'Ilé Ìtajà Ńlá',
    ig: 'Nnukwu Ụlọ Ahịa',
    pcm: 'Shopping Mall',
  },
  'government building': {
    en: 'Government Building',
    ha: 'Ginin Gwamnati',
    yo: 'Ilé Ìjọba',
    ig: 'Ụlọ Gọọmentị',
    pcm: 'Gov. Building',
  },
  embassy: {
    en: 'Embassy',
    ha: 'Ofishin Jakadanci',
    yo: 'Ilé Aṣojú Ìjọba',
    ig: 'Ụlọ Nnọchiteanya',
    pcm: 'Embassy',
  },
  'military base': {
    en: 'Military Base',
    ha: 'Barikin Sojoji',
    yo: 'Ibùdó Ológun',
    ig: 'Ogige Ndị Agha',
    pcm: 'Army Barracks',
  },
  cemetery: {
    en: 'Cemetery',
    ha: 'Maƙabarta',
    yo: 'Itẹ́ Òkú',
    ig: 'Ebe Olili Ozu',
    pcm: 'Burial Ground',
  },
  building: {
    en: 'Building',
    ha: 'Gini',
    yo: 'Ilé',
    ig: 'Ụlọ',
    pcm: 'Building',
  },
  factory: {
    en: 'Industrial Site',
    ha: 'Masanaʼanta',
    yo: 'Ilé-iṣẹ́ Ẹ̀rọ',
    ig: 'Ụlọ Ọrụ Mmepụta',
    pcm: 'Factory',
  },
  refinery: {
    en: 'Refinery',
    ha: 'Matatar Mai',
    yo: 'Ilé-iṣẹ́ Ìfọ̀mọ́ Epo',
    ig: 'Ụlọ Nrụpụta Mmanụ',
    pcm: 'Refinery',
  },
  'oil field': {
    en: 'Oil Field',
    ha: 'Rijiyar Mai',
    yo: 'Ibùdó Epo Rọ̀bì',
    ig: 'Ebe Mmanụ Ala',
    pcm: 'Oil Field',
  },
  farm: {
    en: 'Farm / Plantation',
    ha: 'Gona',
    yo: 'Oko',
    ig: 'Ubi',
    pcm: 'Farm',
  },
  organization: {
    en: 'Organization',
    ha: 'Ƙungiya / Hukuma',
    yo: 'Àjọ',
    ig: 'Òtù',
    pcm: 'Organization',
  },
};

export function formatCategory(rawCategory: string, uiLang: UiLang): string {
  const key = rawCategory.trim().toLowerCase();
  if (!key) return '';
  if (CATEGORY_LABELS[key]) {
    return CATEGORY_LABELS[key][uiLang];
  }
  return rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);
}
