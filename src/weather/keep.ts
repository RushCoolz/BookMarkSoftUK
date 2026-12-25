/** Keeps the last weather on the device, so the app opens at once and still works without internet. */
import { LocationData, WeatherData } from '../types/weather';
import { hourAs } from './plan';

const KEY = 'bookmarksoft_kept', MOST = 4;
const id = (l: LocationData) => `${l.latitude.toFixed(2)},${l.longitude.toFixed(2)}`;
const all = (): Record<string, WeatherData> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };

export function keep(w: WeatherData) {
  const rest = Object.entries(all()).filter(([k]) => k !== id(w.location)).sort((a, b) => b[1].lastUpdated.localeCompare(a[1].lastUpdated));
  for (let n = MOST - 1; n >= 0; n--) try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([[id(w.location), w], ...rest.slice(0, n)]))); return; } catch { /* full, so keep fewer places */ }
}
/** The clock in the town, as the forecast writes it: "2026-12-25T16:05". */
export const localTime = (zone: string, ms = Date.now()) => new Date(ms).toLocaleString('sv-SE', { timeZone: zone }).replace(' ', 'T').slice(0, 16);

/** An older forecast, moved on to this moment. The hours that have passed are gone. Null when too little is left of it. */
export function moveOn(w: WeatherData, ms = Date.now()): WeatherData | null {
  let now: string; try { now = localTime(w.timezone, ms); } catch { return null; }
  if (now.slice(0, 13) <= w.current.time.slice(0, 13)) return w;
  const hourly = w.hourly.filter((h) => h.time.slice(0, 13) >= now.slice(0, 13)), daily = w.daily.filter((d) => d.date >= now.slice(0, 10));
  if (hourly.length < 25 || !daily.length || hourly[0].time.slice(0, 13) !== now.slice(0, 13)) return null;
  const next = { ...w, hourly, daily };
  return { ...hourAs(next, hourly[0]), hourly, current: { ...hourAs(next, hourly[0]).current, time: now }, airQuality: ms - Date.parse(w.lastUpdated) < 6 * 36e5 ? w.airQuality : undefined };
}
export const kept = (l: LocationData): WeatherData | null => { const w = all()[id(l)]; try { return w ? moveOn({ ...w, location: l }) : null; } catch { return null; } };
