import type { UiLang } from './uiStrings';

export interface GuideStepCopy {
  badge: string;
  title: string;
  body: string;
}

export interface GuideStatusCopy {
  key: 'open' | 'closed' | 'confirmed' | 'removed';
  label: string;
  description: string;
}

export interface HowToUseContent {
  triggerLabel: string;
  kicker: string;
  title: string;
  subtitle: string;
  stepsHeading: string;
  steps: readonly [GuideStepCopy, GuideStepCopy, GuideStepCopy, GuideStepCopy];
  legendHeading: string;
  legendIntro: string;
  statuses: readonly [GuideStatusCopy, GuideStatusCopy, GuideStatusCopy, GuideStatusCopy];
  matrixTipTitle: string;
  matrixTipBody: string;
  shortcutsTitle: string;
  shortcuts: readonly [string, string, string];
  startButton: string;
  closeAria: string;
}

export const HOW_TO_USE_STRINGS: Record<UiLang, HowToUseContent> = {
  en: {
    triggerLabel: 'How to use',
    kicker: 'Contributor & Explorer Guide',
    title: 'How to Use WikiNaija Atlas',
    subtitle:
      'Discover notable Nigerian places, institutions, and topics missing from local-language Wikipedias—and close knowledge gaps in real time.',
    stepsHeading: '4-Step Contribution Workflow',
    steps: [
      {
        badge: '01 · Edition',
        title: 'Pick a Nigerian Wikipedia Edition',
        body: 'Use the top switcher to toggle between Hausa (HA), Yorùbá (YO), Igbo (IG), and Nigerian Pidgin (PCM). Every pin, coverage bar, and counter updates immediately for that language.',
      },
      {
        badge: '02 · Filter',
        title: 'Explore by State, Zone, or Category',
        body: 'Click any Nigerian state polygon on the map—or use the side panel search, Geopolitical Zone dropdown, Category selector, and status pills—to pinpoint missing articles.',
      },
      {
        badge: '03 · Inspect',
        title: 'Open the Monograph Card & Copy a Starter Stub',
        body: 'Click any pin or list card to view its English Wikipedia summary, Wikidata QID, and 4-language coverage matrix. Tap "Copy stub" to copy pre-formatted Wikitext with {{Cite Q}} and coordinates.',
      },
      {
        badge: '04 · Publish',
        title: 'Translate & Watch Live EventStreams Closures',
        body: 'Click "Edit" to launch Wikipedia Content Translation or the source editor. Once published and linked on Wikidata, the LIVE stream turns the red beacon emerald green automatically.',
      },
    ],
    legendHeading: 'Map Pin & Status Key',
    legendIntro: 'Each point on the OSGOF survey map represents a Wikidata entity located in Nigeria:',
    statuses: [
      {
        key: 'open',
        label: 'Open Gap',
        description: 'Pulsing red beacon—article exists on English Wikipedia/Wikidata but is missing in the selected Nigerian language.',
      },
      {
        key: 'closed',
        label: 'Closed Gap',
        description: 'Emerald pin—a contributor created and linked the missing article during this tracking cycle.',
      },
      {
        key: 'confirmed',
        label: 'Confirmed',
        description: 'Blue pin—verified local-language coverage or confirmed match under review.',
      },
      {
        key: 'removed',
        label: 'Removed',
        description: 'Slate pin—excluded from active gap counts due to merge, redirect, or scope filter.',
      },
    ],
    matrixTipTitle: 'Reading the HA · YO · IG · PCM Matrix',
    matrixTipBody:
      'Every card displays four language badges showing cross-edition coverage at a glance: green means covered, red means open gap, and the outlined badge marks your active edition.',
    shortcutsTitle: 'Workspace & Mobile Tips',
    shortcuts: [
      'Click the expand (↔) or hide (×) icons in the side-panel header to widen cards or view a full-screen map.',
      'On mobile, drag the bottom sheet handle between peek, half, and full heights—or hide it into a bottom pill.',
      'Click any live EventStreams closure toast to fly straight to the newly covered landmark on the map.',
    ],
    startButton: 'Start Exploring Map',
    closeAria: 'Close guide',
  },

  ha: {
    triggerLabel: 'Yadda ake amfani',
    kicker: 'Jagorar Masu Bincike da Marubuta',
    title: 'Yadda Ake Amfani da WikiNaija Atlas',
    subtitle:
      'Gano muhimman wurare, makarantu, da batutuwan Najeriya da babu su a Wikipedia na harsunan gida—kuma ka cike giɓin ilimi kai tsaye.',
    stepsHeading: 'Matakai 4 na Cike Giɓin Wikipedia',
    steps: [
      {
        badge: '01 · Harshe',
        title: 'Zaɓi Harshen Wikipedia na Najeriya',
        body: 'Yi amfani da maɓallan sama don canzawa tsakanin Hausa (HA), Yorùbá (YO), Igbo (IG), da Pidgin (PCM). Duk alamomin taswira da ƙididdiga za su sabunta nan take.',
      },
      {
        badge: '02 · Tacewa',
        title: 'Bincika ta Jiha, Yanki, ko Rukuni',
        body: 'Danna kowace jiha a kan taswira—ko ka yi amfani da akwatin bincike, zaɓin Yankin Siyasa, Rukuni, da maɓallan matsayi—don gano shafukan da suka ɓace.',
      },
      {
        badge: '03 · Dubawa',
        title: 'Buɗe Katin Bayani ka Kwafi Samfurin Rubutu',
        body: 'Danna kowane digo ko kati don karanta taƙaitaccen bayani daga Wikipedia na Turanci, lambar Wikidata QID, da jadawalin harsuna 4. Danna "Kwafi samfuri" don samun rubutun Wikitext tare da {{Cite Q}}.',
      },
      {
        badge: '04 · Wallafawa',
        title: 'Fassara ka Kalli Sabuntawar LIVE Kai Tsaye',
        body: 'Danna "Gyara" don buɗe kayan fassara na Wikipedia. Da zarar ka wallafa sabon shafi kuma ka haɗa shi a Wikidata, alamar ja za ta koma kore kai tsaye.',
      },
    ],
    legendHeading: 'Maʼanar Launukan Taswira',
    legendIntro: 'Kowane digo a kan taswirar yana wakiltar wani wuri ko abu daga Wikidata a Najeriya:',
    statuses: [
      {
        key: 'open',
        label: 'Giɓi a Buɗe',
        description: 'Jan digo mai walƙiya—shafin yana da labari a Turanci amma babu shi a harshen da aka zaɓa.',
      },
      {
        key: 'closed',
        label: 'An Rufe Giɓi',
        description: 'Koren digo—marubuci ya ƙirƙiri sabon shafi kuma ya haɗa shi a cikin wannan lokacin.',
      },
      {
        key: 'confirmed',
        label: 'An Tabbatar',
        description: 'Shuɗin digo—an tabbatar da samuwar shafin a harshen gida.',
      },
      {
        key: 'removed',
        label: 'An Cire',
        description: 'Digo mai launin toka—an cire shi daga lissafin saboda haɗe shafuka ko sauyin tsari.',
      },
    ],
    matrixTipTitle: 'Fahimtar Jadawalin HA · YO · IG · PCM',
    matrixTipBody:
      'Kowane kati yana nuna alamomin harsuna huɗu: kore na nufin akwai shafi, ja na nufin giɓi a buɗe, yayin da mai iyaka ke nuna harshen da kake kallo yanzu.',
    shortcutsTitle: 'Shawarwarin Amfani a Kwamfuta da Waya',
    shortcuts: [
      'Danna alamar faɗaɗawa (↔) ko ɓoyewa (×) a saman gefen dama don ƙara faɗin kati ko ganin taswira gaba ɗaya.',
      'A wayar hannu, ja layin ƙasa sama ko ƙasa don daidaita girman jerin sunaye ko ɓoye shi.',
      'Danna sanarwar LIVE idan an rufe giɓi don taswirar ta kai ka kai tsaye zuwa sabon wurin.',
    ],
    startButton: 'Fara Binciken Taswira',
    closeAria: 'Rufe jagora',
  },

  yo: {
    triggerLabel: 'Bí a ṣe ń lò ó',
    kicker: 'Ìtọ́sọ́nà Olùkópa àti Olùṣàwárí',
    title: 'Bí A Ṣe Ń Lo WikiNaija Atlas',
    subtitle:
      'Ṣàwárí àwọn ibi pàtàkì, ilé-ẹ̀kọ́, àti àkọọ́lẹ̀ Nàìjíríà tó kù ní Wikipedia èdè ìbílẹ̀—kí o sì dí àlàfo ìmọ̀ lójú-ẹsẹ̀.',
    stepsHeading: 'Ìgbésẹ̀ 4 Láti Dí Àlàfo Wikipedia',
    steps: [
      {
        badge: '01 · Èdè',
        title: 'Yan Ẹ̀dà Wikipedia Nàìjíríà Kan',
        body: 'Lo àwọn bọ́tìnì òkè láti yí láàárín Hausa (HA), Yorùbá (YO), Igbo (IG), àti Pidgin (PCM). Gbogbo àmì orí máàpù àti ìṣirò yóò yí padà lẹ́sẹ̀kẹsẹ̀.',
      },
      {
        badge: '02 · Àlẹ̀mọ́',
        title: 'Ṣàwárí nípasẹ̀ Ìpínlẹ̀, Agbègbè, tàbí Ẹ̀ka',
        body: 'Tẹ ìpínlẹ̀ èyíkéyìí lórí máàpù—tàbí lo àpótí ìwádìí, àṣàyàn Agbègbè, Ẹ̀ka, àti àwọn bọ́tìnì ipò—láti rí àwọn àkọọ́lẹ̀ tó ṣì kù.',
      },
      {
        badge: '03 · Àyẹ̀wò',
        title: 'Ṣí Káàdì Àlàyé kí o sì Da Àpẹẹrẹ Kọ',
        body: 'Tẹ àmì orí máàpù tàbí káàdì kan láti ka àkótán Wikipedia Gẹ̀ẹ́sì, nọ́ńbà Wikidata QID, àti àtẹ èdè mẹ́rin. Tẹ "Da àpẹẹrẹ kọ" láti gba Wikitext tó ní {{Cite Q}} àti ipò ilẹ̀.',
      },
      {
        badge: '04 · Àtẹ̀jáde',
        title: 'Túmọ̀ kí o sì Wo Ìṣẹ̀lẹ̀ LIVE Lójú-Ẹsẹ̀',
        body: 'Tẹ "Ṣàtúnṣe" láti ṣí irinṣẹ́ ìtumọ̀ Wikipedia. Nígbà tí o bá tẹ̀ ẹ́ jáde tí o sì so ó pọ̀ mọ́ Wikidata, àmì pupa yóò yí padà sí àwọ̀ ewé láìfọwọ́yí.',
      },
    ],
    legendHeading: 'Ìtumọ̀ Àwọ̀ Orí Máàpù',
    legendIntro: 'Àmì kọ̀ọ̀kan lórí máàpù dúró fún ohun kan láti inú Wikidata ní Nàìjíríà:',
    statuses: [
      {
        key: 'open',
        label: 'Àlàfo Tó Ṣí',
        description: 'Àmì pupa tó ń mì—àkọọ́lẹ̀ wà ní Wikipedia Gẹ̀ẹ́sì ṣùgbọ́n kò tíì sí ní èdè Nàìjíríà tí o yàn.',
      },
      {
        key: 'closed',
        label: 'Àlàfo Tó Ti Parí',
        description: 'Àmì àwọ̀ ewé—olùkópa kan ti kọ àkọọ́lẹ̀ náà ó sì ti so ó pọ̀.',
      },
      {
        key: 'confirmed',
        label: 'Ti Fìdí Múlẹ̀',
        description: 'Àmì búlúù—a ti fìdí rẹ̀ múlẹ̀ pé àkọọ́lẹ̀ náà wà ní èdè ìbílẹ̀.',
      },
      {
        key: 'removed',
        label: 'Ti Yọ Kúrò',
        description: 'Àmì eérú—a yọ ọ́ kúrò nínú ìṣirò nítorí ìdàpọ̀ àkọọ́lẹ̀ tàbí àyípadà.',
      },
    ],
    matrixTipTitle: 'Bí A Ṣe Ń Ka Àtẹ HA · YO · IG · PCM',
    matrixTipBody:
      'Káàdì kọ̀ọ̀kan ní àmì èdè mẹ́rin: àwọ̀ ewé túmọ̀ sí pé ó ti wà, pupa túmọ̀ sí àlàfo tó ṣí, bọ́tìnì tó ní ìlà yíká sì ni èdè tí o ń wò lọ́wọ́.',
    shortcutsTitle: 'Ìmọ̀ràn Lórí Kọ̀ǹpútà àti Fóònù',
    shortcuts: [
      'Tẹ àmì ìfẹ̀sí (↔) tàbí ìpamọ́ (×) lókè pánẹ́lì ẹ̀gbẹ́ láti fẹ̀ káàdì tàbí wo máàpù ní kíkún.',
      'Lórí fóònù, fa ọ̀pá ìsàlẹ̀ sókè tàbí sísàlẹ̀ láti yí ìwọ̀n rẹ̀ padà.',
      'Tẹ ìfitónilétí LIVE nígbà tí àlàfo kan bá parí láti fò lọ tààrà sí ibi tuntun náà lórí máàpù.',
    ],
    startButton: 'Bẹ̀rẹ̀ Ìwádìí Máàpù',
    closeAria: 'Pa ìtọ́sọ́nà dé',
  },

  ig: {
    triggerLabel: 'Otu e si eji ya',
    kicker: 'Ntuziaka Maka Ndị Nchọpụta na Ndị Ode Akụkọ',
    title: 'Otu E Si Eji WikiNaija Atlas',
    subtitle:
      'Chọpụta ebe dị mkpa, ụlọ akwụkwọ, na isiokwu Naịjirịa na-adịghị na Wikipedia asụsụ obodo—ma mechie oghere amamihe ozugbo.',
    stepsHeading: 'Nzọụkwụ 4 Iji Mechie Oghere Wikipedia',
    steps: [
      {
        badge: '01 · Asụsụ',
        title: 'Họrọ Asụsụ Wikipedia Naịjirịa',
        body: 'Jiri bọtịnụ dị n’elu gbanwee n’etiti Hausa (HA), Yorùbá (YO), Igbo (IG), na Pidgin (PCM). Akara maapụ na ọnụọgụgụ niile ga-emelite ozugbo.',
      },
      {
        badge: '02 · Nzacha',
        title: 'Chọgharịa site na Steeti, Mpaghara, ma ọ bụ Ụdị',
        body: 'Pịa steeti ọ bụla na maapụ—ma ọ bụ jiri igbe ọchụchọ, nhọrọ Mpaghara, Ụdị, na bọtịnụ ọnọdụ—iji chọta isiokwu na-efu.',
      },
      {
        badge: '03 · Nnyocha',
        title: 'Mepee Kaadị Nkọwa ma Detuo Ndebiri',
        body: 'Pịa ntụpọ ma ọ bụ kaadị ọ bụla iji gụọ nchịkọta Wikipedia Bekee, nọmba Wikidata QID, na tebụl asụsụ 4. Pịa "Detuo ndebiri" iji nweta Wikitext nwere {{Cite Q}} na nhazi ebe.',
      },
      {
        badge: '04 · Mbipụta',
        title: 'Tụgharịa Asụsụ ma Lelee Mmechi LIVE',
        body: 'Pịa "Dezie" iji mepee ngwa ntụgharị asụsụ Wikipedia. Ozugbo i bipụtara ya ma jikọọ ya na Wikidata, akara uhie ga-agbanwe gaa akwụkwọ ndụ akwụkwọ ndụ.',
      },
    ],
    legendHeading: 'Nkọwa Agba Maapụ',
    legendIntro: 'Ntụpọ ọ bụla dị na maapụ na-anọchi anya isiokwu Wikidata dị na Naịjirịa:',
    statuses: [
      {
        key: 'open',
        label: 'Oghere MePere Emepe',
        description: 'Ntụpọ uhie na-egbuke egbuke—isiokwu dị na Wikipedia Bekee mana ọ dịghị n’asụsụ Naịjirịa a họọrọ.',
      },
      {
        key: 'closed',
        label: 'Oghere Emechiri',
        description: 'Ntụpọ akwụkwọ ndụ—onye nchịkọta akụkọ emepụtala isiokwu ahụ ma jikọọ ya.',
      },
      {
        key: 'confirmed',
        label: 'Ekwenyere',
        description: 'Ntụpọ anụnụ anụnụ—ekwenyela na isiokwu ahụ dị n’asụsụ obodo.',
      },
      {
        key: 'removed',
        label: 'Ewepụrụ',
        description: 'Ntụpọ ntụ—ewepụrụ ya na ngụkọ n’ihi njikọta ma ọ bụ mgbanwe nhazi.',
      },
    ],
    matrixTipTitle: 'Ịgụ Tebụl Asụsụ HA · YO · IG · PCM',
    matrixTipBody:
      'Kaadị ọ bụla nwere akara asụsụ anọ: akwụkwọ ndụ pụtara e mepụtala ya, uhie pụtara oghere dị, ebe nke nwere ahịrị gbara gburugburu bụ asụsụ ị na-ele ugbu a.',
    shortcutsTitle: 'Ndụmọdụ Maka Kọmputa na Ekwentị',
    shortcuts: [
      'Pịa akara mgbasa (↔) ma ọ bụ nzuzo (×) n’elu ogwe aka nri iji gbasaa kaadị ma ọ bụ hụ maapụ zuru oke.',
      'N’ekwentị, dọrọ ogwe ala elu ma ọ bụ ala iji gbanwee nha ndepụta ahụ.',
      'Pịa ọkwa LIVE mgbe e mechiri oghere ka maapụ buru gị gaa ebe ọhụrụ ahụ ozugbo.',
    ],
    startButton: 'Malite Ịchọgharị Maapụ',
    closeAria: 'Mechie ntuziaka',
  },

  pcm: {
    triggerLabel: 'How to use am',
    kicker: 'Contributor & Explorer Guide',
    title: 'How to Use WikiNaija Atlas',
    subtitle:
      'Find important Nigerian places, schools, and topics wey never enter local Wikipedia—and fill di knowledge gap live.',
    stepsHeading: '4 Simple Steps to Close Wikipedia Gaps',
    steps: [
      {
        badge: '01 · Language',
        title: 'Choose One Nigerian Wikipedia Edition',
        body: 'Use di top switcher take change between Hausa (HA), Yorùbá (YO), Igbo (IG), and Nigerian Pidgin (PCM). Every pin and number on di map go update sharp-sharp.',
      },
      {
        badge: '02 · Filter',
        title: 'Search by State, Zone, or Category',
        body: 'Click any state shape on di map—or use di side panel search, Geopolitical Zone dropdown, Category filter, and status buttons—to spot missing articles.',
      },
      {
        badge: '03 · Inspect',
        title: 'Open Monograph Card & Copy Starter Stub',
        body: 'Click any pin or card to read di English Wikipedia summary, Wikidata QID, and 4-language matrix. Tap "Copy stub" to copy ready-made Wikitext with {{Cite Q}} and coordinates.',
      },
      {
        badge: '04 · Publish',
        title: 'Translate & Watch Live EventStreams Updates',
        body: 'Click "Edit" to open Wikipedia Content Translation or editor. Once you publish am and link am on Wikidata, di red blinking dot go turn green automatically.',
      },
    ],
    legendHeading: 'Wetin Map Pin Colors Mean',
    legendIntro: 'Each dot for di survey map na one Wikidata place or topic inside Nigeria:',
    statuses: [
      {
        key: 'open',
        label: 'Open Gap',
        description: 'Red blinking dot—article dey English Wikipedia/Wikidata but e never dey di Nigerian language wey you select.',
      },
      {
        key: 'closed',
        label: 'Closed Gap',
        description: 'Green dot—contributor don write and link di missing article live.',
      },
      {
        key: 'confirmed',
        label: 'Confirmed',
        description: 'Blue dot—verified local-language article wey don confirm.',
      },
      {
        key: 'removed',
        label: 'Removed',
        description: 'Grey dot—dem remove am from active gap count because of redirect or merge.',
      },
    ],
    matrixTipTitle: 'How to Read HA · YO · IG · PCM Badges',
    matrixTipBody:
      'Every card get four language boxes: green mean e don cover, red mean gap still open, and di box with border na di language wey you dey view right now.',
    shortcutsTitle: 'Desktop & Mobile Tips',
    shortcuts: [
      'Click di widen (↔) or hide (×) icon for di side-panel header to expand cards or view full-screen map.',
      'For phone, drag di bottom sheet bar up or down—or hide am into one small pill for bottom.',
      'Tap any LIVE closure alert to fly straight go di new article location on di map.',
    ],
    startButton: 'Start Exploring Map',
    closeAria: 'Close guide',
  },
};