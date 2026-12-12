import { useEffect, useRef, useState } from 'react';
import type { GapState, Lang } from '@gapmap/shared';
import type { GeopoliticalZoneCode } from '../lib/nigerianZones';
import type { UiLang } from '../lib/uiStrings';

type VisibleState = Exclude<GapState, 'existing'>;
type SortMode = 'sitelinks' | 'alpha';

export interface CopilotMapAction {
  lang?: Lang | undefined;
  zone?: GeopoliticalZoneCode | 'all' | undefined;
  region?: string | null | undefined;
  category?: string | 'all' | undefined;
  status?: VisibleState | 'all' | undefined;
  sortMode?: SortMode | undefined;
  searchQuery?: string | undefined;
  focusQid?: string | null | undefined;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actionSummary?: string | undefined;
}

interface Props {
  activeLang: Lang;
  uiLang: UiLang;
  selectedRegion: string | null;
  onApplyAction: (action: CopilotMapAction) => void;
  onUndoAction: () => void;
}

const COPILOT_UI: Record<
  UiLang,
  {
    orbLabel: string;
    teaser: string;
    title: string;
    subtitle: string;
    placeholder: string;
    welcome: string;
    undoLabel: string;
    samples: readonly [string, string, string];
  }
> = {
  en: {
    orbLabel: 'Ask Atlas',
    teaser: 'Ask me anything about Nigeria’s Wikipedia gaps in any language',
    title: 'Ask the Atlas',
    subtitle: 'Grounded Map & Wikipedia Intelligence',
    placeholder: 'Ask a question or filter the map in any language…',
    welcome:
      'Ask me anything about the map—compare Hausa, Yorùbá, Igbo & Pidgin coverage, find top gap states, or tell me where to zoom.',
    undoLabel: 'Reset map',
    samples: [
      'Which language has the biggest knowledge gap right now?',
      'Show missing hospitals in North West for Hausa',
      'What is the most notable open topic in Lagos?',
    ],
  },
  ha: {
    orbLabel: 'Tambayi Atlas',
    teaser: 'Tambaye ni komai game da giɓin Wikipedia na Najeriya a kowane harshe',
    title: 'Tambayi Taswira',
    subtitle: 'Basirar Taswira da Wikipedia',
    placeholder: 'Yi tambaya ko tace taswira a kowane harshe…',
    welcome:
      'Tambaye ni komai game da taswirar—kwatanta Hausa, Yorùbá, Igbo da Pidgin, gano jihohin da ke da giɓi, ko in kai ka wata jiha.',
    undoLabel: 'Sake saita',
    samples: [
      'Wane harshe ne ke da mafi yawan giɓi yanzu?',
      'Nuna asibitoci a Arewa maso Yamma da babu a Hausa',
      'Wane wuri ne mafi muhimmanci da babu a Kano?',
    ],
  },
  yo: {
    orbLabel: 'Bi Atlas',
    teaser: 'Bi mí ní ohunkóhun nípa àlàfo Wikipedia Nàìjíríà ní èdè èyíkéyìí',
    title: 'Bi Máàpù',
    subtitle: 'Ọgbọ́n Máàpù àti Wikipedia',
    placeholder: 'Béèrè ìbéèrè tàbí ṣe àlẹ̀mọ́ máàpù ní èdè rẹ…',
    welcome:
      'Bi mí ní ohunkóhun nípa máàpù yìí—fi Hausa, Yorùbá, Igbo àti Pidgin wéra, wá ìpínlẹ̀ tó ní àlàfo jù, tàbí sọ ibi tí o fẹ́ lọ.',
    undoLabel: 'Tún máàpù ṣe',
    samples: [
      'Èdè wo ló ní àlàfo tó pọ̀ jù lọ lọ́wọ́lọ́wọ́?',
      'Fi àwọn ilé ìwòsàn ní Lagos tó kù ní Yorùbá hàn',
      'Àkọọ́lẹ̀ pàtàkì wo ló ṣì kù ní South West?',
    ],
  },
  ig: {
    orbLabel: 'Jụọ Atlas',
    teaser: 'Jụọ m ihe ọ bụla gbasara oghere Wikipedia Naịjirịa n’asụsụ ọ bụla',
    title: 'Jụọ Maapụ',
    subtitle: 'Amamihe Maapụ na Wikipedia',
    placeholder: 'Jụọ ajụjụ ma ọ bụ kpochaa maapụ n’asụsụ ọ bụla…',
    welcome:
      'Jụọ m ihe ọ bụla gbasara maapụ a—tụnyere Hausa, Yorùbá, Igbo na Pidgin, chọta steeti nwere oghere kachasị, ma ọ bụ gwa m ebe m ga-aga.',
    undoLabel: 'Tọgharia',
    samples: [
      'Kedu asụsụ nwere oghere kachasị ukwuu ugbu a?',
      'Gosi ụlọ ọgwụ dị na South East na-efu n’Igbo',
      'Kedu isiokwu kacha mkpa na-efu na Anambra?',
    ],
  },
  pcm: {
    orbLabel: 'Ask Atlas',
    teaser: 'Ask me anything about Nigeria Wikipedia gaps for any language',
    title: 'Ask di Atlas',
    subtitle: 'Live Map & Wikipedia AI',
    placeholder: 'Ask any question or filter map for any language…',
    welcome:
      'Ask me anything about dis map—compare Hausa, Yorùbá, Igbo & Pidgin coverage, check which state get pass gap, or tell me where to zoom.',
    undoLabel: 'Reset map',
    samples: [
      'Which language get di biggest gap right now?',
      'Show hospitals for North West wey missing for Hausa',
      'Wetin be di top missing place for Lagos?',
    ],
  },
};

function summarizeAction(action?: CopilotMapAction): string | undefined {
  if (!action) return undefined;
  const chips: string[] = [];
  if (action.lang) chips.push(action.lang.toUpperCase());
  if (action.region) chips.push(action.region);
  else if (action.zone && action.zone !== 'all') chips.push(action.zone);
  if (action.category && action.category !== 'all') chips.push(action.category);
  if (action.status && action.status !== 'all') chips.push(action.status);
  if (action.focusQid) chips.push(action.focusQid);
  return chips.length > 0 ? chips.join(' · ') : undefined;
}

function hasMapMutation(action?: CopilotMapAction): boolean {
  if (!action) return false;
  return Boolean(
    action.focusQid ||
    action.region !== undefined ||
    action.zone !== undefined ||
    action.category !== undefined ||
    action.status !== undefined ||
    action.searchQuery !== undefined ||
    action.lang !== undefined,
  );
}

export function MapAiCopilot({
  activeLang,
  uiLang,
  selectedRegion,
  onApplyAction,
  onUndoAction,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [teaserText, setTeaserText] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const teaserTimerRef = useRef<number | null>(null);
  const hasShownWelcomeRef = useRef(false);
  const copy = COPILOT_UI[uiLang] ?? COPILOT_UI.en;

  const scheduleTeaser = (text: string, durationMs: number) => {
    if (teaserTimerRef.current !== null) {
      window.clearTimeout(teaserTimerRef.current);
    }
    setTeaserText(text);
    teaserTimerRef.current = window.setTimeout(() => {
      setTeaserText(null);
      teaserTimerRef.current = null;
    }, durationMs);
  };

  useEffect(() => {
    return () => {
      if (teaserTimerRef.current !== null) {
        window.clearTimeout(teaserTimerRef.current);
      }
    };
  }, []);

  // Show initial onboarding teaser once shortly after load
  useEffect(() => {
    if (hasShownWelcomeRef.current) return;
    const showTimer = window.setTimeout(() => {
      if (!isOpen && !hasShownWelcomeRef.current) {
        hasShownWelcomeRef.current = true;
        scheduleTeaser(copy.teaser, 8000);
      }
    }, 2600);

    return () => {
      window.clearTimeout(showTimer);
    };
  }, [copy.teaser, isOpen]);

  // Auto-scroll chat, focus input, and allow Escape to collapse drawer
  useEffect(() => {
    if (!isOpen) return;
    hasShownWelcomeRef.current = true;
    setTeaserText(null);
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, messages.length, isThinking]);

  const sendQuestion = async (rawText: string) => {
    const prompt = rawText.trim();
    if (!prompt || isThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsThinking(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          activeLang,
          selectedRegion,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        answer: string;
        action?: CopilotMapAction;
      };

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.answer,
          actionSummary: summarizeAction(data.action),
        },
      ]);

      if (data.action) {
        onApplyAction(data.action);

        // Auto-collapse drawer when the map/card updates so the Monograph Card is immediately visible
        if (hasMapMutation(data.action)) {
          setIsOpen(false);
          scheduleTeaser(data.answer, 8500);
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: 'Unable to reach the Atlas intelligence service right now. Please try again.',
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="map-ai-dock">
      {/* Floating Map Orb + Presence Beacon */}
      <div className="map-ai-launcher">
        <button
          type="button"
          className={`map-ai-orb ${isOpen ? 'map-ai-orb--active' : ''}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={copy.orbLabel}
        >
          <span className="map-ai-orb__pulse" aria-hidden="true" />
          <span className="map-ai-orb__spark" aria-hidden="true">
            ✦
          </span>
          <span className="map-ai-orb__label">{copy.orbLabel}</span>
        </button>

        {teaserText && !isOpen && (
          <div className="map-ai-teaser" role="status">
            <button type="button" className="map-ai-teaser__body" onClick={() => setIsOpen(true)}>
              {teaserText}
            </button>
            <button
              type="button"
              className="map-ai-teaser__close"
              onClick={() => setTeaserText(null)}
              aria-label="Dismiss tip"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Floating Glassmorphic Map Q&A Drawer */}
      {isOpen && (
        <section className="map-ai-popover" aria-label={copy.title}>
          <header className="map-ai-popover__header">
            <div className="map-ai-popover__heading">
              <span className="map-ai-popover__badge" aria-hidden="true">
                ✦ AI
              </span>
              <div>
                <h3 className="map-ai-popover__title">{copy.title}</h3>
                <p className="map-ai-popover__subtitle">{copy.subtitle}</p>
              </div>
            </div>

            <div className="map-ai-popover__controls">
              {messages.length > 0 && (
                <button
                  type="button"
                  className="map-ai-popover__clear"
                  onClick={() => setMessages([])}
                  title="Clear chat"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                className="map-ai-popover__close"
                onClick={() => setIsOpen(false)}
                aria-label="Close Ask the Atlas"
              >
                ×
              </button>
            </div>
          </header>

          <div className="map-ai-popover__messages">
            <div className="map-ai-msg map-ai-msg--assistant">
              <p className="map-ai-msg__text">{copy.welcome}</p>
            </div>

            {messages.length === 0 && (
              <div className="map-ai-samples">
                {copy.samples.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="map-ai-sample-chip"
                    onClick={() => void sendQuestion(sample)}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className={`map-ai-msg map-ai-msg--${msg.role}`}>
                <p className="map-ai-msg__text">{msg.content}</p>
                {msg.actionSummary && (
                  <div className="map-ai-msg__action-bar">
                    <span className="map-ai-msg__action-tag">Map: {msg.actionSummary}</span>
                    <button type="button" className="map-ai-msg__undo" onClick={onUndoAction}>
                      {copy.undoLabel}
                    </button>
                  </div>
                )}
              </div>
            ))}

            {isThinking && (
              <div className="map-ai-msg map-ai-msg--assistant map-ai-msg--thinking">
                <span className="map-ai-dots" aria-label="Thinking">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            className="map-ai-popover__form"
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
          >
            <input
              ref={inputRef}
              type="text"
              className="map-ai-popover__input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.placeholder}
              disabled={isThinking}
            />
            <button
              type="submit"
              className="map-ai-popover__send"
              disabled={isThinking || !input.trim()}
              aria-label="Send question"
            >
              ↑
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
