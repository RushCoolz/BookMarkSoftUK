import React, { useState } from 'react';
import { LocationData } from '../../types/weather';
import { calculateCommuterTransitImpact, POPULAR_LOCATIONS } from '../../services/weatherService';
import { Art } from '../art';
import { trip, windsAloft } from '../data';
import { at, clock, compass, minutesOf, mm, sky, speed, temp } from '../plain';
import { Missing, PageProps, Pick, PlaceField, Poster, Slide, useCount, useReading, useWidth } from '../ui';

/** Highway Code distances in metres: thinking, then braking on a dry road. */
const STOP: Record<number, [number, number]> = { 30: [9, 14], 50: [15, 38], 70: [21, 75] };

export function Travel({ now, weather, hour, unit, wind }: PageProps) {
  const c = now.current, W = useWidth(), wide = W >= 800, slip = calculateCommuterTransitImpact(now).brakingDistanceMultiplier, icy = c.temperature <= 1 && c.precipitation > 0;
  const [mph, setMph] = useState(50), [think, brake] = STOP[mph], grip = icy ? 10 : slip, metres = Math.round(think + brake * grip), dry = think + brake, shown = useCount(metres);
  const [to, setTo] = useState<LocationData>(() => POPULAR_LOCATIONS.find((l) => l.name !== weather.location.name && l.country === weather.location.country) ?? POPULAR_LOCATIONS.find((l) => l.name !== weather.location.name)!);
  const [leave, setLeave] = useState(0), [other, setOther] = useState(false);
  const plan = useReading(() => trip(weather.location, to, leave), [weather.location, to, leave]);
  const start = minutesOf(weather.current.time);
  // The road is drawn to scale, so the page really does get longer when the brakes grip less.
  const px = wide ? 4.6 : 3.2, long = Math.min(1500, metres * px), carH = wide ? 230 : 150;
  return (
    <>
      <section className="road edge" style={{ minHeight: carH + long + 210 }}>
        <Poster max={150} wide={330} room={wide ? 0.6 : 0.58}>{String(shown)}</Poster>
        <p className="big">metres to stop from {mph} mph. {icy ? <>It could be <b>ten times</b> the usual braking distance on ice.</> : metres > dry ? <>That is <b>{metres - dry} more</b> than on a dry road.</> : <>The road is dry, so your brakes grip well.</>}</p>
        <Pick label="Your speed" value={mph} options={[[30, '30 mph'], [50, '50 mph'], [70, '70 mph']]} onPick={setMph} />
        <div className="tarmac" aria-hidden="true">
          <Art name="car" h={carH} style={{ top: 8 + (wide ? -60 : 56) }} />
          <i style={{ top: carH + (wide ? -46 : 70), height: Math.min(think * px, long) }} /><i className="brake" style={{ top: carH + (wide ? -46 : 70) + think * px, height: Math.max(0, long - think * px) }} />
          <Art name="sheep" h={wide ? 110 : 74} style={{ top: carH + (wide ? -46 : 70) + long + 14 }} />
        </div>
      </section>
      <section className="edge trip"><h2>Your drive, and the weather you meet on it.</h2>
        <p className="big">{weather.location.name} to <b>{to.name}</b>{plan && <>, about <b>{Math.round(plan.km * 0.621371).toLocaleString('en-GB')} miles</b> and {plan.hours < 1.5 ? 'an hour' : `${Math.round(plan.hours)} hours`}</>}.</p>
        <div className="row">{other ? <PlaceField label="Where to?" autoFocus onPick={(l) => { setTo(l); setOther(false); }} /> : <button type="button" className="btn" onClick={() => setOther(true)}>Go somewhere else</button>}</div>
        <Slide label="Leave" says={leave ? `at ${clock(start + leave * 60)}` : 'now'} min={0} max={23} value={leave} onChange={(e) => setLeave(+e.target.value)} />
        {plan ? <ol>{plan.stops.map((s, i) => <li key={i} className={s.rain >= 2.5 || s.wind >= 45 ? 'bad' : ''}><p><b>{s.name}</b><br />{clock(start + s.minutes)}, {temp(s.temp, unit)}, {sky(s.code).toLowerCase()}{s.rain >= 0.1 && `, ${mm(s.rain)} of rain`}. {s.side >= 25 ? <>Side wind of <b>{speed(s.side, wind)}</b>, so hold on.</> : <>Wind {speed(s.wind, wind)}.</>}</p></li>)}</ol> : <Missing what="your route" v={plan} />}
        <p>Distance and time are estimated from the straight line, not from real roads.</p></section>
      <section className="edge ways"><h2>Other ways to go{hour ? ` at ${at(c.time)}` : ' right now'}.</h2><ul>
        <li><Art name="train" h={110} /><p><b>Trains.</b> {c.temperature <= 0 && c.precipitation > 0 ? 'Ice can stop points and doors, so expect delays.' : c.temperature > 30 ? 'Hot rails mean slower trains.' : c.precipitation > 0.5 ? 'Wet rails can be slippery. Allow a little extra time.' : 'The weather gives them no reason to be late.'}</p></li>
        <li><Art name="bridge" h={90} tilt={-3} /><p><b>Bridges.</b> {c.windGusts > 65 ? 'Gusts are dangerous for vans and lorries, and bridges may close.' : c.windGusts > 48 ? 'Gusts will push you sideways. Slow down.' : `Gusts of ${speed(c.windGusts, wind)} are nothing special.`}</p></li>
        <Fly {...{ now, weather, hour }} /></ul></section>
      <Higher {...{ weather, unit, wind }} />
    </>
  );
}

function Fly({ now, weather, hour }: Pick3) {
  const [run, setRun] = useState(270), c = now.current, h = weather.hourly[hour], kt = c.windSpeed * 0.539957, off = ((c.windDirection - run) * Math.PI) / 180, cross = Math.round(Math.abs(kt * Math.sin(off))), head = Math.round(kt * Math.cos(off));
  const base = h ? Math.round((Math.max(0.5, c.temperature - h.dewPoint) * 400) / 100) * 100 : null;
  return <li><Art name="plane" h={90} tilt={-8} /><div><p><b>Flying.</b> You can see {h ? `${Math.round(h.visibility)} km` : 'an unknown distance'}{c.cloudCover >= 55 && base ? <>, and the cloud starts near {base.toLocaleString('en-GB')} ft</> : ', with no low ceiling'}. On this runway the side wind is <b>{cross} knots</b> with {Math.abs(head)} knots {head >= 0 ? 'against you' : 'behind you'}.</p>
    <Pick label="Runway" value={run} options={[[90, '09'], [180, '18'], [240, '24'], [270, '27'], [360, '36']]} onPick={setRun} /><p>Estimated from the forecast. Not for flight planning.</p></div></li>;
}
type Pick3 = Pick2<'now' | 'weather' | 'hour'>;
type Pick2<K extends keyof PageProps> = { [P in K]: PageProps[P] };

function Higher({ weather, unit, wind }: Pick2<'weather' | 'unit' | 'wind'>) {
  const { latitude, longitude } = weather.location, a = useReading(() => windsAloft(latitude, longitude), [latitude, longitude]);
  const most = Math.max(60, ...(a?.levels.map((l) => l.wind) ?? []));
  return (
    <section className="aloft"><h2 className="edge">Straight up from here. The longer the line, the faster the wind.</h2>
      {a ? <><ol>{[...a.levels].reverse().map((l) => <li key={l.height}><i style={{ width: `${(l.wind / most) * 100}%` }} /><p className="edge"><b>{l.height >= 1000 ? `${(l.height / 1000).toFixed(1)} km` : `${l.height} m`}</b> up: {speed(l.wind, wind)} from the {compass(l.from)}, {temp(l.temp, unit)}</p></li>)}</ol>
        {a.cape !== null && <p className="edge">{a.cape >= 1500 ? 'The air is very unstable, so storms can grow fast.' : a.cape >= 600 ? 'The air is unstable enough for thunder.' : 'The air is stable, so thunder is unlikely.'}</p>}</> : <div className="edge"><Missing what="the wind higher up" v={a} /></div>}
    </section>
  );
}
