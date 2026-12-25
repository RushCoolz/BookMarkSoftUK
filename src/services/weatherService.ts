import { WeatherData, LocationData, ActivitySuitability, CommuterTransitImpact, HourlyForecastItem, DailyForecastItem } from '../types/weather';

export const DEFAULT_LOCATION: LocationData = {
  id: 'london-uk',
  name: 'London',
  region: 'Greater London',
  country: 'United Kingdom',
  countryCode: 'GB',
  latitude: 51.5074,
  longitude: -0.1278,
  elevation: 25,
  timezone: 'Europe/London'
};

export const POPULAR_LOCATIONS: LocationData[] = [
  { id: 'lon', name: 'London', region: 'Greater London', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' },
  { id: 'edi', name: 'Edinburgh', region: 'Scotland', country: 'United Kingdom', latitude: 55.9533, longitude: -3.1883, timezone: 'Europe/London' },
  { id: 'man', name: 'Manchester', region: 'North West', country: 'United Kingdom', latitude: 53.4808, longitude: -2.2426, timezone: 'Europe/London' },
  { id: 'bham', name: 'Birmingham', region: 'West Midlands', country: 'United Kingdom', latitude: 52.4862, longitude: -1.8904, timezone: 'Europe/London' },
  { id: 'nyc', name: 'New York', region: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060, timezone: 'America/New_York' },
  { id: 'tok', name: 'Tokyo', region: 'Kanto', country: 'Japan', latitude: 35.6762, longitude: 139.6503, timezone: 'Asia/Tokyo' },
  { id: 'zur', name: 'Zurich', region: 'Canton Zurich', country: 'Switzerland', latitude: 47.3769, longitude: 8.5417, timezone: 'Europe/Zurich' },
  { id: 'syd', name: 'Sydney', region: 'New South Wales', country: 'Australia', latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney' },
  { id: 'reyk', name: 'Reykjavik', region: 'Capital Region', country: 'Iceland', latitude: 64.1466, longitude: -21.9426, timezone: 'Atlantic/Reykjavik' }
];

export interface WmoCodeInfo {
  description: string;
  category: 'clear' | 'partly-cloudy' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'thunderstorm';
  icon: string;
}

export function decodeWmoCode(code: number, isDay = 1): WmoCodeInfo {
  switch (code) {
    case 0:
      return {
        description: isDay ? 'Clear Sky' : 'Clear Night',
        category: 'clear',
        icon: isDay ? 'Sun' : 'Moon'
      };
    case 1:
      return {
        description: isDay ? 'Mainly Sunny' : 'Mainly Clear Night',
        category: 'clear',
        icon: isDay ? 'SunMedium' : 'MoonStar'
      };
    case 2:
      return {
        description: 'Partly Cloudy',
        category: 'partly-cloudy',
        icon: isDay ? 'CloudSun' : 'CloudMoon'
      };
    case 3:
      return {
        description: 'Overcast',
        category: 'cloudy',
        icon: 'Cloud'
      };
    case 45:
    case 48:
      return {
        description: code === 48 ? 'Depositing Rime Fog' : 'Mist & Fog',
        category: 'fog',
        icon: 'CloudFog'
      };
    case 51:
    case 53:
    case 55:
      return {
        description: code === 51 ? 'Light Drizzle' : code === 53 ? 'Moderate Drizzle' : 'Dense Drizzle',
        category: 'drizzle',
        icon: 'CloudDrizzle'
      };
    case 56:
    case 57:
      return {
        description: 'Freezing Drizzle',
        category: 'drizzle',
        icon: 'CloudSnow'
      };
    case 61:
      return {
        description: 'Slight Rain',
        category: 'rain',
        icon: 'CloudRain'
      };
    case 63:
      return {
        description: 'Moderate Rain',
        category: 'rain',
        icon: 'CloudRain'
      };
    case 65:
      return {
        description: 'Heavy Rain',
        category: 'rain',
        icon: 'CloudRain'
      };
    case 66:
    case 67:
      return {
        description: 'Freezing Rain',
        category: 'rain',
        icon: 'CloudSnow'
      };
    case 71:
    case 73:
    case 75:
      return {
        description: code === 71 ? 'Slight Snowfall' : code === 73 ? 'Moderate Snow' : 'Heavy Snowfall',
        category: 'snow',
        icon: 'Snowflake'
      };
    case 77:
      return {
        description: 'Snow Grains',
        category: 'snow',
        icon: 'Snowflake'
      };
    case 80:
    case 81:
    case 82:
      return {
        description: code === 80 ? 'Passing Showers' : code === 81 ? 'Moderate Showers' : 'Violent Rain Showers',
        category: 'rain',
        icon: 'CloudRain'
      };
    case 85:
    case 86:
      return {
        description: 'Snow Showers',
        category: 'snow',
        icon: 'CloudSnow'
      };
    case 95:
      return {
        description: 'Thunderstorm',
        category: 'thunderstorm',
        icon: 'CloudLightning'
      };
    case 96:
    case 99:
      return {
        description: 'Thunderstorm with Hail',
        category: 'thunderstorm',
        icon: 'CloudLightning'
      };
    default:
      return {
        description: 'Variable Weather',
        category: 'cloudy',
        icon: 'Cloud'
      };
  }
}

// Hyperlocal search using Open-Meteo Geocoding & UK postcodes.io
export async function searchLocations(query: string): Promise<LocationData[]> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return [];

  // Check if query is a UK Postcode (e.g. SW1A 1AA, M1, EC2A)
  const ukPostcodeRegex = /^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9]?[A-Z]{0,2}$/i;
  if (ukPostcodeRegex.test(trimmed)) {
    try {
      const pcRes = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(trimmed)}`);
      if (pcRes.ok) {
        const pcData = await pcRes.json();
        if (pcData.result) {
          const r = pcData.result;
          return [{
            id: `pc-${r.postcode}`,
            name: `${r.postcode} (${r.admin_district || r.parish || 'UK'})`,
            region: r.region || r.european_electoral_region || r.admin_county || 'United Kingdom',
            country: 'United Kingdom',
            countryCode: 'GB',
            latitude: r.latitude,
            longitude: r.longitude,
            postcode: r.postcode,
            timezone: 'Europe/London'
          }];
        }
      }
    } catch {
      // Fallback to standard geocoding
    }
  }

  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=en&format=json`);
    if (!res.ok) throw new Error('Geocoding failed');
    const data = await res.json();
    if (!data.results || !data.results.length) return [];

    return data.results.map((item: any) => ({
      id: `${item.id || item.name}-${item.latitude}-${item.longitude}`,
      name: item.name,
      region: item.admin1 || item.admin2 || item.admin3 || '',
      country: item.country || '',
      countryCode: item.country_code || '',
      latitude: item.latitude,
      longitude: item.longitude,
      elevation: item.elevation,
      timezone: item.timezone || 'auto'
    }));
  } catch (err) {
    console.error('Location search error:', err);
    return [];
  }
}

// Reverse Geocoding from coordinates
export async function reverseGeocode(lat: number, lon: number): Promise<LocationData> {
  // About a kilometre is close enough for weather, so the exact spot never leaves the device.
  const latitude = Math.round(lat * 100) / 100, longitude = Math.round(lon * 100) / 100;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=12&addressdetails=1`
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const cityName = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || 'Your location';
      return {
        id: `geo-${latitude}-${longitude}`,
        name: cityName,
        region: addr.state || addr.county || '',
        country: addr.country || '',
        countryCode: addr.country_code ? addr.country_code.toUpperCase() : '',
        latitude,
        longitude
      };
    }
  } catch (err) {
    console.warn('Reverse geocoding fallback:', err);
  }

  return {
    id: `geo-${latitude}-${longitude}`,
    name: 'Your location',
    country: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
    latitude,
    longitude
  };
}

// Fetch Full Comprehensive Weather Data
/** The service answered, but has no room for this visitor right now. The connection is fine. */
export class Busy extends Error {}

export async function fetchFullWeather(location: LocationData): Promise<WeatherData> {
  const { latitude, longitude, timezone = 'auto' } = location;

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,rain,showers,snowfall,weather_code,pressure_msl,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,shortwave_radiation,direct_radiation,diffuse_radiation,freezing_level_height&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_hours,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&timezone=${encodeURIComponent(timezone)}&forecast_days=10`;

  const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=european_aqi,us_aqi,pm10,pm2_5,nitrogen_dioxide,ozone,alder_pollen,birch_pollen,grass_pollen,ragweed_pollen,mugwort_pollen,olive_pollen&timezone=${encodeURIComponent(timezone)}`;

  const [weatherRes, aqiRes] = await Promise.allSettled([
    fetch(weatherUrl, { signal: AbortSignal.timeout(12000) }).then(r => { if (r.status === 429 || r.status >= 500) throw new Busy(); return r.json(); }),
    fetch(aqiUrl, { signal: AbortSignal.timeout(8000) }).then(r => r.json())
  ]);

  if (weatherRes.status === 'rejected' && weatherRes.reason instanceof Busy) throw weatherRes.reason;
  if (weatherRes.status !== 'fulfilled' || !weatherRes.value?.current) {
    throw new Error('Failed to retrieve forecast data.');
  }

  const wData = weatherRes.value;
  const aqiData = aqiRes.status === 'fulfilled' ? aqiRes.value?.current : null;

  const nowIso = new Date().toISOString();

  // Find current hour index to derive uv index for current
  const currentHourStr = (wData.current.time || '').slice(0, 13);
  let currentUv = 0;
  if (wData.hourly?.time) {
    const idx = wData.hourly.time.findIndex((t: string) => t.startsWith(currentHourStr));
    if (idx !== -1 && wData.hourly.uv_index) {
      currentUv = wData.hourly.uv_index[idx] || 0;
    }
  }

  // A row is only used when the service sent every main reading for it. A gap is never filled with a guess.
  const has = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), H = wData.hourly ?? {}, D = wData.daily ?? {};
  const whole = (from: Record<string, unknown[]>, names: string[], i: number) => names.every((n) => has(from[n]?.[i]));
  const HOUR = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'precipitation_probability', 'precipitation', 'weather_code', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'cloud_cover', 'uv_index'];
  const DAY = ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_sum', 'wind_gusts_10m_max'];
  // The next 8 days, so every day in the list can be opened hour by hour.
  const hourlyItems: HourlyForecastItem[] = [], start = Math.max(0, (H.time ?? []).findIndex((t: string) => t >= currentHourStr));
  for (let i = start; i < Math.min(H.time?.length ?? 0, start + 192); i++) {
    if (!whole(H, HOUR, i)) break; // The hours must follow each other without a hole.
    const t = H.temperature_2m[i], rh = H.relative_humidity_2m[i], g = (17.27 * t) / (237.7 + t) + Math.log(Math.max(1, rh) / 100), opt = (n: string) => (has(H[n]?.[i]) ? H[n][i] : undefined);
    hourlyItems.push({
      time: H.time[i], temperature: t, apparentTemperature: H.apparent_temperature[i], relativeHumidity: rh, dewPoint: opt('dew_point_2m') ?? (237.7 * g) / (17.27 - g), precipitationProbability: H.precipitation_probability[i], precipitation: H.precipitation[i], weatherCode: H.weather_code[i],
      windSpeed: H.wind_speed_10m[i], windDirection: H.wind_direction_10m[i], windGusts: H.wind_gusts_10m[i], cloudCover: H.cloud_cover[i], cloudCoverLow: opt('cloud_cover_low'), cloudCoverMid: opt('cloud_cover_mid'), cloudCoverHigh: opt('cloud_cover_high'),
      visibility: has(H.visibility?.[i]) ? H.visibility[i] / 1000 : null, uvIndex: H.uv_index[i], pressureMsl: opt('pressure_msl'), shortwaveRadiation: opt('shortwave_radiation'), directRadiation: opt('direct_radiation'), diffuseRadiation: opt('diffuse_radiation'), freezingLevelHeight: opt('freezing_level_height'),
    });
  }
  const dailyItems: DailyForecastItem[] = [];
  (D.time ?? []).forEach((date: string, i: number) => {
    if (!whole(D, DAY, i) || !D.sunrise?.[i] || !D.sunset?.[i]) return;
    const or = (n: string) => (has(D[n]?.[i]) ? D[n][i] : NaN);
    dailyItems.push({ date, weatherCode: D.weather_code[i], temperatureMax: D.temperature_2m_max[i], temperatureMin: D.temperature_2m_min[i], apparentTemperatureMax: or('apparent_temperature_max'), apparentTemperatureMin: or('apparent_temperature_min'), precipitationSum: D.precipitation_sum[i], precipitationProbabilityMax: or('precipitation_probability_max'), windSpeedMax: or('wind_speed_10m_max'), windGustsMax: D.wind_gusts_10m_max[i], windDirectionDominant: or('wind_direction_10m_dominant'), sunrise: D.sunrise[i], sunset: D.sunset[i], uvIndexMax: or('uv_index_max') });
  });
  if (!has(wData.current.temperature_2m) || hourlyItems.length < 25 || !dailyItems.length) throw new Error('The forecast has holes in it.');

  return {
    location,
    timezone: wData.timezone || timezone,
    lastUpdated: nowIso,
    current: {
      time: wData.current.time,
      temperature: wData.current.temperature_2m,
      apparentTemperature: wData.current.apparent_temperature,
      relativeHumidity: wData.current.relative_humidity_2m,
      precipitation: wData.current.precipitation,
      rain: wData.current.rain,
      showers: wData.current.showers,
      snowfall: wData.current.snowfall,
      weatherCode: wData.current.weather_code,
      cloudCover: wData.current.cloud_cover,
      pressureMsl: wData.current.pressure_msl,
      surfacePressure: wData.current.surface_pressure,
      windSpeed: wData.current.wind_speed_10m,
      windDirection: wData.current.wind_direction_10m,
      windGusts: wData.current.wind_gusts_10m,
      isDay: wData.current.is_day,
      uvIndex: currentUv
    },
    hourly: hourlyItems,
    daily: dailyItems,
    airQuality: typeof aqiData?.european_aqi === 'number' ? {
      time: aqiData.time,
      europeanAqi: aqiData.european_aqi,
      usAqi: aqiData.us_aqi ?? 0,
      pm10: aqiData.pm10 ?? 0,
      pm25: aqiData.pm2_5 ?? 0,
      nitrogenDioxide: aqiData.nitrogen_dioxide ?? 0,
      ozone: aqiData.ozone ?? 0,
      alderPollen: aqiData.alder_pollen,
      birchPollen: aqiData.birch_pollen,
      grassPollen: aqiData.grass_pollen,
      ragweedPollen: aqiData.ragweed_pollen,
      mugwortPollen: aqiData.mugwort_pollen,
      olivePollen: aqiData.olive_pollen
    } : undefined
  };
}

// Calculate Outdoor & Event Suitability for Sports, Leisure, and Occasions
export function calculateActivitySuitability(weather: WeatherData): ActivitySuitability[] {
  const { current, hourly } = weather;
  const temp = current.temperature;
  const rainProb = hourly[0]?.precipitationProbability ?? (current.precipitation > 0 ? 90 : 15);
  const windKmh = current.windSpeed;
  const gustsKmh = current.windGusts;
  const clouds = current.cloudCover;

  // 1. Golf Suitability
  let golfScore = 85;
  if (rainProb > 40) golfScore -= (rainProb - 40) * 0.9;
  if (current.precipitation > 0) golfScore -= 35;
  if (gustsKmh > 35) golfScore -= (gustsKmh - 35) * 1.4;
  if (temp < 8) golfScore -= (8 - temp) * 3;
  if (temp > 32) golfScore -= (temp - 32) * 3;
  golfScore = Math.max(10, Math.min(100, Math.round(golfScore)));

  // 2. Running & Cycling
  let runScore = 90;
  if (temp >= 12 && temp <= 20) runScore += 5;
  else if (temp > 24) runScore -= (temp - 24) * 4;
  else if (temp < 5) runScore -= (5 - temp) * 3;
  if (windKmh > 25) runScore -= (windKmh - 25) * 1.2;
  if (current.precipitation > 0) runScore -= 25;
  runScore = Math.max(15, Math.min(100, Math.round(runScore)));

  // 3. Boating & Sailing
  let boatScore = 78;
  if (windKmh >= 12 && windKmh <= 30) boatScore += 12; // Ideal breeze
  if (windKmh < 6) boatScore -= 18; // Doldrums
  if (gustsKmh > 45) boatScore -= (gustsKmh - 45) * 2.2; // Gale risks
  if (current.precipitation > 2) boatScore -= 30;
  boatScore = Math.max(10, Math.min(100, Math.round(boatScore)));

  // 4. Outdoor Weddings, Dining & Picnics
  let eventScore = 92;
  if (rainProb > 20) eventScore -= rainProb * 0.8;
  if (current.precipitation > 0) eventScore -= 45;
  if (windKmh > 24) eventScore -= (windKmh - 24) * 1.5;
  if (temp < 16) eventScore -= (16 - temp) * 3;
  if (clouds > 80) eventScore -= 10;
  eventScore = Math.max(5, Math.min(100, Math.round(eventScore)));

  // 5. Stargazing & Astronomy
  let starScore = 100 - clouds;
  if (current.precipitation > 0) starScore = 5;
  if (current.isDay) starScore = Math.min(starScore, 20); // Daytime is poor
  starScore = Math.max(5, Math.min(100, Math.round(starScore)));

  // 6. Drone & UAV Flight
  let droneScore = 95;
  if (gustsKmh > 30) droneScore -= (gustsKmh - 30) * 2.5;
  if (current.precipitation > 0) droneScore -= 50;
  if (current.cloudCover > 90) droneScore -= 10;
  droneScore = Math.max(10, Math.min(100, Math.round(droneScore)));

  const getRating = (s: number): 'Excellent' | 'Good' | 'Fair' | 'Poor' => {
    if (s >= 80) return 'Excellent';
    if (s >= 65) return 'Good';
    if (s >= 45) return 'Fair';
    return 'Poor';
  };

  return [
    {
      id: 'golf',
      name: 'Golf & Lawn Sports',
      category: 'sports',
      score: golfScore,
      rating: getRating(golfScore),
      summary: golfScore >= 70 ? 'Greens playing firm with manageable breeze' : 'Wet turf and wind deflection require clubbing up',
      bestWindow: '10:00 - 15:00',
      factors: [
        { name: 'Wind Stability', status: gustsKmh > 35 ? 'adverse' : gustsKmh > 20 ? 'moderate' : 'optimal', detail: `${Math.round(windKmh)} km/h (${Math.round(gustsKmh)} km/h gusts)` },
        { name: 'Rain Interruption', status: rainProb > 40 ? 'adverse' : rainProb > 20 ? 'moderate' : 'optimal', detail: `${rainProb}% precipitation probability` },
        { name: 'Thermal Comfort', status: temp >= 14 && temp <= 24 ? 'optimal' : 'moderate', detail: `${Math.round(temp)}°C ambient temperature` }
      ]
    },
    {
      id: 'running',
      name: 'Running & Cycling',
      category: 'sports',
      score: runScore,
      rating: getRating(runScore),
      summary: runScore >= 75 ? 'Prime cardiovascular aerobic conditions' : 'Pavement spray and headwind increase exertion',
      bestWindow: '07:00 - 10:30',
      factors: [
        { name: 'Heart Rate Strain', status: temp > 24 ? 'adverse' : 'optimal', detail: `Feels like ${Math.round(current.apparentTemperature)}°C` },
        { name: 'Road Friction', status: current.precipitation > 0 ? 'adverse' : 'optimal', detail: current.precipitation > 0 ? 'Damp road surface' : 'Dry asphalt' },
        { name: 'Headwind Factor', status: windKmh > 25 ? 'moderate' : 'optimal', detail: `${getWindCompassDirection(current.windDirection)} at ${Math.round(windKmh)} km/h` }
      ]
    },
    {
      id: 'events',
      name: 'Outdoor Weddings & Events',
      category: 'events',
      score: eventScore,
      rating: getRating(eventScore),
      summary: eventScore >= 75 ? 'High confidence for marquee and lawn gatherings' : 'Consider covered backup plan for guest comfort',
      bestWindow: '12:00 - 18:00',
      factors: [
        { name: 'Dry Window Confidence', status: rainProb < 20 ? 'optimal' : rainProb < 45 ? 'moderate' : 'adverse', detail: `${100 - rainProb}% rain-free confidence` },
        { name: 'Guest Breeze Comfort', status: windKmh < 20 ? 'optimal' : 'moderate', detail: windKmh < 20 ? 'Gentle light air' : 'Noticeable breeze' },
        { name: 'Natural Light', status: clouds < 60 ? 'optimal' : 'moderate', detail: `${clouds}% cloud cover photography index` }
      ]
    },
    {
      id: 'boating',
      name: 'Boating, Sailing & Watersports',
      category: 'leisure',
      score: boatScore,
      rating: getRating(boatScore),
      summary: boatScore >= 70 ? 'Steady sailing pressure with safe wave chop' : 'Caution advised for open water craft',
      bestWindow: '11:00 - 16:30',
      factors: [
        { name: 'Beaufort Force', status: gustsKmh > 45 ? 'adverse' : 'optimal', detail: `${Math.round(windKmh / 1.852)} knots sustained` },
        { name: 'Visibility on Water', status: current.cloudCover < 95 ? 'optimal' : 'moderate', detail: 'Good horizon clarity' },
        { name: 'Gust Shear', status: gustsKmh - windKmh > 20 ? 'adverse' : 'optimal', detail: `Peak gusts to ${Math.round(gustsKmh)} km/h` }
      ]
    },
    {
      id: 'stargazing',
      name: 'Stargazing & Astronomy',
      category: 'specialist',
      score: starScore,
      rating: getRating(starScore),
      summary: starScore >= 70 ? 'Crystal-clear celestial visibility tonight' : 'Layered cloud deck blocking deep-sky observation',
      bestWindow: '22:00 - 03:00',
      factors: [
        { name: 'Sky Transparency', status: clouds < 25 ? 'optimal' : clouds < 60 ? 'moderate' : 'adverse', detail: `${100 - clouds}% unobstructed sky` },
        { name: 'Dew Deposition Risk', status: current.relativeHumidity > 85 ? 'moderate' : 'optimal', detail: `${current.relativeHumidity}% relative humidity` },
        { name: 'Atmospheric Seeing', status: 'optimal', detail: 'Low upper-troposphere turbulence' }
      ]
    },
    {
      id: 'drone',
      name: 'Drone & Aerial Photography',
      category: 'specialist',
      score: droneScore,
      rating: getRating(droneScore),
      summary: droneScore >= 80 ? 'Smooth gimbal stability within legal flight envelope' : 'High wind shear above tree line',
      bestWindow: '09:00 - 14:00',
      factors: [
        { name: 'Motor Thrust Margin', status: gustsKmh > 35 ? 'adverse' : 'optimal', detail: `Max gust ${Math.round(gustsKmh)} km/h` },
        { name: 'Sensor Moisture', status: current.precipitation > 0 ? 'adverse' : 'optimal', detail: current.precipitation > 0 ? 'Water ingress risk' : 'Zero precipitation' },
        { name: 'Cold Battery Sag', status: temp < 5 ? 'moderate' : 'optimal', detail: `${Math.round(temp)}°C operating temperature` }
      ]
    }
  ];
}

// Compute Traffic & Commuter Transit Impact
function getWindCompassDirection(deg: number): string {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(((deg % 360) / 22.5)) % 16;
  return directions[index];
}

export function calculateCommuterTransitImpact(weather: WeatherData): CommuterTransitImpact {
  const { current } = weather;
  const rain = current.precipitation;
  const windGusts = current.windGusts;
  const temp = current.temperature;

  let overallRisk: 'Low' | 'Moderate' | 'High' | 'Severe' = 'Low';
  let aquaplaning: 'Minimal' | 'Moderate' | 'Elevated' | 'Severe' = 'Minimal';
  let brakingMultiplier = 1.0;
  let bridgeGale = false;
  let highSided: 'Normal' | 'Caution' | 'High Alert' = 'Normal';
  let railRisk: 'Nominal' | 'Leaf Slip / Wet Rails' | 'Heat Expansion Risk' | 'Icing Delay Risk' = 'Nominal';
  let airport: 'Clear' | 'Marginal VFR' | 'Low Fog Delay Risk' = 'Clear';

  if (rain > 4 || (current.rain > 3)) {
    aquaplaning = 'Severe';
    brakingMultiplier = 2.2;
    overallRisk = 'High';
  } else if (rain > 1) {
    aquaplaning = 'Elevated';
    brakingMultiplier = 1.8;
    overallRisk = 'Moderate';
  } else if (rain > 0.1) {
    aquaplaning = 'Moderate';
    brakingMultiplier = 1.4;
  }

  if (windGusts > 65) {
    bridgeGale = true;
    highSided = 'High Alert';
    overallRisk = 'Severe';
  } else if (windGusts > 48) {
    bridgeGale = true;
    highSided = 'Caution';
    if (overallRisk === 'Low') overallRisk = 'Moderate';
  }

  if (temp <= 0 && rain > 0) {
    railRisk = 'Icing Delay Risk';
    overallRisk = 'Severe';
  } else if (rain > 0.5) {
    railRisk = 'Leaf Slip / Wet Rails';
  } else if (temp > 30) {
    railRisk = 'Heat Expansion Risk';
  }

  if (current.weatherCode === 45 || current.weatherCode === 48) {
    airport = 'Low Fog Delay Risk';
    overallRisk = 'Moderate';
  }

  return {
    overallRisk,
    aquaplaningRisk: aquaplaning,
    brakingDistanceMultiplier: brakingMultiplier,
    bridgeGaleWarning: bridgeGale,
    highSidedVehicleRisk: highSided,
    railTrackRisk: railRisk,
    airportVisibilityStatus: airport,
    morningRushViability: {
      rating: overallRisk === 'Low' ? 'Good Transit Conditions' : overallRisk === 'Moderate' ? 'Expect +10-15 Min Delays' : 'Significant Commute Disruption',
      delayEstimate: overallRisk === 'Low' ? 'Normal flow' : overallRisk === 'Moderate' ? '+12 mins average' : '+30-45 mins expected',
      advice: rain > 0.5 
        ? 'Maintain double following distance on motorways and watch for surface standing water.' 
        : windGusts > 50 
        ? 'Hold steering wheel firmly across exposed bridges and viaducts.' 
        : 'Road network operating smoothly under clear weather.'
    },
    eveningRushViability: {
      rating: overallRisk === 'Severe' ? 'Major Rush Hour Delay Risk' : 'Standard Evening Flow',
      delayEstimate: overallRisk === 'Low' ? 'Nominal' : '+15 mins on arterial routes',
      advice: 'Check live rail departure boards before departing office.'
    }
  };
}
