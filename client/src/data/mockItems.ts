import { LANGS, type GapItem, type GapState, type Lang } from '@gapmap/shared';

// Development data only. The ids are fake and the states are made up,
// so the UI can be built before the gap builder exists.
const PLACES: ReadonlyArray<readonly [string, number, number, string]> = [
  ['Kano', 12.0022, 8.592, 'Kano'],
  ['Kaduna', 10.5105, 7.4165, 'Kaduna'],
  ['Abuja', 9.0765, 7.3986, 'FCT'],
  ['Lagos', 6.5244, 3.3792, 'Lagos'],
  ['Ibadan', 7.3775, 3.947, 'Oyo'],
  ['Enugu', 6.4584, 7.5464, 'Enugu'],
  ['Port Harcourt', 4.8156, 7.0498, 'Rivers'],
  ['Maiduguri', 11.8311, 13.151, 'Borno'],
  ['Sokoto', 13.0059, 5.2476, 'Sokoto'],
  ['Zaria', 11.0855, 7.7199, 'Kaduna'],
  ['Jos', 9.8965, 8.8583, 'Plateau'],
  ['Benin City', 6.335, 5.6037, 'Edo'],
  ['Calabar', 4.9517, 8.322, 'Cross River'],
  ['Ilorin', 8.4966, 4.5421, 'Kwara'],
  ['Katsina', 12.9908, 7.6018, 'Katsina'],
  ['Owerri', 5.484, 7.0351, 'Imo'],
  ['Abeokuta', 7.1475, 3.3619, 'Ogun'],
  ['Yola', 9.2035, 12.4954, 'Adamawa'],
];

function stateFor(index: number, langIndex: number): GapState {
  return (index + langIndex) % 4 === 0 ? 'closed' : 'open';
}

export const MOCK_ITEMS: GapItem[] = PLACES.map(
  ([label, lat, lng, region], index) => ({
    qid: `mock-${index + 1}`,
    label,
    category: 'settlement',
    lat,
    lng,
    region,
    sitelinks: 10,
    state: Object.fromEntries(
      LANGS.map((lang, langIndex) => [lang, stateFor(index, langIndex)]),
    ) as Record<Lang, GapState>,
  }),
);
