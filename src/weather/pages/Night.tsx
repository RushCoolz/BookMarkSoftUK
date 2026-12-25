import React, { useMemo, useState } from 'react';
import { Camera, Moon, Orbit, Sparkles, Sunrise, Sunset, Zap } from 'lucide-react';
import { computeConstellationsForSky, computeSolarSystemState, METEOR_SHOWERS } from '../../services/astronomyEngine';
import { MoonArt } from '../art';
import { northernLights } from '../data';
import { clamp } from '../live';
import { at, clock, minutesOf, moon } from '../plain';
import { isNight } from '../plan';
import { Card, Head, PageProps, Pick, Row, Slide, useReading, useSize } from '../ui';

const FACING: Record<string, string> = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west', NNE: 'north', ENE: 'east', ESE: 'east', SSE: 'south', SSW: 'south', WSW: 'west', WNW: 'west', NNW: 'north' };
const facing = (d: string) => FACING[d.replace(/[^A-Z]/g, '')] ?? d;
const press = (f: () => void) => ({ onClick: f, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } } });

export function Night({ weather }: PageProps) {
  const { latitude: lat, longitude: lon } = weather.location, base = useMemo(() => new Date(), []), m = moon(base);
  const day = weather.daily.find((d) => d.sunset > weather.current.time) ?? weather.daily[0], set = minutesOf(day.sunset), next = weather.daily[weather.daily.indexOf(day) + 1] ?? day;
  const dark = weather.hourly.filter((h) => h.time > day.sunset && h.time < next.sunrise && isNight(weather, h.time)), cloud = dark.length ? dark.reduce((s, h) => s + h.cloudCover, 0) / dark.length : weather.current.cloudCover, clear = dark.length ? dark.reduce((a, b) => (b.cloudCover < a.cloudCover ? b : a)) : null;
  const kp = useReading(northernLights, []), low = kp != null ? 66.5 - kp * 2.1 : 0, reach = Math.abs(lat) - low;
  const meteor = useMemo(() => METEOR_SHOWERS.map((s) => { const y = base.getUTCFullYear(); let t = Date.UTC(y, s.peakMonth - 1, s.peakDay); if (t < base.getTime() - 864e5) t = Date.UTC(y + 1, s.peakMonth - 1, s.peakDay); return { ...s, days: Math.max(0, Math.round((t - base.getTime()) / 864e5)) }; }).sort((a, b) => a.days - b.days)[0], [base]);
  // High thin cloud catches the light after sunset. Low cloud hides it.
  const dusk = weather.hourly.find((h) => h.time.slice(0, 13) === day.sunset.slice(0, 13)), low_ = dusk?.cloudCoverLow, mid = dusk?.cloudCoverMid ?? 0, top = dusk?.cloudCoverHigh ?? 0, glow = low_ == null ? null : dusk!.precipitation >= 0.1 ? 0.1 : clamp(0.42 + (top >= 20 && top <= 70 ? 0.34 : 0.08) + (mid >= 15 && mid <= 50 ? 0.18 : 0) - low_ * 0.007, 0.08, 1);
  return (
    <>
      <Head title="Night sky">{cloud < 35 ? 'Clear enough for stars tonight.' : cloud < 70 ? 'Some stars between the clouds tonight.' : 'Too cloudy for stars tonight.'}{clear && cloud >= 20 && clear.cloudCover < 60 && ` The clearest hour is ${at(clear.time)}.`}</Head>
      <div className="cols">
        <div>
          <div className="sky moon"><div><small>{m.name}</small><b>{m.lit}% lit</b><small>{m.toFull <= 0 ? 'Full tonight' : `Full in ${m.toFull === 1 ? 'a day' : `${m.toFull} days`}`}</small></div><MoonArt phase={m.phase} flip={lat < 0} /></div>
          {glow !== null && <Card title="Sunset colours"><div className="dusk" aria-hidden="true" style={{ '--glow': glow } as React.CSSProperties}><i /></div><p className="say2">{glow >= 0.7 ? 'It could glow red and pink.' : glow >= 0.42 ? 'A warm orange evening.' : 'A pale one, cloud is in the way.'}</p><p className="note pad" style={{ paddingTop: 0 }}>Look west at {at(day.sunset)}, and stay ten minutes longer. An estimate from the cloud heights.</p></Card>}
          <Card title="Tonight">
            <Row icon={Sunset} title="Sunset" sub={`Fully dark from about ${clock(set + 92)}`} end={at(day.sunset)} />
            <Row icon={Camera} title="Golden light" sub={`For photos, until ${clock(set + 12)}`} end={clock(set - 50)} />
            <Row icon={Zap} title="Northern lights" sub={kp == null ? (kp === undefined ? 'Checking.' : 'The service did not answer.') : `Sun activity ${kp.toFixed(1)} out of 9`} end={kp == null ? undefined : reach >= 4 ? 'Likely' : reach >= -2 ? 'Possible' : 'Not from here'} endSub={kp != null && reach >= -2 ? 'If the sky is clear' : undefined} />
            <Row icon={Sparkles} title={meteor.name} sub={`Shooting stars, up to ${meteor.zhr} an hour`} end={meteor.days === 0 ? 'Tonight' : `In ${meteor.days} ${meteor.days === 1 ? 'day' : 'days'}`} />
            <Row icon={Sunrise} title="Sunrise" end={at(next.sunrise)} />
          </Card>
        </div>
        <div><Dome {...{ lat, lon, base, now: minutesOf(weather.current.time), wait: weather.current.isDay ? Math.max(0, Math.min(12, Math.ceil((set + 92 - minutesOf(weather.current.time)) / 30) / 2)) : 0 }} /><Orbits {...{ lat, lon, base }} /></div>
      </div>
    </>
  );
}

/** The whole sky as you would see it lying on your back with your head to the north, so east is on the left. */
function Dome({ lat, lon, base, now, wait }: { lat: number; lon: number; base: Date; now: number; wait: number }) {
  const [ref, W] = useSize<HTMLDivElement>(), [later, setLater] = useState(wait), [pick, setPick] = useState<string | null>(null), when = useMemo(() => new Date(base.getTime() + later * 36e5), [base, later]);
  const groups = useMemo(() => computeConstellationsForSky(when, lat, lon), [when, lat, lon]), planets = useMemo(() => computeSolarSystemState(when, lat, lon).filter((p) => p.id !== 'earth'), [when, lat, lon]);
  const R = Math.max(10, W / 2 - 14), x = (v: number) => W / 2 - v * R, y = (v: number) => R + 14 + v * R, up = groups.filter((g) => g.isVisibleAboveHorizon), high = [...up].sort((a, b) => b.centerAltitudeDeg - a.centerAltitudeDeg)[0], chosen = up.find((g) => g.id === pick) ?? high, seen = planets.filter((p) => p.isAboveHorizon && p.elongationDeg >= 14 && p.apparentMag < 6);
  return (
    <Card title="Look up">
      <div className="sky" ref={ref} style={{ height: R * 2 + 28, borderRadius: 17 }}>
        {W > 0 && <svg width={W} height={R * 2 + 28} role="group" aria-label={`The sky at ${clock(now + later * 60)}`}>
          <circle cx={W / 2} cy={R + 14} r={R} fill="#1b1b1b" />
          {up.map((g) => { const on = g.id === chosen?.id; return <g key={g.id} role="button" tabIndex={0} aria-label={g.name} aria-pressed={on} style={{ cursor: 'pointer' }} {...press(() => setPick(g.id))}>
            <circle cx={x(g.centerDomeX)} cy={y(g.centerDomeY)} r={24} fill="transparent" />
            {g.lines.map(([a, b], i) => g.stars[a]?.isAboveHorizon && g.stars[b]?.isAboveHorizon && <line key={i} x1={x(g.stars[a].domeX)} y1={y(g.stars[a].domeY)} x2={x(g.stars[b].domeX)} y2={y(g.stars[b].domeY)} stroke={on ? '#ff6a35' : '#5c5c5c'} strokeWidth={on ? 2.5 : 1.25} />)}
            {g.stars.filter((s) => s.isAboveHorizon).map((s) => <circle key={s.id} cx={x(s.domeX)} cy={y(s.domeY)} r={Math.max(1.4, 4 - s.mag)} fill="#fff" />)}</g>; })}
          {seen.map((p) => <circle key={p.id} cx={x(p.domeX)} cy={y(p.domeY)} r={7} fill={p.color} stroke="#1b1b1b" strokeWidth="2" />)}
          {[['N', 0, -1], ['S', 0, 1], ['E', 1, 0], ['W', -1, 0]].map(([n, a, b]) => <text key={n} x={x(+a * 0.94)} y={y(+b * 0.94) + 4} textAnchor="middle" fontSize="12" fill="#a8a8a8">{n}</text>)}
        </svg>}
        {seen.map((p) => <span key={p.id} className="city" style={{ left: Math.max(34, Math.min(W - 34, x(p.domeX))), top: y(p.domeY) }}>{p.name}</span>)}
      </div>
      {chosen && <p className="say2">{chosen.name}, {chosen.centerAltitudeDeg > 60 ? 'almost straight above you' : `${chosen.centerAltitudeDeg > 30 ? 'halfway up' : 'low'} in the ${facing(chosen.compassDir)}`}.</p>}
      <p className="note pad" style={{ paddingTop: 0 }}>{seen.length ? `Planets up: ${seen.map((p) => `${p.name} in the ${facing(p.compassDir)}`).join(', ')}.` : 'No planets are up at this hour.'} Tap a pattern for its name.</p>
      <Slide label="The sky at" says={later ? clock(now + later * 60) : 'this moment'} min={0} max={16} step={0.5} value={later} onChange={(e) => setLater(+e.target.value)} />
    </Card>
  );
}

function Orbits({ lat, lon, base }: { lat: number; lon: number; base: Date }) {
  const [ref, W] = useSize<HTMLDivElement>(), [days, setDays] = useState(0), [id, setId] = useState('mars'), planets = useMemo(() => computeSolarSystemState(new Date(base.getTime() + days * 864e5), lat, lon), [base, days, lat, lon]);
  const step = (W / 2 - 16) / 9, c = W / 2, p = planets.find((q) => q.id === id) ?? planets[0];
  return (
    <Card title="The planets now" side={<Orbit />}>
      <div className="sky" ref={ref} style={{ height: W, borderRadius: 17 }}>{W > 0 && <svg width={W} height={W} role="group" aria-label="The planets around the sun">
        {planets.map((q, i) => <circle key={q.id} cx={c} cy={c} r={step * (i + 1.6)} fill="none" stroke={q.id === id ? '#8a8a8a' : '#333'} />)}<circle cx={c} cy={c} r={step * 0.6} fill="#fff" />
        {planets.map((q, i) => { const a = Math.atan2(q.helioY, q.helioX), r = step * (i + 1.6), px = c + Math.cos(a) * r, py = c - Math.sin(a) * r; return <g key={q.id} role="button" tabIndex={0} aria-label={q.name} aria-pressed={q.id === id} style={{ cursor: 'pointer' }} {...press(() => setId(q.id))}><circle cx={px} cy={py} r={20} fill="transparent" /><circle cx={px} cy={py} r={{ jupiter: 11, saturn: 10 }[q.id] ?? 7} fill={q.color} />{q.id === id && <circle cx={px} cy={py} r={14} fill="none" stroke="#ff6a35" strokeWidth="2.5" />}</g>; })}
      </svg>}</div>
      <p className="say2">{p.name} {p.id === 'earth' ? `is you, moving ${Math.round(p.orbitalSpeedKms)} km every second.` : `is ${Math.round(p.geoDistMillionKm).toLocaleString('en-GB')} million km away. Its light needs ${Math.round((p.geoDistMillionKm * 1e6) / 299792 / 60)} minutes to reach you.`}</p>
      <div style={{ padding: 6 }}><Pick label="Planet" value={id} options={planets.map((q) => [q.id, q.name])} onPick={setId} /></div>
      <Slide label="On" says={new Date(base.getTime() + days * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} min={-365} max={365} step={5} value={days} onChange={(e) => setDays(+e.target.value)} />
    </Card>
  );
}
