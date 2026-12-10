import type { GapState } from '@gapmap/shared';

export type ThemeMode = 'dark' | 'light';

export const STATE_COLORS_BY_THEME: Record<ThemeMode, Record<GapState, string>> = {
  light: {
    open: '#c83228', // Vermilion survey red — high contrast on archival paper
    closed: '#0f7a5c', // Nigerian forest/survey emerald green
    confirmed: '#2455a4', // Wikimedia archival cobalt blue
    removed: '#767168', // Warm archival stone gray
    existing: '#0f7a5c',
  },
  dark: {
    open: '#ef5b50', // Crisp coral-vermilion without neon bloom
    closed: '#22b087', // Balanced emerald coverage
    confirmed: '#6d9eeb', // Wikimedia slate-blue ink
    removed: '#8b929a',
    existing: '#22b087',
  },
};

export interface MapPalette {
  canvasBg: string;
  countryFill: string;
  stateHoverFill: string;
  stateStroke: string;
  stateHoverStroke: string;
  borderGlow: string;
  borderLine: string;
  dotStroke: string;
  graticuleLine: string;
  graticuleText: string;
  labelText: string;
  labelHalo: string;
}

export const MAP_PALETTES: Record<ThemeMode, MapPalette> = {
  light: {
    canvasBg: '#ece7dc', // Archival cartographic parchment surround
    countryFill: '#fffdf9', // Crisp survey-sheet paper land fill
    stateHoverFill: '#eaf1fa', // Subtle Wikimedia archival blue wash
    stateStroke: '#cbc3b4', // Warm surveyor rule between states
    stateHoverStroke: '#2455a4',
    borderGlow: 'rgba(30, 34, 38, 0.10)', // Grounding ink shadow (no neon glow)
    borderLine: '#1e2226', // Sharp carbon-ink national boundary
    dotStroke: '#fffdf9', // Crisp paper cutout ring around pins
    graticuleLine: 'rgba(30, 34, 38, 0.08)',
    graticuleText: '#6e685f',
    labelText: '#4a463f',
    labelHalo: '#fffdf9',
  },
  dark: {
    canvasBg: '#111316', // Matte survey charcoal (replaces AI-slop navy)
    countryFill: '#191c20', // Elevated warm-charcoal land plate
    stateHoverFill: '#232830', // Subtle slate highlight
    stateStroke: '#2e333b', // Clean hairline state boundary
    stateHoverStroke: '#6d9eeb',
    borderGlow: 'rgba(0, 0, 0, 0.35)',
    borderLine: '#8f96a0', // Silver-ink national boundary
    dotStroke: '#191c20',
    graticuleLine: 'rgba(226, 222, 213, 0.07)',
    graticuleText: '#8b929a',
    labelText: '#a1a8b0',
    labelHalo: '#191c20',
  },
};
