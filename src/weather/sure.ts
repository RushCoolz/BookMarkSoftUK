/** The same hours from five weather services. When they agree, a forecast can be trusted. */
import { WeatherData } from '../types/weather';

const MODELS = [['ecmwf_ifs025', 'European'], ['ukmo_seamless', 'British'], ['icon_seamless', 'German'], ['meteofrance_seamless', 'French'], ['gfs_seamless', 'American']] as const;
export interface Voice { name: string; temp: (number | null)[]; rain: (number | null)[] }
export interface Sure { times: string[]; voices: Voice[] }

export async function askAll(lat: number, lon: number, zone: string): Promise<Sure | null> {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=temperature_2m,precipitation&models=${MODELS.map(([m]) => m)}&forecast_days=8&timezone=${encodeURIComponent(zone)}`);
    const h = r.ok ? (await r.json()).hourly : null;
    if (!Array.isArray(h?.time)) return null;
    const voices = MODELS.flatMap(([m, name]) => { const temp = h[`temperature_2m_${m}`], rain = h[`precipitation_${m}`]; return Array.isArray(temp) && Array.isArray(rain) && temp.slice(0, 24).some((v: unknown) => v != null) ? [{ name, temp, rain }] : []; });
    return voices.length >= 2 ? { times: h.time, voices } : null;
  } catch { return null; }
}
/** What the services say about one hour. Rain an hour earlier or later still counts as the same rain. */
export function vote(s: Sure, time: string) {
  const i = s.times.findIndex((t) => t.slice(0, 13) === time.slice(0, 13));
  if (i < 0) return null;
  const has = s.voices.filter((v) => v.temp[i] != null && v.rain[i] != null), temps = has.map((v) => v.temp[i]!);
  if (has.length < 2) return null;
  return { of: has.length, wet: has.filter((v) => [i - 1, i, i + 1].some((k) => (v.rain[k] ?? 0) >= 0.1)).length, low: Math.min(...temps), high: Math.max(...temps) };
}
export type Trust = 'Sure' | 'Fairly sure' | 'Still open';
export const trust = (of: number, wet: number, spread: number): Trust => { const split = Math.min(wet, of - wet) / of; return split <= 0.01 && spread <= 3 ? 'Sure' : split <= 0.21 && spread <= 5 ? 'Fairly sure' : 'Still open'; };
/** One line for a whole day: how warm each service thinks it gets, and how many see rain. */
export function dayVote(s: Sure, date: string) {
  const at = s.times.map((t, i) => (t.startsWith(date) ? i : -1)).filter((i) => i >= 0), each = s.voices.flatMap((v) => { const t = at.map((i) => v.temp[i]).filter((x): x is number => x != null), r = at.map((i) => v.rain[i]).filter((x): x is number => x != null); return at.length === 24 && t.length === 24 && r.length === 24 ? [{ name: v.name, top: Math.max(...t), rain: r.reduce((a, b) => a + b, 0) }] : []; });
  if (each.length < 2) return null;
  const tops = each.map((e) => e.top), low = Math.min(...tops), high = Math.max(...tops), wet = each.filter((e) => e.rain >= 0.5).length;
  return { of: each.length, wet, low, high, trust: trust(each.length, wet, high - low) };
}
/** The one sentence about the next 24 hours. */
export function verdict(s: Sure, w: WeatherData) {
  const hours = w.hourly.slice(0, 24).flatMap((h) => { const v = vote(s, h.time); return v ? [{ h, v }] : []; });
  if (hours.length < 12) return null;
  const agree = hours.filter(({ v }) => Math.min(v.wet, v.of - v.wet) <= (v.of >= 5 ? 1 : 0)).length / hours.length, spread = hours.reduce((a, { v }) => a + v.high - v.low, 0) / hours.length;
  return { word: (agree >= 0.9 && spread <= 2.5 ? 'Sure' : agree >= 0.7 && spread <= 4 ? 'Fairly sure' : 'Still open') as Trust, agree, spread, of: s.voices.length };
}
