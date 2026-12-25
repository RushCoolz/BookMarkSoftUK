/** Plain questions, plain answers. Everything is worked out on the device, nothing you type is sent anywhere but a town name. */
import { WeatherData } from '../types/weather';
import { at, dayName, deg, garment, garmentName, hourOf, isSnow, mm, sky, speed, temp, wet } from './plain';
import { dayWord, fits, grade, judge, Kind, KINDS, outfit, Units, hourAs } from './plan';

export interface Answer { say: string; why: string; hour?: number; page: string }
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const THINGS: [RegExp, Kind][] = [
  [/wash(ing)? (the |my |our )?car|car wash/, 'car'], [/washing|laundry|clothes ?line|dry (the |my )?(clothes|sheets)|hang/, 'washing'], [/\b(run|running|jog|jogging)\b/, 'running'], [/\b(walk|walking|hike|hiking|stroll|dog)\b/, 'walk'],
  [/\b(cycle|cycling|bike|biking|bicycle)\b/, 'cycle'], [/\b(garden|gardening|mow|lawn|plant|weed)\b/, 'garden'], [/\b(bbq|barbecue|picnic|party|wedding|outside|outdoors|football|tennis|beach|park)\b/, 'events'], [/\bgolf/, 'golf'], [/\b(sail|sailing|boat|kayak|paddle)/, 'boating'],
  [/\b(star|stars|stargazing|telescope|milky)/, 'stargazing'], [/\bdrone/, 'drone'], [/\b(commute|drive|driving|work|school|train)\b/, 'commute'],
];
/** The name after "in", when it is a place and not a time: "in Leeds tomorrow", not "in the morning". */
export function placeIn(q: string): string | null {
  const m = /\b(?:in|for)\s+((?!the\b|an?\b|my\b|\d)[a-zà-ÿ][a-zà-ÿ' .-]{2,}?)(?=\s+(?:today|tomorrow|tonight|now|this|on|at|around|next|in)\b|\s*[?.!]*$)/i.exec(q);
  const name = m?.[1].trim();
  return name && !/^((an?|two|three|four|five|six|few) (hour|minute|day)s?|hours?|minutes?|days?|morning|afternoon|evening|night|today|tomorrow|tonight|now|rain|snow|spring|summer|autumn|winter|weekend|work|school|(sun|mon|tues|wednes|thurs|fri|satur)day)\b/i.test(name) && !THINGS.some(([r]) => r.test(name.toLowerCase())) ? name : null;
}

interface When { list: number[]; exact: boolean; words: string }
export function when(q: string, w: WeatherData): When | null {
  const s = q.toLowerCase(), today = w.current.time.slice(0, 10), nowH = hourOf(w.current.time), dates = w.daily.map((d) => d.date), of = (date: string) => new Date(`${date}T12:00Z`).getUTCDay();
  const later = /\bin (\d{1,2}|an?|two|three|four|five|six) hours?\b/.exec(s);
  if (later) { const n = ({ a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6 } as Record<string, number>)[later[1]] ?? +later[1]; return w.hourly[n] ? { list: [n], exact: true, words: `at ${at(w.hourly[n].time)}` } : null; }
  if (/\b(right now|now)\b/.test(s)) return { list: [0], exact: true, words: 'now' };
  let date = '', part: [number, number] | null = null, name = '';
  if (/\bweekend\b/.test(s)) { const two = dates.filter((d) => [0, 6].includes(of(d))).slice(0, of(today) === 0 ? 1 : 2), list = w.hourly.flatMap((h, i) => (two.includes(h.time.slice(0, 10)) ? [i] : [])); return list.length ? { list, exact: false, words: 'at the weekend' } : null; }
  if (/\btomorrow\b/.test(s)) { date = dates[1] ?? ''; name = 'tomorrow'; if (!date) return null; }
  const wd = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(s));
  if (!name && wd >= 0) { date = dates.find((d, i) => of(d) === wd && (i > 0 || !/\bnext\b/.test(s))) ?? ''; if (!date) return null; name = date === today ? 'today' : `on ${dayName(date)}`; }
  if (/\bmorning\b/.test(s)) part = [6, 11]; else if (/\bafternoon\b/.test(s)) part = [12, 17]; else if (/\bevening\b/.test(s)) part = [17, 22]; else if (/\b(tonight|night)\b/.test(s)) part = [19, 29]; else if (/\blunch(time)?\b/.test(s)) part = [12, 13];
  const partName = part ? (/tonight/.test(s) ? 'tonight' : /\bnight\b/.test(s) ? 'at night' : /morning/.test(s) ? 'in the morning' : /afternoon/.test(s) ? 'in the afternoon' : /evening/.test(s) ? 'in the evening' : 'at lunchtime') : '';
  const c = /\b(noon|midday)\b/.test(s) ? ['', '12', '', 'pm'] : /\bmidnight\b/.test(s) ? ['', '12', '', 'am'] : /\b(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)\b/.exec(s) ?? /\b(?:at|around|by|before|after|from)\s+(\d{1,2})(?:[:.](\d\d))?\b(?!\s*(?:degrees|°|mph))/.exec(s) ?? /\b(\d{1,2}):(\d\d)\b/.exec(s);
  if (c) {
    let h = +c[1]; if (h > 23) return null;
    if (c[3] === 'pm') h = (h % 12) + 12; else if (c[3] === 'am') h %= 12;
    else if (h < 12 && !c[1].startsWith('0')) { if (part && part[0] >= 12) h += 12; else if (!part && (h < 6 || (h === 6 && !/\bbefore|early/.test(s)) || ((!date || date === today) && h < nowH && h + 12 >= nowH))) h += 12; }
    const d = date || (h < nowH ? dates[1] : today), i = w.hourly.findIndex((x) => x.time.startsWith(d) && hourOf(x.time) === h);
    return i < 0 ? null : { list: [i], exact: true, words: `${d === today ? '' : d === dates[1] ? 'tomorrow ' : `on ${dayName(d)} `}at ${at(w.hourly[i].time)}` };
  }
  if (part || date) {
    // After dark the night still belongs to the evening it began in, and a morning that is over means the next one.
    const pick = (d: string) => w.hourly.flatMap((x, i) => { const n = Math.round((Date.parse(x.time.slice(0, 10)) - Date.parse(d)) / 864e5) * 24 + hourOf(x.time); return part ? (n >= part[0] && n <= part[1] ? [i] : []) : x.time.startsWith(d) ? [i] : []; });
    const join = (n: string) => (n && part ? `${n} ${/lunch/.test(partName) ? partName : partName.replace(/^(in the|at) |^to(?=night)/, '')}` : n || partName);
    let list = pick(date || today), words = join(name);
    if (!list.length && !date) { list = pick(dates[1] ?? ''); words = join('tomorrow'); }
    return list.length ? { list, exact: false, words } : null;
  }
  if (/\btoday\b/.test(s)) { const list = w.hourly.flatMap((x, i) => (x.time.startsWith(today) ? [i] : [])); return { list, exact: false, words: 'today' }; }
  return { list: w.hourly.slice(0, 24).map((_, i) => i), exact: false, words: 'in the next 24 hours' };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Noon and midnight, because 12 am and 12 pm are easy to mix up. */
export function answer(q: string, w: WeatherData, u: Units): Answer | null {
  const a = reply(q, w, u), plain = (s: string) => s.replace(/\b12\sam\b/g, 'midnight').replace(/\b12\spm\b/g, 'noon');
  return a && { ...a, say: plain(a.say), why: plain(a.why) };
}
function reply(q: string, w: WeatherData, u: Units): Answer | null {
  const s = q.toLowerCase().trim(); if (s.length < 3) return null;
  const kind = THINGS.find(([r]) => r.test(s))?.[1], about = (r: RegExp) => r.test(s);
  const rain = about(/umbrella|brolly|\brain|\bwet\b|\bdry\b|shower|drizzle/), snow = about(/snow|sledg|ice\b|icy|frost|freez/), wear = about(/wear|coat|jacket|jumper|shorts|dress|clothes/), warmth = about(/\bcold\b|\bwarm|\bhot\b|temperature|degrees|how (cold|warm|hot)/), wind = about(/wind|gust|breez/), sun = about(/sun ?cream|sunburn|\buv\b|sunscreen|\btan\b/), setting = about(/sunset|sunrise|get(s)? dark|get(s)? light|daylight/), any = about(/weather|forecast|\blike\b|sunny|cloud/);
  if (!(kind || rain || snow || wear || warmth || wind || sun || setting || any)) return null;
  const t = when(q, w);
  if (!t) return { say: 'That is too far ahead to say.', why: 'The hours are only known for the next few days. Ask again closer to it.', page: 'forecast' };
  const H = t.list.map((i) => ({ i, h: w.hourly[i] })), one = H[0], stamp = (i: number) => (i === 0 ? 'now' : `${dayWord(w, w.hourly[i].time).toLowerCase().replace(/^(\w+day)$/, (d) => (d === 'today' ? d : `on ${cap(d)}`))} at ${at(w.hourly[i].time)}`), go = (i: number) => (i <= 24 ? i : undefined);
  if (setting) { const d = w.daily.find((x) => x.date === one.h.time.slice(0, 10)) ?? w.daily[0], up = /sunrise|light/.test(s) && !/daylight/.test(s); return { say: `${up ? 'Sunrise' : 'Sunset'} is at ${at(up ? d.sunrise : d.sunset)}.`, why: `${cap(dayWord(w, `${d.date}T12:00`))}, light from ${at(d.sunrise)} to ${at(d.sunset)}.`, page: 'celestial' }; }
  if (kind && !(rain && about(/umbrella/)) && !wear) {
    const page = kind === 'stargazing' ? 'celestial' : kind === 'washing' ? 'microclimate' : 'plan', rate = (i: number) => ({ i, ...judge(kind, w, i, u) }), top = (list: number[]) => list.filter((i) => fits(w, kind, w.hourly[i].time)).map(rate).sort((a, b) => b.score - a.score || a.i - b.i)[0];
    if (t.exact) {
      const v = rate(one.i), g = grade(v.score), day = w.hourly.flatMap((x, i) => (x.time.slice(0, 10) === one.h.time.slice(0, 10) ? [i] : [])), best = top(day), dark = !fits(w, kind, one.h.time) && KINDS[kind].when === 'light';
      return { say: `${g.tone === 'good' && !dark ? 'Yes' : g.tone === 'bad' ? 'Better not' : 'You can, but it is not ideal'}, ${t.words}.`, why: `${dark ? 'It is dark then. ' : ''}${v.why}.${(g.tone !== 'good' || dark) && best && best.i !== one.i && best.score > v.score - (dark ? 30 : 0) + 8 ? ` Better ${stamp(best.i)}: ${best.why.charAt(0).toLowerCase()}${best.why.slice(1)}.` : ''}`, hour: go(one.i), page };
    }
    const best = top(t.list);
    if (!best) return { say: `No good hour ${t.words}.`, why: KINDS[kind].when === 'dark' ? 'It needs to be dark for this.' : 'It is dark for all of it.', page };
    const g = grade(best.score); return { say: g.tone === 'bad' ? kind === 'stargazing' ? `No, too cloudy ${t.words}.` : `Better not ${t.words}.` : `${g.tone === 'good' ? 'Yes' : 'Fairly good'}, best ${stamp(best.i)}.`, why: `${best.why}.`, hour: go(best.i), page };
  }
  if (sun) { const m = H.reduce((a, b) => (b.h.uvIndex > a.h.uvIndex ? b : a)); return m.h.uvIndex >= 3 ? { say: `Yes, use sun cream ${t.exact ? t.words : `around ${stamp(m.i).replace('at ', '')}`}.`, why: `The UV index is ${Math.round(m.h.uvIndex)}. From 3 upwards skin can burn.`, hour: go(m.i), page: 'air-pollen' } : { say: `No sun cream needed ${t.words}.`, why: `The UV index stays at ${Math.round(m.h.uvIndex)}. From 3 upwards skin can burn.`, page: 'air-pollen' }; }
  if (snow) { const f = H.find(({ h }) => isSnow(h.weatherCode) && h.precipitation >= 0.1), ice = H.find(({ h }) => h.temperature <= 0); return f ? { say: `Yes, snow ${stamp(f.i)}.`, why: `${temp(f.h.temperature, u.unit)}, ${mm(H.filter(({ h }) => isSnow(h.weatherCode)).reduce((a, { h }) => a + h.precipitation, 0))} once melted.`, hour: go(f.i), page: 'radar' } : { say: `No snow ${t.words}.`, why: ice ? `But it freezes ${stamp(ice.i)}, so watch for ice.` : `It stays above freezing, ${temp(Math.min(...H.map(({ h }) => h.temperature)), u.unit)} at the coldest.`, page: 'forecast' }; }
  if (wind) { const m = H.reduce((a, b) => (b.h.windGusts > a.h.windGusts ? b : a)), g = m.h.windGusts; return { say: `${g >= 65 ? 'Yes, strong wind' : g >= 40 ? 'Yes, a bit windy' : 'No, not much wind'} ${t.words}.`, why: `Gusts up to ${speed(g, u.wind)}${t.exact ? '' : `, ${stamp(m.i)}`}.`, hour: go(m.i), page: 'radar' }; }
  if (wear) { const awake = H.filter(({ h }) => hourOf(h.time) >= 7 && hourOf(h.time) <= 22), H2 = t.exact || awake.length < 3 ? H : awake, c = H2.reduce((a, b) => (b.h.apparentTemperature < a.h.apparentTemperature ? b : a)), r = H2.find(({ h }) => wet(h)), o = outfit({ ...hourAs(w, (r ?? c).h), hourly: w.hourly }, (r ?? c).i), g = garment(c.h.apparentTemperature, r ? 1 : 0, 0, r?.h.weatherCode); return { say: `A ${garmentName[g].replace(/^[A-SU-Z]/, (x) => x.toLowerCase())}${o.pieces.some((p) => p.art === 'umbrella') && g !== 'raincoat' ? ' and an umbrella' : ''} ${t.words}.`, why: `It feels like ${temp(c.h.apparentTemperature, u.unit)}${t.exact ? '' : ' at the coldest'}${r ? `, with rain ${t.exact ? 'then' : stamp(r.i)}` : ', and it stays dry'}.`, hour: go(c.i), page: 'wardrobe' }; }
  if (rain) { const f = H.find(({ h }) => wet(h)), sum = H.reduce((a, { h }) => a + (wet(h) ? h.precipitation : 0), 0), drops = f && isSnow(f.h.weatherCode) ? 'snow' : 'rain', dryQ = about(/\bdry\b/), gone = f && w.hourly.findIndex((h, i) => i > f.i && !wet(h)); return f ? { say: `${dryQ ? 'No' : 'Yes'}, ${drops} ${t.exact ? t.words : f === one && f.i && !hourOf(f.h.time) ? t.words : `from ${stamp(f.i).replace(/^now$/, 'now on').replace(/^today at |^on /, '').replace(' at ', ' ')}`}.`, why: `${mm(sum)} ${t.exact ? 'that hour' : t.words}, ${f.h.precipitationProbability}% chance.${gone && gone > 0 ? ` It stops ${stamp(gone)}.` : ''}`, hour: go(f.i), page: 'radar' } : { say: `${dryQ ? 'Yes' : 'No'}, it stays dry ${t.words}.`, why: `The highest chance of rain is ${Math.max(...H.map(({ h }) => h.precipitationProbability))}%.`, page: 'radar' }; }
  const lo = H.reduce((a, b) => (b.h.temperature < a.h.temperature ? b : a)), hi = H.reduce((a, b) => (b.h.temperature > a.h.temperature ? b : a)), mid = H[Math.floor(H.length / 2)], f = H.find(({ h }) => wet(h));
  return { say: `${t.exact || deg(lo.h.temperature, u.unit) === deg(hi.h.temperature, u.unit) ? temp(one.h.temperature, u.unit) : `${temp(lo.h.temperature, u.unit)} to ${temp(hi.h.temperature, u.unit)}`} and ${sky((f ?? mid).h.weatherCode, !fits(w, 'walk', (f ?? mid).h.time)).toLowerCase()} ${t.words}.`, why: `It feels like ${temp(hi.h.apparentTemperature, u.unit)}${t.exact ? '' : ' at the warmest'}. ${f ? `Rain ${t.exact ? 'then' : stamp(f.i)}.` : 'No rain.'}`.replace('Rain', f && isSnow(f.h.weatherCode) ? 'Snow' : 'Rain'), hour: go(hi.i), page: 'forecast' };
}
