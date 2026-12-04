// import { useState } from 'react';
// import type { Lang } from '@gapmap/shared';
// import { Counters } from './components/Counters';
// import { LanguageMenu } from './components/LanguageMenu';
// import { MapView } from './components/MapView';
// import { MOCK_ITEMS } from './data/mockItems';
// import { applyChange } from './lib/applyChange';

// export default function App() {
//   const [lang, setLang] = useState<Lang>('ha');
//   const [items, setItems] = useState(MOCK_ITEMS);

//   // Development helper: close a random open gap, the way the live feed will.
//   function simulateClosedGap() {
//     const open = items.filter((item) => item.state[lang] === 'open');
//     const pick = open[Math.floor(Math.random() * open.length)];
//     if (!pick) return;
//     setItems((current) =>
//       applyChange(current, {
//         type: 'change',
//         qid: pick.qid,
//         lang,
//         state: 'closed',
//         at: new Date().toISOString(),
//       }),
//     );
//   }

//   return (
//     <div className="app">
//       <header className="app__header">
//         <h1 className="app__title">Nigerian Wikipedia gap map</h1>
//         <LanguageMenu value={lang} onChange={setLang} />
//       </header>
//       <div className="app__body">
//         <MapView items={items} lang={lang} />
//         <aside className="panel">
//           <h2>{lang.toUpperCase()} Wikipedia</h2>
//           <Counters items={items} lang={lang} />
//           {import.meta.env.DEV && (
//             <button type="button" className="button" onClick={simulateClosedGap}>
//               Simulate a closed gap
//             </button>
//           )}
//         </aside>
//       </div>
//     </div>
//   );
// }

import { useEffect, useState } from 'react';
import type { GapItem, Lang } from '@gapmap/shared';
import { Counters } from './components/Counters';
import { LanguageMenu } from './components/LanguageMenu';
import { MapView } from './components/MapView';
import { MOCK_ITEMS } from './data/mockItems';
import { applyChange } from './lib/applyChange';
import { UI_STRINGS, type UiLang } from './lib/uiStrings';
import type { ThemeMode } from './lib/colors';

export default function App() {
  const [lang, setLang] = useState<Lang>('ha');
  const [uiLang, setUiLang] = useState<UiLang>('en');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('gapmap-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [items, setItems] = useState(MOCK_ITEMS);
  const [selectedItem, setSelectedItem] = useState<GapItem | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('gapmap-theme', theme);
  }, [theme]);

  const t = UI_STRINGS[uiLang];

  function simulateClosedGap() {
    const open = items.filter((item) => item.state[lang] === 'open');
    const pick = open[Math.floor(Math.random() * open.length)];
    if (!pick) return;
    setItems((current) =>
      applyChange(current, {
        type: 'change',
        qid: pick.qid,
        lang,
        state: 'closed',
        at: new Date().toISOString(),
      }),
    );
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">{t.appTitle}</h1>
        <LanguageMenu
          mapLang={lang}
          onMapLangChange={setLang}
          uiLang={uiLang}
          onUiLangChange={setUiLang}
          theme={theme}
          onThemeToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />
      </header>
      <div className="app__body">
        <MapView
          items={items}
          lang={lang}
          theme={theme}
          selectedItem={selectedItem}
          onSelectItem={setSelectedItem}
          resetLabel={t.resetView}
        />
        <aside className="panel">
          <div className="panel__header">
            <h2>
              {lang.toUpperCase()} {t.wikipediaSuffix}
            </h2>
            {import.meta.env.DEV && (
              <button type="button" className="button button--sm" onClick={simulateClosedGap}>
                {t.simulateClosed}
              </button>
            )}
          </div>
          <Counters
            items={items}
            lang={lang}
            uiLang={uiLang}
            selectedItem={selectedItem}
            onSelectItem={setSelectedItem}
          />
        </aside>
      </div>
    </div>
  );
}
