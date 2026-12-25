import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, LucideIcon, Moon, Search, Sun, X } from 'lucide-react';
import { HourlyForecastItem, LocationData, SpeedUnit, TempUnit, WeatherData } from '../types/weather';
import { searchLocations } from '../services/weatherService';
import { at, isSnow, minutesOf, mm, speed, temp } from './plain';
import { Art } from './art';

export interface PageProps {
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

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function skyIcon(code: number, night = false): LucideIcon {
  if (code <= 1) return night ? Moon : Sun;
  if (code === 2) return night ? CloudMoon : CloudSun;
  if (code === 3) return Cloud;
  if (code === 45 || code === 48) return CloudFog;
  if (isSnow(code)) return CloudSnow;
  if (code >= 95) return CloudLightning;
  return code >= 51 && code <= 57 ? CloudDrizzle : CloudRain;
}

/** The top of every page but the first: back, the name, and what the page answers. */
export const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <header className="head"><a className="round" href="#more" aria-label="Back to all pages"><ArrowLeft /></a><h1>{title}</h1>{children && <p>{children}</p>}</header>
);
export const Card = ({ title, side, children, className = '' }: Partial<Kids> & { title?: string; side?: React.ReactNode; className?: string }) => (
  <section className={`block ${className}`}>{title && <div className="cap"><h2>{title}</h2>{side}</div>}<div className="card">{children}</div></section>
);
export type Tone = 'good' | 'mid' | 'bad';
/** One line of a list. The whole line is the button when it leads somewhere. */
export function Row({ icon: I, art, title, sub, end, endSub, tone, href, onClick, label }: { icon?: LucideIcon; art?: string; title: React.ReactNode; sub?: React.ReactNode; end?: React.ReactNode; endSub?: React.ReactNode; tone?: Tone; href?: string; onClick?: () => void; label?: string }) {
  const inside = <>{I && <span className="ring"><I /></span>}{art && <Face art={art} />}<span className="mid"><b>{title}</b>{sub && <small>{sub}</small>}</span>{(end || endSub) && <span className="end">{end && <b>{end}</b>}{endSub && <small className={tone}>{endSub}</small>}</span>}{(href || onClick) && <ChevronRight className="go" />}</>;
  return href ? <a className="row" href={href} aria-label={label}>{inside}</a> : onClick ? <button type="button" className="row" onClick={onClick} aria-label={label}>{inside}</button> : <div className="row">{inside}</div>;
}
const TINT: Record<string, string> = { raincoat: '#cfe0f5', coat: '#f6dfc4', jumper: '#d9d2f3', shirt: '#f3d7cf', tee: '#cfe8d5', trousers: '#f2e6b8', shorts: '#f3d7cf', boots: '#f6dfc4', shoes: '#cfe0f5', umbrella: '#cfe8d5', scarf: '#f2e6b8', hat: '#f3d0dc', sunglasses: '#f6dfc4', suncream: '#cfe0f5', plant: '#d9d2f3', window: '#f2e6b8', dog: '#cfe0f5', tree: '#f6dfc4', grass: '#f3d0dc', weed: '#cfe0f5', kettle: '#cfe0f5' };
/** The drawings are the only colour, the way faces are in a contact list. */
export const Face = ({ art, big }: { art: string; big?: boolean }) => <span className={`face${big ? ' big' : ''}`} style={{ '--ground': TINT[art] ?? '#e4e4e4' } as React.CSSProperties}><Art name={art} /></span>;

export const Stat = ({ name, children, note }: Kids & { name: string; note?: React.ReactNode }) => <div className="stat"><small>{name}</small><b>{children}</b>{note && <small>{note}</small>}</div>;

export function Pick<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return <div className="pick" role="group" aria-label={label}>{options.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{name}</button>)}</div>;
}
export function Slide({ label, says, ...rest }: { label: string; says: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const fill = ((Number(rest.value) - Number(rest.min ?? 0)) / (Number(rest.max ?? 100) - Number(rest.min ?? 0))) * 100;
  return <label className="slide"><span>{label}<b>{says}</b></span><input type="range" aria-valuetext={says} style={{ '--fill': `${fill}%` } as React.CSSProperties} {...rest} /></label>;
}

/** A native dialog: Escape closes it, focus stays inside and goes back afterwards. */
export function Sheet({ title, close, children }: Kids & { title: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} onClose={close} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={title}><div className="in"><div className="cap"><h2>{title}</h2><button type="button" className="round" aria-label="Close" onClick={() => ref.current?.close()}><X /></button></div>{children}</div></dialog>;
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

/** Loads one extra reading. undefined is still loading, null is no answer. */
export function useReading<T>(load: () => Promise<T | null>, deps: unknown[]): T | null | undefined {
  const [v, set] = useState<T | null>();
  useEffect(() => { let live = true; set(undefined); load().then((r) => live && set(r)); return () => { live = false; }; }, deps);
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

export type Metric = 'temp' | 'rain' | 'wind';
/**
 * The day as one line. Slide along it and the whole page moves to that hour.
 * Grey stretches are the dark hours. Rain stands on the floor of the chart as solid bars.
 */
export function DayChart({ weather, hours, i, set, metric, unit, wind, startsNow = true }: { weather: WeatherData; hours: HourlyForecastItem[]; i: number; set: (n: number) => void; metric: Metric; unit: TempUnit; wind: SpeedUnit; startsNow?: boolean }) {
  const [ref, W] = useSize<HTMLDivElement>(), n = hours.length, H = 196, top = 46, floor = 164, side = 14, right = 44, k = Math.min(i, n - 1);
  const x = (j: number) => side + (j / Math.max(1, n - 1)) * (W - side - right);
  const val = (h: HourlyForecastItem, j: number) => (metric === 'temp' ? (j === 0 && startsNow ? weather.current.temperature : h.temperature) : metric === 'wind' ? h.windSpeed : h.precipitation);
  const all = hours.map(val), gusts = hours.map((h) => h.windGusts), hi = metric === 'wind' ? Math.max(...gusts, 20) : metric === 'rain' ? Math.max(...all, 2) : Math.max(...all), lo = metric === 'temp' ? Math.min(...all) : 0, span = Math.max(metric === 'temp' ? 4 : 1, hi - lo);
  const base = metric === 'temp' ? floor - 34 : floor, y = (v: number) => base - ((v - lo) / span) * (base - top), rainY = (v: number) => (metric === 'rain' ? floor - y(v) : Math.min(26, 3 + v * 8));
  const tilt = (vs: number[], j: number) => (y(vs[Math.min(n - 1, j + 1)]) - y(vs[Math.max(0, j - 1)])) / 6, third = (x(1) - x(0)) / 3;
  const line = (vs: number[]) => vs.reduce((d, v, j) => (j ? `${d}C${x(j - 1) + third} ${y(vs[j - 1]) + tilt(vs, j - 1)} ${x(j) - third} ${y(v) - tilt(vs, j)} ${x(j)} ${y(v)}` : `M${x(0)} ${y(v)}`), '');
  const fmt = (v: number) => (metric === 'temp' ? temp(v, unit) : metric === 'wind' ? speed(v, wind).replace(/\u00a0.*/, '') : mm(v)), h = hours[k];
  const light = (t: string) => { const d = weather.daily.find((q) => q.date === t.slice(0, 10)), m = minutesOf(t); return !!d && m >= minutesOf(d.sunrise) - 30 && m < minutesOf(d.sunset); };
  const name = (j: number) => (j === 0 && startsNow ? 'Now' : at(hours[j].time)), tip = `${name(k)}  ·  ${metric === 'wind' ? `gusts ${speed(h.windGusts, wind)}` : metric === 'rain' ? `${mm(h.precipitation)}, ${h.precipitationProbability}% chance` : `${temp(val(h, k), unit)}${h.precipitation >= 0.1 ? `, ${mm(h.precipitation)}` : ''}`}`;
  const dotY = metric === 'rain' ? y(h.precipitation) : y(all[k]), step = n <= 13 ? 3 : 6;
  return (
    <div className="chart" ref={ref}>
      {W > 0 && <>
        <svg width={W} height={H} aria-hidden="true">
          {hours.map((q, j) => j < n - 1 && !light(q.time) && <rect key={q.time} className="dark-hours" x={x(j)} y={top - 8} width={x(j + 1) - x(j) + 0.6} height={floor - top + 8} />)}
          {[hi, (hi + lo) / 2, lo].map((v, j) => <g key={j}><line className="grid" x1={side} x2={W - right} y1={y(v)} y2={y(v)} /><text x={W - right + 10} y={y(v) + 4}>{fmt(v)}</text></g>)}
          {hours.map((q, j) => q.precipitation >= 0.1 && <rect key={j} className={metric === 'rain' ? 'bar' : 'bar soft'} x={x(j) - Math.max(2, (W - side - right) / n / 3)} width={Math.max(4, ((W - side - right) / n) * 0.66)} y={floor - rainY(q.precipitation)} height={rainY(q.precipitation)} />)}
          {metric === 'wind' && <path className="line faint" d={line(gusts)} />}
          {metric !== 'rain' && <path className="line" d={line(all)} />}
          <line className="now" x1={x(k)} x2={x(k)} y1={36} y2={floor} /><circle className="dot" cx={x(k)} cy={dotY} r="6" />
          {hours.map((q, j) => (startsNow ? j % step === 0 : j % 6 === 0) && x(j) < W - right + 4 && <text key={q.time} x={x(j)} y={H - 8} textAnchor={j ? 'middle' : 'start'} dx={j ? 0 : -4}>{name(j)}</text>)}
        </svg>
        <output style={{ left: Math.max(86, Math.min(W - 86, x(k))) }}>{tip}</output>
        <input type="range" min={0} max={n - 1} value={k} aria-label="Hour of the day" aria-valuetext={tip} style={{ left: side, width: W - side - right }} onChange={(e) => set(+e.target.value)} />
      </>}
    </div>
  );
}
/** A small line without axes. */
export function Spark({ values, mark }: { values: number[]; mark?: number }) {
  const [ref, W] = useSize<HTMLDivElement>(), lo = Math.min(...values), hi = Math.max(...values), x = (i: number) => 6 + (i / (values.length - 1)) * (W - 12), y = (v: number) => 62 - ((v - lo) / Math.max(1, hi - lo)) * 52;
  return <div ref={ref} className="spark">{W > 0 && <svg width={W} height={70} aria-hidden="true"><path className="line" d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('')} />{mark !== undefined && <circle className="dot" cx={x(mark)} cy={y(values[mark])} r="5" />}</svg>}</div>;
}
