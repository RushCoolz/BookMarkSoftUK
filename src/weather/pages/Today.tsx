import React, { useEffect, useRef, useState } from 'react';
import { Bell, Droplets, MoonStar, Pause, Play, Send, TrendingUp, TriangleAlert, Wind } from 'lucide-react';
import { WeatherData } from '../../types/weather';
import { soon, usual } from '../data';
import { AskBar } from '../ask-ui';
import { askAll, Sure as Voices } from '../sure';
import { DaySure, Sure } from '../sure-ui';
import { Dials } from '../dials';
import { heat, Roll, Scene, still } from '../live';
import { at, clock, dayName, gap, garmentName, isSnow, minutesOf, mm, nextRain, sky, speed, temp, warnings } from '../plain';
import { dryTime, FIRST_PLAN, grade, isNight, outfit, plan, pressureTrend, spell, Todo } from '../plan';
import { Card, DayChart, Face, Metric, METRICS, PageProps, Pick, Row, Sheet, skyIcon, Stat, useReading, useSaved } from '../ui';
import { air, level } from './Body';
import { KIND_ICON } from './Plan';

export function Today({ now, weather, hour, setHour, unit, wind, ask }: PageProps) {
  const [metric, setMetric] = useState<Metric>('temp'), [todos] = useSaved<Todo[]>('bookmarksoft_plan', FIRST_PLAN);
  const c = now.current, { pieces, top } = outfit(now, hour), rain = nextRain(weather.hourly, hour), warn = warnings(weather, wind), today = weather.daily[0], l = weather.location;
  const normal = useReading(() => usual(l.latitude, l.longitude, weather.current.time), [l.latitude, l.longitude, weather.current.time.slice(0, 10)]);
  const sure = useReading(() => askAll(l.latitude, l.longitude, weather.timezone), [l.latitude, l.longitude, weather.lastUpdated]);
  const exact = unit === 'fahrenheit' ? c.temperature * 1.8 + 32 : c.temperature, [whole, part] = (Math.abs(exact) < 0.05 ? 0 : exact).toFixed(1).split('.'), list = plan(weather, todos, { unit, wind });
  const p = pressureTrend(weather), diff = normal && today ? today.temperatureMax - normal.max : 0;
  const take = pieces.some((x) => x.art === 'umbrella') && top !== 'raincoat' ? ' and an umbrella' : '';
  // Play runs the next 24 hours. The mark glides from hour to hour, and the whole page goes with it.
  const [playing, setPlaying] = useState(false), at24 = useRef(hour); at24.current = hour;
  useEffect(() => { if (!playing) return; const t = setInterval(() => { if (at24.current >= 24) { setPlaying(false); return; } setHour(Math.min(24, at24.current + (still() ? 3 : 1))); }, still() ? 1200 : 420); return () => clearInterval(t); }, [playing]);
  const play = () => { if (!playing && hour >= 24) setHour(0); setPlaying(!playing); }, slide = (n: number) => { setPlaying(false); setHour(n); };
  const [sent, setSent] = useState('');
  const share = async () => {
    const text = `${l.name}, ${temp(c.temperature, unit)}, ${sky(c.weatherCode, !c.isDay).toLowerCase()}. ${rain.line} Wear a ${garmentName[top].replace(/^[A-SU-Z]/, (x) => x.toLowerCase())}${take}.`;
    try { if (navigator.share) await navigator.share({ text, url: location.origin }); else { await navigator.clipboard.writeText(text); setSent('Copied. Paste it into a message.'); } } catch (e) { if ((e as Error).name !== 'AbortError') setSent('This browser did not allow copying.'); }
  };
  return (
    <div className="cols">
      <div>
        <section className="amount">
          <small>{hour ? `${at(c.time)}, ${c.time.slice(0, 10) === weather.current.time.slice(0, 10) ? 'today' : 'tomorrow'}` : 'Right now'} · {sky(c.weatherCode, !c.isDay)}</small>
          <h1 aria-label={temp(c.temperature, unit)}><Roll text={whole} /><i><Roll text={`.${part}°`} /></i></h1>
          <p className="say">Wear a {garmentName[top].replace(/^[A-SU-Z]/, (x) => x.toLowerCase())}{take}. {rain.line}</p>
          <AskBar open={ask} />
        </section>
        {warn.length > 0 && <div className="card" style={{ marginBottom: 14 }}>{warn.map((w) => <Row key={w.id} icon={TriangleAlert} hue="var(--accent)" title={`${w.title} ${w.when}`} sub={w.why} href="#alerts" />)}</div>}
        <Scene now={now} weather={weather} />
        <section className="block hours"><div className="card">
          <Pick label="Show" value={metric} options={METRICS} onPick={setMetric} />
          <DayChart weather={weather} hours={weather.hourly.slice(0, 25)} i={hour} set={slide} {...{ metric, unit, wind }} />
        </div><div className="under"><button type="button" className="btn play-day" onClick={play}>{playing ? <Pause /> : <Play />}{playing ? 'Stop' : 'Play the day'}</button>{hour > 0 ? <button type="button" className="link" onClick={() => slide(0)}>Back to now</button> : <p className="note">Or slide along the line yourself.</p>}</div></section>
        <Soon {...{ weather }} />
        <Sure {...{ sure, weather, hour, unit }} />
        <section className="block"><div className="cap"><h2>What to wear</h2><a className="more" href="#wardrobe">Why</a></div><div className="card faces">{pieces.map((x) => <span key={x.name}><Face art={x.art} big />{x.name}</span>)}</div></section>
        <Glance {...{ now, weather, hour }} />
      </div>
      <div>
        <Card title="Your day" side={<a className="more" href="#plan">Change</a>}>
          {list.length ? list.map((x) => { const g = grade(x.score); return <Row key={x.todo.id} icon={KIND_ICON[x.todo.kind]} title={x.todo.name} sub={x.why} end={x.when} endSub={x.todo.time ? g.word : g.tone === 'bad' ? 'Best, but poor' : `${g.word}, best time`} tone={g.tone} />; }) : <p className="note pad">Nothing planned. Add what you do, and the best hour shows up here.</p>}
          <Row icon={Send} title="Send this weather to someone" sub={sent || 'The number, the rain and what to wear'} onClick={share} />
        </Card>
        {normal && today && <Card><Row icon={TrendingUp} title={Math.abs(diff) < 0.8 ? 'As warm as usual' : `${gap(diff, unit)}° ${diff > 0 ? 'warmer' : 'colder'} than usual`} sub={`Compared with this date in the last ${normal.years.length} years`} href="#usual" /></Card>}
        <Days {...{ weather, unit, wind, sure }} />
        <Dials {...{ now, weather, hour, unit, wind }} />
        {p.strong && p.until && <Card><Row icon={Bell} title={`Pressure ${p.most < 0 ? 'drops' : 'climbs'} fast before ${at(p.until)}`} sub="Some people get a headache or sore joints" href="#pressure" /></Card>}
      </div>
    </div>
  );
}

/** One answer from each of the other tabs, so nobody has to go and look for it. */
function Glance({ now, weather, hour }: Pick2<'now' | 'weather' | 'hour'>) {
  const a = weather.airQuality, dry = dryTime(weather, hour), dark = weather.hourly.slice(0, 24).filter((h) => isNight(weather, h.time)), cloud = dark.length ? dark.reduce((s, h) => s + h.cloudCover, 0) / dark.length : null;
  const pollen = a ? Math.max(a.birchPollen ?? 0, a.alderPollen ?? 0, a.olivePollen ?? 0, a.grassPollen ?? 0, a.ragweedPollen ?? 0, a.mugwortPollen ?? 0) : 0, known = a && [a.birchPollen, a.grassPollen, a.alderPollen].some((v) => v != null), when = hour ? `at ${at(now.current.time)}` : 'now';
  return <Card title="Also today">
    {a && <Row icon={Wind} hue="var(--wind)" title={`${air(a.europeanAqi)[0]} air`} sub={known ? `${['Low', 'Some', 'High', 'Very high'][level(pollen)]} pollen` : air(a.europeanAqi)[1]} href="#air-pollen" />}
    <Row icon={Droplets} hue="var(--rain)" title={dry ? 'Washing dries outside' : 'Dry the washing inside'} sub={dry ? `In about ${spell(dry)}, if you hang it ${when}` : `It would stay wet ${when}`} href="#microclimate" />
    {cloud !== null && <Row icon={MoonStar} hue="var(--moon)" title={cloud < 35 ? 'Clear night for stars' : cloud < 70 ? 'Some stars tonight' : 'No stars tonight'} sub={`${Math.round(cloud)}% cloud after dark`} href="#celestial" />}
  </Card>;
}

/** The next two hours in steps of 15 minutes. Only here when there is something falling. */
function Soon({ weather }: { weather: WeatherData }) {
  const l = weather.location, r = useReading(() => soon(l.latitude, l.longitude), [l.latitude, l.longitude, weather.lastUpdated]);
  if (!r || !r.some((v) => v >= 0.05)) return null;
  const m = minutesOf(weather.current.time), most = Math.max(...r), first = r.findIndex((v) => v >= 0.05), stop = r.findIndex((v, i) => i > first && r.slice(i).every((x) => x < 0.05)), when = (i: number) => clock(Math.floor(m / 15) * 15 + i * 15);
  return <Card title="The next two hours"><p className="say2">{first ? `Starts around ${when(first)}.` : stop > 0 ? `Stops around ${when(stop)}.` : `Heaviest around ${when(r.indexOf(most))}.`}</p><div className="soon" role="img" aria-label={r.map((v, i) => `${when(i)}, ${mm(v)}`).join('. ')}>{r.map((v, i) => <span key={i}><i style={{ height: `${v < 0.05 ? 3 : 12 + (v / Math.max(0.6, most)) * 88}%`, animationDelay: `${i * 45}ms` }} /></span>)}</div><p className="soon-times"><span>Now</span><span>{when(4)}</span><span>{when(8)}</span></p></Card>;
}

function Days({ weather, unit, wind, sure }: { weather: WeatherData; sure: Voices | null | undefined } & Pick2<'unit' | 'wind'>) {
  const [open, setOpen] = useState<string | null>(null), d = weather.daily, lo = Math.min(...d.map((x) => x.temperatureMin)), hi = Math.max(...d.map((x) => x.temperatureMax)), pos = (v: number) => `${((v - lo) / Math.max(1, hi - lo)) * 100}%`;
  return (
    <Card title="Next 10 days">
      <ol>{d.map((x, i) => { const I = skyIcon(x.weatherCode); return <li key={x.date}><button type="button" className="day" onClick={() => setOpen(x.date)} aria-label={`${i ? dayName(x.date) : 'Today'}, ${sky(x.weatherCode)}, ${temp(x.temperatureMin, unit)} to ${temp(x.temperatureMax, unit)}, ${mm(x.precipitationSum)}. Open the day`}>
        <span>{i ? i > 6 ? `${dayName(x.date, 'short')} ${+x.date.slice(8)}` : dayName(x.date) : 'Today'}<small className={x.precipitationSum >= 0.1 ? 'wet' : ''}>{x.precipitationSum >= 0.1 ? mm(x.precipitationSum) : 'Dry'}</small></span><I /><em>{temp(x.temperatureMin, unit)}</em><i style={{ '--a': pos(x.temperatureMin), '--b': pos(x.temperatureMax), '--from': heat(x.temperatureMin), '--to': heat(x.temperatureMax), '--n': i } as React.CSSProperties} /><em>{temp(x.temperatureMax, unit)}</em></button></li>; })}</ol>
      {open && <Day date={open} close={() => setOpen(null)} {...{ weather, unit, wind, sure }} />}
    </Card>
  );
}

function Day({ date, close, weather, unit, wind, sure }: { date: string; close: () => void; weather: WeatherData; sure: Voices | null | undefined } & Pick2<'unit' | 'wind'>) {
  const d = weather.daily.find((x) => x.date === date)!, hours = weather.hourly.filter((h) => h.time.startsWith(date)), [i, set] = useState(Math.min(hours.length - 1, Math.max(0, hours.findIndex((h) => h.time.slice(11, 13) === '12')))), [metric, setMetric] = useState<Metric>('temp');
  const title = new Date(`${date}T12:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return (
    <Sheet title={title} close={close}>
      <p className="say" style={{ padding: '0 4px' }}>{sky(d.weatherCode)}, {temp(d.temperatureMin, unit)} to {temp(d.temperatureMax, unit)}. {d.precipitationSum >= 0.1 ? `${mm(d.precipitationSum)} of ${isSnow(d.weatherCode) ? 'snow' : 'rain'}, ${d.precipitationProbabilityMax}% chance.` : 'No rain.'}</p>
      <DaySure {...{ sure, date, unit }} />
      {hours.length >= 6 ? <div><Pick label="Show" value={metric} options={METRICS} onPick={setMetric} /><DayChart weather={weather} startsNow={false} {...{ hours, i, set, metric, unit, wind }} /></div> : <p className="note">{hours.length ? 'Only a few hours of this day are left.' : 'Hours are shown for the first eight days. This one is too far ahead to trust hour by hour.'}</p>}
      <div className="stats"><Stat name="Gusts up to">{speed(d.windGustsMax, wind)}</Stat><Stat name="UV index">{Math.round(d.uvIndexMax)}</Stat><Stat name="Sunrise">{at(d.sunrise)}</Stat><Stat name="Sunset">{at(d.sunset)}</Stat></div>
    </Sheet>
  );
}
type Pick2<K extends keyof PageProps> = { [P in K]: PageProps[P] };
