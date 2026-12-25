import React, { useState } from 'react';
import { Bell, Car, House, Moon, TrendingUp, TriangleAlert, Wind } from 'lucide-react';
import { WeatherData } from '../../types/weather';
import { usual } from '../data';
import { at, compass, dayName, gap, garmentName, isSnow, minutesOf, mm, nextRain, sky, speed, temp, warnings } from '../plain';
import { FIRST_PLAN, grade, outfit, plan, pressureTrend, Todo } from '../plan';
import { Card, DayChart, Face, Metric, PageProps, Pick, Row, Sheet, skyIcon, Stat, useReading, useSaved } from '../ui';
import { KIND_ICON } from './Plan';

export function Today({ now, weather, hour, setHour, unit, wind }: PageProps) {
  const [metric, setMetric] = useState<Metric>('temp'), [todos] = useSaved<Todo[]>('bookmarksoft_plan', FIRST_PLAN);
  const c = now.current, { pieces, top } = outfit(now, hour), rain = nextRain(weather.hourly, hour), warn = warnings(weather, wind), today = weather.daily[0], l = weather.location;
  const normal = useReading(() => usual(l.latitude, l.longitude, weather.current.time), [l.latitude, l.longitude, weather.current.time.slice(0, 10)]);
  const exact = unit === 'fahrenheit' ? c.temperature * 1.8 + 32 : c.temperature, [whole, part] = (Math.abs(exact) < 0.05 ? 0 : exact).toFixed(1).split('.'), list = plan(weather, todos, { unit, wind });
  const p = pressureTrend(weather), diff = normal && today ? today.temperatureMax - normal.max : 0;
  const take = pieces.some((x) => x.art === 'umbrella') && top !== 'raincoat' ? ' and an umbrella' : '';
  const light = weather.daily.find((d) => d.date === c.time.slice(0, 10)), m = minutesOf(c.time), sun = !light ? null : m < minutesOf(light.sunrise) ? ['Sunrise', at(light.sunrise)] : m < minutesOf(light.sunset) ? ['Sunset', at(light.sunset)] : ['Sunrise', at((weather.daily[weather.daily.indexOf(light) + 1] ?? light).sunrise)];
  return (
    <div className="cols">
      <div>
        <section className="amount">
          <small>{hour ? `${at(c.time)}, ${c.time.slice(0, 10) === weather.current.time.slice(0, 10) ? 'today' : 'tomorrow'}` : 'Right now'} · {sky(c.weatherCode, !c.isDay)}</small>
          <h1 aria-label={`${temp(c.temperature, unit)}`}>{whole}<i>.{part}°</i></h1>
          <p className="say">Wear a {garmentName[top].replace(/^[A-SU-Z]/, (x) => x.toLowerCase())}{take}. {rain.line}</p>
          {hour > 0 && <button type="button" className="link" onClick={() => setHour(0)}>Back to now</button>}
        </section>
        {warn.length > 0 && <div className="card" style={{ marginBottom: 14 }}>{warn.map((w) => <Row key={w.id} icon={TriangleAlert} title={`${w.title} ${w.when}`} sub={w.why} href="#alerts" />)}</div>}
        <section className="block"><div className="card">
          <div className="cap" style={{ margin: '4px 4px 0' }}><Pick label="Show" value={metric} options={[['temp', 'Temperature'], ['rain', 'Rain'], ['wind', 'Wind']]} onPick={setMetric} /></div>
          <DayChart weather={weather} hours={weather.hourly.slice(0, 25)} i={hour} set={setHour} {...{ metric, unit, wind }} />
        </div><p className="note">Slide along the line to see any hour.</p></section>
        <section className="block"><div className="cap"><h2>What to wear</h2><a className="more" href="#wardrobe">Why</a></div><div className="card faces">{pieces.map((x) => <span key={x.name}><Face art={x.art} big />{x.name}</span>)}</div></section>
        <section className="block"><div className="card quick">{([['commute', 'Travel', Car], ['air-pollen', 'Air', Wind], ['microclimate', 'Home', House], ['celestial', 'Night', Moon]] as const).map(([id, name, I]) => <a key={id} href={`#${id}`}><span className="ring"><I /></span>{name}</a>)}</div></section>
        <section className="block stats">
          <Stat name="Feels like" note={`${Math.round(c.relativeHumidity)}% humidity`}>{temp(c.apparentTemperature, unit)}</Stat>
          <Stat name="Wind" note={`From the ${compass(c.windDirection)}, gusts ${speed(c.windGusts, wind)}`}>{speed(c.windSpeed, wind)}</Stat>
          {sun && <Stat name={sun[0]} note={c.uvIndex >= 1 ? `UV index ${Math.round(c.uvIndex)}` : 'No sunburn risk'}>{sun[1]}</Stat>}
          <Stat name="Pressure" note={Math.abs(p.most) < 2 ? 'Steady for a day' : p.most < 0 ? 'Falling, often worse weather' : 'Rising, often better weather'}>{p.now} hPa</Stat>
        </section>
      </div>
      <div>
        <Card title="Your day" side={<a className="more" href="#plan">Change</a>}>
          {list.length ? list.map((x) => { const g = grade(x.score); return <Row key={x.todo.id} icon={KIND_ICON[x.todo.kind]} title={x.todo.name} sub={x.why} end={x.when} endSub={x.todo.time ? g.word : g.tone === 'bad' ? 'Best, but poor' : `${g.word}, best time`} tone={g.tone} />; }) : <p className="note pad">Nothing planned. Add what you do, and the best hour shows up here.</p>}
        </Card>
        {normal && today && <Card><Row icon={TrendingUp} title={Math.abs(diff) < 0.8 ? 'As warm as usual' : `${gap(diff, unit)}° ${diff > 0 ? 'warmer' : 'colder'} than usual`} sub={`Compared with this date in the last ${normal.years.length} years`} href="#usual" /></Card>}
        <Days {...{ weather, unit, wind }} />
        {p.strong && p.until && <Card><Row icon={Bell} title={`Pressure ${p.most < 0 ? 'drops' : 'climbs'} fast before ${at(p.until)}`} sub="Some people get a headache or sore joints" href="#pressure" /></Card>}
      </div>
    </div>
  );
}

function Days({ weather, unit, wind }: { weather: WeatherData } & Pick2<'unit' | 'wind'>) {
  const [open, setOpen] = useState<string | null>(null), d = weather.daily, lo = Math.min(...d.map((x) => x.temperatureMin)), hi = Math.max(...d.map((x) => x.temperatureMax)), pos = (v: number) => `${((v - lo) / Math.max(1, hi - lo)) * 100}%`;
  return (
    <Card title="Next 10 days">
      <ol>{d.map((x, i) => { const I = skyIcon(x.weatherCode); return <li key={x.date}><button type="button" className="day" onClick={() => setOpen(x.date)} aria-label={`${i ? dayName(x.date) : 'Today'}, ${sky(x.weatherCode)}, ${temp(x.temperatureMin, unit)} to ${temp(x.temperatureMax, unit)}, ${mm(x.precipitationSum)}. Open the day`}>
        <span>{i ? i > 6 ? `${dayName(x.date, 'short')} ${+x.date.slice(8)}` : dayName(x.date) : 'Today'}<small>{x.precipitationSum >= 0.1 ? mm(x.precipitationSum) : 'Dry'}</small></span><I /><em>{temp(x.temperatureMin, unit)}</em><i style={{ '--a': pos(x.temperatureMin), '--b': pos(x.temperatureMax) } as React.CSSProperties} /><em>{temp(x.temperatureMax, unit)}</em></button></li>; })}</ol>
      {open && <Day date={open} close={() => setOpen(null)} {...{ weather, unit, wind }} />}
    </Card>
  );
}

function Day({ date, close, weather, unit, wind }: { date: string; close: () => void; weather: WeatherData } & Pick2<'unit' | 'wind'>) {
  const d = weather.daily.find((x) => x.date === date)!, hours = weather.hourly.filter((h) => h.time.startsWith(date)), [i, set] = useState(Math.min(hours.length - 1, Math.max(0, hours.findIndex((h) => h.time.slice(11, 13) === '12')))), [metric, setMetric] = useState<Metric>('temp');
  const title = new Date(`${date}T12:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return (
    <Sheet title={title} close={close}>
      <p className="say" style={{ padding: '0 4px' }}>{sky(d.weatherCode)}, {temp(d.temperatureMin, unit)} to {temp(d.temperatureMax, unit)}. {d.precipitationSum >= 0.1 ? `${mm(d.precipitationSum)} of ${isSnow(d.weatherCode) ? 'snow' : 'rain'}, ${d.precipitationProbabilityMax}% chance.` : 'No rain.'}</p>
      {hours.length >= 6 ? <div><Pick label="Show" value={metric} options={[['temp', 'Temperature'], ['rain', 'Rain'], ['wind', 'Wind']]} onPick={setMetric} /><DayChart weather={weather} startsNow={false} {...{ hours, i, set, metric, unit, wind }} /></div> : <p className="note">{hours.length ? 'Only a few hours of this day are left.' : 'Hours are shown for the first eight days. This one is too far ahead to trust hour by hour.'}</p>}
      <div className="stats"><Stat name="Gusts up to">{speed(d.windGustsMax, wind)}</Stat><Stat name="UV index">{Math.round(d.uvIndexMax)}</Stat><Stat name="Sunrise">{at(d.sunrise)}</Stat><Stat name="Sunset">{at(d.sunset)}</Stat></div>
    </Sheet>
  );
}
type Pick2<K extends keyof PageProps> = { [P in K]: PageProps[P] };
