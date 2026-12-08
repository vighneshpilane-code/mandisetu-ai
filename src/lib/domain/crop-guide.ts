import qrcode from 'qrcode-generator';

export interface CropGuideItem {
  id: string;
  name: string;
  local: string;
  season: 'Kharif' | 'Rabi' | 'Perennial';
  sowing: string;
  duration: string;
  soil: string;
  seed: string;
  water: string;
  yield: string;
  harvestSign: string;
  pests: string;
  tip: string;
  sowMonths: number[];
  harvestMonths: number[];
}

export const CROP_GUIDE_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const MAHARASHTRA_CROPS: CropGuideItem[] = [
  {
    id: 'soybean',
    name: 'Soybean',
    local: 'सोयाबीन',
    season: 'Kharif',
    sowing: '15 Jun – 10 Jul',
    duration: '90–105 days',
    soil: 'Medium-deep black soil, pH 6.0–7.5',
    seed: '65–75 kg/ha | 45 x 5 cm',
    water: '450–650 mm',
    yield: '20–28 q/ha',
    harvestSign: '95% pods turn brown & seeds rattle',
    pests: 'Girdle beetle, pod borer, stem fly',
    tip: 'Treat seed with Rhizobium + PSB before sowing after 75mm monsoon rain.',
    sowMonths: [5, 6],
    harvestMonths: [8, 9],
  },
  {
    id: 'jowar',
    name: 'Jowar (Sorghum)',
    local: 'ज्वारी',
    season: 'Rabi',
    sowing: '15 Sep – 15 Oct (Rabi) / Jun (Kharif)',
    duration: '110–125 days',
    soil: 'Deep black Vertisol, pH 6.5–8.0',
    seed: '10–12 kg/ha | 45 x 15 cm',
    water: '350–500 mm',
    yield: '15–25 q/ha (rain-fed)',
    harvestSign: 'Hard milky-free grain & yellowing stalks',
    pests: 'Shoot fly, stem borer, grain mold',
    tip: 'Early Rabi sowing in mid-September captures residual moisture best.',
    sowMonths: [5, 8, 9],
    harvestMonths: [0, 1, 9],
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    local: 'ऊस',
    season: 'Perennial',
    sowing: 'Oct–Nov (Pre-seasonal) / Jan–Feb (Suru)',
    duration: '12–16 months',
    soil: 'Deep well-drained loamy soil, pH 6.5–7.8',
    seed: '25,000–30,000 2-bud setts/ha | 120 x 30 cm',
    water: '1,600–2,200 mm',
    yield: '90–125 t/ha',
    harvestSign: 'Brix 18–20%, metallic ring on cane knock',
    pests: 'Early shoot borer, woolly aphid, pyrilla',
    tip: 'Use trash mulching & drip fertigation to cut water use by ~35%.',
    sowMonths: [0, 1, 9, 10],
    harvestMonths: [0, 1, 2, 10, 11],
  },
  {
    id: 'onion',
    name: 'Onion',
    local: 'कांदा',
    season: 'Rabi',
    sowing: 'Oct–Nov (Rangda/Rabi) / Jun–Jul (Kharif)',
    duration: '110–130 days',
    soil: 'Well-drained sandy loam, pH 6.0–7.5',
    seed: '8–10 kg/ha nursery | 15 x 10 cm',
    water: '550–700 mm',
    yield: '220–320 q/ha',
    harvestSign: '50–70% neck fall & tops turn yellow',
    pests: 'Thrips, purple blotch, Stemphylium blight',
    tip: 'Stop irrigation 12–15 days before lifting and cure bulbs in shade for 15 days.',
    sowMonths: [5, 6, 9, 10],
    harvestMonths: [2, 3, 9, 10],
  },
  {
    id: 'pomegranate',
    name: 'Pomegranate',
    local: 'डाळिंब',
    season: 'Perennial',
    sowing: 'Jun–Aug or Jan–Feb (Bahar pruning)',
    duration: 'Perennial (harvest 160–180d post-bahar)',
    soil: 'Light to medium loamy, pH 6.5–7.5',
    seed: '740 plants/ha | 4.5 x 3.0 m',
    water: '800–1,100 mm',
    yield: '12–18 t/ha (mature orchard)',
    harvestSign: 'Deep red skin & crisp metallic tap sound',
    pests: 'Bacterial blight (Telya), fruit borer, thrips',
    tip: 'Maintain orchard sanitation & copper hygiene between bahar rests.',
    sowMonths: [0, 1, 5, 6],
    harvestMonths: [2, 3, 7, 8, 9],
  },
  {
    id: 'tur',
    name: 'Tur (Pigeon Pea)',
    local: 'तूर',
    season: 'Kharif',
    sowing: '15 Jun – 15 Jul',
    duration: '155–180 days',
    soil: 'Well-drained loam/black soil, pH 6.0–7.5',
    seed: '12–15 kg/ha | 90 x 20 cm',
    water: '500–700 mm',
    yield: '12–20 q/ha',
    harvestSign: '80% pods dry brown & rattle',
    pests: 'Pod borer (Helicoverpa), pod fly, wilt',
    tip: 'Nipping main stem at 35–40 days boosts side branches and pod count.',
    sowMonths: [5, 6],
    harvestMonths: [0, 11],
  },
];

export function buildCropAsciiInfoCard(crop: CropGuideItem, region = 'Maharashtra'): string {
  const lines = [
    `${crop.name} (${crop.season}, ${region})`,
    `Sow: ${crop.sowing} | Dur: ${crop.duration}`,
    `Seed: ${crop.seed}`,
    `Water: ${crop.water} | Yield: ${crop.yield}`,
    `Harvest: ${crop.harvestSign}`,
    `Pests: ${crop.pests}`,
    `Tip: ${crop.tip}`,
  ];
  const text = lines.join('\n');
  return text.length > 395 ? `${text.slice(0, 392)}...` : text;
}

export function generateQrSvgMarkup(payload: string, cellSize = 4): string {
  const qr = qrcode(0, 'M');
  qr.addData(payload);
  qr.make();
  return qr.createSvgTag({ cellSize, margin: 0 });
}
