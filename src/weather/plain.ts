/** Small helpers that turn readings into plain words. No reading is ever made up here. */
import { HourlyForecastItem, SpeedUnit, TempUnit, WeatherData } from '../types/weather';

export const temp = (c: number, unit: TempUnit) => `${deg(c, unit)}°`;
/** Whole degrees, never "-0". */
export const deg = (c: number, unit: TempUnit) => Math.round(unit === 'fahrenheit' ? c * 1.8 + 32 : c) || 0;
export const gap = (c: number, unit: TempUnit) => Math.abs(Math.round((unit === 'fahrenheit' ? c * 1.8 : c) * 10) / 10);
export const speed = (kmh: number, unit: SpeedUnit) =>
  unit === 'mph' ? `${Math.round(kmh * 0.621371)}\u00a0mph` : unit === 'ms' ? `${(kmh / 3.6).toFixed(1)}\u00a0m/s` : `${Math.round(kmh)}\u00a0km/h`;
export const mm = (v: number) => `${v < 10 ? Math.round(v * 10) / 10 : Math.round(v)}\u00a0mm`;

/** The service gives local times without a zone ("2026-12-24T15:00"), so they are read as text. */
export const hourOf = (iso: string) => parseInt(iso.slice(11, 13), 10) || 0;
export const minutesOf = (iso: string) => hourOf(iso) * 60 + (parseInt(iso.slice(14, 16), 10) || 0);
export function clock(minutes: number) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), r = m % 60;
  return `${h % 12 || 12}${r ? `:${String(r).padStart(2, '0')}` : ''}\u00a0${h < 12 ? 'am' : 'pm'}`;
}
export const at = (iso: string) => clock(minutesOf(iso));
export const dayName = (date: string, style: 'long' | 'short' = 'long') =>
  new Date(`${date.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: style, timeZone: 'UTC' });

const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (d: number) => WINDS[Math.round((((d % 360) + 360) % 360) / 45) % 8];

export function sky(code: number, night = false): string {
  if (code === 0 || code === 1) return night ? 'Clear' : 'Sunny';
  if (code === 2) return 'Some cloud';
  if (code === 3) return 'Cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code <= 55 && code >= 51) return 'Drizzle';
  if (code === 56 || code === 57 || code === 66 || code === 67) return 'Freezing rain';
  if (code === 65 || code === 82) return 'Heavy rain';
  if (code >= 61 && code <= 63) return 'Rain';
  if (code === 80 || code === 81) return 'Showers';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snow';
  if (code >= 95) return 'Thunder';
  return 'Mixed';
}
export const isSnow = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86;

export type Garment = 'raincoat' | 'coat' | 'jumper' | 'shirt' | 'tee';
export const garmentName: Record<Garment, string> = { raincoat: 'Raincoat', coat: 'Coat', jumper: 'Jumper', shirt: 'Shirt', tee: 'T-shirt' };
export function garment(feels: number, rain: number, chance = 0, code = 0): Garment {
  if (!(isSnow(code) && feels < 7) && (rain >= 0.2 || chance >= 60)) return 'raincoat';
  if (feels < 7) return 'coat';
  if (feels < 14) return 'jumper';
  if (feels < 20) return 'shirt';
  return 'tee';
}
/** How far washing swings. Negative swings left. Wind direction is where it comes from. */
export function lean(gustKmh: number, fromDeg: number) {
  const right = Math.sin((fromDeg * Math.PI) / 180) <= 0;
  return (right ? -1 : 1) * Math.min(52, gustKmh * 0.75);
}

export const wet = (h: HourlyForecastItem) => h.precipitation >= 0.1 && h.precipitationProbability >= 30;

/** The one sentence most people open a weather app for. */
export function nextRain(hours: HourlyForecastItem[], from = 0): { word: string; line: string; raining: boolean } {
  const list = hours.slice(from, from + 24);
  if (!list.length) return { word: 'Dry', line: 'No forecast for these hours.', raining: false };
  const what = (h: HourlyForecastItem) => (isSnow(h.weatherCode) ? 'snow' : 'rain');
  const first = list.findIndex(wet);
  if (first === -1) return { word: 'Dry', line: 'No rain in the next 24 hours.', raining: false };
  if (first === 0) {
    const stop = list.findIndex((h) => !wet(h));
    const w = what(list[0]);
    if (stop === -1) return { word: w === 'snow' ? 'Snow' : 'Wet', line: `On and off ${w} for the next 24 hours.`, raining: true };
    return { word: w === 'snow' ? 'Snow' : 'Wet', line: `The ${w} stops around ${at(list[stop].time)}.`, raining: true };
  }
  return { word: 'Dry', line: `Dry until ${at(list[first].time)}, then ${what(list[first])}.`, raining: false };
}

export interface Warning { id: string; title: string; when: string; why: string; todo: string }
/** Worked out from the next 24 forecast hours. These are not official warnings, and the page says so. */
export function warnings(w: WeatherData, unit: SpeedUnit): Warning[] {
  const out: Warning[] = [], day = w.hourly.slice(0, 24);
  if (!day.length) return out;
  const most = (f: (h: HourlyForecastItem) => number) => day.reduce((a, b) => (f(b) > f(a) ? b : a)), when = (h: HourlyForecastItem) => (h === day[0] ? 'now' : `around ${at(h.time)}`);
  const gust = most((h) => h.windGusts), sun = most((h) => h.uvIndex), hot = most((h) => h.apparentTemperature), sum = day.reduce((s, h) => s + h.precipitation, 0), storm = day.find((h) => h.weatherCode >= 95), wettest = most((h) => h.precipitation), ice = day.find((h, i) => h.temperature <= 1 && day.slice(Math.max(0, i - 6), i + 1).some((x) => x.precipitation >= 0.1));
  if (gust.windGusts >= 90) out.push({ id: 'gale', title: 'Dangerous wind', when: when(gust), why: `Gusts reach ${speed(gust.windGusts, unit)}. Branches can come down.`, todo: 'Tie down anything loose outside and check trains before you travel.' });
  else if (gust.windGusts >= 65) out.push({ id: 'wind', title: 'Strong wind', when: when(gust), why: `Gusts reach ${speed(gust.windGusts, unit)}.`, todo: 'Keep both hands on the wheel over bridges and past lorries.' });
  if (storm) out.push({ id: 'storm', title: 'Thunder', when: when(storm), why: 'Lightning and sudden downpours are forecast.', todo: 'Go indoors, and stay away from water and open ground.' });
  if (sum >= 20) out.push(isSnow(wettest.weatherCode) ? { id: 'snow', title: 'Heavy snow', when: when(wettest), why: 'Roads and trains may be disrupted.', todo: 'Travel only if you need to, with a blanket and a charged phone.' } : { id: 'rain', title: 'Heavy rain', when: when(wettest), why: `${mm(sum)} falls in 24 hours, so low roads may flood.`, todo: 'Never drive through water when you cannot see how deep it is.' });
  if (ice) out.push({ id: 'ice', title: 'Ice', when: when(ice), why: 'Wet ground freezes.', todo: 'Take care on steps and side roads, and leave a little earlier.' });
  if (hot.apparentTemperature >= 32) out.push({ id: 'heat', title: 'Very hot', when: when(hot), why: `It feels like ${Math.round(hot.apparentTemperature)}°C.`, todo: 'Drink often, keep curtains shut and check on older neighbours.' });
  if (sun.uvIndex >= 6) out.push({ id: 'uv', title: 'Strong sun', when: when(sun), why: `The UV index reaches ${Math.round(sun.uvIndex)}.`, todo: 'Find shade from 11 to 3, and use SPF 30 or more.' });
  return out;
}

export function moon(date: Date) {
  const month = 29.530588853;
  const age = ((((date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % month) + month) % month;
  const phase = age / month;
  const lit = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100);
  const name = phase < 0.03 || phase > 0.97 ? 'New moon' : phase < 0.22 ? 'Growing crescent' : phase < 0.28 ? 'Half moon, growing' : phase < 0.47 ? 'Nearly full, growing'
    : phase < 0.53 ? 'Full moon' : phase < 0.72 ? 'Just past full, shrinking' : phase < 0.78 ? 'Half moon, shrinking' : 'Shrinking crescent';
  const toFull = Math.round(age <= month / 2 ? month / 2 - age : month * 1.5 - age);
  return { phase, lit, name, toFull: phase > 0.47 && phase < 0.53 ? 0 : toFull };
}
