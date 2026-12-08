import { getCachedValue, setCachedValue } from '@/lib/data/cache';
import type { AgriWeatherResponse, WeatherDayPoint } from '@/types';

export interface DistrictCoords {
  district: string;
  state: string;
  latitude: number;
  longitude: number;
}

export const AGRI_WEATHER_DISTRICTS: DistrictCoords[] = [
  { district: 'Nashik', state: 'Maharashtra', latitude: 19.9975, longitude: 73.7898 },
  { district: 'Pune', state: 'Maharashtra', latitude: 18.5204, longitude: 73.8567 },
  { district: 'Nagpur', state: 'Maharashtra', latitude: 21.1458, longitude: 79.0882 },
  { district: 'Latur', state: 'Maharashtra', latitude: 18.4088, longitude: 76.5604 },
  { district: 'Indore', state: 'Madhya Pradesh', latitude: 22.7196, longitude: 75.8577 },
  { district: 'Ludhiana', state: 'Punjab', latitude: 30.901, longitude: 75.8573 },
  { district: 'Karnal', state: 'Haryana', latitude: 29.6857, longitude: 76.9905 },
  { district: 'Guntur', state: 'Andhra Pradesh', latitude: 16.3067, longitude: 80.4365 },
  { district: 'Bengaluru', state: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  { district: 'Jaipur', state: 'Rajasthan', latitude: 26.9124, longitude: 75.7873 },
  { district: 'Ahmedabad', state: 'Gujarat', latitude: 23.0225, longitude: 72.5714 },
  { district: 'Bardhaman', state: 'West Bengal', latitude: 23.2324, longitude: 87.8615 },
];

export function deriveSprayAndHarvestAdvisory(params: {
  windKmh: number;
  rainMm: number;
  tempMaxC: number;
}): string {
  if (params.rainMm >= 5) {
    return 'Hold foliar spraying & sun-drying; cover harvested heaps against rain.';
  }
  if (params.windKmh > 18) {
    return 'High wind drift risk (>18 km/h): avoid herbicide/pesticide spraying today.';
  }
  if (params.tempMaxC >= 37) {
    return 'Heat stress alert: schedule irrigation in early morning or late evening.';
  }
  return 'Favorable dry & calm window for harvesting, grading, and safe crop transport.';
}

export async function fetchDistrictWeather(districtName: string): Promise<AgriWeatherResponse> {
  const match =
    AGRI_WEATHER_DISTRICTS.find(
      (d) => d.district.toLowerCase() === districtName.trim().toLowerCase(),
    ) ?? AGRI_WEATHER_DISTRICTS[0]!;

  const cacheKey = `openmeteo:${match.district.toLowerCase()}`;
  const cached = getCachedValue<AgriWeatherResponse>(cacheKey);
  if (cached) return cached;

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(match.latitude));
  url.searchParams.set('longitude', String(match.longitude));
  url.searchParams.set('current', 'temperature_2m,rain,wind_speed_10m');
  url.searchParams.set(
    'daily',
    'temperature_2m_max,temperature_2m_min,rain_sum,wind_speed_10m_max',
  );
  url.searchParams.set('forecast_days', '5');
  url.searchParams.set('timezone', 'Asia/Kolkata');

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url.toString(), { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const raw = (await res.json()) as {
      current?: { temperature_2m?: number; rain?: number; wind_speed_10m?: number };
      daily?: {
        time?: string[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        rain_sum?: number[];
        wind_speed_10m_max?: number[];
      };
    };

    const times = raw.daily?.time ?? [];
    const daily: WeatherDayPoint[] = times.map((date, idx) => ({
      date,
      tempMaxC: Math.round((raw.daily?.temperature_2m_max?.[idx] ?? 0) * 10) / 10,
      tempMinC: Math.round((raw.daily?.temperature_2m_min?.[idx] ?? 0) * 10) / 10,
      rainMm: Math.round((raw.daily?.rain_sum?.[idx] ?? 0) * 10) / 10,
      windKmh: Math.round((raw.daily?.wind_speed_10m_max?.[idx] ?? 0) * 10) / 10,
    }));

    const currentWind = raw.current?.wind_speed_10m ?? daily[0]?.windKmh ?? 0;
    const currentRain = raw.current?.rain ?? daily[0]?.rainMm ?? 0;
    const todayMax = daily[0]?.tempMaxC ?? raw.current?.temperature_2m ?? 28;

    const result: AgriWeatherResponse = {
      district: match.district,
      latitude: match.latitude,
      longitude: match.longitude,
      source: 'Open-Meteo Live Weather API (open-meteo.com)',
      fetchedAt: new Date().toISOString(),
      isLive: true,
      current: {
        tempC: Math.round((raw.current?.temperature_2m ?? todayMax) * 10) / 10,
        windKmh: Math.round(currentWind * 10) / 10,
        rainMm: Math.round(currentRain * 10) / 10,
        advisory: deriveSprayAndHarvestAdvisory({
          windKmh: currentWind,
          rainMm: currentRain,
          tempMaxC: todayMax,
        }),
      },
      daily,
    };

    setCachedValue(cacheKey, result, 15 * 60 * 1000);
    return result;
  } catch (err) {
    return {
      district: match.district,
      latitude: match.latitude,
      longitude: match.longitude,
      source: 'Open-Meteo Weather API (currently unreachable)',
      fetchedAt: new Date().toISOString(),
      isLive: false,
      fallbackReason:
        err instanceof Error
          ? `Weather service unreachable (${err.message}). No live forecast is fabricated.`
          : 'Weather service unreachable. No live forecast is fabricated.',
      current: null,
      daily: [],
    };
  }
}

export interface GovtSchemeInfo {
  id: string;
  name: string;
  benefit: string;
  eligibility: string;
  officialUrl: string;
  ministry: string;
}

export const GOVT_AGRI_SCHEMES: GovtSchemeInfo[] = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN Samman Nidhi',
    benefit: '₹6,000/year in 3 equal DBT installments directly to farmer bank accounts',
    eligibility: 'Landholding farmer families with Aadhaar-seeded bank accounts',
    officialUrl: 'https://pmkisan.gov.in/',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
  },
  {
    id: 'pmfby',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    benefit: 'Crop loss insurance coverage (1.5% Rabi / 2% Kharif / 5% Horticultural premium)',
    eligibility: 'Loanee & non-loanee farmers notifying sowing before state cutoff',
    officialUrl: 'https://pmfby.gov.in/',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
  },
  {
    id: 'enam',
    name: 'e-NAM (National Agriculture Market)',
    benefit: 'Pan-India electronic auction & transparent FPO assaying across APMC mandis',
    eligibility: 'Farmers & registered FPOs with APMC registration and bank mandate',
    officialUrl: 'https://www.enam.gov.in/',
    ministry: 'SFAC / Ministry of Agriculture',
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card (KCC + Animal Husbandry/Dairy)',
    benefit: 'Short-term crop & dairy working capital at 4% effective interest on timely repayment',
    eligibility: 'Cultivators, tenant farmers, FPO members, and dairy cattle owners',
    officialUrl: 'https://fasalrin.gov.in/',
    ministry: 'Department of Financial Services / NABARD',
  },
  {
    id: 'pm-kusum',
    name: 'PM-KUSUM Solar Pump & Feeder Scheme',
    benefit: 'Up to 60% subsidy support for standalone solar agricultural water pumps',
    eligibility: 'Individual farmers, FPOs, and water user associations',
    officialUrl: 'https://pmkusum.mnre.gov.in/',
    ministry: 'Ministry of New & Renewable Energy',
  },
  {
    id: 'shc',
    name: 'Soil Health Card (SHC)',
    benefit: 'Free NPK + micronutrient lab report and fertilizer dosage advisory per plot',
    eligibility: 'All farmers via local Krishi Vigyan Kendra / state soil testing labs',
    officialUrl: 'https://soilhealth.dac.gov.in/',
    ministry: 'Department of Agriculture & Cooperation',
  },
];
