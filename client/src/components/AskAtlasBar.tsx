import { useState } from 'react';
import type { GapState, Lang } from '@gapmap/shared';
import type { GeopoliticalZoneCode } from '../lib/nigerianZones';
import type { UiLang } from '../lib/uiStrings';

type VisibleState = Exclude<GapState, 'existing'>;
type SortMode = 'sitelinks' | 'alpha';

export interface AtlasCopilotResponse {
  lang?: Lang;
  zone?: GeopoliticalZoneCode | 'all';
  region?: string | null;
  category?: string | 'all';
  status?: VisibleState | 'all';
  sortMode?: SortMode;
  searchQuery?: string;
  explanation: string;
  source: 'gemini' | 'fallback';
}

interface Props {
  uiLang: UiLang;
  activeResult: AtlasCopilotResponse | null;
  onApplyCommand: (command: AtlasCopilotResponse) => void;
  onClearCommand: () => void;
  onInputFocus?: () => void;
}

const COPILOT_COPY: Record<
  UiLang,
  {
    badge: string;
    placeholder: string;
    submitAria: string;
    thinking: string;
    prompts: readonly [string, string];
  }
> = {
  en: {
    badge: 'Ask the Atlas',
    placeholder: 'e.g. "Hospitals in North West missing in Hausa"',
    submitAria: 'Run natural-language map filter',
    thinking: 'Routing map filters…',
    prompts: [
      'Hospitals in North West missing in Hausa',
      'Top open landmarks in Lagos for Yorùbá',
    ],
  },
  ha: {
    badge: 'Tambayi Taswira',
    placeholder: 'misali: "Asibitoci a Arewa maso Yamma da babu a Hausa"',
    submitAria: 'Bincika da harshen mutum',
    thinking: 'Ana daidaita taswira…',
    prompts: [
      'Asibitoci a Arewa maso Yamma da babu a Hausa',
      'Makarantu a Kano da ke da giɓi',
    ],
  },
  yo: {
    badge: 'Bi Máàpù',
    placeholder: 'àpẹẹrẹ: "Ilé ìwòsàn ní Lagos tó kù ní Yorùbá"',
    submitAria: 'Lo àlẹ̀mọ́ ọ̀rọ̀',
    thinking: 'Ń ṣètò àlẹ̀mọ́ máàpù…',
    prompts: [
      'Ilé ìwòsàn ní Lagos tó kù ní Yorùbá',
      'Ilé ẹ̀kọ́ ní South West tó ṣí',
    ],
  },
  ig: {
    badge: 'Jụọ Maapụ',
    placeholder: 'dịka: "Ụlọ ọgwụ dị na South East na-efu n’Igbo"',
    submitAria: 'Chọọ site n’ajụjụ',
    thinking: 'Na-ahazi nzacha maapụ…',
    prompts: [
      'Ụlọ ọgwụ dị na South East na-efu n’Igbo',
      'Ụlọ akwụkwọ dị na Anambra nwere oghere',
    ],
  },
  pcm: {
    badge: 'Ask di Atlas',
    placeholder: 'e.g. "Show hospitals for North West wey missing for Hausa"',
    submitAria: 'Filter map with plain talk',
    thinking: 'De set map filters…',
    prompts: [
      'Hospitals for North West wey missing for Hausa',
      'Open landmarks for Lagos inside Pidgin',
    ],
  },
};

export function AskAtlasBar({
  uiLang,
  activeResult,
  onApplyCommand,
  onClearCommand,
  onInputFocus,
}: Props) {
  const [prompt, setPrompt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const copy = COPILOT_COPY[uiLang] ?? COPILOT_COPY.en;

  const runPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSubmitting) return;

    setPrompt(trimmed);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed }),
      });

      if (!res.ok) return;
      const command = (await res.json()) as AtlasCopilotResponse;
      onApplyCommand(command);
    } catch {
      // Fail silently if network is temporarily unreachable
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="atlas-copilot">
      <form
        className="atlas-copilot__form"
        onSubmit={(e) => {
          e.preventDefault();
          void runPrompt(prompt);
        }}
      >
        <span className="atlas-copilot__spark" aria-hidden="true">
          ✦
        </span>
        <input
          type="text"
          className="atlas-copilot__input"
          value={prompt}
          onFocus={onInputFocus}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={isSubmitting ? copy.thinking : copy.placeholder}
          aria-label={copy.badge}
          disabled={isSubmitting}
        />
        <button
          type="submit"
          className="atlas-copilot__submit"
          disabled={isSubmitting || !prompt.trim()}
          aria-label={copy.submitAria}
        >
          {isSubmitting ? '…' : '→'}
        </button>
      </form>

      {activeResult ? (
        <div className="atlas-copilot__active-pill" role="status">
          <span className="atlas-copilot__active-text">
            ✦ {activeResult.explanation}
          </span>
          <button
            type="button"
            className="atlas-copilot__clear"
            onClick={() => {
              setPrompt('');
              onClearCommand();
            }}
            aria-label="Clear AI filter"
          >
            ×
          </button>
        </div>
      ) : (
        <div className="atlas-copilot__suggestions">
          {copy.prompts.map((sample) => (
            <button
              key={sample}
              type="button"
              className="atlas-copilot__chip"
              onClick={() => void runPrompt(sample)}
              disabled={isSubmitting}
            >
              {sample}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}