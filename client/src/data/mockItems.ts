import { LANGS, type GapItem, type GapState, type Lang } from '@gapmap/shared';

// [label, lat, lng, region, category, sitelinks]
const PLACES: ReadonlyArray<readonly [string, number, number, string, string, number]> = [
  // North-West
  ['Kano', 12.0022, 8.592, 'Kano', 'settlement', 42],
  ['Gidan Makama Museum', 11.9958, 8.5167, 'Kano', 'museum', 12],
  ['Kaduna', 10.5105, 7.4165, 'Kaduna', 'settlement', 38],
  ['Ahmadu Bello University', 11.1511, 7.6547, 'Kaduna', 'university', 39],
  ['Kajuru Castle', 10.3175, 7.6744, 'Kaduna', 'landmark', 9],
  ['Katsina', 12.9908, 7.6018, 'Katsina', 'settlement', 31],
  ['Gobarau Minaret', 12.9908, 7.6017, 'Katsina', 'landmark', 14],
  ['Sokoto', 13.0059, 5.2476, 'Sokoto', 'settlement', 36],
  ['Usmanu Danfodiyo University', 13.1286, 5.2039, 'Sokoto', 'university', 19],
  ['Gusau', 12.1628, 6.6745, 'Zamfara', 'settlement', 29],
  ['Argungu', 12.7448, 4.5251, 'Kebbi', 'settlement', 23],
  ['Hadejia-Nguru Wetlands', 12.65, 10.55, 'Jigawa', 'national park', 16],

  // North-Central & FCT
  ['Aso Rock', 9.0833, 7.5361, 'FCT', 'landmark', 34],
  ['Abuja National Mosque', 9.0608, 7.4897, 'FCT', 'landmark', 29],
  ['University of Abuja', 8.9806, 7.1794, 'FCT', 'university', 21],
  ['Zuma Rock', 9.1303, 7.2336, 'Niger', 'landmark', 31],
  ['Kainji Dam', 9.8617, 4.6131, 'Niger', 'landmark', 27],
  ['Jos', 9.8965, 8.8583, 'Plateau', 'settlement', 33],
  ['Shere Hills', 9.95, 9.05, 'Plateau', 'landmark', 11],
  ['Ilorin', 8.4966, 4.5421, 'Kwara', 'settlement', 35],
  ['Owu Waterfalls', 8.2167, 5.1, 'Kwara', 'landmark', 10],
  ['Mount Patti', 7.8083, 6.7333, 'Kogi', 'landmark', 8],
  ['Benue River', 7.7367, 8.5361, 'Benue', 'river', 61],
  ['Farin Ruwa Falls', 9.1444, 8.7639, 'Nasarawa', 'landmark', 11],

  // North-East
  ['Maiduguri', 11.8311, 13.151, 'Borno', 'settlement', 37],
  ['University of Maiduguri', 11.8053, 13.1969, 'Borno', 'university', 20],
  ['Yankari National Park', 9.75, 10.5, 'Bauchi', 'national park', 33],
  ['Yola', 9.2035, 12.4954, 'Adamawa', 'settlement', 28],
  ['Sukur Cultural Landscape', 10.7422, 13.5719, 'Adamawa', 'landmark', 46],
  ['Gashaka-Gumti National Park', 7.35, 11.5, 'Taraba', 'national park', 22],
  ['Dadin Kowa Dam', 10.3214, 11.4819, 'Gombe', 'landmark', 7],
  ['Bade Emirate', 12.8667, 11.05, 'Yobe', 'settlement', 9],

  // South-West
  ['Lagos', 6.5244, 3.3792, 'Lagos', 'settlement', 95],
  ['National Arts Theatre', 6.4767, 3.3692, 'Lagos', 'landmark', 19],
  ['Lekki Conservation Centre', 6.4414, 3.5358, 'Lagos', 'national park', 14],
  ['Ibadan', 7.3775, 3.947, 'Oyo', 'settlement', 58],
  ['University of Ibadan', 7.4443, 3.8995, 'Oyo', 'university', 47],
  ['Abeokuta', 7.1475, 3.3619, 'Ogun', 'settlement', 34],
  ['Olumo Rock', 7.1553, 3.3425, 'Ogun', 'landmark', 21],
  ['Osun-Osogbo Sacred Grove', 7.7564, 4.5522, 'Osun', 'landmark', 52],
  ['Idanre Hill', 7.1058, 5.1014, 'Ondo', 'landmark', 18],
  ['Ikogosi Warm Springs', 7.5833, 4.9833, 'Ekiti', 'landmark', 15],

  // South-East
  ['Enugu', 6.4584, 7.5464, 'Enugu', 'settlement', 39],
  ['University of Nigeria, Nsukka', 6.8672, 7.4083, 'Enugu', 'university', 36],
  ['Ogbunike Caves', 6.1853, 6.8764, 'Anambra', 'landmark', 15],
  ['Owerri', 5.484, 7.0351, 'Imo', 'settlement', 32],
  ['Oguta Lake', 5.7167, 6.8, 'Imo', 'river', 16],
  ['National War Museum, Umuahia', 5.5322, 7.4867, 'Abia', 'museum', 12],
  ['Abakaliki', 6.3249, 8.1137, 'Ebonyi', 'settlement', 37],

  // South-South
  ['Port Harcourt', 4.8156, 7.0498, 'Rivers', 'settlement', 48],
  ['Bonny Island', 4.4333, 7.1667, 'Rivers', 'settlement', 22],
  ['Benin City', 6.335, 5.6037, 'Edo', 'settlement', 45],
  ['Benin City National Museum', 6.3328, 5.6222, 'Edo', 'museum', 14],
  ['Calabar', 4.9517, 8.322, 'Cross River', 'settlement', 40],
  ['Obudu Mountain Resort', 6.3833, 9.3667, 'Cross River', 'landmark', 17],
  ['River Ethiope', 5.7833, 5.9833, 'Delta', 'river', 9],
  ['Ibeno Beach', 4.5417, 7.9833, 'Akwa Ibom', 'landmark', 9],
  ['Oxbow Lake, Yenagoa', 4.9167, 6.2667, 'Bayelsa', 'river', 6],
];

// Weighted distribution across all 5 GapState values
const STATE_PATTERN: readonly GapState[] = [
  'open',
  'open',
  'closed',
  'open',
  'confirmed',
  'open',
  'closed',
  'removed',
  'open',
  'existing',
];

function stateFor(index: number, langIndex: number): GapState {
  return STATE_PATTERN[(index * 3 + langIndex) % STATE_PATTERN.length];
}

export const MOCK_ITEMS: GapItem[] = PLACES.map(
  ([label, lat, lng, region, category, sitelinks], index) => ({
    qid: `mock-${index + 1}`,
    label,
    category,
    lat,
    lng,
    region,
    sitelinks,
    state: Object.fromEntries(
      LANGS.map((lang, langIndex) => [lang, stateFor(index, langIndex)]),
    ) as Record<Lang, GapState>,
  }),
);
