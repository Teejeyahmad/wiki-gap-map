export type GeopoliticalZoneCode = 'NC' | 'NE' | 'NW' | 'SE' | 'SS' | 'SW';

export interface GeopoliticalZoneMeta {
  code: GeopoliticalZoneCode;
  name: string;
  shortName: string;
}

export const GEOPOLITICAL_ZONES: readonly GeopoliticalZoneMeta[] = [
  { code: 'NC', name: 'North Central', shortName: 'N-Central' },
  { code: 'NE', name: 'North East', shortName: 'N-East' },
  { code: 'NW', name: 'North West', shortName: 'N-West' },
  { code: 'SE', name: 'South East', shortName: 'S-East' },
  { code: 'SS', name: 'South South', shortName: 'S-South' },
  { code: 'SW', name: 'South West', shortName: 'S-West' },
] as const;

const STATE_TO_ZONE: Record<string, GeopoliticalZoneCode> = {
  // North Central (6 states + FCT)
  benue: 'NC',
  kogi: 'NC',
  kwara: 'NC',
  nasarawa: 'NC',
  nassarawa: 'NC',
  niger: 'NC',
  plateau: 'NC',
  fct: 'NC',

  // North East (6 states)
  adamawa: 'NE',
  bauchi: 'NE',
  borno: 'NE',
  gombe: 'NE',
  taraba: 'NE',
  yobe: 'NE',

  // North West (7 states)
  jigawa: 'NW',
  kaduna: 'NW',
  kano: 'NW',
  katsina: 'NW',
  kebbi: 'NW',
  sokoto: 'NW',
  zamfara: 'NW',

  // South East (5 states)
  abia: 'SE',
  anambra: 'SE',
  ebonyi: 'SE',
  enugu: 'SE',
  imo: 'SE',

  // South South (6 states)
  'akwa ibom': 'SS',
  bayelsa: 'SS',
  'cross river': 'SS',
  delta: 'SS',
  edo: 'SS',
  rivers: 'SS',

  // South West (6 states)
  ekiti: 'SW',
  lagos: 'SW',
  ogun: 'SW',
  ondo: 'SW',
  osun: 'SW',
  oyo: 'SW',
};

// Normalizes state names across GeoJSON & Wikidata sources
export function normalizeStateName(raw?: string | null): string {
  if (!raw) return '';

  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+state$/i, '')
    .replace(/\s+/g, ' ');

  if (
    cleaned === 'federal capital territory' ||
    cleaned === 'abuja federal capital territory' ||
    cleaned === 'fct' ||
    cleaned === 'abuja' ||
    cleaned === 'fct abuja'
  ) {
    return 'fct';
  }

  return cleaned;
}

export function getGeopoliticalZone(rawState?: string | null): GeopoliticalZoneCode | null {
  const key = normalizeStateName(rawState);
  if (!key) return null;
  return STATE_TO_ZONE[key] ?? null;
}

export function getZoneName(code: GeopoliticalZoneCode): string {
  return GEOPOLITICAL_ZONES.find((z) => z.code === code)?.name ?? code;
}