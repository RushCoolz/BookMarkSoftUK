/**
 * Extra readings for single pages. Every function returns null when the source does not answer,
 * so a page can say so instead of showing a number that nobody measured.
 */
import { LocationData } from '../types/weather';

async function json(url: string) {
  try {
    const r = await fetch(url);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export interface CityNow { temp: number; code: number; day: number; zone: string; feels: number; damp: number; wind: number; rain: number; cloud: number }
export async function cityNow(l: LocationData): Promise<CityNow | null> {
  const d = await json(`${FORECAST}?latitude=${l.latitude}&longitude=${l.longitude}&current=temperature_2m,weather_code,is_day,apparent_temperature,relative_humidity_2m,wind_speed_10m,cloud_cover&daily=precipitation_sum&forecast_days=1&timezone=auto`), c = d?.current;
  return num(c?.temperature_2m) ? { temp: c.temperature_2m, code: c.weather_code, day: c.is_day, zone: d.timezone, feels: c.apparent_temperature, damp: c.relative_humidity_2m, wind: c.wind_speed_10m, cloud: c.cloud_cover, rain: d.daily?.precipitation_sum?.[0] ?? 0 } : null;
}
/** Rain in millimetres for each of the next eight quarters of an hour. */
export async function soon(lat: number, lon: number): Promise<number[] | null> {
  const r = (await json(`${FORECAST}?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&minutely_15=precipitation&forecast_minutely_15=8&timezone=auto`))?.minutely_15?.precipitation;
  return Array.isArray(r) && r.length === 8 && r.every(num) ? r : null;
}

export interface Usual { max: number; years: { year: number; max: number }[] }
/** The highest temperature on this same date in each of the last 15 years. */
export async function usual(lat: number, lon: number, date: string): Promise<Usual | null> {
  const end = Number(date.slice(0, 4)) - 1;
  const d = await json(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=${end - 14}-01-01&end_date=${end}-12-31&daily=temperature_2m_max&timezone=auto`);
  const years: Usual['years'] = [];
  (d?.daily?.time ?? []).forEach((t: string, i: number) => {
    const v = d.daily.temperature_2m_max?.[i];
    if (t.slice(5) === date.slice(5, 10) && num(v)) years.push({ year: Number(t.slice(0, 4)), max: v });
  });
  return years.length >= 3 ? { max: years.reduce((s, y) => s + y.max, 0) / years.length, years } : null;
}

export interface GridPoint { lat: number; lon: number; height: number | null; rain: number[]; temp: number[]; wind: number[]; from: number[]; cloud: number[]; code: number[] }
export async function rainGrid(points: { lat: number; lon: number }[]): Promise<{ times: string[]; points: GridPoint[] } | null> {
  const d = await json(`${FORECAST}?latitude=${points.map((p) => p.lat.toFixed(3))}&longitude=${points.map((p) => p.lon.toFixed(3))}&hourly=precipitation,temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover,weather_code&forecast_hours=24&timezone=GMT`);
  const list = Array.isArray(d) ? d : d ? [d] : [];
  if (list.length !== points.length || !list[0]?.hourly) return null;
  return {
    times: list[0].hourly.time,
    points: list.map((x: any, i: number) => ({ ...points[i], height: num(x.elevation) ? x.elevation : null, rain: x.hourly.precipitation, temp: x.hourly.temperature_2m, wind: x.hourly.wind_speed_10m, from: x.hourly.wind_direction_10m, cloud: x.hourly.cloud_cover, code: x.hourly.weather_code })),
  };
}

export interface Stop { name: string; minutes: number; temp: number; rain: number; wind: number; side: number; code: number }
export interface Trip { km: number; hours: number; stops: Stop[] }
export async function trip(from: LocationData, to: LocationData, leaveIn: number): Promise<Trip | null> {
  const r = Math.PI / 180, dLat = (to.latitude - from.latitude) * r, dLon = (to.longitude - from.longitude) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(from.latitude * r) * Math.cos(to.latitude * r) * Math.sin(dLon / 2) ** 2;
  const km = Math.max(8, 2 * 6371 * Math.asin(Math.sqrt(a))) * 1.18;
  const hours = Math.max(0.5, km / 82);
  const bearing = Math.atan2(Math.sin(dLon) * Math.cos(to.latitude * r), Math.cos(from.latitude * r) * Math.sin(to.latitude * r) - Math.sin(from.latitude * r) * Math.cos(to.latitude * r) * Math.cos(dLon)) / r;
  const parts = [0, 0.25, 0.5, 0.75, 1];
  const along = (k: 'latitude' | 'longitude') => parts.map((p) => (from[k] + (to[k] - from[k]) * p).toFixed(3)).join();
  const days = Math.min(16, Math.ceil((leaveIn + hours) / 24) + 1);
  const d = await json(`${FORECAST}?latitude=${along('latitude')}&longitude=${along('longitude')}&hourly=temperature_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&forecast_hours=${days * 24}&timezone=GMT`);
  if (!Array.isArray(d) || d.length !== 5) return null;
  const names = [from.name, 'A quarter of the way', 'Halfway', 'Nearly there', to.name];
  return {
    km, hours,
    stops: parts.map((p, i) => {
      const h = d[i].hourly, k = Math.min(h.time.length - 1, Math.round(leaveIn + hours * p));
      return { name: names[i], minutes: (leaveIn + hours * p) * 60, temp: h.temperature_2m[k], rain: h.precipitation[k], wind: h.wind_speed_10m[k], code: h.weather_code[k], side: Math.abs(h.wind_speed_10m[k] * Math.sin((h.wind_direction_10m[k] - bearing) * r)) };
    }),
  };
}

export async function northernLights(): Promise<number | null> {
  const d = await json('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json');
  const last = Array.isArray(d) ? d[d.length - 1] : null;
  const kp = parseFloat(Array.isArray(last) ? last[1] : last?.Kp ?? last?.kp_index);
  return Number.isFinite(kp) ? kp : null;
}

export interface Waves { height: number; every: number; from: number; sea: number | null }
export async function waves(lat: number, lon: number): Promise<Waves | null> {
  const d = await json(`https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=wave_height,wave_direction,wave_period,sea_surface_temperature`);
  const c = d?.current;
  return num(c?.wave_height) ? { height: c.wave_height, every: c.wave_period, from: c.wave_direction, sea: num(c.sea_surface_temperature) ? c.sea_surface_temperature : null } : null;
}

export interface Aloft { height: number; temp: number; wind: number; from: number }
export async function windsAloft(lat: number, lon: number): Promise<{ levels: Aloft[]; cape: number | null } | null> {
  const at = [[925, 760], [850, 1450], [700, 3010], [500, 5570], [300, 9160]];
  const vars = at.flatMap(([p]) => [`temperature_${p}hPa`, `wind_speed_${p}hPa`, `wind_direction_${p}hPa`]).join();
  const h = (await json(`${FORECAST}?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=cape,${vars}&forecast_hours=1`))?.hourly;
  if (!h) return null;
  const levels = at.map(([p, height]) => ({ height, temp: h[`temperature_${p}hPa`]?.[0], wind: h[`wind_speed_${p}hPa`]?.[0], from: h[`wind_direction_${p}hPa`]?.[0] })).filter((l) => num(l.temp) && num(l.wind) && num(l.from));
  return levels.length ? { levels, cape: num(h.cape?.[0]) ? h.cape[0] : null } : null;
}

const distance = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(x)));
};
export interface Quake { id: string; size: number; place: string; ago: number; km: number }
export async function quakes(lat: number, lon: number): Promise<Quake[] | null> {
  const d = await json('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson');
  if (!Array.isArray(d?.features)) return null;
  return d.features.filter((f: any) => num(f.properties?.mag)).sort((a: any, b: any) => b.properties.mag - a.properties.mag).slice(0, 5)
    .map((f: any) => ({ id: f.id, size: f.properties.mag, place: f.properties.place ?? 'Unknown place', ago: Math.max(1, Math.round((Date.now() - f.properties.time) / 36e5)), km: distance(lat, lon, f.geometry.coordinates[1], f.geometry.coordinates[0]) }));
}
export interface Event { id: string; title: string; km: number }
export async function events(lat: number, lon: number): Promise<Event[] | null> {
  const d = await json('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=20');
  if (!Array.isArray(d?.events)) return null;
  return d.events.flatMap((e: any) => {
    const c = e.geometry?.at(-1)?.coordinates;
    return num(c?.[0]) && num(c?.[1]) ? [{ id: e.id, title: e.title, km: distance(lat, lon, c[1], c[0]) }] : [];
  }).sort((a: Event, b: Event) => a.km - b.km).slice(0, 5);
}
