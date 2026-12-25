/** What to wear, and the best hour for the things people do. All of it is worked out from the forecast alone. */
import { HourlyForecastItem, SpeedUnit, TempUnit, WeatherData } from '../types/weather';
import { calculateActivitySuitability } from '../services/weatherService';
import { at, dayName, garment, Garment, garmentName, hourOf, isSnow, minutesOf, mm, speed, temp, wet } from './plain';

export const isLight = (w: WeatherData, time: string) => {
  const d = w.daily.find((x) => x.date === time.slice(0, 10)), m = minutesOf(time);
  return !!d && m >= minutesOf(d.sunrise) && m < minutesOf(d.sunset);
};
/** Properly dark, about an hour after sunset and before sunrise. */
export const isNight = (w: WeatherData, time: string) => {
  const d = w.daily.find((x) => x.date === time.slice(0, 10)), m = minutesOf(time);
  return !!d && (m < minutesOf(d.sunrise) - 75 || m > minutesOf(d.sunset) + 75);
};
/** Whether anyone would do this at that hour. */
export const fits = (w: WeatherData, kind: Kind, time: string) => { const { when } = KINDS[kind], h = hourOf(time); return when === 'light' ? isLight(w, time) : when === 'dark' ? isNight(w, time) : h >= 6 && h <= 21; };
/** The forecast for one hour, shaped as if it were now. */
export const hourAs = (w: WeatherData, h: HourlyForecastItem): WeatherData => ({ ...w, hourly: [h], current: { ...w.current, ...h, pressureMsl: h.pressureMsl ?? w.current.pressureMsl, isDay: isLight(w, h.time) ? 1 : 0 } });

export interface Piece { art: string; name: string; why: string; must: boolean }
export function outfit(w: WeatherData, hour: number): { top: Garment; pieces: Piece[] } {
  const c = w.current, feels = c.apparentTemperature, next = w.hourly.slice(hour, hour + 8), rain = c.precipitation >= 0.2 || next.slice(0, 2).some(wet), later = !rain && next.some(wet);
  const top = garment(feels, rain ? 1 : 0, 0, (next.find(wet) ?? c).weatherCode), out: Piece[] = [{ art: top, name: garmentName[top], why: `It feels like ${Math.round(feels)}°C.`, must: feels < 14 || rain }];
  if (rain) out[0].why = isSnow((next.find(wet) ?? c).weatherCode) ? 'Snow is falling or close.' : 'Rain is falling or close.';
  if (top === 'raincoat') out.push(feels < 14 ? { art: 'jumper', name: 'Jumper', why: 'The coat keeps you dry, not warm.', must: feels < 9 } : { art: 'tee', name: 'T-shirt', why: 'It is too warm for more.', must: false });
  if (top === 'coat') out.push({ art: 'jumper', name: 'Jumper', why: 'You will want two layers.', must: feels < 3 });
  if (top === 'jumper') out.push({ art: 'tee', name: 'T-shirt', why: 'So you can take the jumper off inside.', must: false });
  out.push(feels >= 22 ? { art: 'shorts', name: 'Shorts', why: 'Your legs stay cool.', must: false } : { art: 'trousers', name: 'Trousers', why: rain ? 'Pick a pair that dries fast.' : 'Any pair you like.', must: feels < 12 });
  out.push(rain ? { art: 'boots', name: 'Boots', why: 'The ground is wet.', must: true } : { art: 'shoes', name: 'Trainers', why: 'The ground should be dry.', must: false });
  if (rain || later) out.push({ art: 'umbrella', name: 'Umbrella', why: c.windGusts > 45 ? 'Gusts may turn it inside out, so rely on the coat.' : rain ? 'You need it now.' : `Rain comes around ${at(next.find(wet)!.time)}.`, must: rain && c.windGusts <= 45 });
  if (feels < 5) out.push({ art: 'scarf', name: 'Scarf', why: 'It is cold on your neck.', must: feels < 0 }, { art: 'hat', name: 'Hat', why: 'And gloves too.', must: feels < 0 });
  if (c.uvIndex >= 3) out.push({ art: 'sunglasses', name: 'Sunglasses', why: 'The sun is strong.', must: false }, { art: 'suncream', name: 'Sun cream', why: `The UV index is ${Math.round(c.uvIndex)}.`, must: true });
  return { top, pieces: out };
}

/** Minutes for a load of washing to dry outside, or null when it would stay wet. */
export function dryTime(w: WeatherData, hour: number): number | null {
  const h = w.hourly[hour];
  if (!h || h.relativeHumidity >= 84 || w.hourly.slice(hour, hour + 3).some((x) => wet(x) || x.precipitation >= 0.2)) return null;
  const power = Math.max(0.1, ((100 - h.relativeHumidity) / 35) * (1 + h.windSpeed / 25) * (1 + h.temperature / 25) * (isLight(w, h.time) ? 1.25 : 0.65));
  return Math.max(35, Math.min(600, Math.round(165 / power / 5) * 5));
}
export const spell = (min: number) => { const h = Math.floor(min / 60), m = min % 60; return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' '); };

export type Kind = 'commute' | 'walk' | 'running' | 'cycle' | 'washing' | 'garden' | 'car' | 'events' | 'golf' | 'boating' | 'stargazing' | 'drone';
export const KINDS: Record<Kind, { name: string; when: 'any' | 'light' | 'dark' }> = {
  commute: { name: 'Commute', when: 'any' }, walk: { name: 'Walk', when: 'light' }, running: { name: 'Run', when: 'any' }, cycle: { name: 'Bike ride', when: 'light' },
  washing: { name: 'Dry washing', when: 'light' }, garden: { name: 'Gardening', when: 'light' }, car: { name: 'Wash the car', when: 'light' }, events: { name: 'Picnic or party', when: 'light' },
  golf: { name: 'Golf', when: 'light' }, boating: { name: 'Sailing', when: 'light' }, stargazing: { name: 'Stargazing', when: 'dark' }, drone: { name: 'Fly a drone', when: 'light' },
};
export interface Units { unit: TempUnit; wind: SpeedUnit }
export interface Verdict { score: number; why: string }

/** How good one hour is for one thing, and the one reason that matters most. */
export function judge(kind: Kind, w: WeatherData, i: number, u: Units): Verdict {
  const h = w.hourly[i], feels = h.apparentTemperature, snow = isSnow(h.weatherCode), what = snow ? 'snow' : 'rain', raining = wet(h);
  const why = raining ? `${mm(h.precipitation)} of ${what}, feels like ${temp(feels, u.unit)}` : h.windGusts >= 50 ? `Gusts of ${speed(h.windGusts, u.wind)}` : h.temperature <= 1 ? `Watch for ice, ${temp(h.temperature, u.unit)}` : `Dry, feels like ${temp(feels, u.unit)}`;
  if (kind === 'washing') { const d = dryTime(w, i); return d ? { score: Math.max(20, 100 - d / 6), why: `Dries in about ${spell(d)}` } : { score: 5, why: raining || w.hourly.slice(i, i + 3).some(wet) ? 'Rain is too close' : 'The air is too damp' }; }
  if (kind === 'car') { const next = w.hourly.slice(i, i + 24).find(wet); return next ? { score: raining ? 5 : 35, why: `Rain again at ${at(next.time)}` } : { score: h.temperature <= 1 ? 30 : 92, why: h.temperature <= 1 ? 'The water would freeze' : 'No rain for a day after' }; }
  if (kind === 'stargazing') return { score: raining ? 5 : Math.round(100 - h.cloudCover), why: raining ? why : `${Math.round(h.cloudCover)}% cloud` };
  if (kind === 'commute' || kind === 'walk' || kind === 'garden' || kind === 'cycle') {
    let s = 95 - (raining ? 30 + Math.min(30, h.precipitation * 10) : 0) - Math.max(0, h.windGusts - 40) * (kind === 'cycle' ? 2 : 1.1) - Math.max(0, 5 - feels) * (kind === 'commute' ? 2 : 3.5) - Math.max(0, feels - 26) * 4;
    if (h.temperature <= 1 && kind !== 'garden') s -= 12;
    if (kind === 'garden' && h.temperature <= 2) s -= 35;
    return { score: Math.max(5, Math.round(s)), why };
  }
  return { score: calculateActivitySuitability(hourAs(w, h)).find((a) => a.id === kind)!.score, why };
}
export const grade = (s: number): { word: string; tone: 'good' | 'mid' | 'bad' } => (s >= 75 ? { word: 'Good', tone: 'good' } : s >= 45 ? { word: 'Fair', tone: 'mid' } : { word: 'Poor', tone: 'bad' });

/** A thing in someone's day: at a set time, or whenever is best. */
export interface Todo { id: string; kind: Kind; name: string; time: string | null; weekdays?: boolean }
export const FIRST_PLAN: Todo[] = [
  { id: 'p1', kind: 'commute', name: 'Commute', time: '08:00', weekdays: true },
  { id: 'p2', kind: 'walk', name: 'Walk', time: null },
  { id: 'p3', kind: 'washing', name: 'Dry washing', time: null },
  { id: 'p4', kind: 'commute', name: 'Commute home', time: '17:00', weekdays: true },
];
export interface Planned extends Verdict { todo: Todo; i: number; when: string }
export const dayWord = (w: WeatherData, time: string) => (time.slice(0, 10) === w.current.time.slice(0, 10) ? 'Today' : time.slice(0, 10) === w.daily[1]?.date ? 'Tomorrow' : dayName(time));
export function plan(w: WeatherData, todos: Todo[], u: Units): Planned[] {
  return todos.flatMap((todo) => {
    let i = -1;
    if (todo.time) {
      const hr = parseInt(todo.time, 10);
      i = w.hourly.findIndex((h) => hourOf(h.time) === hr && (!todo.weekdays || ![0, 6].includes(new Date(`${h.time.slice(0, 10)}T12:00Z`).getUTCDay())));
    } else {
      let best = -1;
      w.hourly.slice(0, 24).forEach((h, n) => {
        if (!fits(w, todo.kind, h.time)) return;
        const s = judge(todo.kind, w, n, u).score;
        if (s > best) { best = s; i = n; }
      });
    }
    if (i < 0) return [];
    const h = w.hourly[i], clock = todo.time ? at(`${h.time.slice(0, 11)}${todo.time}`) : at(h.time);
    return [{ todo, i, when: i === 0 && !todo.time ? 'Now' : `${dayWord(w, h.time)}, ${clock}`, ...judge(todo.kind, w, i, u) }];
  }).sort((a, b) => a.i - b.i);
}

/** Stretches without rain in the next 24 hours, longest first. */
export function dryGaps(hours: HourlyForecastItem[]) {
  const out: { from: string; to: string; hours: number; open: boolean }[] = [], list = hours.slice(0, 25);
  let start = -1;
  list.forEach((h, i) => {
    if (!wet(h) && start < 0) start = i;
    if ((wet(h) || i === list.length - 1) && start >= 0) { if (i > start) out.push({ from: list[start].time, to: h.time, hours: i - start, open: !wet(h) }); start = -1; }
  });
  return out.sort((a, b) => b.hours - a.hours);
}

/** Pressure falling or rising over the next hours. Some people feel this as a headache or sore joints. */
export function pressureTrend(w: WeatherData) {
  const list = w.hourly.slice(0, 25).map((h) => h.pressureMsl ?? w.current.pressureMsl);
  let most = 0, i = 0;
  list.forEach((_, n) => { if (n >= 6) { const d = list[n] - list[n - 6]; if (Math.abs(d) > Math.abs(most)) { most = d; i = n; } } });
  return { now: Math.round(w.current.pressureMsl), most, until: w.hourly[i]?.time, list, strong: Math.abs(most) >= 5 };
}
