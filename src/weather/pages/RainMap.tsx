import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Pause, Play, X } from 'lucide-react';
import { feature, mesh } from 'topojson-client';
import { GridPoint, rainGrid } from '../data';
import { clamp, HEAT, ramp, still } from '../live';
import { at, isSnow, mm, nextRain, speed, temp } from '../plain';
import { dayWord, dryGaps } from '../plan';
import { Card, Head, PageProps, Pick, Row, useReading, useSize } from '../ui';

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

type Layer = 'rain' | 'cloud' | 'wind' | 'temp';
/** Each layer has its own colours: value, colour, and how solid it is. */
const PAINT: Record<Layer, { max: number; min: number; stops: [number, string][]; solid: (v: number) => number; words: string[] }> = {
  rain: { min: 0, max: 10, stops: [[0, '#9cc8ff'], [1, '#4f97ff'], [3, '#1f5cff'], [6, '#4a1fd0'], [10, '#9a1fc4']], solid: (v) => clamp((v - 0.06) / 0.22) * 0.88, words: ['Light', 'Steady', 'Heavy'] },
  cloud: { min: 0, max: 100, stops: [[0, '#c9ced8'], [100, '#7d8596']], solid: (v) => clamp((v - 8) / 92) * 0.85, words: ['Clear', 'Half', 'Covered'] },
  wind: { min: 0, max: 90, stops: [[0, '#bfeee6'], [30, '#43c4b1'], [60, '#0b8c7d'], [90, '#5a2bd0']], solid: () => 0.72, words: ['Calm', 'Fresh', 'Storm'] },
  temp: { min: -10, max: 32, stops: HEAT, solid: () => 0.78, words: ['Cold', 'Mild', 'Hot'] },
};
const read = (p: GridPoint, l: Layer) => p[l];
const NAMES: [Layer, string][] = [['rain', 'Rain'], ['cloud', 'Cloud'], ['wind', 'Wind'], ['temp', 'Warmth']];

/** Weights that melt four neighbouring points into one soft surface, so the colour has no edges or corners. */
function weights(px: number, points: number) {
  return Array.from({ length: px }, (_, i) => {
    const f = (i / (px - 1)) * (points - 1), a = Math.min(points - 2, Math.floor(f)), t = f - a, u = 1 - t, at = (n: number) => clamp(n, 0, points - 1);
    return { i: [at(a - 1), a, a + 1, at(a + 2)], w: [(u * u * u) / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (3 * u * u * u - 6 * u * u + 4) / 6, (t * t * t) / 6] };
  });
}

export function RainMap({ weather, hour, unit, wind }: PageProps) {
  const [ref, W] = useSize<HTMLDivElement>(), [big, setBig] = useState(false), [tall, setTall] = useState(innerHeight), wide = W >= 700, H = big ? tall : wide ? 580 : 470, { latitude: lat, longitude: lon, name } = weather.location;
  const [span, setSpan] = useState<number>(7), [layer, setLayer] = useState<Layer>('rain');
  const [t, setT] = useState(Math.min(23, hour)), step = Math.round(t);
  const [land, setLand] = useState<Atlas | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false), field = useRef<HTMLCanvasElement>(null), flow = useRef<HTMLCanvasElement>(null), clock = useRef(t);
  clock.current = t;
  useEffect(() => { let live = true; atlas().then((a) => live && setLand(a), () => { /* no coastlines without internet, the weather still shows */ }); return () => { live = false; }; }, []);
  useEffect(() => {
    const f = () => setTall(innerHeight), k = (e: KeyboardEvent) => { if (e.key === 'Escape') setBig(false); };
    f(); addEventListener('resize', f); if (big) { addEventListener('keydown', k); document.documentElement.style.overflow = 'hidden'; }
    return () => { removeEventListener('resize', f); removeEventListener('keydown', k); document.documentElement.style.overflow = ''; };
  }, [big]);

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
    const d = near.map((r) => `M${line(r.pts)}Z`).join('');
    return { fill: <path d={d} className="land" />, coast: <><path d={d} className="coast" /><path d={land.lines.filter((l) => l.every(([a], i) => !i || Math.abs(a - l[i - 1][0]) < 180)).filter((l) => l.some(([a, c]) => a >= b[0] && a <= b[2] && c >= b[1] && c <= b[3])).map((l) => `M${line(l)}`).join('')} className="border" /></> };
  }, [land, view]);

  // The points reach from edge to edge, so the colour can fill the whole map.
  const cols = wide ? 11 : 8, rows = 8, grid = useMemo(() => {
    const r = Math.PI / 180, out: { lat: number; lon: number }[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push({ lat: unmerc(merc(lat) + (cy - (j / (rows - 1)) * H) / k), lon: ((lon + ((i / (cols - 1)) * W - cx) / k / r + 540) % 360) - 180 });
    return out;
  }, [lat, lon, span, wide, big, W > 0]);
  const rain = useReading(() => (W ? rainGrid(grid) : Promise.resolve(null)), [grid]), points = rain?.points;

  // The colour between two hours is a mix of both, so weather drifts over the map instead of jumping.
  useEffect(() => {
    const c = field.current; if (!c || !W) return;
    const w = c.width = Math.round(W / 5), h = c.height = Math.round(H / 5), g = c.getContext('2d')!;
    if (!points) return;
    const p = PAINT[layer], a = Math.min(22, Math.floor(t)), f = t - a, now = points.map((q) => { const v = read(q, layer); return (v[a] ?? 0) * (1 - f) + (v[a + 1] ?? v[a] ?? 0) * f; }), X = weights(w, cols), Y = weights(h, rows), img = g.createImageData(w, h);
    const lut = Array.from({ length: 128 }, (_, i) => { const v = p.min + (i / 127) * (p.max - p.min); return [...ramp(p.stops, v)]; });
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
      let v = 0; for (let j = 0; j < 4; j++) { const row = Y[y].i[j] * cols; let s = 0; for (let i = 0; i < 4; i++) s += now[row + X[x].i[i]] * X[x].w[i]; v += s * Y[y].w[j]; }
      const q = lut[Math.round(clamp((v - p.min) / (p.max - p.min)) * 127)]; img.data[o] = q[0]; img.data[o + 1] = q[1]; img.data[o + 2] = q[2]; img.data[o + 3] = p.solid(v) * 255;
    }
    g.putImageData(img, 0, 0);
  }, [points, layer, t, W, H]);

  // Wind is drawn by small things that are carried along by it.
  useEffect(() => {
    const c = flow.current; if (!c || !W) return;
    const d = Math.min(2, devicePixelRatio), g = c.getContext('2d')!; c.width = W * d; c.height = H * d; g.scale(d, d);
    if (layer !== 'wind' || !points) return;
    const bits = Array.from({ length: Math.round((W * H) / 900) }, () => ({ x: Math.random() * W, y: Math.random() * H, age: Math.random() * 90 })), ink = getComputedStyle(c).color;
    const pull = (x: number, y: number) => { const h = Math.round(clock.current), fx = clamp(x / W) * (cols - 1), fy = clamp(y / H) * (rows - 1), i = Math.min(cols - 2, Math.floor(fx)), j = Math.min(rows - 2, Math.floor(fy)), a = fx - i, b = fy - j; let u = 0, v = 0; for (const [n, w] of [[j * cols + i, (1 - a) * (1 - b)], [j * cols + i + 1, a * (1 - b)], [(j + 1) * cols + i, (1 - a) * b], [(j + 1) * cols + i + 1, a * b]]) { const s = points[n].wind[h], r = (points[n].from[h] * Math.PI) / 180; u -= Math.sin(r) * s * w; v += Math.cos(r) * s * w; } return [u, v]; };
    let id = 0, last = performance.now(); g.lineCap = 'round'; g.strokeStyle = ink;
    const draw = (dt: number, times = 1) => { for (let n = 0; n < times; n++) { g.globalCompositeOperation = 'destination-in'; g.fillStyle = `rgb(0 0 0 / ${Math.exp(-dt * 2.6)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.lineWidth = 1.5; g.beginPath(); for (const b of bits) { const [u, v] = pull(b.x, b.y), x = b.x + u * dt * 1.7, y = b.y + v * dt * 1.7; g.moveTo(b.x, b.y); g.lineTo(x, y); b.x = x; b.y = y; b.age -= dt * 60; if (b.age < 0 || x < 0 || y < 0 || x > W || y > H) { b.x = Math.random() * W; b.y = Math.random() * H; b.age = 50 + Math.random() * 70; } } g.stroke(); } };
    if (still()) { draw(0.03, 24); return; }
    const loop = (now: number) => { draw(clamp((now - last) / 1000, 0, 0.034)); last = now; id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [points, layer, W, H]);

  useEffect(() => {
    if (!playing) return;
    let id = 0, last = performance.now();
    const f = (now: number) => { const to = clock.current + ((now - last) / 1000) * 2.6; last = now; if (to >= 23) { setT(23); setPlaying(false); return; } setT(to); id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const near = (o: number) => o + 360 * Math.round((lon - o) / 360), next = nextRain(weather.hourly, 0), h = weather.hourly[step], wetNow = points?.filter((p) => p.rain[step] >= 0.1).length ?? 0, spot = picked !== null ? points?.[picked] : null;
  const labels = useMemo(() => {
    const kept: [number, number][] = [[view.x(lon), view.y(lat) - 30], [view.x(lon), view.y(lat)]];
    return CITIES.flatMap(([n, a, o]) => { const p: [number, number] = [view.x(near(o)), view.y(a)]; if (p[0] < 10 || p[0] > W - 90 || p[1] < 78 || p[1] > H - 92 || kept.some((q) => Math.abs(q[0] - p[0]) < 104 && Math.abs(q[1] - p[1]) < 30)) return []; kept.push(p); return [<span key={n} className="city" style={{ left: p[0], top: p[1] }}>{n}</span>]; });
  }, [view, W, H]);
  const gaps = dryGaps(weather.hourly), falls = weather.hourly.slice(0, 24).map((x, i) => ({ x, i })).filter(({ x }) => x.precipitation >= 0.1), most = Math.max(1, ...falls.map(({ x }) => x.precipitation));
  const play = () => { if (playing) { setPlaying(false); return; } if (still()) { setT((step + 3) % 24); return; } if (t >= 22.9) setT(0); setPlaying(true); };
  const tap = (e: React.MouseEvent) => { const b = ref.current!.getBoundingClientRect(), i = Math.round(((e.clientX - b.left) / W) * (cols - 1)) + Math.round(((e.clientY - b.top) / H) * (rows - 1)) * cols; setPicked(picked === i ? null : i); };
  const when = step && h ? `${dayWord(weather, h.time)}, ${at(h.time)}` : 'Now', paint = PAINT[layer], sx = spot ? view.x(near(grid[picked!].lon)) : 0, sy = spot ? view.y(grid[picked!].lat) : 0;
  return (
    <>
      <Head title="Rain and wind">{next.line}</Head>
      <div className="cols map-cols">
        <div>
          <div className={big ? 'map big' : 'map'} ref={ref} style={{ height: big ? undefined : H }}>
            <svg width={W} height={H} aria-hidden="true">{paths?.fill}</svg>
            <canvas ref={field} className="field" />
            <canvas ref={flow} className="flow" />
            <svg width={W} height={H} role="img" aria-label={`${NAMES.find(([l]) => l === layer)![1]} forecast around ${name}, ${when}. It rains at ${wetNow} of ${points?.length ?? 0} points on the map.`} onClick={tap}>
              {paths?.coast}
              {layer === 'rain' && points?.map((p, i) => p.code[step] >= 95 && <path key={i} className="flash" style={{ animationDelay: `${-(i % 7) * 0.4}s` }} d="M4-12-7 3H1l-4 11L9-3H2z" transform={`translate(${view.x(near(grid[i].lon))} ${view.y(grid[i].lat)})`} />)}
              <circle cx={view.x(lon)} cy={view.y(lat)} r="8" className="dot" />{spot && <circle cx={sx} cy={sy} r="9" className="spot" />}
            </svg>
            {labels}<span className="city here" style={{ left: view.x(lon), top: view.y(lat) }}>{name}</span>
            {spot && <output className="tag" aria-live="polite" style={{ left: clamp(sx, 84, W - 84), top: sy > 170 ? sy - 16 : sy + 16, translate: sy > 170 ? '-50% -100%' : '-50% 0' }}><b>{spot.rain[step] >= 0.1 ? `${mm(spot.rain[step])} of rain` : 'No rain'}, {temp(spot.temp[step], unit)}</b><small>Wind {speed(spot.wind[step], wind)}, {Math.round(spot.cloud[step])}% cloud{spot.height !== null && <><br />{Math.round(spot.height)} m above the sea</>}</small></output>}
            <div className="map-top"><Pick label="Show on the map" value={layer} options={NAMES} onPick={setLayer} /><button type="button" className="round" aria-label={big ? 'Leave full screen' : 'Full screen map'} onClick={() => setBig(!big)}>{big ? <X /> : <Maximize2 />}</button></div>
            <div className="scrub"><button type="button" aria-label={playing ? 'Stop' : 'Play the next 24 hours'} onClick={play}>{playing ? <Pause /> : <Play />}</button><span aria-hidden="true">{when}</span><input type="range" min={0} max={23} step="any" value={t} aria-label="The hour on the map" aria-valuetext={when} style={{ '--fill': `${(t / 23) * 100}%` } as React.CSSProperties} onChange={(e) => { setPlaying(false); setT(+e.target.value); }} onKeyDown={(e) => { const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); setPlaying(false); setT(clamp(step + d, 0, 23)); } }} /></div>
          </div>
          <div className="legend"><i style={{ background: `linear-gradient(90deg, ${paint.stops.map(([v, c]) => `${c} ${((v - paint.min) / (paint.max - paint.min)) * 100}%`).join()})` }} /><p>{paint.words.map((w) => <span key={w}>{w}</span>)}</p></div>
          <div className="under"><Pick label="How much of the map" value={span} options={[[7, 'Near'], [20, 'Country'], [60, 'Far']]} onPick={(v) => { setPicked(null); setSpan(v); }} /></div>
          <p className="note" aria-live="polite">{rain === undefined || !W ? 'Getting the weather for this map.' : rain === null ? 'The map colours did not load. The hours below still work.' : `${layer === 'rain' && !wetNow ? 'No rain anywhere on this map at this hour. ' : ''}Tap the map to read a spot. This is a forecast from ${cols * rows} points, and the colour between them is blended.`}</p>
        </div>
        <div>
          <Card title="Dry gaps">{gaps.length ? gaps.slice(0, 3).map((g, i) => <Row key={g.from} title={g.open && g.hours >= 24 ? 'All of the next 24 hours' : `${g.from === weather.hourly[0].time ? 'Now' : at(g.from)} to ${g.open ? 'this time tomorrow' : at(g.to)}`} sub={i ? undefined : 'The longest one'} end={`${g.hours} h`} />) : <p className="note pad">No dry hour in the next 24.</p>}</Card>
          <Card title="Hour by hour">{falls.length ? <ol className="falls">{falls.map(({ x, i }, n) => <li key={x.time}><button type="button" className="day" style={{ gridTemplateColumns: '76px minmax(40px,1fr) 58px 44px' }} onClick={() => { setPlaying(false); setT(Math.min(23, i)); }} aria-label={`${i ? at(x.time) : 'Now'}, ${mm(x.precipitation)}. Show on the map`}><span>{i ? at(x.time) : 'Now'}</span><i style={{ '--a': '0%', '--b': `${(x.precipitation / most) * 100}%`, '--from': 'var(--rain)', '--to': 'var(--rain)', '--n': n } as React.CSSProperties} /><em style={{ color: 'inherit' }}>{mm(x.precipitation)}</em><small style={{ textAlign: 'end' }}>{x.precipitationProbability}%</small></button></li>)}</ol> : <p className="note pad">Not a drop in the next 24 hours.</p>}</Card>
          {falls.some(({ x }) => isSnow(x.weatherCode)) && <p className="note">Some of this falls as snow.</p>}
        </div>
      </div>
    </>
  );
}
