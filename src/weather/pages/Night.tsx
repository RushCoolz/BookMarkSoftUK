import React, { useMemo, useState } from 'react';
import { computeConstellationsForSky, computeSolarSystemState, METEOR_SHOWERS } from '../../services/astronomyEngine';
import { MoonArt } from '../art';
import { northernLights } from '../data';
import { at, clock, minutesOf, moon } from '../plain';
import { Missing, PageProps, Poster, Slide, useReading, useWidth } from '../ui';

const PLANET: Record<string, string> = { mercury: '#ff8a1f', venus: '#fff', earth: '#2fe07a', mars: '#ff8a1f', jupiter: '#ffd400', saturn: '#ffd400', uranus: '#bfeaff', neptune: '#bfeaff' };
const FACING: Record<string, string> = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west', NNE: 'north', ENE: 'east', ESE: 'east', SSE: 'south', SSW: 'south', WSW: 'west', WNW: 'west', NNW: 'north' };
const facing = (d: string) => FACING[d.replace(/[^A-Z]/g, '')] ?? d;

export function Night({ now, weather, hour }: PageProps) {
  const W = useWidth(), wide = W >= 800, { latitude: lat, longitude: lon, name } = weather.location;
  const base = useMemo(() => new Date(Date.now() + hour * 36e5), [hour]), m = moon(base), c = now.current;
  const day = weather.daily.find((d) => d.sunset > weather.current.time) ?? weather.daily[0], set = minutesOf(day.sunset), next = weather.daily[weather.daily.indexOf(day) + 1] ?? day;
  const dark = weather.hourly.filter((h) => h.time > `${day.date}T${day.sunset.slice(11)}` && h.time < next.sunrise), cloud = dark.length ? dark.reduce((s, h) => s + h.cloudCover, 0) / dark.length : c.cloudCover;
  const stars = Math.max(0, Math.round(100 - cloud * 0.85 - m.lit * 0.15)), size = wide ? 820 : 470;
  const kp = useReading(northernLights, []), low = kp != null ? 66.5 - kp * 2.1 : 0, reach = Math.abs(lat) - low;
  const meteor = useMemo(() => METEOR_SHOWERS.map((s) => { const y = base.getUTCFullYear(); let t = Date.UTC(y, s.peakMonth - 1, s.peakDay); if (t < base.getTime() - 864e5) t = Date.UTC(y + 1, s.peakMonth - 1, s.peakDay); return { ...s, days: Math.max(0, Math.round((t - base.getTime()) / 864e5)) }; }).sort((a, b) => a.days - b.days)[0], [base]);
  return (
    <>
      <section className="edge night">
        <Poster max={170} wide={330} room={wide ? 0.5 : 0.96}>{`${m.lit}%`}</Poster>
        <p className="big">of the moon is lit. {m.toFull <= 0 ? 'That is a full moon' : `${m.name}, full in ${m.toFull === 1 ? 'a day' : `${m.toFull} days`}`}. {stars >= 65 ? <>The sky is <b>clear enough</b> for stars tonight.</> : stars >= 35 ? <>You will see <b>some stars</b> between the clouds tonight.</> : <><b>Too cloudy</b> for stars tonight.</>}</p>
        <div className="giant" style={{ width: size, height: size }}><MoonArt phase={m.phase} flip={lat < 0} /></div>
      </section>
      <section className="edge facts">
        <p>The sun sets at <b>{at(day.sunset)}</b> and it is fully dark from about {clock(set + 92)}. It rises at <b>{at(next.sunrise)}</b>.</p>
        <p>Golden light for photos runs from <b>{clock(set - 50)}</b> to {clock(set + 12)}, then blue light until {clock(set + 42)}.</p>
        <p>{kp == null ? (kp === undefined ? 'Checking for northern lights.' : 'The northern lights service did not answer.') : <>Northern lights: {reach >= 4 ? <><b>likely</b> if the sky is clear.</> : reach >= -2 ? <><b>possible</b>, low in the {lat < 0 ? 'south' : 'north'}.</> : <><b>not from here</b> tonight. They reach down to about {Math.round(low)}° and {name} is at {Math.round(Math.abs(lat))}°.</>} The sun's activity is {kp.toFixed(1)} out of 9.</>}</p>
        <p>The next shooting stars are the <b>{meteor.name}</b>, {meteor.days === 0 ? 'at their best tonight' : `best in ${meteor.days} ${meteor.days === 1 ? 'day' : 'days'}`}, with up to {meteor.zhr} an hour under a perfect sky.</p>
        <Shadow lat={lat} />
      </section>
      <Dome {...{ lat, lon, base, now: minutesOf(c.time) }} />
      <Orbits {...{ lat, lon, base }} />
    </>
  );
}

function Shadow({ lat }: { lat: number }) {
  const day = Math.floor((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 0)) / 864e5), tilt = 23.45 * Math.sin((((360 / 365) * (day - 81)) * Math.PI) / 180), high = Math.round(90 - Math.abs(lat - tilt));
  return high <= 1 ? <p>The sun does not come up over the horizon here today.</p> : <p>At midday the sun stands <b>{high}° high</b>, so a person of 1.75 m throws a shadow of {(1.75 / Math.tan((high * Math.PI) / 180)).toFixed(1)} m.</p>;
}

/** The whole sky as you would see it lying on your back. The horizon runs off both sides of the page. */
function Dome({ lat, lon, base, now }: { lat: number; lon: number; base: Date; now: number }) {
  const W = useWidth(), wide = W >= 800, [later, setLater] = useState(0), [pick, setPick] = useState<string | null>(null);
  const when = useMemo(() => new Date(base.getTime() + later * 36e5), [base, later]);
  const groups = useMemo(() => computeConstellationsForSky(when, lat, lon), [when, lat, lon]), planets = useMemo(() => computeSolarSystemState(when, lat, lon).filter((p) => p.id !== 'earth'), [when, lat, lon]);
  const R = wide ? Math.min(560, W * 0.4) : W * 0.62, cx = wide ? W - R * 0.86 : W / 2, H = R * 2 + (wide ? 40 : 20), x = (v: number) => cx + v * R, y = (v: number) => R + 10 + v * R;
  const up = groups.filter((g) => g.isVisibleAboveHorizon), chosen = groups.find((g) => g.id === pick) ?? up.sort((a, b) => b.centerAltitudeDeg - a.centerAltitudeDeg)[0], seen = planets.filter((p) => p.isAboveHorizon && p.elongationDeg >= 14 && p.apparentMag < 6);
  return (
    <section className="dome">
      <div className="edge"><h2>Lie on your back and look up. Tap a pattern for its name.</h2></div>
      <div className="sky" style={{ height: H }}>
        <svg width={W} height={H} role="group" aria-label={`The sky at ${clock(now + later * 60)}`}>
          <circle cx={cx} cy={R + 10} r={R} fill="var(--deep)" />
          {up.map((g) => { const on = g.id === chosen?.id; return (
            <g key={g.id} role="button" tabIndex={0} aria-label={g.name} aria-pressed={on} onClick={() => setPick(g.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPick(g.id); } }}>
              <circle cx={x(g.centerDomeX)} cy={y(g.centerDomeY)} r={24} fill="transparent" />
              {g.lines.map(([a, b], i) => g.stars[a]?.isAboveHorizon && g.stars[b]?.isAboveHorizon && <line key={i} x1={x(g.stars[a].domeX)} y1={y(g.stars[a].domeY)} x2={x(g.stars[b].domeX)} y2={y(g.stars[b].domeY)} stroke={on ? '#ffd400' : 'var(--lit)'} strokeWidth={on ? 3 : 2} />)}
              {g.stars.filter((s) => s.isAboveHorizon).map((s) => <circle key={s.id} cx={x(s.domeX)} cy={y(s.domeY)} r={Math.max(1.8, 5 - s.mag * 1.1)} fill="#fff" />)}
            </g>); })}
          {seen.map((p) => <g key={p.id}><circle cx={x(p.domeX)} cy={y(p.domeY)} r={wide ? 11 : 8} fill={PLANET[p.id]} /></g>)}
        </svg>
        {seen.map((p) => <span key={p.id} className="city" style={{ left: Math.max(8, Math.min(W - 70, x(p.domeX))), top: y(p.domeY) + 8 }}>{p.name}</span>)}
      </div>
      <div className="edge under">
        {chosen && <p className="big"><b>{chosen.name}</b>, {chosen.centerAltitudeDeg > 60 ? 'almost straight above you' : <>{chosen.centerAltitudeDeg > 30 ? 'halfway up' : 'low'} in the {facing(chosen.compassDir)}</>}.</p>}
        <p>{seen.length ? <>Planets above the horizon: {seen.map((p, i) => <React.Fragment key={p.id}>{i > 0 && ', '}<b>{p.name}</b> in the {facing(p.compassDir)}{p.apparentMag > 5 && ' (you need binoculars)'}</React.Fragment>)}.</> : 'No planets are up at this hour.'}</p>
        <Slide label="The sky at" says={later ? clock(now + later * 60) : 'this moment'} min={0} max={12} step={0.5} value={later} onChange={(e) => setLater(+e.target.value)} />
      </div>
    </section>
  );
}

function Orbits({ lat, lon, base }: { lat: number; lon: number; base: Date }) {
  const W = useWidth(), wide = W >= 800, [days, setDays] = useState(0), [id, setId] = useState('mars');
  const planets = useMemo(() => computeSolarSystemState(new Date(base.getTime() + days * 864e5), lat, lon), [base, days, lat, lon]);
  // Even steps between the orbits. The sun sits at the edge, so the outer orbits leave the page.
  const cx = wide ? W * 0.62 : W * 0.3, H = wide ? 720 : 470, cy = H / 2, step = wide ? 62 : 38, p = planets.find((q) => q.id === id) ?? planets[0];
  return (
    <section className="orbits"><div className="edge"><h2>Where the planets are. Tap one.</h2></div>
      <div className="sky" style={{ height: H }}><svg width={W} height={H} role="group" aria-label="The planets around the sun">
        {planets.map((q, i) => <circle key={q.id} cx={cx} cy={cy} r={step * (i + 1.4)} fill="none" stroke="var(--lit)" strokeWidth="2" />)}
        <circle cx={cx} cy={cy} r={step * 0.7} fill="#ffd400" />
        {planets.map((q, i) => { const a = Math.atan2(q.helioY, q.helioX), r = step * (i + 1.4), px = cx + Math.cos(a) * r, py = cy - Math.sin(a) * r, s = (wide ? 1.6 : 1) * ({ jupiter: 17, saturn: 14, uranus: 11, neptune: 11, earth: 9, venus: 9, mars: 8, mercury: 6 }[q.id] ?? 8); return (
          <g key={q.id} role="button" tabIndex={0} aria-label={q.name} aria-pressed={q.id === id} onClick={() => setId(q.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setId(q.id); } }}>
            <circle cx={px} cy={py} r={22} fill="transparent" />{q.hasRings && <path d={`M${px - s * 2} ${py + 3}h${s * 4}v-6h${-s * 4}z`} fill="#fff" />}<circle cx={px} cy={py} r={s} fill={PLANET[q.id]} />{q.id === id && <circle cx={px} cy={py} r={s + 5} fill="none" stroke="#fff" strokeWidth="3" />}
          </g>); })}
      </svg></div>
      <div className="edge under"><p className="big"><b>{p.name}</b> {p.id === 'earth' ? <>is you. It moves at {Math.round(p.orbitalSpeedKms)} km every second.</> : <>is <b>{Math.round(p.geoDistMillionKm).toLocaleString('en-GB')} million km</b> away. Light needs {Math.round((p.geoDistMillionKm * 1e6) / 299792 / 60)} minutes to get here.</>}</p>
        <div className="picks">{planets.map((q) => <button key={q.id} type="button" className="link" aria-pressed={q.id === id} onClick={() => setId(q.id)}>{q.name}</button>)}</div>
        <Slide label="On" says={new Date(base.getTime() + days * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} min={-365} max={365} step={5} value={days} onChange={(e) => setDays(+e.target.value)} /></div>
    </section>
  );
}
