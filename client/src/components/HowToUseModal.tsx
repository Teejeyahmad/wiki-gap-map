import { useEffect } from 'react';
import { HOW_TO_USE_STRINGS } from '../lib/howToUseStrings';
import type { UiLang } from '../lib/uiStrings';

interface Props {
  isOpen: boolean;
  uiLang: UiLang;
  onUiLangChange: (lang: UiLang) => void;
  onClose: () => void;
}

const GUIDE_LANGS: readonly { code: UiLang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ha', label: 'Hausa' },
  { code: 'yo', label: 'Yorùbá' },
  { code: 'ig', label: 'Igbo' },
  { code: 'pcm', label: 'Pidgin' },
];

export function HowToUseModal({ isOpen, uiLang, onUiLangChange, onClose }: Props) {
  const copy = HOW_TO_USE_STRINGS[uiLang] ?? HOW_TO_USE_STRINGS.en;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="guide-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="guide-modal">
        {/* Sticky Top Bar with Language Switcher & Close Button */}
        <div className="guide-modal__topbar">
          <div className="guide-lang-pills" role="group" aria-label="Guide language">
            {GUIDE_LANGS.map((item) => {
              const active = item.code === uiLang;
              return (
                <button
                  key={item.code}
                  type="button"
                  className={`guide-lang-pill ${active ? 'guide-lang-pill--active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onUiLangChange(item.code)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="guide-modal__close"
            onClick={onClose}
            aria-label={copy.closeAria}
            title={copy.closeAria}
          >
            ×
          </button>
        </div>

        {/* Scrollable Guide Body */}
        <div className="guide-modal__body">
          <header className="guide-hero">
            <span className="guide-hero__kicker">{copy.kicker}</span>
            <h2 id="guide-modal-title" className="guide-hero__title">
              {copy.title}
            </h2>
            <p className="guide-hero__subtitle">{copy.subtitle}</p>
          </header>

          {/* 4-Step Workflow Grid */}
          <section className="guide-section" aria-labelledby="guide-steps-heading">
            <h3 id="guide-steps-heading" className="guide-section__heading">
              {copy.stepsHeading}
            </h3>
            <div className="guide-steps-grid">
              {copy.steps.map((step) => (
                <article key={step.badge} className="guide-step-card">
                  <span className="guide-step-card__badge">{step.badge}</span>
                  <h4 className="guide-step-card__title">{step.title}</h4>
                  <p className="guide-step-card__body">{step.body}</p>
                </article>
              ))}
            </div>
          </section>

          {/* Status Legend + 4-Edition Matrix Explainer */}
          <section className="guide-section" aria-labelledby="guide-legend-heading">
            <h3 id="guide-legend-heading" className="guide-section__heading">
              {copy.legendHeading}
            </h3>
            <p className="guide-section__intro">{copy.legendIntro}</p>

            <div className="guide-status-grid">
              {copy.statuses.map((st) => (
                <div key={st.key} className="guide-status-item">
                  <span
                    className="guide-status-item__dot"
                    style={{ background: `var(--state-${st.key})` }}
                    aria-hidden="true"
                  />
                  <div>
                    <strong className="guide-status-item__label">{st.label}</strong>
                    <p className="guide-status-item__desc">{st.description}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="guide-callout">
              <div className="guide-callout__header">
                <strong>{copy.matrixTipTitle}</strong>
                <div className="edition-matrix" aria-hidden="true">
                  <span className="edition-matrix__cell edition-matrix__cell--covered edition-matrix__cell--current">
                    HA
                  </span>
                  <span className="edition-matrix__cell edition-matrix__cell--open">YO</span>
                  <span className="edition-matrix__cell edition-matrix__cell--confirmed">IG</span>
                  <span className="edition-matrix__cell edition-matrix__cell--open">PCM</span>
                </div>
              </div>
              <p className="guide-callout__body">{copy.matrixTipBody}</p>
            </div>
          </section>

          {/* Workspace & Mobile Shortcuts */}
          <section className="guide-section">
            <h3 className="guide-section__heading">{copy.shortcutsTitle}</h3>
            <ul className="guide-tips-list">
              {copy.shortcuts.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Footer CTA */}
        <footer className="guide-modal__footer">
          <button type="button" className="guide-modal__cta" onClick={onClose}>
            {copy.startButton}
          </button>
        </footer>
      </div>
    </div>
  );
}