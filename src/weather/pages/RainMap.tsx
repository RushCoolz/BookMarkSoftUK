import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { feature, mesh } from 'topojson-client';
import { rainGrid } from '../data';
import { at, isSnow, mm, nextRain, speed, temp } from '../plain';
import { dayWord, dryGaps } from '../plan';
import { Card, PageProps, Pick, Row, Slide, still, useReading, useSize } from '../ui';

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

export function RainMap({ weather, hour, unit, wind }: PageProps) {
  const [ref, W] = useSize<HTMLDivElement>(), wide = W >= 700, H = wide ? 560 : 430, { latitude: lat, longitude: lon, name } = weather.location;
  const [span, setSpan] = useState<number>(7);
  const [step, setStep] = useState(Math.min(23, hour));
  const [land, setLand] = useState<Atlas | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { let live = true; atlas().then((a) => live && setLand(a)); return () => { live = false; }; }, []);

  const cx = W * 0.5, cy = H * 0.52, k = Math.max(1, wide ? W * 0.7 : W) / (span * Math.PI / 180);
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
  }, [lat, lon, span, wide, W > 0]);
  const rain = useReading(() => (W ? rainGrid(grid) : Promise.resolve(null)), [grid]);
  const near = (o: number) => o + 360 * Math.round((lon - o) / 360);
  const cell = wide ? W / 11 : W / 7;

  useEffect(() => {
    if (!playing) return;
    if (step >= 23) { setPlaying(false); return; }
    const t = setTimeout(() => setStep(step + 1), 350);
    return () => clearTimeout(t);
  }, [playing, step]);

  const next = nextRain(weather.hourly, 0), h = weather.hourly[step], wetNow = rain?.points.filter((p) => p.rain[step] >= 0.1).length ?? 0, spot = picked !== null ? rain?.points[picked] : null;
  const labels = useMemo(() => {
    const kept: [number, number][] = [[view.x(lon), view.y(lat) - 30], [view.x(lon), view.y(lat)], [W - 40, H - 30]];
    return CITIES.flatMap(([n, a, o]) => { const p: [number, number] = [view.x(o + 360 * Math.round((lon - o) / 360)), view.y(a)]; if (p[0] < 10 || p[0] > W - 90 || p[1] < 24 || p[1] > H - 20 || kept.some((q) => Math.abs(q[0] - p[0]) < 104 && Math.abs(q[1] - p[1]) < 30)) return []; kept.push(p); return [{ n, p }]; });
  }, [view, W, H]);
  const cols = wide ? 11 : 7, rows = wide ? 8 : 9, gaps = dryGaps(weather.hourly), falls = weather.hourly.slice(0, 24).map((x, i) => ({ x, i })).filter(({ x }) => x.precipitation >= 0.1), most = Math.max(1, ...falls.map(({ x }) => x.precipitation));
  const play = () => { if (playing) { setPlaying(false); return; } if (still()) { setStep((step + 3) % 24); return; } if (step >= 23) setStep(0); setPlaying(true); };
  return (
    <>
      <header className="head"><h1 style={{ marginTop: 8 }}>Rain</h1><p>{next.line}</p></header>
      <div className="cols">
        <div>
          <div className="map" ref={ref} style={{ height: H }}>
            <svg width={W} height={H} role="img" aria-label={`Rain forecast around ${name} at ${h ? at(h.time) : ''}. It rains at ${wetNow} of ${rain?.points.length ?? 0} points on the map.`}>
              {paths && <><path d={paths.fill} className="land" /><path d={paths.lines} className="border" /></>}
              {rain?.points.map((p, i) => { const v = p.rain[step]; return v >= 0.1 ? <circle key={i} className={v >= 4 ? 'wetspot heavy' : 'wetspot'} cx={view.x(near(grid[i].lon))} cy={view.y(grid[i].lat)} r={Math.min(cell * 0.48, 2.5 + Math.sqrt(v) * cell * 0.17)} /> : null; })}
              <circle cx={view.x(lon)} cy={view.y(lat)} r="7" className="dot" />
            </svg>
            {labels.map(({ n, p }) => <span key={n} className="city" style={{ left: p[0], top: p[1] }}>{n}</span>)}
            <span className="city here" style={{ left: view.x(lon), top: view.y(lat) }}>{name}</span>
            {rain?.points.map((_, i) => <button key={i} type="button" className="tap" tabIndex={-1} aria-hidden="true" aria-pressed={picked === i} style={{ left: view.x(near(grid[i].lon)), top: view.y(grid[i].lat), width: W / cols, height: H / rows }} onClick={() => setPicked(picked === i ? null : i)} />)}
            <button type="button" className="round play" aria-label={playing ? 'Stop' : 'Play the next 24 hours'} onClick={play}>{playing ? <Pause /> : <Play />}</button>
          </div>
          <div className="card" style={{ marginTop: 8 }}>
            <Slide label="The map shows" says={step && h ? `${dayWord(weather, h.time)}, ${at(h.time)}` : 'Now'} min={0} max={23} value={step} onChange={(e) => { setPlaying(false); setStep(+e.target.value); }} />
            <div style={{ padding: '0 6px 6px' }}><Pick label="How much of the map" value={span} options={[[7, 'Near'], [20, 'Country'], [60, 'Far']]} onPick={(v) => { setPicked(null); setSpan(v); }} /></div>
          </div>
          <p className="note" aria-live="polite">{rain === undefined || !W ? 'Getting the rain for this map.' : rain === null ? 'The rain points did not load. The hours below still work.' : spot ? <>This spot: {spot.rain[step] >= 0.1 ? `${mm(spot.rain[step])} of rain` : 'no rain'}, {temp(spot.temp[step], unit)}, wind {speed(spot.wind[step], wind)}.{spot.height !== null && ` It lies ${Math.round(spot.height)} m above the sea.`}</> : wetNow ? 'Bigger dots mean more rain, and orange is heavy. Tap the map to read any spot.' : 'No rain anywhere on this map at this hour.'}</p>
        </div>
        <div>
          <Card title="Dry gaps">{gaps.length ? gaps.slice(0, 3).map((g, i) => <Row key={g.from} title={g.open && g.hours >= 24 ? 'All of the next 24 hours' : `${g.from === weather.hourly[0].time ? 'Now' : at(g.from)} to ${g.open ? 'this time tomorrow' : at(g.to)}`} sub={i ? undefined : 'The longest one'} end={`${g.hours} h`} />) : <p className="note pad">No dry hour in the next 24.</p>}</Card>
          <Card title="Hour by hour">{falls.length ? <ol>{falls.map(({ x, i }) => <li key={x.time}><button type="button" className="day" style={{ gridTemplateColumns: '76px minmax(40px,1fr) 58px 44px' }} onClick={() => { setPlaying(false); setStep(i); }} aria-label={`${i ? at(x.time) : 'Now'}, ${mm(x.precipitation)}. Show on the map`}><span>{i ? at(x.time) : 'Now'}</span><i style={{ '--a': '0%', '--b': `${(x.precipitation / most) * 100}%` } as React.CSSProperties} /><em style={{ color: 'inherit' }}>{mm(x.precipitation)}</em><small style={{ textAlign: 'end' }}>{x.precipitationProbability}%</small></button></li>)}</ol> : <p className="note pad">Not a drop in the next 24 hours.</p>}</Card>
          {falls.some(({ x }) => isSnow(x.weatherCode)) && <p className="note">Some of this falls as snow.</p>}
        </div>
      </div>
    </>
  );
}
