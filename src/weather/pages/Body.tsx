import React, { useState } from 'react';
import { dayName, at, gap, garment, garmentName, temp } from '../plain';
import { usual } from '../data';
import { heat } from '../live';
import { dayWord, outfit, pressureTrend } from '../plan';
import { Card, Head, Missing, PageProps, Pick, Row, Slide, Spark, Stat, Tone, useReading } from '../ui';

export function Wear({ now, weather, hour, setHour, unit }: PageProps) {
  const { top, pieces } = outfit(now, hour), must = pieces.filter((p) => p.must), rest = pieces.filter((p) => !p.must), feels = now.current.apparentTemperature;
  const changes = weather.hourly.slice(0, 24).map((h) => ({ h, g: garment(h.apparentTemperature, h.precipitation, h.precipitationProbability, h.weatherCode) })).filter((x, i, a) => !i || x.g !== a[i - 1].g);
  return (
    <>
      <Head title="What to wear">It feels like {temp(feels, unit)} {hour ? `at ${at(now.current.time)}` : 'outside now'}. {garmentName[top]} weather.</Head>
      <div className="cols">
        <div>
          <Card><Slide label="Going out" says={hour ? `${dayWord(weather, now.current.time)}, ${at(now.current.time)}` : 'Now'} min={0} max={24} value={hour} onChange={(e) => setHour(+e.target.value)} /></Card>
          {must.length > 0 && <Card title="You need">{must.map((p) => <Row key={p.name} art={p.art} title={p.name} sub={p.art === top && p.why.startsWith('It feels') ? `It feels like ${temp(feels, unit)}.` : p.why} />)}</Card>}
          {rest.length > 0 && <Card title={must.length ? 'Nice to have' : 'Enough for today'}>{rest.map((p) => <Row key={p.name} art={p.art} title={p.name} sub={p.why.startsWith('It feels') ? `It feels like ${temp(feels, unit)}.` : p.why} />)}</Card>}
        </div>
        <Card title="How it changes">{changes.map((x) => <Row key={x.h.time} art={x.g} title={garmentName[x.g]} sub={`Feels like ${temp(x.h.apparentTemperature, unit)}`} end={x.h === weather.hourly[0] ? 'Now' : `from ${at(x.h.time)}`} endSub={dayWord(weather, x.h.time)} />)}</Card>
      </div>
    </>
  );
}

export const level = (v: number) => (v > 50 ? 3 : v > 25 ? 2 : v > 10 ? 1 : 0), said = ['Low', 'Moderate', 'High', 'Very high'], tones: Tone[] = ['good', 'mid', 'bad', 'bad'];
export const air = (v: number): [string, string, Tone] => v <= 20 ? ['Clean', 'Nothing to worry about.', 'good'] : v <= 40 ? ['Fine', 'Good enough for anything outside.', 'good'] : v <= 60 ? ['So-so', 'You may notice it if your lungs are sensitive.', 'mid'] : v <= 80 ? ['Poor', 'Take it easy outside if you have asthma.', 'bad'] : ['Bad', 'Keep hard exercise indoors today.', 'bad'];
export function Air({ now, hour, weather }: PageProps) {
  const a = now.airQuality, uv = Math.max(...weather.hourly.slice(0, 24).map((h) => h.uvIndex)), peak = weather.hourly.slice(0, 24).find((h) => h.uvIndex === uv), [skin, setSkin] = useState(2);
  if (!a) return <><Head title="Air and pollen" /><Card><p className="note pad">The air quality service did not reply for {now.location.name}. Try again in a few minutes.</p></Card></>;
  const [word, line, tone] = air(a.europeanAqi), sum = (...v: (number | null | undefined)[]) => (v.every((x) => x == null) ? null : v.reduce<number>((s, x) => s + (x ?? 0), 0));
  const pollen = [{ name: 'Trees', art: 'tree', v: sum(a.birchPollen, a.alderPollen, a.olivePollen) }, { name: 'Grass', art: 'grass', v: sum(a.grassPollen) }, { name: 'Weeds', art: 'weed', v: sum(a.ragweedPollen, a.mugwortPollen) }];
  const burn = Math.max(10, Math.round((200 * [0, 0.8, 1, 1.6, 2.5][skin]) / (Math.max(0.1, uv) * 3)));
  return (
    <>
      <Head title="Air and pollen">{hour ? 'Measured now, not at the hour you chose. ' : ''}{line}</Head>
      <div className="cols">
        <div>
          <Card><p className="say2"><b className={tone}>{word}</b>, {Math.round(a.europeanAqi)} on the air quality index.</p><div className="scale airy"><i className="on" style={{ left: `${Math.min(100, a.europeanAqi)}%` }} /></div><p className="note pad" style={{ paddingTop: 0 }}>Under 20 is clean. Over 80 is bad.</p></Card>
          <Card title="Pollen">{pollen.every((p) => p.v === null) ? <p className="note pad">Pollen is only measured in Europe, and only in season, so there is no figure for {now.location.name}.</p> : pollen.map((p) => <Row key={p.name} art={p.art} title={p.name} end={p.v === null ? 'No figure' : said[level(p.v)]} endSub={p.v === null ? undefined : `${Math.round(p.v)} grains per m³`} tone={p.v === null ? undefined : tones[level(p.v)]} />)}</Card>
        </div>
        <div>
          <Card title="What is in the air">{([['Fine dust', 'Reaches your lungs', a.pm25, 15], ['Coarse dust', 'Irritates nose and throat', a.pm10, 45], ['Exhaust gas', 'Nitrogen dioxide', a.nitrogenDioxide, 25], ['Ozone', 'Builds up on hot days', a.ozone, 100]] as const).map(([n, s, v, max]) => <Row key={n} title={n} sub={s} end={`${Math.round(v)} µg/m³`} endSub={v > max ? `Over limit of ${max}` : `Limit ${max}`} tone={v > max ? 'bad' : undefined} />)}</Card>
          <Card title="Sun on your skin"><p className="say2">{uv < 1 ? 'You will not burn in the next 24 hours.' : <>Strongest at {peak && at(peak.time)}, UV index {Math.round(uv)}. Bare skin can burn after about {burn > 180 ? 'three hours or more' : `${burn} minutes`}.</>}</p><div style={{ padding: 6 }}><Pick label="Your skin" value={skin} options={[[1, 'Very fair'], [2, 'Fair'], [3, 'Olive'], [4, 'Dark']]} onPick={setSkin} /></div><p className="note pad">A rough guide. Cover up sooner if you burn easily.</p></Card>
        </div>
      </div>
    </>
  );
}

export function Pressure({ weather }: PageProps) {
  const p = pressureTrend(weather), low = p.list.indexOf(Math.min(...p.list));
  return (
    <>
      <Head title="Headaches and pressure">Fast changes in air pressure bother some people with migraine or sore joints.</Head>
      <div className="cols"><Card><p className="say2">{p.strong ? <>Pressure {p.most < 0 ? 'falls' : 'rises'} by {Math.abs(p.most).toFixed(0)} hPa in the six hours before {p.until && at(p.until)}. If that bothers you, plan for it.</> : 'No fast change in the next 24 hours.'}</p><Spark values={p.list} mark={low} /></Card>
        <section className="block stats"><Stat name="Now">{p.now} hPa</Stat><Stat name="Lowest" note={low ? at(weather.hourly[low].time) : 'now'}>{Math.round(p.list[low])} hPa</Stat><Stat name="Biggest change" note="in any six hours">{p.most > 0 ? '+' : ''}{p.most.toFixed(1)} hPa</Stat><Stat name="Humidity">{Math.round(weather.current.relativeHumidity)}%</Stat></section></div>
      <p className="note">This is not medical advice. Not everyone feels pressure.</p>
    </>
  );
}

export function Usual({ weather, unit }: PageProps) {
  const l = weather.location, t = weather.daily[0], u = useReading(() => usual(l.latitude, l.longitude, weather.current.time), [l.latitude, l.longitude]);
  const day = new Date(`${t.date}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  if (!u) return <><Head title="Compared with usual" /><Card><Missing what="the past years" v={u} /></Card></>;
  const all = [...u.years.map((y) => y.max), t.temperatureMax], lo = Math.min(...all), hi = Math.max(...all), x = (v: number) => `${3 + ((v - lo) / Math.max(1, hi - lo)) * 94}%`, d = t.temperatureMax - u.max;
  return (
    <>
      <Head title="Compared with usual">Every {day} in {l.name} for the last {u.years.length} years.</Head>
      <div className="cols"><Card><p className="say2">{Math.abs(d) < 0.8 ? 'Today is about as warm as usual.' : `Today is ${gap(d, unit)}° ${d > 0 ? 'warmer' : 'colder'} than usual.`}</p><div className="scale" role="img" aria-label={`From ${temp(lo, unit)} to ${temp(hi, unit)}. Today ${temp(t.temperatureMax, unit)}.`}>{u.years.map((y) => <i key={y.year} style={{ left: x(y.max), background: heat(y.max) }} />)}<i className="on" style={{ left: x(t.temperatureMax), background: heat(t.temperatureMax) }} /></div><p className="note pad" style={{ paddingTop: 0, display: 'flex', justifyContent: 'space-between', maxWidth: 'none' }}><span>{temp(lo, unit)}</span><span>The big one is today</span><span>{temp(hi, unit)}</span></p></Card>
        <Card>{[...u.years].reverse().map((y) => <Row key={y.year} title={y.year} sub={dayName(`${y.year}${t.date.slice(4)}`)} end={temp(y.max, unit)} />)}</Card></div>
    </>
  );
}
