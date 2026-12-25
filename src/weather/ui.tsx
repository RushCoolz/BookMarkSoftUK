import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LocationData, SpeedUnit, TempUnit, WeatherData } from '../types/weather';
import { searchLocations } from '../services/weatherService';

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

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts to its new value, so a change can be seen. */
export function useCount(to: number) {
  const [shown, setShown] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    const start = from.current;
    from.current = to;
    if (start === to || still() || document.hidden) { setShown(to); return; }
    const t0 = performance.now();
    let id = requestAnimationFrame(function run(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / 450));
      setShown(Math.round(start + (to - start) * k));
      if (k < 1) id = requestAnimationFrame(run);
    });
    return () => cancelAnimationFrame(id);
  }, [to]);
  return shown;
}

/** The enormous word. It measures itself, so it always fills the room it is given. */
export function Poster({ children, max = 210, wide = 380, room = 1, as: Tag = 'h1' }: { children: string; max?: number; wide?: number; room?: number; as?: 'h1' | 'h2' }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      const box = el.parentElement!, s = getComputedStyle(box);
      const free = (box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) * room;
      el.style.fontSize = '100px';
      const w = el.offsetWidth;
      el.style.fontSize = `${Math.min(innerWidth >= 800 ? wide : max, (free / w) * 100)}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    const seen = new ResizeObserver(fit);
    seen.observe(el.parentElement!);
    return () => seen.disconnect();
  }, [children, max, wide, room]);
  return <Tag ref={ref} className={`poster${/[gjpqy]/.test(children) ? ' tail' : ''}`}>{children}</Tag>;
}

export function Pick<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="pick" role="group" aria-label={label}>
      {options.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{name}</button>)}
    </div>
  );
}

export function Slide({ label, says, ...rest }: { label: string; says: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="slide"><span>{label} <b>{says}</b></span><input type="range" aria-valuetext={says} {...rest} /></label>;
}

/** A place field with its answers underneath. Used for the main search, trips and pinned places. */
export function PlaceField({ label, onPick, autoFocus }: { label: string; onPick: (l: LocationData) => void; autoFocus?: boolean }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<LocationData[] | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) { setFound(null); return; }
    let live = true;
    const t = setTimeout(() => searchLocations(q).then((r) => live && setFound(r)), 280);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const pick = (l: LocationData) => { onPick(l); setQ(''); setFound(null); };
  return (
    <form className="place" onSubmit={(e) => { e.preventDefault(); if (found?.[0]) pick(found[0]); }}>
      <label><span>{label}</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Town or UK postcode" autoComplete="off" autoFocus={autoFocus} /></label>
      <div aria-live="polite">
        {found?.length === 0 && <p>Nothing found for “{q}”. Check the spelling, or try a bigger town nearby.</p>}
        {!!found?.length && <ul className="found">{found.slice(0, 6).map((l) => <li key={l.id}><button type="button" onClick={() => pick(l)}><b>{l.name}</b> {[l.region, l.country].filter(Boolean).join(', ')}</button></li>)}</ul>}
      </div>
    </form>
  );
}

/** Loads one extra reading. undefined is still loading, null is no answer. */
export function useReading<T>(load: () => Promise<T | null>, deps: unknown[]): T | null | undefined {
  const [v, set] = useState<T | null>();
  useEffect(() => {
    let live = true;
    set(undefined);
    load().then((r) => live && set(r));
    return () => { live = false; };
  }, deps);
  return v;
}
export const Missing = ({ what, v }: { what: string; v: unknown }) => <p>{v === undefined ? `Getting ${what}.` : `There is no answer for ${what} right now. Try again in a few minutes.`}</p>;

export function useWidth() {
  const [w, set] = useState(document.documentElement.clientWidth);
  useEffect(() => {
    const f = () => set(document.documentElement.clientWidth);
    f();
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);
  return w;
}

export function useSaved<T>(key: string, first: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : first; } catch { return first; }
  });
  return [v, (n) => { set(n); try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* private mode */ } }];
}
