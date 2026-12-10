// One list of languages, shared by the server and the browser.
// The type is derived from the list, so adding a language here updates both sides.
export const LANGS = ['ha', 'yo', 'ig', 'pcm'] as const;
export type Lang = (typeof LANGS)[number];

export const LANGUAGE_NAMES: Record<Lang, string> = {
  ha: 'Hausa',
  yo: 'Yoruba',
  ig: 'Igbo',
  pcm: 'Nigerian Pidgin',
};

export type GapState = 'open' | 'closed' | 'confirmed' | 'removed' | 'existing';

// export interface GapItem {
//   qid: string;
//   label: string;
//   category: string;
//   lat: number;
//   lng: number;
//   region: string | null | undefined;
//   sitelinks: number;
//   state: Record<Lang, GapState>;
// }


export interface GapItem {
  qid: string;
  label: string;
  category: string;
  lat: number;
  lng: number;
  region?: string;
  sitelinks: number;
  enUrl?: string;
  urls?: Partial<Record<Lang, string>>;
  state: Record<Lang, GapState>;
}

export interface GapChangeEvent {
  type: 'change';
  qid: string;
  lang: Lang;
  state: GapState;
  url?: string;
  timestamp: string;
}


// Messages the server sends to the browser.
export type ServerMessage =
  | { type: 'snapshot'; takenAt: string; items: GapItem[] }
  | { type: 'change'; qid: string; lang: Lang; state: GapState; at: string };

export type ChangeMessage = Extract<ServerMessage, { type: 'change' }>;
