import React, { useState } from 'react';
import { Droplets, Flag, Footprints, LucideIcon, PartyPopper, Plane, Sailboat, Sun, Telescope, TrainFront, Waves as WavesIcon, Wind, Repeat2 } from 'lucide-react';
import { LocationData } from '../../types/weather';
import { calculateCommuterTransitImpact, POPULAR_LOCATIONS } from '../../services/weatherService';
import { trip, waves, windsAloft } from '../data';
import { at, clock, compass, isSnow, minutesOf, mm, sky, speed, temp } from '../plain';
import { dryTime, fits, grade, judge, Kind, KINDS, isLight, spell } from '../plan';
import { Card, Head, Missing, PageProps, Pick, PlaceField, Row, Slide, Stat, useReading, useSaved } from '../ui';

const THINGS: [Kind, LucideIcon][] = [['running', Footprints], ['golf', Flag], ['events', PartyPopper], ['boating', Sailboat], ['stargazing', Telescope], ['drone', Plane]];
export function Outdoor({ now, weather, hour, setHour, unit, wind }: PageProps) {
  const list = THINGS.map(([k, I]) => {
    const all = weather.hourly.slice(0, 24).map((h, i) => ({ h, i, ok: fits(weather, k, h.time), ...judge(k, weather, i, { unit, wind }) })), best = all.filter((x) => x.ok).sort((a, b) => b.score - a.score || a.i - b.i)[0];
    return { k, I, best };
  }).sort((a, b) => (b.best?.score ?? 0) - (a.best?.score ?? 0)), top = list[0];
  return (
    <>
      <Head title="Going outside">{top.best && grade(top.best.score).tone !== 'bad' ? `Top pick in the next 24 hours: ${KINDS[top.k].name.toLowerCase()}, ${top.best.i ? at(top.best.h.time) : 'right now'}.` : 'Nothing outside is much fun in the next 24 hours.'}</Head>
      <div className="cols">
        <Card title="Best hour for each">{list.map(({ k, I, best }) => { const g = grade(best?.score ?? 0); return <Row key={k} icon={I} title={KINDS[k].name} sub={best?.why ?? 'No fitting hour'} end={best && (best.i ? at(best.h.time) : 'Now')} endSub={g.word} tone={g.tone} onClick={best ? () => { setHour(best.i); location.hash = 'forecast'; } : undefined} />; })}</Card>
        <Sea {...{ weather, unit, now, hour }} />
      </div>
      <p className="note">Tap one to see that hour on the Today page. For any other activity, use Plan.</p>
    </>
  );
}
function Sea({ weather, unit }: Partial<PageProps> & { weather: PageProps['weather'] }) {
  const { latitude, longitude, name } = weather.location, s = useReading(() => waves(latitude, longitude), [latitude, longitude]);
  if (s === undefined) return <Card title="The sea"><Missing what="the waves" v={s} /></Card>;
  if (s === null) return <Card title="The sea"><p className="note pad">There is no wave forecast for {name}, most likely because it is inland. Choose a town on the coast to see waves.</p></Card>;
  return <Card title="The sea"><p className="say2">{s.height < 0.5 ? 'Flat, good for a swim or a paddle.' : s.height < 1.3 ? 'Good for learning to surf.' : s.height < 2.4 ? 'Good for surfers who know what they do.' : 'Leave it to experts.'}</p><div className="stats"><Stat name="Waves">{s.height.toFixed(1)} m</Stat><Stat name="One every">{Math.round(s.every)} s</Stat><Stat name="Coming from">{compass(s.from)}</Stat>{s.sea !== null && <Stat name="Water">{temp(s.sea, unit!)}</Stat>}</div><p className="note pad">For tides, check the official tables for your beach.</p></Card>;
}

/** Highway Code distances in metres: thinking, then braking on a dry road. */
const STOP: Record<number, [number, number]> = { 30: [9, 14], 50: [15, 38], 70: [21, 75] };
export function Travel({ now, weather, hour, unit, wind }: PageProps) {
  const c = now.current, icy = c.temperature <= 1 && c.precipitation > 0, grip = icy ? 10 : calculateCommuterTransitImpact(now).brakingDistanceMultiplier;
  const [mph, setMph] = useState(50), [think, brake] = STOP[mph], metres = Math.round(think + brake * grip), extra = metres - think - brake;
  const [to, setTo] = useState<LocationData>(() => POPULAR_LOCATIONS.find((l) => l.name !== weather.location.name && l.country === weather.location.country) ?? POPULAR_LOCATIONS.find((l) => l.name !== weather.location.name)!);
  const [leave, setLeave] = useState(0), [other, setOther] = useState(false), [run, setRun] = useState(270);
  const plan = useReading(() => trip(weather.location, to, leave), [weather.location, to, leave]), start = minutesOf(weather.current.time), bad = plan?.stops.filter((s) => s.rain >= 2.5 || s.side >= 25 || s.temp <= 0) ?? [];
  const kt = c.windSpeed * 0.539957, off = ((c.windDirection - run) * Math.PI) / 180, cross = Math.round(Math.abs(kt * Math.sin(off))), head = Math.round(kt * Math.cos(off)), h = weather.hourly[hour];
  const { latitude, longitude } = weather.location, up = useReading(() => windsAloft(latitude, longitude), [latitude, longitude]);
  return (
    <>
      <Head title="Travel">The weather you meet on the way, not only where you are.</Head>
      <div className="cols">
        <div>
          <Card title={`To ${to.name}`} side={<button type="button" className="more" onClick={() => setOther(!other)}>{other ? 'Cancel' : 'Change'}</button>}>
            {other && <div style={{ padding: 6 }}><PlaceField label="Where to?" autoFocus onPick={(l) => { setTo(l); setOther(false); }} /></div>}
            {plan && <p className="say2">{bad.length ? `Rough around ${clock(start + bad[0].minutes)}. ${bad[0].temp <= 0 ? 'It may be icy.' : bad[0].side >= 25 ? 'Strong side wind.' : 'Heavy rain.'}` : 'An easy drive, going by the weather.'}</p>}
            <Slide label="Leave" says={leave ? `at ${clock(start + leave * 60)}` : 'now'} min={0} max={23} value={leave} onChange={(e) => setLeave(+e.target.value)} />
            {plan ? <ol className="trip">{plan.stops.map((s, i) => <li key={i} className={bad.includes(s) ? 'bad' : ''}><Row title={s.name} sub={`${sky(s.code)}${s.rain >= 0.1 ? `, ${mm(s.rain)}` : ''}, ${s.side >= 25 ? `side wind ${speed(s.side, wind)}` : `wind ${speed(s.wind, wind)}`}`} end={temp(s.temp, unit)} endSub={clock(start + s.minutes)} /></li>)}</ol> : <Missing what="your route" v={plan} />}
            {plan && <p className="note pad">About {Math.round(plan.km * 0.621371).toLocaleString('en-GB')} miles and {plan.hours < 1.5 ? 'an hour' : `${Math.round(plan.hours)} hours`}, estimated from a straight line, not real roads.</p>}
          </Card>
        </div>
        <div>
          <Card title="Stopping distance"><p className="say2">{metres} m to stop from {mph} mph. {icy ? 'On ice, braking can take ten times as far.' : extra ? `${extra} m more than on a dry road.` : 'The road is dry.'}</p><div className="road" aria-hidden="true"><i style={{ '--w': `${(think / 800) * 100 * (icy ? 1 : 3.6)}%` } as React.CSSProperties} /><i style={{ '--w': `${((metres - think) / 800) * 100 * (icy ? 1 : 3.6)}%` } as React.CSSProperties} /></div><p className="note pad" style={{ paddingTop: 0 }}>Grey is thinking, solid is braking.</p><div style={{ padding: 6 }}><Pick label="Your speed" value={mph} options={[[30, '30 mph'], [50, '50 mph'], [70, '70 mph']]} onPick={setMph} /></div></Card>
          <Card title={`Other ways${hour ? ` at ${at(c.time)}` : ''}`}>
            <Row icon={TrainFront} title="Trains" sub={icy ? 'Ice can stop points and doors, so expect delays.' : c.temperature > 30 ? 'Hot rails mean slower trains.' : c.precipitation > 0.5 ? 'Wet rails can be slippery. Allow a little extra time.' : 'The weather gives them no reason to be late.'} />
            <Row icon={Repeat2} title="Bridges" sub={c.windGusts > 65 ? 'Dangerous gusts for vans and lorries. Bridges may close.' : c.windGusts > 48 ? 'Gusts will push you sideways. Slow down.' : `Gusts of ${speed(c.windGusts, wind)} are nothing special.`} />
          </Card>
          <Card title="Flying"><div className="stats"><Stat name="Side wind">{cross} kt</Stat><Stat name={head >= 0 ? 'Head wind' : 'Tail wind'}>{Math.abs(head)} kt</Stat><Stat name="You can see">{h?.visibility != null ? `${Math.round(h.visibility)} km` : 'Unknown'}</Stat><Stat name="Storm risk">{up?.cape == null ? 'Unknown' : up.cape >= 1500 ? 'High' : up.cape >= 600 ? 'Some' : 'Low'}</Stat></div>
            <div style={{ padding: 6 }}><Pick label="Runway" value={run} options={[[90, '09'], [180, '18'], [240, '24'], [270, '27'], [360, '36']]} onPick={setRun} /></div>
            {up ? up.levels.map((l) => <Row key={l.height} icon={Wind} title={l.height >= 1000 ? `${(l.height / 1000).toFixed(1)} km up` : `${l.height} m up`} sub={`From the ${compass(l.from)}`} end={speed(l.wind, wind)} endSub={temp(l.temp, unit)} />) : <Missing what="the wind higher up" v={up} />}<p className="note pad">Worked out from the forecast. Not for flight planning.</p></Card>
        </div>
      </div>
    </>
  );
}

export function Home({ now, weather, hour, unit }: PageProps) {
  const c = now.current, d = weather.daily, dry = dryTime(weather, hour), when = hour ? `at ${at(c.time)}` : 'right now';
  const best = weather.hourly.slice(0, 24).map((h, i) => ({ h, i, t: isLight(weather, h.time) ? dryTime(weather, i) : null })).filter((x) => x.t).sort((a, b) => a.t! - b.t!)[0];
  const water = Math.round(((d[0]?.precipitationSum ?? 0) + (d[1]?.precipitationSum ?? 0)) * 10) / 10, thirsty = water < 3.5 && c.relativeHumidity < 78, cold = Math.min(d[0]?.temperatureMin ?? 9, d[1]?.temperatureMin ?? 9), frost = cold <= 2.5;
  const a = (17.27 * c.temperature) / (237.7 + c.temperature) + Math.log(Math.max(1, c.relativeHumidity) / 100), dew = (237.7 * a) / (17.27 - a), open = dew < 9.3 && c.precipitation === 0, ground = c.temperature + (c.isDay ? Math.max(0, (100 - c.cloudCover) * 0.16 + c.uvIndex * 1.4) : 0);
  const [size, setSize] = useSaved('bookmarksoft_panels', 4), [price, setPrice] = useSaved('bookmarksoft_price', 33);
  const make = weather.hourly.slice(0, 24).map((h) => ({ h, kwh: ((h.shortwaveRadiation ?? 0) / 1000) * size * 0.84 * (h.temperature > 25 ? 1 - (h.temperature - 25) * 0.0038 : 1) })), total = make.reduce((s, x) => s + x.kwh, 0), peak = make.reduce((x, y) => (y.kwh > x.kwh ? y : x), make[0]);
  return (
    <>
      <Head title="Home and garden">{dry ? `Washing dries outside in about ${spell(dry)} ${when}.` : `Washing would not dry outside ${when}.`}</Head>
      <div className="cols">
        <Card title="Around the house">
          <Row icon={Droplets} title={dry ? 'Hang the washing out' : 'Dry it inside'} sub={dry ? `About ${spell(dry)} for a wet sheet` : best ? `Best chance at ${at(best.h.time)}, about ${spell(best.t!)}` : c.relativeHumidity >= 84 ? `The air is ${Math.round(c.relativeHumidity)}% humid` : 'No good drying hour in the next 24'} />
          <Row art="plant" title={thirsty ? 'Water the plants' : 'Leave the plants alone'} sub={`${water ? `${mm(water)} of rain` : 'No rain'} today and tomorrow${frost ? '. Frost is possible, so cover the soft ones' : ''}`} />
          <Row art="window" title={open ? 'Open the windows' : 'Keep the windows shut'} sub={open ? 'Ten minutes clears the damp' : c.precipitation > 0 ? `The ${isSnow(c.weatherCode) ? 'snow' : 'rain'} would come in` : 'The air outside brings more damp in'} />
          <Row art="dog" title={ground >= 52 ? 'Too hot for paws' : c.temperature <= -2 ? 'Rinse the paws after a walk' : 'Fine for paws'} sub={c.temperature <= -2 ? 'There may be ice and road salt' : `The pavement is near ${temp(ground, unit)}`} />
          {frost && <Row icon={Sun} title="Scrape the car" sub={`It drops to ${temp(cold, unit)}, so leave five minutes early`} />}
        </Card>
        <Card title="Solar panels"><p className="say2">{total.toFixed(1)} kWh in the next 24 hours, worth £{((total * price) / 100).toFixed(2)}.{peak?.kwh > 0.05 && ` Run big machines around ${at(peak.h.time)}.`}</p><Slide label="Your panels" says={`${size} kW`} min={1} max={12} step={0.5} value={size} onChange={(e) => setSize(+e.target.value)} /><Slide label="You pay for power" says={`${price}p a unit`} min={5} max={60} value={price} onChange={(e) => setPrice(+e.target.value)} /></Card>
      </div>
    </>
  );
}
