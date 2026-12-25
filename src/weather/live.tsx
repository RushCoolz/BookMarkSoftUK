/** The moving parts: colour that means something, numbers that roll, and a small world with the weather in it. */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WeatherData } from '../types/weather';
import { garment, Garment, isSnow, minutesOf } from './plain';

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Cold is blue, mild is green, warm is yellow, hot is red. Everywhere in the app. */
export const HEAT: [number, string][] = [[-10, '#6a35e8'], [0, '#2563ff'], [7, '#12a5e0'], [13, '#1fb58a'], [18, '#f5b700'], [24, '#ff7a1a'], [32, '#e8261c']];
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function ramp(stops: [number, string][], v: number): number[] {
  if (v <= stops[0][0]) return hex(stops[0][1]);
  for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) { const a = hex(stops[i - 1][1]), b = hex(stops[i][1]), t = (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]); return a.map((x, k) => Math.round(x + (b[k] - x) * t)); }
  return hex(stops.at(-1)![1]);
}
export const heat = (c: number) => `rgb(${ramp(HEAT, c)})`;

/** A number with weight. It heads for its target and can be sent elsewhere at any moment. */
export class Spring {
  speed = 0; target: number;
  constructor(public value: number, private k = 90, private c = 18) { this.target = value; }
  step(dt: number) { for (let i = 0; i < 3; i++) { this.speed += ((this.target - this.value) * this.k - this.speed * this.c) * dt / 3; this.value += this.speed * dt / 3; } return this.value; }
  jump(v = this.target) { this.value = this.target = v; this.speed = 0; return v; }
  get resting() { return Math.abs(this.speed) < 0.004 && Math.abs(this.target - this.value) < 0.002; }
}
/** Follows a value smoothly, or exactly while a finger holds it. */
export function useGlide(target: number): [number, (v: number) => void, () => void] {
  const [v, set] = useState(target), s = useRef<Spring>(null!), held = useRef(false), frame = useRef(0);
  s.current ??= new Spring(target, 190, 25);
  const run = () => { cancelAnimationFrame(frame.current); if (still()) { set(s.current.jump()); return; } let last = performance.now(); const f = (t: number) => { s.current.step(clamp((t - last) / 1000, 0, 0.032)); last = t; if (s.current.resting) { set(s.current.jump()); return; } set(s.current.value); frame.current = requestAnimationFrame(f); }; frame.current = requestAnimationFrame(f); };
  useEffect(() => { s.current.target = target; if (!held.current) run(); }, [target]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return [v, (x) => { held.current = true; cancelAnimationFrame(frame.current); s.current.value = x; s.current.speed = 0; set(x); }, () => { if (held.current) { held.current = false; run(); } }];
}

/** Digits on wheels. Each place turns to its new digit, so you see which way the number went. */
export function Roll({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null), n = text.length;
  useLayoutEffect(() => {
    const fit = () => ref.current?.querySelectorAll<HTMLElement>('.wheel').forEach((w) => { w.style.width = `${(w.firstElementChild!.children[+w.dataset.d!].firstElementChild as HTMLElement).getBoundingClientRect().width}px`; });
    fit(); document.fonts?.ready.then(fit); addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [text]);
  return <span className="roll" ref={ref} aria-hidden="true">{[...text].map((ch, i) => /\d/.test(ch) ? <span key={n - i} className="wheel" data-d={ch}><span style={{ transform: `translateY(${-10 * +ch}%)` }}>{[...'0123456789'].map((d) => <b key={d}><u>{d}</u></b>)}</span></span> : <span key={`s${n - i}`}>{ch}</span>)}</span>;
}

/* Weather signs, in the colour of the thing itself. */
const CLOUD = 'M7 18a4.200 4.200 0 0 1-.4-8.400 5.800 5.800 0 0 1 11-1A4.700 4.700 0 0 1 17.500 18z';
const sign = (inside: React.ReactNode) => { const Sign = (p: { className?: string }) => <svg viewBox="0 0 24 24" className={`sign ${p.className ?? ''}`} aria-hidden="true">{inside}</svg>; return Sign; };
const cloud = <path className="c" d={CLOUD} />, high = <path className="c" d={CLOUD} transform="translate(0 -4)" />;
const MOON = 'M20 14.600A8.600 8.600 0 1 1 9.400 4a7 7 0 0 0 10.600 10.600z';
const rays = <path className="rays" d="M12 1v3M12 20v3M1 12h3M20 12h3M4.200 4.200l2.100 2.100M17.700 17.700l2.100 2.100M4.200 19.800l2.100-2.100M17.700 6.300l2.100-2.100" />;
const drops = (n: number) => [8, 12.500, 17].slice(0, n).map((x, i) => <path key={x} className="d" style={{ animationDelay: `${-i * 0.37}s` }} d={`M${x} 16.500l-1.300 4`} />);
const SIGN = {
  sun: sign(<><circle className="s" cx="12" cy="12" r="5.500" />{rays}</>), moon: sign(<path className="m" d={MOON} />),
  sunCloud: sign(<><circle className="s" cx="16" cy="8" r="5" /><path className="c edge" d={CLOUD} transform="translate(-2 2.500)" /></>), moonCloud: sign(<><path className="m" d={MOON} transform="translate(6 -1.500) scale(.72)" /><path className="c edge" d={CLOUD} transform="translate(-2 2.500)" /></>),
  cloud: sign(cloud), drizzle: sign(<>{high}{drops(2)}</>), rain: sign(<>{high}{drops(3)}</>),
  snow: sign(<>{high}{[7.500, 12, 16.500].map((x, i) => <circle key={x} className="f" style={{ animationDelay: `${-i * 0.7}s` }} cx={x} cy="18.500" r="1.500" />)}</>),
  storm: sign(<>{high}<path className="b" d="m13 12-4.500 6H12l-1.500 5 5.500-7h-3.500l2-4z" /></>), fog: sign(<path className="g" d="M3 7h13M7 12h14M3 17h15" />),
};
export function skyIcon(code: number, night = false) {
  if (code <= 1) return night ? SIGN.moon : SIGN.sun;
  if (code === 2) return night ? SIGN.moonCloud : SIGN.sunCloud;
  if (code === 3) return SIGN.cloud;
  if (code === 45 || code === 48) return SIGN.fog;
  if (isSnow(code)) return SIGN.snow;
  if (code >= 95) return SIGN.storm;
  return code >= 51 && code <= 57 ? SIGN.drizzle : SIGN.rain;
}

const WEAR: Record<Garment, string> = { raincoat: '#ffc21a', coat: '#e8301f', jumper: '#ff8fc2', shirt: '#6db7ff', tee: '#1fb573' };
const TREES: [number, number, string][] = [[0.1, 1, '#17a35b'], [0.36, 0.7, '#0f8a6c'], [0.62, 1.15, '#17a35b'], [0.86, 0.8, '#5cb82e']];
const PUFFS: [number, number, number, number][] = [[0.18, 52, 1.05, 0.05], [0.62, 34, 1.35, 0.3], [0.9, 66, 0.85, 0.5], [0.4, 74, 1.15, 0.68], [0.05, 30, 1.3, 0.85]];
const PUFF = 'M-34 14a15 15 0 0 1 0-29 22 22 0 0 1 41-6 18 18 0 0 1 28 16 10 10 0 0 1-1 19z';

/**
 * Someone out for a walk in the weather of the chosen hour. The sun goes where it really is between sunrise and
 * sunset, the clouds are as many as forecast, the rain as heavy, the wind as strong, and the clothes are the right ones.
 */
export function Scene({ now, weather, height = 212 }: { now: WeatherData; weather: WeatherData; height?: number }) {
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), can = useRef<HTMLCanvasElement>(null), want = useRef<any>(null), poke = useRef<() => void>(() => {});
  const c = now.current, date = c.time.slice(0, 10), day = weather.daily.find((d) => d.date === date) ?? weather.daily[0], rise = minutesOf(day.sunrise), set = minutesOf(day.sunset), m = minutesOf(c.time), days = Math.round((Date.parse(date) - Date.parse(weather.current.time.slice(0, 10))) / 864e5);
  // One turn of the sky is one day: 0 is sunrise on the left, half a turn is sunset on the right.
  const night = 1440 - (set - rise), part = m < rise ? -(rise - m) / night : m <= set ? (m - rise) / (set - rise) : 1 + (m - set) / night, snow = isSnow(c.weatherCode);
  const wear = garment(c.apparentTemperature, c.precipitation, 0, c.weatherCode), wet = c.precipitation >= 0.1;
  want.current = { turn: Math.PI * (part + days * 2), cloud: c.cloudCover / 100, rain: snow ? 0 : c.precipitation, snow: snow ? Math.max(0.3, c.precipitation) : 0, wind: c.windSpeed * (Math.sin((c.windDirection * Math.PI) / 180) <= 0 ? 1 : -1), gust: c.windGusts, brolly: wet && !snow && c.windGusts <= 45 ? 1 : 0, storm: c.weatherCode >= 95, fog: c.weatherCode === 45 || c.weatherCode === 48 ? 1 : 0 };
  useEffect(() => poke.current(), [now, weather]);

  useEffect(() => {
    const root = svg.current!, cx = can.current!.getContext('2d')!, H = height, G = H - 22, $ = (s: string) => root.querySelector<SVGElement>(s)!, all = (s: string) => [...root.querySelectorAll<SVGElement>(s)];
    const sun = $('.sun'), ray = $('.rays'), moon = $('.moon'), stars = $('.stars'), puffs = all('.puff'), trees = all('.tree'), house = $('.house'), glow = $('.glow'), man = $('.man'), legs = all('.leg'), arm = $('.arm'), brolly = $('.brolly'), fog = all('.fog'), gusts = all('.gust'), bolt = $('.bolt'), road = $('.dash');
    const w0 = want.current, S = Object.fromEntries((['turn', 'cloud', 'rain', 'snow', 'wind', 'brolly', 'fog'] as const).map((k) => [k, new Spring(w0[k], k === 'turn' ? 55 : 40, k === 'turn' ? 14 : 13)])) as Record<string, Spring>;
    let W = 0, walked = 0, blown = 0, t = 0, last = 0, id = 0, seen = true, nextBolt = 1.5;
    const drops: { x: number; y: number; v: number; s: number }[] = [], rings: { x: number; y: number; t: number }[] = [];
    const wrap = (v: number, n: number) => ((v % n) + n) % n, put = (e: SVGElement, s: string) => e.setAttribute('transform', s), color = (n: string) => getComputedStyle(root).getPropertyValue(n).trim();
    let blue = color('--rain'), flake = color('--flake');
    const size = () => { W = box.current!.clientWidth; const d = Math.min(2, devicePixelRatio); can.current!.width = W * d; can.current!.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); root.setAttribute('viewBox', `0 0 ${W} ${H}`); draw(0); };
    function draw(dt: number) {
      const q = want.current; t += dt;
      for (const k in S) { S[k].target = q[k]; if (still()) S[k].jump(); else S[k].step(dt); }
      const a = S.turn.value, wind = S.wind.value, lean = clamp(wind / 55, -1, 1), rx = W / 2 - 34, ry = G - 42, dark = clamp(0.5 - Math.sin(a) * 2.2), man_x = W * 0.4;
      walked += dt * 17; blown += dt * (wind * 0.55 + Math.sign(wind || 1) * 3);
      put(sun, `translate(${W / 2 - Math.cos(a) * rx} ${G - Math.sin(a) * ry})`); put(ray, `rotate(${t * 9})`); sun.style.opacity = `${1 - clamp((S.cloud.value - 0.75) / 0.2) * 0.8}`; put(moon, `translate(${W / 2 + Math.cos(a) * rx} ${G + Math.sin(a) * ry})`);
      stars.style.opacity = `${dark * clamp(1.15 - S.cloud.value)}`; glow.style.opacity = `${dark}`;
      puffs.forEach((p, i) => { const [x, y, k, from] = PUFFS[i], on = clamp((S.cloud.value - from) / 0.2), far = 0.6 + i * 0.16; put(p, `translate(${wrap(x * W + blown * far + 70, W + 140) - 70} ${y + Math.sin(t * 0.5 + i) * 2})scale(${k * (0.6 + on * 0.4)})`); p.style.opacity = `${on}`; });
      trees.forEach((e, i) => { const [x, k] = TREES[i], L = W + 90; put(e, `translate(${wrap(x * L - walked, L) - 45} ${G})scale(${k})skewX(${-lean * 13 - Math.sin(t * (1.6 + Math.abs(lean) * 5) + i * 2) * (0.7 + Math.abs(lean) * 5)})`); });
      put(house, `translate(${wrap(0.37 * W - walked * 0.55, W + 160) - 80} ${G})`); road.setAttribute('stroke-dashoffset', `${walked}`);
      const step = Math.sin(t * 5.2) * 24; put(man, `translate(${man_x} ${G - Math.abs(Math.cos(t * 5.2)) * 1.8})rotate(${clamp(-lean * 9, -9, 9)})`); put(legs[0], `rotate(${step} 0 -33)`); put(legs[1], `rotate(${-step} 0 -33)`);
      const open = S.brolly.value; put(arm, `rotate(${-step * 0.8 * (1 - open) - open * 150} 0 -62)`); put(brolly, `translate(7 -72)rotate(${-lean * 16})scale(${Math.max(0.001, open)} ${Math.max(0.001, 0.3 + open * 0.7)})`); brolly.style.opacity = `${clamp(open * 3)}`;
      fog.forEach((e, i) => { put(e, `translate(${Math.sin(t * 0.3 + i * 2) * 26} 0)`); e.style.opacity = `${S.fog.value * 0.9}`; });
      gusts.forEach((e, i) => { const go = wrap(t * (0.34 + Math.abs(lean) * 0.3) + i * 0.37, 1); put(e, `translate(${lean >= 0 ? go * (W + 160) - 110 : W + 50 - go * (W + 160)} ${64 + i * 34})scale(${lean >= 0 ? 1 : -1} 1)`); e.style.opacity = `${clamp((Math.abs(wind) - 22) / 14) * Math.sin(go * Math.PI)}`; });
      if (q.storm && !still()) { nextBolt -= dt; if (nextBolt < 0) { nextBolt = 2.5 + Math.random() * 4; put(bolt, `translate(${W * (0.55 + Math.random() * 0.35)} 62)`); } bolt.style.opacity = nextBolt > 0 && nextBolt < 0.16 ? '1' : '0'; } else bolt.style.opacity = q.storm ? '1' : '0';
      // Falling things are on a canvas. They blow with the wind, stop at the umbrella and splash on the ground.
      cx.clearRect(0, 0, W, H);
      const isSnowing = S.snow.value > S.rain.value, much = Math.max(S.rain.value, S.snow.value), n = much < 0.05 ? 0 : Math.round(Math.min(150, 16 + much * 30) * (W / 400));
      while (drops.length < n) drops.push({ x: Math.random() * (W + 160) - 80, y: 52 + Math.random() * (G - 60), v: 0.8 + Math.random() * 0.4, s: Math.random() }); if (drops.length > n) drops.length = Math.max(n, drops.length - Math.ceil(drops.length * dt * 3));
      const fall = isSnowing ? 38 : 400 + Math.min(200, much * 40), side = isSnowing ? wind * 1.6 : wind * 4.4, len = isSnowing ? 0 : (8 + Math.min(9, much * 2)) / Math.hypot(fall, side);
      cx.strokeStyle = blue; cx.fillStyle = flake; cx.lineCap = 'round'; cx.lineWidth = much > 3 ? 2.4 : 1.9; cx.beginPath();
      for (const p of drops) {
        p.x += side * p.v * dt + (isSnowing ? Math.sin(t * 2 + p.s * 9) * 12 * dt : 0); p.y += fall * p.v * dt;
        const dx = p.x - man_x - 8, roof = open > 0.6 && Math.abs(dx) < 34 ? G - 74 - Math.sqrt(1156 - dx * dx) : G;
        if (p.y >= roof) { if (p.y < roof + 26 && !isSnowing && rings.length < 60) rings.push({ x: p.x, y: roof, t: 0 }); if (p.y >= G || p.y < roof + 26) { p.y = 50 + Math.random() * 14; p.x = Math.random() * (W + 160) - 80 - side * 0.12; } continue; }
        if (isSnowing) { cx.moveTo(p.x + 2.8, p.y); cx.arc(p.x, p.y, 1.5 + p.s * 1.5, 0, 7); } else { cx.moveTo(p.x, p.y); cx.lineTo(p.x - side * len, p.y - fall * len); }
      }
      if (isSnowing) cx.fill(); else cx.stroke();
      cx.lineWidth = 1.5; for (const r of rings) { r.t += dt * 4.5; const k = r.t; cx.globalAlpha = clamp(1 - k); cx.beginPath(); cx.moveTo(r.x - 2 - k * 4, r.y - 2 - k * 4); cx.lineTo(r.x - 1 - k * 5, r.y - 1 - k * 2.5); cx.moveTo(r.x + 2 + k * 4, r.y - 2 - k * 4); cx.lineTo(r.x + 1 + k * 5, r.y - 1 - k * 2.5); cx.stroke(); } cx.globalAlpha = 1;
      for (let i = rings.length; i--;) if (rings[i].t >= 1) rings.splice(i, 1);
    }
    const loop = (now: number) => { id = 0; if (!seen || document.hidden) return; draw(clamp((now - last) / 1000, 0, 0.034)); last = now; id = requestAnimationFrame(loop); };
    const go = () => { if (still()) { draw(0); return; } if (!id) { last = performance.now(); id = requestAnimationFrame(loop); } };
    poke.current = go;
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }), look = new MutationObserver(() => { blue = color('--rain'); flake = color('--flake'); go(); });
    size(); ro.observe(box.current!); io.observe(box.current!); look.observe(document.documentElement, { attributeFilter: ['class'] }); document.addEventListener('visibilitychange', go); go();
    return () => { cancelAnimationFrame(id); ro.disconnect(); io.disconnect(); look.disconnect(); document.removeEventListener('visibilitychange', go); };
  }, [height]);

  const G = height - 22, coat = WEAR[wear], bare = c.apparentTemperature >= 22, leg = <><path d="M0-33V-17" stroke={bare ? '#1f6bff' : 'var(--ink)'} strokeWidth="8" /><path d="M0-17V-3" stroke={bare ? '#c98258' : 'var(--ink)'} strokeWidth={bare ? 6 : 7} /><path d="M-1-2H6" stroke={wet ? '#17a35b' : '#ff7a1a'} strokeWidth="6" /></>;
  return (
    <div className="scene" ref={box} style={{ height }} aria-hidden="true">
      <svg ref={svg} width="100%" height={height}>
        <clipPath id="above"><path d={`M-200-200H3000V${G}H-200z`} /></clipPath>
        <g clipPath="url(#above)">
          <g className="stars" fill="var(--star)">{Array.from({ length: 26 }, (_, i) => <circle key={i} cx={`${(i * 37.7 + 5) % 100}%`} cy={8 + ((i * 53) % (G - 70))} r={i % 5 ? 1.4 : 2.3} />)}</g>
          <g className="sun"><g className="rays" stroke="var(--sun)" strokeWidth="5" strokeLinecap="round">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-34V-40" transform={`rotate(${i * 45})`} />)}</g><circle r="26" fill="var(--sun)" /></g>
          <g className="moon"><circle r="21" fill="var(--moon)" /><g fill="var(--moon-dim)"><circle cx="-7" cy="-6" r="5" /><circle cx="6" cy="6" r="6" /><circle cx="9" cy="-9" r="2.500" /></g></g>
        </g>
        <g className="house"><path d="M-26 0V-34H26V0z" fill="var(--wall)" /><path d="M-33-32 0-60 33-32z" fill="var(--roof)" /><path d="M-15-24H-3V-12H-15zM5-24H17V0H5z" fill="var(--pane)" /><path className="glow" d="M-15-24H-3V-12H-15z" fill="#ffc21a" /></g>
        {TREES.map(([, , f], i) => <g key={i} className="tree"><path d="M0 0V-30" stroke="#8a5a34" strokeWidth="6" /><path d={i % 2 ? 'M0-78 20-18H-20z' : 'M0-84a21 24 0 0 1 21 26 21 22 0 0 1-42 0 21 24 0 0 1 21-26z'} fill={f} /></g>)}
        {PUFFS.map((_, i) => <path key={i} className="puff" d={PUFF} fill={wet ? 'var(--cloud-wet)' : 'var(--cloud)'} />)}
        <path className="bolt" d="M4 0-10 24H0l-6 22 18-30H3L12 0z" fill="var(--sun)" />
        <path d={`M0 ${G + 1}H4000`} stroke="var(--ground-line)" strokeWidth="2" /><path className="dash" d={`M0 ${G + 11}H4000`} stroke="var(--line)" strokeWidth="2" strokeDasharray="22 30" />
        {want.current.snow > 0 && <path d={`M0 ${G}H4000`} stroke="var(--flake)" strokeWidth="5" />}
        <g className="man" fill="none" strokeLinecap="round" strokeLinejoin="round"><g className="leg">{leg}</g><g className="leg">{leg}</g>
          <path className="dress" d={wear === 'coat' || wear === 'raincoat' ? 'M-8-68H8L14-26H-14z' : 'M-9-68H9L11-34H-11z'} fill={coat} stroke={coat} strokeWidth="4" />
          <path d="M-8-80a9 9 0 1 1 18 0 9 9 0 0 1-18 0z" fill="#c98258" /><path d="M-9-79c-1-9 4-13 10-13 5 0 8 3 9 7-5 1-9 1-11 5-1 3-2 5-5 6z" fill="#2a1712" /><circle cx="6.500" cy="-80" r="1.200" fill="#0d0d0e" />
          {c.apparentTemperature < 5 && <path d="M-9-84c0-8 4-11 10-11s9 4 9 9z" fill="#1f6bff" />}
          {wear === 'raincoat' && c.windGusts > 45 && <path d="M-11-68c-3-16 2-27 12-27 6 0 9 4 10 9-6 0-9 3-9 9s-2 8-4 9z" fill={coat} />}
          <g className="brolly"><path d="M0 14V-30" stroke="var(--ink)" strokeWidth="2.500" /><path d="M-34-2a34 34 0 0 1 68 0q-5.500-6-11.300 0-5.700-6-11.400 0-5.700-6-11.300 0-5.700-6-11.400 0-5.700-6-11.300 0-5.700-6-11.300 0z" fill="#e8301f" /></g>
          <path className="arm" d="M0-62V-42" stroke={coat} strokeWidth="6.500" />
        </g>
        {[0, 1, 2].map((i) => <path key={i} className="gust" d="M0 0H52a8 8 0 1 0-8-8M10 9H34" stroke="var(--wind)" strokeWidth="2.500" fill="none" strokeLinecap="round" />)}
        {[0, 1, 2, 3].map((i) => <rect key={i} className="fog" x={-40 + i * 30} y={G - 24 - i * 28} width="130%" height="12" rx="6" fill="var(--cloud)" />)}
      </svg>
      <canvas ref={can} />
    </div>
  );
}
