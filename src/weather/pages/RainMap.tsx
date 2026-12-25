import React, { useEffect, useMemo, useState } from 'react';
import { feature, mesh } from 'topojson-client';
import { events, GridPoint, quakes, rainGrid } from '../data';
import { at, clock, isSnow, mm, nextRain, speed, temp, wet } from '../plain';
import { Drop } from '../art';
import { Missing, PageProps, Pick, Poster, still, useReading, useSaved, useWidth } from '../ui';

const CITIES: [string, number, number][] = [['London', 51.51, -0.13], ['Birmingham', 52.49, -1.89], ['Manchester', 53.48, -2.24], ['Leeds', 53.8, -1.55], ['Newcastle', 54.98, -1.61], ['Edinburgh', 55.95, -3.19], ['Glasgow', 55.86, -4.25], ['Aberdeen', 57.15, -2.09], ['Inverness', 57.48, -4.22], ['Belfast', 54.6, -5.93], ['Dublin', 53.35, -6.26], ['Cork', 51.9, -8.47], ['Cardiff', 51.48, -3.18], ['Bristol', 51.45, -2.59], ['Plymouth', 50.38, -4.14], ['Brighton', 50.82, -0.14], ['Norwich', 52.63, 1.3], ['Cambridge', 52.21, 0.12], ['Paris', 48.86, 2.35], ['Brussels', 50.85, 4.35], ['Amsterdam', 52.37, 4.9], ['Berlin', 52.52, 13.41], ['Hamburg', 53.55, 9.99], ['Munich', 48.14, 11.58], ['Madrid', 40.42, -3.7], ['Lisbon', 38.72, -9.14], ['Barcelona', 41.39, 2.17], ['Rome', 41.9, 12.5], ['Milan', 45.46, 9.19], ['Zurich', 47.38, 8.54], ['Vienna', 48.21, 16.37], ['Warsaw', 52.23, 21.01], ['Athens', 37.98, 23.73], ['Oslo', 59.91, 10.75], ['Stockholm', 59.33, 18.07], ['Copenhagen', 55.68, 12.57], ['Helsinki', 60.17, 24.94], ['Reykjavik', 64.15, -21.94], ['Istanbul', 41.01, 28.98], ['Cairo', 30.04, 31.24], ['Lagos', 6.52, 3.38], ['Nairobi', -1.29, 36.82], ['Cape Town', -33.92, 18.42], ['Dubai', 25.2, 55.27], ['Mumbai', 19.08, 72.88], ['Delhi', 28.61, 77.21], ['Chennai', 13.08, 80.27], ['Bengaluru', 12.97, 77.59], ['Singapore', 1.35, 103.82], ['Beijing', 39.9, 116.41], ['Shanghai', 31.23, 121.47], ['Seoul', 37.57, 126.98], ['Tokyo', 35.68, 139.65], ['Osaka', 34.69, 135.5], ['Sydney', -33.87, 151.21], ['Melbourne', -37.81, 144.96], ['Brisbane', -27.47, 153.03], ['Perth', -31.95, 115.86], ['Auckland', -36.85, 174.76], ['New York', 40.71, -74.01], ['Boston', 42.36, -71.06], ['Philadelphia', 39.95, -75.17], ['Washington', 38.91, -77.04], ['Toronto', 43.65, -79.38], ['Chicago', 41.88, -87.63], ['Miami', 25.76, -80.19], ['Atlanta', 33.75, -84.39], ['Dallas', 32.78, -96.8], ['Denver', 39.74, -104.99], ['Los Angeles', 34.05, -118.24], ['San Francisco', 37.77, -122.42], ['Seattle', 47.61, -122.33], ['Mexico City', 19.43, -99.13], ['Bogota', 4.71, -74.07], ['Lima', -12.05, -77.04], ['Sao Paulo', -23.55, -46.63], ['Buenos Aires', -34.6, -58.38]];
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-84, Math.min(84, lat)) * Math.PI) / 360));
const unmerc = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;
type Atlas = { rings: { pts: [number, number][]; box: number[] }[]; lines: [number, number][][] };

/** Coastlines ship with the app, so the map needs no tile service and no key. */
async function atlas(): Promise<Atlas> {
  const t: any = (await import('world-atlas/countries-50m.json')).default;
  const land: any = feature(t, t.objects.land), polys = (land.features ?? [land]).flatMap((f: any) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  // Coasts that cross the date line are unrolled, then repeated a full turn either way, so the Pacific has no seam.
  const unroll = (pts: [number, number][]) => { let add = 0; return pts.map(([x, y], i) => { if (i) { const j = x - pts[i - 1][0]; if (j > 180) add -= 360; else if (j < -180) add += 360; } return [x + add, y] as [number, number]; }); };
  const rings = polys.flat().map(unroll).flatMap((pts: [number, number][]) => [-360, 0, 360].map((o) => pts.map(([x, y]) => [x + o, y] as [number, number]))).map((pts: [number, number][]) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return { pts, box: b }; });
  return { rings, lines: (mesh(t, t.objects.countries, (a, b) => a !== b) as any).coordinates };
}

export function RainMap({ now, weather, hour, setHour, unit, wind }: PageProps) {
  const W = useWidth(), wide = W >= 800, H = wide ? 720 : 470, { latitude: lat, longitude: lon, name } = weather.location;
  const [span, setSpan] = useState<number>(7);
  const [step, setStep] = useState(Math.min(23, hour));
  const [land, setLand] = useState<Atlas | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { let live = true; atlas().then((a) => live && setLand(a)); return () => { live = false; }; }, []);

  const cx = wide ? W * 0.68 : W * 0.5, cy = H * (wide ? 0.5 : 0.52), k = (wide ? W * 0.55 : W) / (span * Math.PI / 180);
  const view = useMemo(() => {
    const r = Math.PI / 180, x = (l: number) => cx + (l - lon) * r * k, y = (l: number) => cy - (merc(l) - merc(lat)) * k;
    const box = [lon - cx / k / r, unmerc(merc(lat) - (H - cy) / k), lon + (W - cx) / k / r, unmerc(merc(lat) + cy / k)];
    return { x, y, box };
  }, [cx, cy, k, lat, lon, W, H]);
  const paths = useMemo(() => {
    if (!land) return null;
    const { x, y, box: b } = view, line = (pts: [number, number][]) => pts.map(([a, c]) => `${x(a).toFixed(1)} ${y(c).toFixed(1)}`).join('L');
    const near = land.rings.filter((r) => r.box[2] >= b[0] && r.box[0] <= b[2] && r.box[3] >= b[1] && r.box[1] <= b[3]);
    return { fill: near.map((r) => `M${line(r.pts)}Z`).join(''), lines: land.lines.filter((l) => l.every(([a], i) => !i || Math.abs(a - l[i - 1][0]) < 180)).filter((l) => l.some(([a, c]) => a >= b[0] && a <= b[2] && c >= b[1] && c <= b[3])).map((l) => `M${line(l)}`).join('') };
  }, [land, view]);

  const grid = useMemo(() => {
    const cols = wide ? 11 : 7, rows = wide ? 8 : 9, r = Math.PI / 180, out: { lat: number; lon: number }[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const px = ((i + (j % 2 ? 0.75 : 0.25)) / cols) * W, py = ((j + 0.5) / rows) * H;
      out.push({ lat: unmerc(merc(lat) + (cy - py) / k), lon: ((lon + (px - cx) / k / r + 540) % 360) - 180 });
    }
    return out;
  }, [lat, lon, span, wide, W]);
  const rain = useReading(() => rainGrid(grid), [grid]);
  const near = (o: number) => o + 360 * Math.round((lon - o) / 360);
  const cell = wide ? W / 11 : W / 7;

  useEffect(() => {
    if (!playing) return;
    if (step >= 23) { setPlaying(false); return; }
    const t = setTimeout(() => setStep(step + 1), 350);
    return () => clearTimeout(t);
  }, [playing, step]);

  const next = nextRain(weather.hourly, 0), firstWet = weather.hourly.slice(0, 24).find(wet), h = weather.hourly[step];
  const word = next.raining ? next.word : firstWet ? at(firstWet.time) : 'Dry';
  const wetNow = rain?.points.filter((p) => p.rain[step] >= 0.1).length ?? 0, spot = picked !== null ? rain?.points[picked] : null;
  const labels = useMemo(() => {
    const kept: [number, number][] = [[view.x(lon), view.y(lat)]];
    return CITIES.flatMap(([n, a, o]) => { const p: [number, number] = [view.x(o + 360 * Math.round((lon - o) / 360)), view.y(a)]; if (p[0] < 10 || p[0] > W - 90 || p[1] < (wide ? 40 : 30) || p[1] > H - 20 || kept.some((q) => Math.abs(q[0] - p[0]) < 96 && Math.abs(q[1] - p[1]) < 28)) return []; kept.push(p); return [{ n, p }]; });
  }, [view, W, H]);
  return (
    <>
      <section className="edge hero"><Poster max={170} wide={260} room={wide ? 0.62 : 1}>{word}</Poster>
        <p className="big say">{next.raining ? next.line : firstWet ? <>is when {isSnow(firstWet.weatherCode) ? 'snow' : 'rain'} reaches {name}.</> : <>No rain for {name} in the next 24 hours.</>}</p></section>
      <div className="map" style={{ height: H }}>
        <svg width={W} height={H} role="img" aria-label={`Rain forecast around ${name} at ${h ? at(h.time) : ''}. It rains at ${wetNow} of ${rain?.points.length ?? 0} points on the map.`}>
          {paths && <><path d={paths.fill} fill="var(--lit)" /><path d={paths.lines} fill="none" stroke="var(--ground)" strokeWidth="2" /></>}
          {rain?.points.map((p, i) => { const v = p.rain[step]; return v >= 0.1 ? <circle key={i} cx={view.x(near(grid[i].lon))} cy={view.y(grid[i].lat)} r={Math.min(cell * 0.62, 5 + Math.sqrt(v) * cell * 0.27)} fill={v >= 4 ? '#ffd400' : '#bfeaff'} /> : null; })}
          <path d={`M${view.x(lon)} ${view.y(lat)}l-12 -16 12 -14 12 14z`} fill="#ff9ccb" />
        </svg>
        {labels.map(({ n, p }) => <span key={n} className="city" style={{ left: p[0], top: p[1] }}>{n}</span>)}
        <span className="city here" style={{ left: view.x(lon), top: view.y(lat) }}>{name}</span>
        {rain?.points.map((p, i) => <button key={i} type="button" className="tap" tabIndex={-1} aria-hidden="true" aria-pressed={picked === i} style={{ left: view.x(near(grid[i].lon)), top: view.y(grid[i].lat), width: cell, height: H / (wide ? 8 : 9) }} onClick={() => setPicked(picked === i ? null : i)} />)}
      </div>
      <section className="edge under">
        <p aria-live="polite">{rain === undefined ? 'Getting the rain for this map.' : rain === null ? 'The rain points did not load. The hours below still work.' : spot ? <Spot p={spot} step={step} unit={unit} wind={wind} /> : wetNow ? 'Tap the map to read any spot. Yellow is heavy rain.' : 'No rain anywhere on this map at this hour.'}</p>
        <Slide24 step={step} setStep={(s) => { setPlaying(false); setStep(s); }} label={h ? at(h.time) : ''} />
        <div className="row"><button type="button" className="btn" onClick={() => { if (playing) { setPlaying(false); return; } if (still()) { setStep(Math.min(23, step + 3)); return; } if (step >= 23) setStep(0); setPlaying(true); }}>{playing ? 'Stop' : 'Play 24 hours'}</button>
          <Pick label="How much of the map" value={span} options={[[7, 'Near'], [20, 'Country'], [60, 'Far']]} onPick={(v) => { setPicked(null); setSpan(v); }} /></div>
      </section>
      <section className="edge fallen"><h2>How much falls on {name}, hour by hour. One drop is half a millimetre.</h2>
        <ul>{weather.hourly.slice(0, 24).map((x, i) => { const n = Math.min(16, Math.ceil(x.precipitation / 0.5)); return x.precipitation >= 0.1 ? <li key={x.time}><button type="button" aria-pressed={i === step} onClick={() => { setStep(i); setHour(i); }}><b>{i ? at(x.time) : 'Now'}</b></button><span aria-hidden="true">{Array.from({ length: n }, (_, d) => <Drop key={d} snow={isSnow(x.weatherCode)} size={13} />)}</span><em>{mm(x.precipitation)}</em></li> : null; })}</ul>
        {!weather.hourly.slice(0, 24).some((x) => x.precipitation >= 0.1) && <p>Not a drop in the next 24 hours.</p>}</section>
      <Seen name={name} stamp={now.current.time} />
      <World lat={lat} lon={lon} />
    </>
  );
}

const Slide24 = ({ step, setStep, label }: { step: number; setStep: (n: number) => void; label: string }) => (
  <label className="slide"><span>The map shows <b>{step ? label : 'now'}</b></span><input type="range" min={0} max={23} value={step} aria-valuetext={label} onChange={(e) => setStep(+e.target.value)} /></label>
);
const Spot = ({ p, step, unit, wind }: { p: GridPoint; step: number } & Partial<PageProps>) => <>This spot has <b>{p.rain[step] >= 0.1 ? `${mm(p.rain[step])} of rain` : 'no rain'}</b>, <b>{temp(p.temp[step], unit!)}</b> and wind at {speed(p.wind[step], wind!)}.{p.height !== null && ` It lies ${Math.round(p.height)} m above the sea.`}</>;

const KINDS = ['Rain or hail', 'Strong wind', 'Rainbow or halo', 'Ice or flooding', 'Clear sky'];
/** Your own notes. They stay on this device, and the page says so. */
function Seen({ name, stamp }: { name: string; stamp: string }) {
  const [notes, save] = useSaved<{ id: number; kind: string; note: string; when: string }[]>(`bookmarksoft_seen_${name.toLowerCase()}`, []);
  const [kind, setKind] = useState(KINDS[0]), [note, setNote] = useState('');
  return (
    <section className="edge seen"><h2>What do you see outside? Your notes stay on this device.</h2>
      <form onSubmit={(e) => { e.preventDefault(); save([{ id: Date.now(), kind, note: note.trim(), when: `${new Date(`${stamp.slice(0, 10)}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}, ${clock(+stamp.slice(11, 13) * 60 + +stamp.slice(14, 16))}` }, ...notes].slice(0, 12)); setNote(''); }}>
        <Pick label="What you see" value={kind} options={KINDS.map((k) => [k, k])} onPick={setKind} />
        <label className="field"><span>Add a few words, if you like</span><input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} /></label>
        <button className="btn">Save note</button>
      </form>
      {notes.length > 0 && <ul className="lines">{notes.map((n) => <li key={n.id}><p><b>{n.kind}</b>{n.note && `. ${n.note}`}<br />{n.when}</p><button type="button" className="link" onClick={() => save(notes.filter((x) => x.id !== n.id))}>Delete</button></li>)}</ul>}
    </section>
  );
}

function World({ lat, lon }: { lat: number; lon: number }) {
  const q = useReading(() => quakes(lat, lon), [lat, lon]), e = useReading(() => events(lat, lon), [lat, lon]);
  return (
    <section className="edge world"><h2>The biggest earthquakes of the last day, anywhere.</h2>
      {q ? <ul>{q.map((x) => <li key={x.id}><b style={{ '--size': Math.max(0.15, (x.size - 2) / 6) } as React.CSSProperties}>{x.size.toFixed(1)}</b><p>{x.place}, {x.ago === 1 ? 'an hour' : `${x.ago} hours`} ago and {x.km.toLocaleString('en-GB')} km from here.</p></li>)}{!q.length && <li><p>None above 2.5. A quiet day.</p></li>}</ul> : <Missing what="earthquakes" v={q} />}
      <h2>Fires, storms, ice and volcanoes that NASA is watching, nearest first.</h2>
      {e ? <ul className="lines">{e.map((x) => <li key={x.id}><p><b>{x.title}</b><br />{x.km.toLocaleString('en-GB')} km from here</p></li>)}</ul> : <Missing what="NASA events" v={e} />}
    </section>
  );
}
