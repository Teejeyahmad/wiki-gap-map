import type { GapState } from '@gapmap/shared';

export type ThemeMode = 'dark' | 'light';
export type VisibleGapState = Exclude<GapState, 'existing'>;

// MapLibre paints on a canvas and cannot read CSS variables, so the same
// colours live here too. Keep this file and tokens.css in sync.
export const STATE_COLORS_BY_THEME: Record<
  ThemeMode,
  Record<VisibleGapState, string>
> = {
  dark: {
    open: '#e5604f',
    closed: '#4cc38a',
    confirmed: '#2f9e6f',
    removed: '#8b8d98',
  },
  light: {
    open: '#d73333',
    closed: '#14866d',
    confirmed: '#0e6552',
    removed: '#72777d',
  },
};

export interface MapThemePalette {
  canvasBg: string;
  countryFill: string;
  stateStroke: string;
  stateHoverFill: string;
  stateHoverStroke: string;
  borderGlow: string;
  borderLine: string;
  dotStroke: string;
}

export const MAP_PALETTES: Record<ThemeMode, MapThemePalette> = {
  dark: {
    canvasBg: '#0e1116',
    countryFill: '#161b22',
    stateStroke: '#303843',
    stateHoverFill: '#1f2b3d',
    stateHoverStroke: '#58a6ff',
    borderGlow: 'rgba(88, 166, 255, 0.22)',
    borderLine: '#58a6ff',
    dotStroke: '#0e1116',
  },
  light: {
    canvasBg: '#f8f9fa',
    countryFill: '#ffffff',
    stateStroke: '#a2a9b1',
    stateHoverFill: '#eaf3ff',
    stateHoverStroke: '#3366cc',
    borderGlow: 'rgba(51, 102, 204, 0.18)',
    borderLine: '#2a4b8d',
    dotStroke: '#ffffff',
  },
};