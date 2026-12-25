import React, { useEffect, useState } from 'react';
import { Bell, CalendarClock, CloudRain, Car, Gauge, Globe, Headphones, House, MapPin, Moon, NotebookPen, Plus, Search, Shirt, Sun, Trash2, TrendingUp, TriangleAlert, Trees, Wind } from 'lucide-react';
import { CustomWeatherRule, HourlyForecastItem, LocationData, WeatherData } from '../../types/weather';
import { decodeWmoCode, POPULAR_LOCATIONS } from '../../services/weatherService';
import { soundscape, SoundscapeChannelMix } from '../../services/soundscapeService';
import { CityNow, cityNow, events, quakes } from '../data';
import { heat } from '../live';
import { at, clock, gap, mm, sky, speed, temp, warnings } from '../plain';
import { dayWord } from '../plan';
import { Card, Head, Icon, Missing, PageProps, Pick, PlaceField, Row, Sheet, skyIcon, Slide, useReading, useSaved } from '../ui';

const GROUPS: [string, [string, Icon, string, string][]][] = [
  ['Today', [['wardrobe', Shirt, 'What to wear', 'Clothes for any hour'], ['alerts', Bell, 'Alerts', 'Warnings, and what you wait for'], ['usual', TrendingUp, 'Past years', 'Is this normal for the date']]],
  ['Map', [['radar', CloudRain, 'Rain and wind', 'Also cloud and warmth'], ['places', MapPin, 'Your places', 'Compare towns side by side'], ['world', Globe, 'World events', 'Earthquakes, fires and storms']]],
  ['Plan', [['plan', CalendarClock, 'Your day', 'The best hour for what you do'], ['commute', Car, 'Travel', 'Weather along your route, and flying'], ['outdoor', Trees, 'Outside', 'Sport, picnics and the sea'], ['microclimate', House, 'Home', 'Washing, plants, solar panels']]],
  ['Health', [['air-pollen', Wind, 'Air, pollen and sun', 'Hay fever, dust and sunburn'], ['pressure', Gauge, 'Headaches', 'Air pressure, sore joints']]],
  ['Sky', [['celestial', Moon, 'Night sky', 'Moon, stars and planets'], ['notes', NotebookPen, 'Diary', 'What you saw outside'], ['sounds', Headphones, 'Sounds', 'Rain and wind to relax to']]],
];
/** Every subject keeps its own colour. */
const HUE: Record<string, string> = { 'wardrobe': '#e0379a', 'plan': 'var(--accent)', 'radar': 'var(--rain)', 'commute': '#e8301f', 'air-pollen': 'var(--wind)', 'pressure': '#8a2be2', 'microclimate': '#c77700', 'outdoor': '#138a4c', 'alerts': 'var(--accent)', 'places': '#e8301f', 'usual': '#c77700', 'celestial': '#5a3df0', 'world': 'var(--rain)', 'notes': '#138a4c', 'sounds': '#8a2be2' };
export function More() {
  const [q, setQ] = useState(''), hit = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase()), groups = GROUPS.map(([t, l]) => [t, l.filter((x) => hit(`${x[2]} ${x[3]}`))] as const).filter(([, l]) => l.length);
  return (
    <>
      <h2 style={{ margin: '30px 4px 12px' }}>All pages</h2>
      <label className="search" style={{ background: 'var(--surface)', marginBottom: 22 }}><Search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Hay fever, washing, stars" aria-label="Find a page" /></label>
      <div className="cols">{groups.map(([title, list]) => <div key={title} style={{ marginBottom: 22 }}><Card title={title}>{list.map(([id, I, name, sub]) => <Row key={id} icon={I} hue={HUE[id]} title={name} sub={sub} href={`#${id}`} />)}</Card></div>)}</div>
      {!groups.length && <p className="note">Nothing here for “{q}”. Try a shorter word.</p>}
    </>
  );
}

const METRIC: Record<CustomWeatherRule['metric'], [string, string, (h: HourlyForecastItem) => number]> = { temperature: ['Temperature', '°C', (h) => h.temperature], windSpeed: ['Wind', ' km/h', (h) => h.windSpeed], precipitation: ['Rain', ' mm', (h) => h.precipitation], cloudCover: ['Cloud', '%', (h) => h.cloudCover], uvIndex: ['UV index', '', (h) => h.uvIndex] };
export const FIRST_RULES: CustomWeatherRule[] = [
  { id: 'rule-frost', name: 'Cover the plants', metric: 'temperature', operator: '<=', threshold: 2, unitLabel: '°C', enabled: true },
  { id: 'rule-uv', name: 'Sun cream needed', metric: 'uvIndex', operator: '>=', threshold: 5, unitLabel: 'UV', enabled: true },
  { id: 'rule-astro', name: 'Clear sky for stars', metric: 'cloudCover', operator: '<=', threshold: 25, unitLabel: '%', enabled: false },
];
const hit = (v: number, r: CustomWeatherRule) => (r.operator === '<' ? v < r.threshold : r.operator === '<=' ? v <= r.threshold : r.operator === '>' ? v > r.threshold : v >= r.threshold);
/** The first hour in the next two days that meets a rule. */
export const meets = (w: WeatherData, r: CustomWeatherRule) => (r.enabled ? w.hourly.slice(0, 48).find((h) => hit(METRIC[r.metric][2](h), r)) : undefined);

export function Alerts({ weather, wind }: PageProps) {
  const [rules, save] = useSaved<CustomWeatherRule[]>('aether_custom_rules', FIRST_RULES), [adding, setAdding] = useState(false), warn = warnings(weather, wind);
  const [name, setName] = useState(''), [metric, setMetric] = useState<CustomWeatherRule['metric']>('temperature'), [op, setOp] = useState<'>=' | '<='>('<='), [limit, setLimit] = useState('0');
  return (
    <>
      <Head title="Alerts">{warn.length ? 'Read this before you go out.' : 'No dangerous weather right now.'}</Head>
      <div className="cols">
        <Card title="Warnings">{warn.length ? warn.map((w) => <Row key={w.id} icon={TriangleAlert} title={`${w.title} ${w.when}`} sub={`${w.why} ${w.todo}`} />) : <Row icon={Sun} title="All clear" sub="No strong wind, heavy rain, thunder or strong sun" />}<p className="note pad">Worked out from the forecast. For official warnings, see the <a className="link" href="https://www.metoffice.gov.uk/weather/warnings-and-advice/uk-warnings" target="_blank" rel="noreferrer">Met Office</a>.</p></Card>
        <Card title="What you wait for">
          {rules.map((r) => { const h = meets(weather, r); return <div key={r.id} style={{ display: 'flex', alignItems: 'center' }}><label className="switch" style={{ flex: 1 }}><span className="mid"><b>{r.name}</b><small className={h ? 'good' : ''}>{!r.enabled ? 'Off' : h ? `${dayWord(weather, h.time)}, ${h === weather.hourly[0] ? 'now' : at(h.time)}` : 'Not in the next two days'}</small><small>{METRIC[r.metric][0]} {r.threshold}{METRIC[r.metric][1]} or {r.operator[0] === '>' ? 'more' : 'less'}</small></span><input type="checkbox" role="switch" checked={r.enabled} onChange={(e) => save(rules.map((x) => (x.id === r.id ? { ...x, enabled: e.target.checked } : x)))} /></label><button type="button" className="round" aria-label={`Remove ${r.name}`} onClick={() => save(rules.filter((x) => x.id !== r.id))}><Trash2 /></button></div>; })}
          <div className="pair"><button type="button" className="btn" onClick={() => setAdding(true)}><Plus />Wait for something</button></div>
        </Card>
      </div>
      <p className="note">Alerts are checked whenever you open the app. An orange dot on the bell means one was met. It cannot message you while it is closed.</p>
      {adding && <Sheet title="Wait for something" close={() => setAdding(false)}><form className="form" onSubmit={(e) => { e.preventDefault(); save([{ id: `rule-${Date.now()}`, name: name.trim() || 'My alert', metric, operator: op, threshold: Number(limit) || 0, unitLabel: METRIC[metric][1].trim(), enabled: true }, ...rules]); setAdding(false); setName(''); }}>
        <label className="field">What for?<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Snow day" maxLength={40} /></label>
        <label className="field">Watch<select value={metric} onChange={(e) => setMetric(e.target.value as CustomWeatherRule['metric'])}>{(Object.keys(METRIC) as CustomWeatherRule['metric'][]).map((k) => <option key={k} value={k}>{METRIC[k][0]}</option>)}</select></label>
        <label className="field">Limit{METRIC[metric][1].trim() && ` in ${METRIC[metric][1].trim()}`}<input type="number" step="any" required value={limit} onChange={(e) => setLimit(e.target.value)} /></label>
        <div><Pick label="Which side" value={op} options={[['<=', 'or less'], ['>=', 'or more']]} onPick={setOp} /></div><button className="btn">Save</button></form></Sheet>}
    </>
  );
}

const START = POPULAR_LOCATIONS.filter((l) => ['edi', 'man', 'nyc', 'tok'].includes(String(l.id))), same = (a: LocationData, b: LocationData) => Math.abs(a.latitude - b.latitude) < 0.05 && Math.abs(a.longitude - b.longitude) < 0.05;
/** Two towns against each other. The bars grow from the middle, so the longer side wins. */
function Versus({ weather, saved, seen, unit, wind }: { weather: WeatherData; saved: LocationData[]; seen: Record<string, CityNow | null> } & Pick2) {
  const [id, setId] = useState(String(saved[0]?.id)), other = saved.find((l) => String(l.id) === id) ?? saved[0], v = other && seen[other.id], c = weather.current;
  if (!other) return null;
  const lines: [string, number, number, (n: number) => string, (n: number) => string, number, number][] = v ? [['Temperature', c.temperature, v.temp, (n) => temp(n, unit), heat, -10, 38], ['Feels like', c.apparentTemperature, v.feels, (n) => temp(n, unit), heat, -10, 38], ['Rain today', weather.daily[0]?.precipitationSum ?? 0, v.rain, mm, () => 'var(--rain)', 0, 15], ['Wind', c.windSpeed, v.wind, (n) => speed(n, wind), () => 'var(--wind)', 0, 60], ['Cloud', c.cloudCover, v.cloud, (n) => `${Math.round(n)}%`, () => 'var(--cloud-deep)', 0, 100], ['Humidity', c.relativeHumidity, v.damp, (n) => `${Math.round(n)}%`, () => '#5a3df0', 0, 100]] : [];
  const w = (n: number, lo: number, hi: number) => `${n <= lo ? 0 : Math.max(3, Math.min(100, ((n - lo) / (hi - lo)) * 100))}%`;
  return <Card title="Side by side"><div style={{ padding: 6 }}><Pick label="Compare with" value={String(other.id)} options={saved.map((l) => [String(l.id), l.name])} onPick={setId} /></div>
    {v ? <><p className="versus-names"><b>{weather.location.name}</b><b>{other.name}</b></p><ul className="versus">{lines.map(([n, a, b, f, hue, lo, hi]) => <li key={n}><b>{f(a)}</b><small>{n}</small><b>{f(b)}</b><i style={{ '--w': w(a, lo, hi), background: hue(a) } as React.CSSProperties} /><i style={{ '--w': w(b, lo, hi), background: hue(b) } as React.CSSProperties} /></li>)}</ul></> : <Missing what={other.name} v={v} />}</Card>;
}
type Pick2 = { unit: PageProps['unit']; wind: PageProps['wind'] };
export function Places({ weather, unit, wind, choose }: PageProps) {
  const [saved, save] = useSaved<LocationData[]>('aether_pinned_postcards', START), [seen, setSeen] = useState<Record<string, CityNow | null>>({}), [edit, setEdit] = useState(false), key = saved.map((l) => l.id).join();
  useEffect(() => { let live = true; saved.forEach((l) => cityNow(l).then((v) => live && setSeen((s) => ({ ...s, [l.id]: v })))); return () => { live = false; }; }, [key]);
  const here = weather.current.temperature, list = saved.filter((l) => !same(l, weather.location)), add = (l: LocationData) => { if (!saved.some((s) => same(s, l))) save([l, ...saved].slice(0, 12)); };
  return (
    <>
      <Head title="Your places">Compared with {temp(here, unit)} in {weather.location.name}. Tap one to switch to it.</Head>
      <div className="cols">
        <Card title="Saved" side={list.length > 0 && <button type="button" className="more" onClick={() => setEdit(!edit)}>{edit ? 'Done' : 'Edit'}</button>}>
          {list.map((l) => { const v = seen[l.id], d = v ? v.temp - here : 0, I = v ? skyIcon(v.code, !v.day) : MapPin; return <div key={l.id} style={{ display: 'flex', alignItems: 'center' }}><Row icon={I} title={l.name} sub={v ? `${sky(v.code, !v.day)}, ${new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: v.zone }).format(new Date())}` : v === null ? 'No answer right now' : 'Getting the weather'} end={v ? temp(v.temp, unit) : undefined} endSub={v ? Math.abs(d) < 0.6 ? 'Same as here' : `${gap(d, unit)}° ${d > 0 ? 'warmer' : 'colder'}` : undefined} onClick={() => choose(l)} />{edit && <button type="button" className="round" aria-label={`Remove ${l.name}`} onClick={() => save(saved.filter((s) => s.id !== l.id))}><Trash2 /></button>}</div>; })}
          {!list.length && <p className="note pad">No other places yet. Add one to compare it with {weather.location.name}.</p>}
        </Card>
        <Card title="Add a place"><div style={{ padding: 6 }}><PlaceField label="Add a place" onPick={add} /></div>{!saved.some((s) => same(s, weather.location)) && <div className="pair"><button type="button" className="btn quiet" onClick={() => add(weather.location)}>Save {weather.location.name}</button></div>}</Card>
        {list.length > 0 && <Versus {...{ weather, saved: list, seen, unit, wind }} />}
      </div>
    </>
  );
}

const ago = (h: number) => (h === 1 ? 'an hour ago' : `${h} hours ago`);
export function World({ weather }: PageProps) {
  const { latitude: lat, longitude: lon } = weather.location, q = useReading(() => quakes(lat, lon), [lat, lon]), e = useReading(() => events(lat, lon), [lat, lon]);
  return <><Head title="World events">What the planet is doing, and how far away it is.</Head><div className="cols"><Card title="Biggest earthquakes today">{q ? q.length ? q.map((x) => <Row key={x.id} title={x.place} sub={ago(x.ago)} end={x.size.toFixed(1)} endSub={`${x.km.toLocaleString('en-GB')} km away`} />) : <p className="note pad">None above 2.5. A quiet day.</p> : <Missing what="earthquakes" v={q} />}</Card><Card title="Fires, storms, ice and volcanoes">{e ? e.map((x) => <Row key={x.id} title={x.title} sub={`${x.km.toLocaleString('en-GB')} km away`} />) : <Missing what="NASA events" v={e} />}</Card></div><p className="note">From the US Geological Survey and NASA.</p></>;
}

const SEEN = ['Rain or hail', 'Strong wind', 'Rainbow or halo', 'Ice or flooding', 'Clear sky'];
export function Notes({ weather }: PageProps) {
  const name = weather.location.name, stamp = weather.current.time, [notes, save] = useSaved<{ id: number; kind: string; note: string; when: string }[]>(`bookmarksoft_seen_${name.toLowerCase()}`, []), [kind, setKind] = useState(SEEN[0]), [note, setNote] = useState('');
  return <><Head title="Weather diary">What you saw in {name}. It stays on this device.</Head><div className="cols"><Card><form className="form" style={{ padding: 8 }} onSubmit={(e) => { e.preventDefault(); save([{ id: Date.now(), kind, note: note.trim(), when: `${new Date(`${stamp.slice(0, 10)}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}, ${clock(+stamp.slice(11, 13) * 60 + +stamp.slice(14, 16))}, ${Math.round(weather.current.temperature)}°C` }, ...notes].slice(0, 60)); setNote(''); }}>
    <Pick label="What you see" value={kind} options={SEEN.map((k) => [k, k])} onPick={setKind} /><label className="field">A few words, if you like<input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} /></label><button className="btn">Save</button></form></Card>
    <Card>{notes.length ? notes.map((n) => <div key={n.id} style={{ display: 'flex', alignItems: 'center' }}><Row title={n.note || n.kind} sub={`${n.note ? `${n.kind}, ` : ''}${n.when}`} /><button type="button" className="round" aria-label={`Delete ${n.note || n.kind}`} onClick={() => save(notes.filter((x) => x.id !== n.id))}><Trash2 /></button></div>) : <p className="note pad">Nothing written yet. Look out of the window and save what you see.</p>}</Card></div></>;
}

const CHANNELS: [keyof SoundscapeChannelMix, string][] = [['rain', 'Rain'], ['thunder', 'Thunder'], ['wind', 'Wind'], ['chimes', 'Chimes'], ['chords', 'Soft chords']];
const PRESETS = [['auto-weather', 'Like outside'], ['shinkai-rain', 'Rainy night'], ['ghibli-meadow', 'Meadow'], ['aurora-zen', 'Quiet'], ['alpine-gale', 'Storm']] as const;
export function Sounds({ weather }: PageProps) {
  const [, draw] = useState(0), on = soundscape.getIsPlaying(), mix = soundscape.getMix(), c = weather.current, kind = decodeWmoCode(c.weatherCode, c.isDay).category;
  useEffect(() => { soundscape.setMixChangeCallback(() => draw((n) => n + 1)); return () => soundscape.setMixChangeCallback(() => {}); }, []);
  return <><Head title="Weather sounds">Made live on your device. It keeps playing while you use the other pages.</Head><Card><div className="pair"><button type="button" className="btn" onClick={() => { soundscape.toggle(kind, c.precipitation, c.windSpeed); draw((n) => n + 1); }}><Headphones />{on ? 'Stop' : 'Play'}</button></div>
    {on && <><div style={{ padding: 6 }}><Pick label="Sound" value={soundscape.getActivePreset()} options={PRESETS.map(([a, b]) => [a, b])} onPick={(p) => soundscape.applyPreset(p, kind, c.precipitation, c.windSpeed)} /></div>{CHANNELS.map(([k, n]) => <Slide key={k} label={n} says={`${Math.round(mix[k] * 100)}%`} min={0} max={1} step={0.05} value={mix[k]} onChange={(e) => soundscape.setChannelLevel(k, +e.target.value)} />)}</>}</Card></>;
}
