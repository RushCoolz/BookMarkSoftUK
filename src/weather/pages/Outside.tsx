import React, { useState } from 'react';
import { CustomWeatherRule, HourlyForecastItem, WeatherData } from '../../types/weather';
import { calculateActivitySuitability } from '../../services/weatherService';
import { Art } from '../art';
import { waves } from '../data';
import { at, clock, compass, dayName, deg, garment, garmentName, minutesOf, mm, sky, speed, temp } from '../plain';
import { PageProps, Pick, Poster, useReading, useSaved, useWidth } from '../ui';

const THINGS: Record<string, { word: string; art: string; name: string; h: number }> = {
  running: { word: 'Run', art: 'shoe', name: 'Running or cycling', h: 0.6 }, golf: { word: 'Golf', art: 'golf', name: 'Golf', h: 1.1 }, events: { word: 'Picnic', art: 'picnic', name: 'A picnic or a party', h: 0.8 },
  boating: { word: 'Sail', art: 'boat', name: 'Sailing', h: 1 }, stargazing: { word: 'Stars', art: 'telescope', name: 'Stargazing', h: 1 }, drone: { word: 'Fly', art: 'drone', name: 'Flying a drone', h: 0.55 },
};
const verdict = (s: number) => (s >= 80 ? 'great' : s >= 65 ? 'good' : s >= 45 ? 'possible' : 'better another time');
/** The same forecast hour, shaped so each activity can be scored for it. */
const hourAs = (w: WeatherData, h: HourlyForecastItem): WeatherData => {
  const day = w.daily.find((d) => d.date === h.time.slice(0, 10)), m = minutesOf(h.time);
  return { ...w, hourly: [h], current: { ...w.current, ...h, pressureMsl: h.pressureMsl ?? w.current.pressureMsl, isDay: day && m >= minutesOf(day.sunrise) && m < minutesOf(day.sunset) ? 1 : 0 } };
};

export function Outside({ now, weather, hour, unit, wind, setHour }: PageProps) {
  const W = useWidth(), wide = W >= 800, c = now.current;
  const scored = calculateActivitySuitability(weather.hourly[hour] ? hourAs(weather, weather.hourly[hour]) : now);
  const best = (id: string) => weather.hourly.slice(0, 24).map((h, i) => ({ i, h, s: calculateActivitySuitability(hourAs(weather, h)).find((a) => a.id === id)!.score })).filter(({ h }) => id === 'stargazing' || (+h.time.slice(11, 13) >= 7 && +h.time.slice(11, 13) <= 21)).reduce<{ i: number; h: HourlyForecastItem; s: number } | null>((a, b) => (!a || b.s > a.s ? b : a), null);
  // Nobody sails in the dark, so after sunset only the night-time and lit things can lead.
  const list = scored.map((a) => ({ ...a, score: !c.isDay && !['stargazing', 'running'].includes(a.id) ? Math.min(a.score, 30) : a.score })).sort((a, b) => b.score - a.score), top = list[0], t = THINGS[top.id], good = top.score >= 45;
  const size = wide ? 560 : 320;
  return (
    <>
      <section className="edge outside">
        <Poster max={210} wide={360} room={wide ? 0.55 : 1}>{good ? t.word : 'Stay in'}</Poster>
        <p className="big say">{good ? <>{t.name} is <b>{verdict(top.score)}</b> {hour ? `at ${at(c.time)}` : 'right now'}.</> : <>Nothing outside is much fun {hour ? `at ${at(c.time)}` : 'right now'}.</>} {temp(c.apparentTemperature, unit)} with gusts of {speed(c.windGusts, wind)}{c.precipitation >= 0.1 && ` and ${mm(c.precipitation)} of rain`}.</p>
        <div className="giant"><Art name={good ? t.art : 'kettle'} h={size * (good ? t.h : 0.8)} tilt={-7} /></div>
      </section>
      <section className="edge others"><h2>Everything else. The bigger it is, the better the moment.</h2>
        <ul>{list.slice(good ? 1 : 0).map((a, i) => { const x = THINGS[a.id], b = best(a.id), k = 0.3 + (a.score / 100) * 0.7; return (
          <li key={a.id}><Art name={x.art} h={(wide ? 210 : 130) * k * Math.max(0.7, x.h)} tilt={i % 2 ? 5 : -5} /><p style={{ '--k': k } as React.CSSProperties}><b>{x.name}</b><br />{verdict(a.score)[0].toUpperCase() + verdict(a.score).slice(1)}.{b && b.i !== hour && b.s > a.score + 8 && <> Best at <button type="button" className="link" onClick={() => setHour(b.i)}>{at(b.h.time)}</button></>}</p></li>); })}</ul></section>
      <Sea weather={weather} unit={unit} />
      <Rules weather={weather} />
      <Keep weather={weather} unit={unit} wind={wind} />
    </>
  );
}

function Sea({ weather, unit }: Pick2<'weather' | 'unit'>) {
  const { latitude, longitude, name } = weather.location, s = useReading(() => waves(latitude, longitude), [latitude, longitude]), W = useWidth();
  if (s === undefined) return null;
  if (s === null) return <section className="edge"><h2>The sea.</h2><p>There is no wave forecast for {name}, most likely because it is inland.</p></section>;
  // Wave height and spacing on screen follow the real ones.
  const a = Math.min(90, 6 + s.height * 26), l = Math.max(50, s.every * 16);
  let d = `M${-l} 100`;
  for (let x = -l; x < W + l; x += l) d += `Q${x + l * 0.75} ${100 - a * 0.2} ${x + l * 0.7} ${100 - a}Q${x + l * 0.8} 100 ${x + l} 100`;
  return <section className="sea"><svg width={W} height="130" aria-hidden="true"><path d={`${d}V130H${-l}Z`} fill="#bfeaff" /></svg><p className="edge big">Waves of <b>{s.height.toFixed(1)} m</b>, one every {Math.round(s.every)} seconds, from the {compass(s.from)}.{s.sea !== null && <> The water is <b>{temp(s.sea, unit)}</b>.</>} {s.height < 0.5 ? 'Flat, good for a swim or a paddle.' : s.height < 1.3 ? 'Good for learning to surf.' : s.height < 2.4 ? 'Good for surfers who know what they do.' : 'Leave it to experts.'}</p><p className="edge">For tides, check the official tables for your beach.</p></section>;
}
type Pick2<K extends keyof PageProps> = { [P in K]: PageProps[P] };

const METRIC: Record<CustomWeatherRule['metric'], [string, string, (h: HourlyForecastItem) => number]> = { temperature: ['Temperature', '°C', (h) => h.temperature], windSpeed: ['Wind', ' km/h', (h) => h.windSpeed], precipitation: ['Rain', ' mm', (h) => h.precipitation], cloudCover: ['Cloud', '%', (h) => h.cloudCover], uvIndex: ['UV index', '', (h) => h.uvIndex] };
const FIRST: CustomWeatherRule[] = [
  { id: 'rule-frost', name: 'Cover the plants', metric: 'temperature', operator: '<=', threshold: 2, unitLabel: '°C', enabled: true },
  { id: 'rule-sailing', name: 'Good sailing wind', metric: 'windSpeed', operator: '>=', threshold: 22, unitLabel: 'km/h', enabled: true },
  { id: 'rule-astro', name: 'Sky clear enough for stars', metric: 'cloudCover', operator: '<=', threshold: 25, unitLabel: '%', enabled: true },
  { id: 'rule-uv', name: 'Sun cream needed', metric: 'uvIndex', operator: '>=', threshold: 5, unitLabel: 'UV', enabled: true },
];
const hit = (v: number, r: CustomWeatherRule) => (r.operator === '<' ? v < r.threshold : r.operator === '<=' ? v <= r.threshold : r.operator === '>' ? v > r.threshold : v >= r.threshold);

function Rules({ weather }: Pick2<'weather'>) {
  const [rules, save] = useSaved<CustomWeatherRule[]>('aether_custom_rules', FIRST);
  const [adding, setAdding] = useState(false), [name, setName] = useState(''), [metric, setMetric] = useState<CustomWeatherRule['metric']>('temperature'), [op, setOp] = useState<'>=' | '<='>('>='), [limit, setLimit] = useState('18');
  const when = (r: CustomWeatherRule) => { const i = weather.hourly.findIndex((h) => hit(METRIC[r.metric][2](h), r)), h = weather.hourly[i]; return i < 0 ? null : i === 0 ? 'Now' : `${h.time.slice(0, 10) === weather.current.time.slice(0, 10) ? 'Today' : dayName(h.time)} at ${at(h.time)}`; };
  return (
    <section className="edge rules"><h2>Things you are waiting for, checked against the next 48 hours.</h2>
      <ul>{rules.map((r) => { const w = when(r); return <li key={r.id} className={w ? 'yes' : ''}><p><b>{w ?? 'Not yet'}</b>{r.name}, when {METRIC[r.metric][0].toLowerCase().replace('uv', 'UV')} is {r.threshold}{METRIC[r.metric][1]} or {r.operator[0] === '>' ? 'more' : 'less'}</p><button type="button" className="link" aria-label={`Remove ${r.name}`} onClick={() => save(rules.filter((x) => x.id !== r.id))}>Remove</button></li>; })}</ul>
      {adding ? <form onSubmit={(e) => { e.preventDefault(); save([{ id: `rule-${Date.now()}`, name: name.trim() || 'My rule', metric, operator: op, threshold: Number(limit) || 0, unitLabel: METRIC[metric][1].trim(), enabled: true }, ...rules]); setAdding(false); setName(''); }}>
        <label className="field"><span>What for?</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Wash the car" autoFocus /></label>
        <Pick label="What to watch" value={metric} options={(Object.keys(METRIC) as CustomWeatherRule['metric'][]).map((k) => [k, METRIC[k][0]])} onPick={setMetric} />
        <div className="row"><label className="field short"><span>Limit in {METRIC[metric][1].trim() || 'points'}</span><input type="number" step="any" required value={limit} onChange={(e) => setLimit(e.target.value)} /></label><Pick label="Which side" value={op} options={[['>=', 'or more'], ['<=', 'or less']]} onPick={setOp} /></div>
        <div className="row"><button className="btn">Save</button><button type="button" className="btn quiet" onClick={() => setAdding(false)}>Cancel</button></div></form>
        : <button type="button" className="btn" onClick={() => setAdding(true)}>Wait for something</button>}
    </section>
  );
}

function download(name: string, type: string, text: string) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Calendar entries at the real times, and the ten days as a page to print. */
function Keep({ weather, unit, wind }: Pick2<'weather' | 'unit' | 'wind'>) {
  const place = weather.location.name, slug = place.toLowerCase().replace(/[^a-z0-9]+/g, '-'), nowIso = weather.current.time;
  const day = weather.daily.find((d) => d.sunset > nowIso) ?? weather.daily[0], stamp = (date: string, m: number) => { const d = new Date(Date.parse(`${date}T00:00:00Z`) + m * 6e4); return d.toISOString().slice(0, 19).replace(/[-:]/g, ''); };
  const clear = weather.hourly.slice(0, 36).map((h) => ({ h, dark: !hourAs(weather, h).current.isDay })).filter((x) => x.dark).reduce<HourlyForecastItem | null>((a, { h }) => (!a || h.cloudCover < a.cloudCover ? h : a), null);
  const ics = (title: string, date: string, from: number, to: number) => download(`${slug}-${title.toLowerCase().replace(/ /g, '-')}.ics`, 'text/calendar;charset=utf-8', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BookMarkSoft Weather//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@bookmarksoft`, `DTSTAMP:${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`, `DTSTART;TZID=${weather.timezone}:${stamp(date, from)}`, `DTEND;TZID=${weather.timezone}:${stamp(date, to)}`, `SUMMARY:${title} in ${place.replace(/([,;\\])/g, '\\$1')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'));
  const print = () => download(`${slug}-weather.html`, 'text/html;charset=utf-8', `<!doctype html><meta charset="utf-8"><title>${safe(place)}, ten days</title><style>body{font:700 15px/1.5 'Red Hat Display',system-ui,sans-serif;margin:40px;color:#000}h1{font-size:90px;line-height:.8;letter-spacing:-.06em;font-weight:900}table{border-collapse:collapse;width:100%}td{border-top:2px solid #000;padding:9px 12px 9px 0}</style><h1>${deg(weather.current.temperature, unit)}°</h1><p>${safe(place)}, ${dayName(nowIso)} at ${at(nowIso)}. ${sky(weather.current.weatherCode, !weather.current.isDay)}.</p><table>${weather.daily.map((d) => `<tr><td>${dayName(d.date)} ${d.date.slice(8)}</td><td>${temp(d.temperatureMin, unit)} to ${temp(d.temperatureMax, unit)}</td><td>${sky(d.weatherCode)}</td><td>${mm(d.precipitationSum)}</td><td>gusts ${speed(d.windGustsMax, wind)}</td><td>${garmentName[garment(d.apparentTemperatureMax, 0, d.precipitationProbabilityMax)]}</td><td>${at(d.sunrise)} to ${at(d.sunset)}</td></tr>`).join('')}</table>`);
  const gold = minutesOf(day.sunset) - 50;
  return <section className="edge keep"><h2>Put it in your calendar, or on the fridge.</h2><div className="row"><button type="button" className="btn quiet" onClick={() => ics('Golden light', day.date, gold, gold + 60)}>Golden light, {clock(gold)}</button>{clear && <button type="button" className="btn quiet" onClick={() => ics('Stargazing', clear.time.slice(0, 10), minutesOf(clear.time), minutesOf(clear.time) + 60)}>Clearest dark hour, {at(clear.time)}</button>}<button type="button" className="btn quiet" onClick={print}>Ten days to print</button></div></section>;
}
