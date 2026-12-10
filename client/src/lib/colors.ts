import type { GapState } from '@gapmap/shared';

export type ThemeMode = 'dark' | 'light';

export const STATE_COLORS_BY_THEME: Record<ThemeMode, Record<GapState, string>> = {
  dark: {
    open: '#f87171',      // Luminous coral-red gap beacon
    closed: '#10b981',    // Vibrant emerald coverage
    confirmed: '#3b82f6', // Wikimedia progressive blue
    removed: '#94a3b8',
    existing: '#10b981',
  },
  light: {
    open: '#d73333',      // Official Wikimedia Codex red600
    closed: '#14866d',    // Official Wikimedia Codex green600
    confirmed: '#3366cc', // Official Wikimedia Codex blue600
    removed: '#72777d',
    existing: '#14866d',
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
}

export const MAP_PALETTES: Record<ThemeMode, MapPalette> = {
  dark: {
    canvasBg: '#070b14',
    countryFill: '#111827',
    stateHoverFill: '#1e293b',
    stateStroke: 'rgba(148, 163, 184, 0.22)',
    stateHoverStroke: '#60a5fa',
    borderGlow: 'rgba(51, 102, 204, 0.28)',
    borderLine: '#3b82f6',
    dotStroke: '#070b14',
  },
  light: {
    canvasBg: '#eef2f6',        // Soft cartographic sea/backdrop
    countryFill: '#ffffff',     // Crisp Wikimedia paper land fill
    stateHoverFill: '#eaf3ff',  // Wikimedia Codex progressive blue tint
    stateStroke: '#c8ccd1',     // Wikimedia Codex base70 border
    stateHoverStroke: '#3366cc',
    borderGlow: 'rgba(51, 102, 204, 0.16)',
    borderLine: '#3366cc',
    dotStroke: '#ffffff',
  },
};