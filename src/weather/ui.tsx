import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { HourlyForecastItem, LocationData, SpeedUnit, TempUnit, WeatherData } from '../types/weather';
import { searchLocations } from '../services/weatherService';
import { at, minutesOf, mm, speed, temp } from './plain';
import { Art } from './art';
import { clamp, HEAT, still, useGlide } from './live';
export { skyIcon, still } from './live';

export type Icon = React.ComponentType<{ className?: string }>;

export interface PageProps {
  /** Opens the field for a question. */
  ask: () => void;
  /** The weather at the chosen hour. */
  now: WeatherData;
  /** The weather as it was loaded, so hours count from the real present. */
  weather: WeatherData;
  hour: number;
  setHour: (h: number) => void;
  unit: TempUnit;
  wind: SpeedUnit;
  go: (page: string) => void;
  choose: (l: LocationData) => void;
}
type Kids = { children: React.ReactNode };

/** The top of a page is its answer. The name is already in the row of pages above, so it is only read aloud. */
export const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <header className="head">{children ? <><h1 className="sr">{title}</h1><p>{children}</p></> : <h1>{title}</h1>}</header>
);
export const Card = ({ title, side, children, className = '' }: Partial<Kids> & { title?: string; side?: React.ReactNode; className?: string }) => (
  <section className={`block ${className}`}>{title && <div className="cap"><h2>{title}</h2>{side}</div>}<div className="card">{children}</div></section>
);
export type Tone = 'good' | 'mid' | 'bad';
/** One line of a list. The whole line is the button when it leads somewhere. */
export function Row({ icon: I, hue, art, title, sub, end, endSub, tone, href, onClick, label }: { icon?: Icon; hue?: string; art?: string; title: React.ReactNode; sub?: React.ReactNode; end?: React.ReactNode; endSub?: React.ReactNode; tone?: Tone; href?: string; onClick?: () => void; label?: string }) {
  const inside = <>{I && <span className="ring" style={{ color: hue }}><I /></span>}{art && <Face art={art} />}<span className="mid"><b>{title}</b>{sub && <small>{sub}</small>}</span>{(end || endSub) && <span className="end">{end && <b>{end}</b>}{endSub && <small className={tone}>{endSub}</small>}</span>}{(href || onClick) && <ChevronRight className="go" />}</>;
  return href ? <a className="row" href={href} aria-label={label}>{inside}</a> : onClick ? <button type="button" className="row" onClick={onClick} aria-label={label}>{inside}</button> : <div className="row">{inside}</div>;
}
const TINT: Record<string, string> = { raincoat: '#cfe0f5', coat: '#f6dfc4', jumper: '#d9d2f3', shirt: '#f3d7cf', tee: '#cfe8d5', trousers: '#f2e6b8', shorts: '#f3d7cf', boots: '#f6dfc4', shoes: '#cfe0f5', umbrella: '#cfe8d5', scarf: '#f2e6b8', hat: '#f3d0dc', sunglasses: '#f6dfc4', suncream: '#cfe0f5', plant: '#d9d2f3', window: '#f2e6b8', dog: '#cfe0f5', tree: '#f6dfc4', grass: '#f3d0dc', weed: '#cfe0f5', kettle: '#cfe0f5' };
/** The drawings are the only colour, the way faces are in a contact list. */
export const Face = ({ art, big }: { art: string; big?: boolean }) => <span className={`face${big ? ' big' : ''}`} style={{ '--ground': TINT[art] ?? '#e4e4e4' } as React.CSSProperties}><Art name={art} /></span>;

export const Stat = ({ name, children, note }: Kids & { name: string; note?: React.ReactNode }) => <div className="stat"><small>{name}</small><b>{children}</b>{note && <small>{note}</small>}</div>;

export function Pick<T extends string | number>({ label, value, options, onPick, to }: { label: string; value: T; options: [T, string][]; onPick?: (v: T) => void; to?: (v: T) => string }) {
  // The black pill is one shape that slides. Words turn white exactly where it passes under them.
  const ref = useRef<HTMLDivElement>(null), at = options.findIndex(([v]) => v === value), names = options.map(([, n]) => n).join();
  useLayoutEffect(() => {
    const root = ref.current!, fit = () => {
      const b = root.children[at] as HTMLElement, top = root.lastElementChild as HTMLElement, all = root.scrollWidth;
      if (!b || at < 0) return;
      top.style.width = `${all}px`; top.style.clipPath = `inset(4px ${all - b.offsetLeft - b.offsetWidth}px 4px ${b.offsetLeft}px round 99px)`;
      if (all > root.clientWidth + 1) root.scrollTo({ left: b.offsetLeft - (root.clientWidth - b.offsetWidth) / 2, behavior: root.dataset.set && !still() ? 'smooth' : 'auto' });
      root.dataset.set = '1';
    }, o = new ResizeObserver(fit);
    fit(); o.observe(root); document.fonts?.ready.then(fit);
    return () => o.disconnect();
  }, [at, names]);
  return <div className="pick" role="group" aria-label={label} ref={ref}>{options.map(([v, name]) => to ? <a key={v} href={to(v)} aria-current={v === value ? 'page' : undefined}>{name}</a> : <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick?.(v)}>{name}</button>)}<div className="over" aria-hidden="true">{options.map(([v, name]) => <span key={v}>{name}</span>)}</div></div>;
}
export function Slide({ label, says, ...rest }: { label: string; says: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const fill = ((Number(rest.value) - Number(rest.min ?? 0)) / (Number(rest.max ?? 100) - Number(rest.min ?? 0))) * 100;
  return <label className="slide"><span>{label}<b>{says}</b></span><input type="range" aria-valuetext={says} style={{ '--fill': `${fill}%` } as React.CSSProperties} {...rest} /></label>;
}

/** A native dialog: Escape closes it, focus stays inside and goes back afterwards. It can be pulled down with a finger. */
export function Sheet({ title, close, children }: Kids & { title: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), pull = useRef<{ y: number; at: number; t: number; v: number } | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const leave = () => { const d = ref.current!; if (still()) { d.close(); return; } d.classList.add('out'); d.style.translate = innerWidth < 900 ? '0 100%' : '0 40px'; setTimeout(() => d.close(), 210); };
  return <dialog ref={ref} onClose={close} onCancel={(e) => { e.preventDefault(); leave(); }} onClick={(e) => { if (e.target === ref.current) leave(); }} aria-label={title}><div className="in"><div className="cap grab"
    onPointerDown={(e) => { if ((e.target as Element).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); pull.current = { y: e.clientY, at: e.clientY, t: e.timeStamp, v: 0 }; ref.current!.style.transition = 'none'; }}
    onPointerMove={(e) => { const p = pull.current; if (!p) return; p.v = (e.clientY - p.at) / Math.max(1, e.timeStamp - p.t); p.at = e.clientY; p.t = e.timeStamp; const y = e.clientY - p.y; ref.current!.style.translate = `0 ${y > 0 ? y : y / 6}px`; }}
    onPointerUp={(e) => { const p = pull.current; if (!p) return; pull.current = null; ref.current!.style.transition = ''; if (e.clientY - p.y > 130 || (p.v > 0.6 && e.clientY > p.y + 20)) leave(); else ref.current!.style.translate = ''; }} onPointerCancel={() => { pull.current = null; ref.current!.style.transition = ref.current!.style.translate = ''; }}
  ><h2>{title}</h2><button type="button" className="round" aria-label="Close" onClick={leave}><X /></button></div>{children}</div></dialog>;
}

export function PlaceField({ label, onPick, autoFocus }: { label: string; onPick: (l: LocationData) => void; autoFocus?: boolean }) {
  const [q, setQ] = useState(''), [found, setFound] = useState<LocationData[] | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) { setFound(null); return; }
    let live = true;
    const t = setTimeout(() => searchLocations(q).then((r) => live && setFound(r)), 280);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const pick = (l: LocationData) => { onPick(l); setQ(''); setFound(null); };
  return (
    <form className="place" onSubmit={(e) => { e.preventDefault(); if (found?.[0]) pick(found[0]); }}>
      <label className="search"><Search /><input aria-label={label} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Town or UK postcode" autoComplete="off" autoFocus={autoFocus} /></label>
      <div aria-live="polite">{found?.length === 0 && <p className="note">Nothing found for “{q}”. Check the spelling, or try a bigger town nearby.</p>}
        {!!found?.length && found.slice(0, 6).map((l) => <Row key={l.id} title={l.name} sub={[l.region, l.country].filter(Boolean).join(', ')} onClick={() => pick(l)} />)}</div>
    </form>
  );
}

/** Loads one extra reading. undefined is still loading, null is no answer. With hold, the last answer stays until there is a new one. */
export function useReading<T>(load: () => Promise<T | null>, deps: unknown[], hold = false): T | null | undefined {
  const [v, set] = useState<T | null>();
  useEffect(() => { let live = true; if (!hold) set(undefined); load().then((r) => live && (r || !hold) && set(r)); return () => { live = false; }; }, deps);
  return v;
}
export const Missing = ({ what, v }: { what: string; v: unknown }) => <p className="note pad">{v === undefined ? `Getting ${what}.` : `There is no answer for ${what} right now. Try again in a few minutes.`}</p>;

export function useSaved<T>(key: string, first: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : first; } catch { return first; } });
  return [v, (n) => { set(n); try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* private mode */ } dispatchEvent(new Event('saved')); }];
}
export function useSize<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null), [w, set] = useState(0);
  useEffect(() => { const el = ref.current!, o = new ResizeObserver(() => set(el.clientWidth)); set(el.clientWidth); o.observe(el); return () => o.disconnect(); }, []);
  return [ref, w];
}

export type Metric = 'temp' | 'feels' | 'rain' | 'wind' | 'sun' | 'cloud';
export const METRICS: [Metric, string][] = [['temp', 'Temperature'], ['rain', 'Rain'], ['wind', 'Wind'], ['sun', 'Sunburn'], ['cloud', 'Cloud'], ['feels', 'Feels like']];
/**
 * The day as one line. Slide along it and the whole page moves to that hour. The mark stays under the finger between the
 * hours too. Grey stretches are the dark hours. The line has the colour of its weather, and rain stands on the floor in blue.
 */
export function DayChart({ weather, hours, i, set, metric, unit, wind, startsNow = true }: { weather: WeatherData; hours: HourlyForecastItem[]; i: number; set: (n: number) => void; metric: Metric; unit: TempUnit; wind: SpeedUnit; startsNow?: boolean }) {
  const [ref, W] = useSize<HTMLDivElement>(), n = hours.length, H = 196, top = 46, floor = 164, side = 14, right = 44, k = Math.min(i, n - 1), [p, hold, drop] = useGlide(k), warm = metric === 'temp' || metric === 'feels';
  const x = (j: number) => side + (j / Math.max(1, n - 1)) * (W - side - right), first = startsNow ? weather.current : null;
  const val = (h: HourlyForecastItem, j: number) => { const f = j === 0 ? first : null; return metric === 'temp' ? f?.temperature ?? h.temperature : metric === 'feels' ? f?.apparentTemperature ?? h.apparentTemperature : metric === 'wind' ? h.windSpeed : metric === 'sun' ? h.uvIndex : metric === 'cloud' ? h.cloudCover : h.precipitation; };
  const all = hours.map(val), gusts = hours.map((h) => h.windGusts), hi = metric === 'wind' ? Math.max(...gusts, 20) : metric === 'rain' ? Math.max(...all, 2) : metric === 'sun' ? Math.max(...all, 4) : metric === 'cloud' ? 100 : Math.max(...all), lo = warm ? Math.min(...all) : 0, span = Math.max(warm ? 4 : 1, hi - lo);
  const base = warm ? floor - 34 : floor, y = (v: number) => base - ((v - lo) / span) * (base - top), rainY = (v: number) => (metric === 'rain' ? floor - y(v) : Math.min(26, 3 + v * 8));
  const tilt = (vs: number[], j: number) => (y(vs[Math.min(n - 1, j + 1)]) - y(vs[Math.max(0, j - 1)])) / 6, third = (x(1) - x(0)) / 3, soft = (v: number) => clamp(v, top - 6, floor);
  const line = (vs: number[]) => vs.reduce((d, v, j) => (j ? `${d}C${x(j - 1) + third} ${soft(y(vs[j - 1]) + tilt(vs, j - 1))} ${x(j) - third} ${soft(y(v) - tilt(vs, j))} ${x(j)} ${y(v)}` : `M${x(0)} ${y(v)}`), '');
  const fmt = (v: number) => (warm ? temp(v, unit) : metric === 'wind' ? speed(v, wind).replace(/\u00a0.*/, '') : metric === 'rain' ? mm(v) : metric === 'cloud' ? `${Math.round(v)}%` : `${Math.round(v * 10) / 10}`), h = hours[k];
  const light = (t: string) => { const d = weather.daily.find((q) => q.date === t.slice(0, 10)), m = minutesOf(t); return !!d && m >= minutesOf(d.sunrise) - 30 && m < minutesOf(d.sunset); };
  const name = (j: number) => (j === 0 && startsNow ? 'Now' : at(hours[j].time)), says = metric === 'wind' ? `gusts ${speed(h.windGusts, wind)}` : metric === 'rain' ? `${mm(h.precipitation)}, ${h.precipitationProbability}% chance` : metric === 'sun' ? `UV index ${Math.round(h.uvIndex)}` : metric === 'cloud' ? `${Math.round(h.cloudCover)}% cloud` : `${temp(all[k], unit)}${h.precipitation >= 0.1 ? `, ${mm(h.precipitation)}` : ''}`, tip = `${name(k)}  ·  ${says}`;
  // The mark rides on the drawn curve itself, also halfway between two hours.
  const q = clamp(p, 0, n - 1), j0 = Math.min(n - 2, Math.floor(q)), t = q - j0, u = 1 - t, a = y(all[j0]), b = y(all[j0 + 1] ?? all[j0]), dotY = metric === 'rain' ? a + (b - a) * t : u ** 3 * a + 3 * u * u * t * soft(a + tilt(all, j0)) + 3 * u * t * t * soft(b - tilt(all, j0 + 1)) + t ** 3 * b, dotX = x(q), step = n <= 13 ? 3 : 6;
  const go = (j: number) => { const to = clamp(j, 0, n - 1); if (to !== k) set(to); };
  return (
    <div className={`chart ${metric}`} ref={ref}>
      {W > 0 && <>
        <svg width={W} height={H} aria-hidden="true">
          <linearGradient id="heat" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(HEAT[0][0])} y2={y(HEAT.at(-1)![0])}>{HEAT.map(([v, c]) => <stop key={v} offset={(v - HEAT[0][0]) / (HEAT.at(-1)![0] - HEAT[0][0])} stopColor={c} />)}</linearGradient>
          <linearGradient id="burn" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(0)} y2={y(10)}><stop offset="0" stopColor="#1fb58a" /><stop offset=".3" stopColor="#f5b700" /><stop offset=".6" stopColor="#ff7a1a" /><stop offset=".8" stopColor="#e8261c" /><stop offset="1" stopColor="#8a2be2" /></linearGradient>
          {hours.map((g, j) => j < n - 1 && !light(g.time) && <rect key={g.time} className="dark-hours" x={x(j)} y={top - 8} width={x(j + 1) - x(j) + 0.6} height={floor - top + 8} />)}
          {[hi, (hi + lo) / 2, lo].map((v, j) => <g key={j}><line className="grid" x1={side} x2={W - right} y1={y(v)} y2={y(v)} /><text x={W - right + 10} y={y(v) + 4}>{fmt(v)}</text></g>)}
          <g key={metric} className="drawn">
            {metric === 'cloud' && <path className="area" d={`${line(all)}V${floor}H${x(0)}z`} />}
            {(warm || metric === 'rain') && hours.map((g, j) => g.precipitation >= 0.1 && <rect key={j} className={metric === 'rain' ? 'bar' : 'bar soft'} style={{ animationDelay: `${j * 14}ms` }} rx="2" x={x(j) - Math.max(2, (W - side - right) / n / 3)} width={Math.max(4, ((W - side - right) / n) * 0.66)} y={floor - rainY(g.precipitation)} height={rainY(g.precipitation)} />)}
            {metric === 'wind' && <path className="line faint" d={line(gusts)} />}
            {metric !== 'rain' && <path className="line" pathLength="1" d={line(all)} style={{ stroke: warm ? 'url(#heat)' : metric === 'sun' ? 'url(#burn)' : metric === 'wind' ? 'var(--wind)' : 'var(--cloud-deep)' }} />}
          </g>
          <line className="now" x1={dotX} x2={dotX} y1={36} y2={floor} /><circle className="dot" cx={dotX} cy={dotY} r="7" />
          {hours.map((g, j) => (startsNow ? j % step === 0 : j % 6 === 0) && x(j) < W - right + 4 && <text key={g.time} x={x(j)} y={H - 8} textAnchor={j ? 'middle' : 'start'} dx={j ? 0 : -4}>{name(j)}</text>)}
        </svg>
        <output style={{ left: clamp(dotX, 86, W - 86) }}>{tip}</output>
        <input type="range" min={0} max={n - 1} step="any" value={q} aria-label="Hour of the day" aria-valuetext={tip} style={{ left: side, width: W - side - right }} onChange={(e) => { hold(+e.target.value); go(Math.round(+e.target.value)); }} onPointerUp={drop} onPointerCancel={drop} onBlur={drop} onKeyDown={(e) => { const to = ({ ArrowRight: k + 1, ArrowUp: k + 1, ArrowLeft: k - 1, ArrowDown: k - 1, Home: 0, End: n - 1, PageUp: k + 6, PageDown: k - 6 } as Record<string, number>)[e.key]; if (to !== undefined) { e.preventDefault(); drop(); go(to); } }} />
      </>}
    </div>
  );
}
/** A small line without axes. */
export function Spark({ values, mark }: { values: number[]; mark?: number }) {
  const [ref, W] = useSize<HTMLDivElement>(), lo = Math.min(...values), hi = Math.max(...values), x = (i: number) => 6 + (i / (values.length - 1)) * (W - 12), y = (v: number) => 62 - ((v - lo) / Math.max(1, hi - lo)) * 52;
  return <div ref={ref} className="spark">{W > 0 && <svg width={W} height={70} aria-hidden="true"><path className="line" d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('')} />{mark !== undefined && <circle className="dot" cx={x(mark)} cy={y(values[mark])} r="5" />}</svg>}</div>;
}
