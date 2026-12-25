import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LocationData, SpeedUnit, TempUnit, WeatherData } from './types/weather';
import { DEFAULT_LOCATION, decodeWmoCode, fetchFullWeather, reverseGeocode } from './services/weatherService';
import { soundscape, SoundscapeChannelMix } from './services/soundscapeService';
import { at, deg, garment, garmentName, minutesOf, nextRain, sky } from './weather/plain';
import { PageProps, Pick, PlaceField, Poster, Slide, useSaved } from './weather/ui';
import { Line, Now } from './weather/pages/Now';
import { Wear } from './weather/pages/Wear';
import { Air } from './weather/pages/Air';
import { Travel } from './weather/pages/Travel';
import { Outside } from './weather/pages/Outside';
import { Home } from './weather/pages/Home';
import { Art } from './weather/art';

const RainMap = lazy(() => import('./weather/pages/RainMap').then((m) => ({ default: m.RainMap })));
const Night = lazy(() => import('./weather/pages/Night').then((m) => ({ default: m.Night })));

/** The addresses are the ones the app always had, so old links still open. */
const PAGES: { id: string; name: string; also: string[]; View: React.ComponentType<PageProps> }[] = [
  { id: 'forecast', name: 'Now', also: ['overview'], View: Now },
  { id: 'radar', name: 'Rain', also: [], View: RainMap },
  { id: 'wardrobe', name: 'Wear', also: ['clothing'], View: Wear },
  { id: 'air-pollen', name: 'Air', also: ['pollen'], View: Air },
  { id: 'commute', name: 'Travel', also: ['transit'], View: Travel },
  { id: 'outdoor', name: 'Outside', also: ['activities'], View: Outside },
  { id: 'celestial', name: 'Night', also: ['astronomy'], View: Night },
  { id: 'microclimate', name: 'Home', also: ['botanical'], View: Home },
];
const fromHash = () => { const h = location.hash.slice(1).toLowerCase(); return PAGES.find((p) => p.id === h || p.also.includes(h)) ?? PAGES[0]; };
const stored = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* private mode */ } };

export default function App() {
  const [place, setPlace] = useState<LocationData>(() => { try { return JSON.parse(stored('aether_saved_loc')!) ?? DEFAULT_LOCATION; } catch { return DEFAULT_LOCATION; } });
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [failed, setFailed] = useState(false);
  const [hour, setHour] = useState(0);
  const [page, setPage] = useState(fromHash);
  const [unit, setUnit] = useState<TempUnit>(() => (stored('aether_temp_unit') === 'fahrenheit' ? 'fahrenheit' : 'celsius'));
  const [wind, setWind] = useState<SpeedUnit>(() => (stored('aether_speed_unit') === 'kmh' ? 'kmh' : 'mph'));
  const [black, setBlack] = useState(() => stored('bookmarksoft_ground') === 'black');
  const [sheet, setSheet] = useState<'place' | 'options' | null>(null);
  const [calm, setCalm] = useState(false);
  const nav = useRef<HTMLElement>(null), asked = useRef(0);

  const load = useCallback((l: LocationData) => {
    const mine = ++asked.current;
    setFailed(false);
    fetchFullWeather(l).then((w) => { if (mine === asked.current) { setWeather(w); setHour(0); store('aether_saved_loc', JSON.stringify(l)); } }, () => { if (mine === asked.current) setFailed(true); });
  }, []);
  useEffect(() => load(place), [place, load]);
  // A tab left open would show old weather, so it loads again when you come back after ten minutes.
  useEffect(() => {
    const back = () => { if (!document.hidden && weather && Date.now() - Date.parse(weather.lastUpdated) > 6e5) load(place); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [weather, place, load]);
  useEffect(() => { const f = () => { setPage(fromHash()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { const n = nav.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollLeft = b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2; }, [page, weather]);
  useEffect(() => {
    document.documentElement.classList.toggle('black', black);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', black ? '#000000' : '#5b1fff');
    store('bookmarksoft_ground', black ? 'black' : 'violet');
  }, [black]);

  const now = useMemo(() => {
    const h = weather?.hourly[hour];
    if (!weather || !hour || !h) return weather;
    const day = weather.daily.find((d) => d.date === h.time.slice(0, 10)), m = minutesOf(h.time);
    return { ...weather, current: { ...weather.current, ...h, pressureMsl: h.pressureMsl ?? weather.current.pressureMsl, isDay: day && m >= minutesOf(day.sunrise) && m < minutesOf(day.sunset) ? 1 : 0 } };
  }, [weather, hour]);
  useEffect(() => { document.title = weather ? `${deg(weather.current.temperature, unit)}° in ${weather.location.name}, BookMarkSoft Weather` : 'BookMarkSoft Weather'; }, [weather, unit]);

  const choose = (l: LocationData) => { setPlace(l); setSheet(null); scrollTo(0, 0); };
  const go = (id: string) => { location.hash = id; };
  if (calm && now && weather) return <Calm now={now} weather={weather} unit={unit} hour={hour} setHour={setHour} leave={() => setCalm(false)} />;
  return (
    <>
      <header className="edge top">
        <button type="button" className="where" onClick={() => setSheet('place')} aria-label={`${place.name}. Change place`}><Art name="pin" h={24} /><b>{place.name}</b></button>
        <button type="button" className="opt" onClick={() => setSheet('options')}>Options</button>
      </header>
      <nav ref={nav} aria-label="Pages">{PAGES.map((p) => <a key={p.id} href={`#${p.id}`} aria-current={p === page ? 'page' : undefined}>{p.name}</a>)}</nav>
      <main key={page.id} aria-busy={!weather}>
        {failed && <section className="edge fail"><p className="big">The weather for <b>{place.name}</b> did not load. Check your connection, then try again.{weather && ` Below is still ${weather.location.name}.`}</p><button type="button" className="btn" onClick={() => load(place)}>Try again</button></section>}
        {now && weather ? <Suspense fallback={<p className="edge big wait">One moment.</p>}><page.View {...{ now, weather, hour, setHour, unit, wind, go, choose }} /></Suspense>
          : !failed && <section className="edge wait"><p className="big">Looking outside in {place.name}.</p><i className="bare" /></section>}
      </main>
      {weather && <footer className="edge"><p><b>BookMarkSoft Weather</b><br />Updated at {new Date(weather.lastUpdated).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })}. <button type="button" className="link" onClick={() => load(place)}>Update now</button></p><p>Forecast, air and waves from Open-Meteo. Coastlines from Natural Earth. Earthquakes from USGS, sky activity from NOAA and NASA.</p></footer>}
      {sheet && <Sheet title={sheet === 'place' ? 'Where are you?' : 'Options'} close={() => setSheet(null)}>
        {sheet === 'place' ? <Where choose={choose} /> : <>
          <Pick label="Temperature" value={unit} options={[['celsius', 'Celsius'], ['fahrenheit', 'Fahrenheit']]} onPick={(v) => { setUnit(v); store('aether_temp_unit', v); }} />
          <Pick label="Wind" value={wind} options={[['mph', 'Miles an hour'], ['kmh', 'Kilometres']]} onPick={(v) => { setWind(v); store('aether_speed_unit', v); }} />
          <Pick label="Background" value={black ? 'b' : 'v'} options={[['v', 'Violet'], ['b', 'Black']]} onPick={(v) => setBlack(v === 'b')} />
          {weather && <Sound weather={weather} />}
          {weather && <button type="button" className="btn" onClick={() => { setSheet(null); setCalm(true); }}>Just the washing line</button>}
        </>}
      </Sheet>}
    </>
  );
}

/** A native dialog: Escape closes it, focus stays inside and goes back afterwards. */
function Sheet({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} onClose={close} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={title}><div className="in"><div className="head"><h2>{title}</h2><button type="button" className="link" onClick={() => ref.current?.close()}>Close</button></div>{children}</div></dialog>;
}

function Where({ choose }: { choose: (l: LocationData) => void }) {
  const [recent, setRecent] = useSaved<LocationData[]>('aether_recent_searches', []), [note, setNote] = useState('');
  const pick = (l: LocationData) => { setRecent([l, ...recent.filter((r) => r.id !== l.id)].slice(0, 5)); choose(l); };
  const locate = () => {
    if (!navigator.geolocation) { setNote('This browser cannot share your location. Type your town instead.'); return; }
    setNote('Finding you.');
    navigator.geolocation.getCurrentPosition((p) => reverseGeocode(p.coords.latitude, p.coords.longitude).then(pick), () => setNote('Your location is switched off for this page. Type your town or postcode instead.'), { timeout: 8000 });
  };
  return <><PlaceField label="Search" onPick={pick} autoFocus /><button type="button" className="btn" onClick={locate}>Use my location</button><p aria-live="polite">{note}</p>
    {recent.length > 0 && <ul className="found">{recent.map((l) => <li key={l.id}><button type="button" onClick={() => pick(l)}><b>{l.name}</b> {[l.region, l.country].filter(Boolean).join(', ')}</button></li>)}</ul>}</>;
}

const CHANNELS: [keyof SoundscapeChannelMix, string][] = [['rain', 'Rain'], ['thunder', 'Thunder'], ['wind', 'Wind'], ['chimes', 'Chimes'], ['chords', 'Soft chords']];
const PRESETS = [['auto-weather', 'Like outside'], ['shinkai-rain', 'Rainy night'], ['ghibli-meadow', 'Meadow'], ['aurora-zen', 'Quiet'], ['alpine-gale', 'Storm']] as const;
function Sound({ weather }: { weather: WeatherData }) {
  const [, draw] = useState(0), on = soundscape.getIsPlaying(), mix = soundscape.getMix(), c = weather.current, kind = decodeWmoCode(c.weatherCode, c.isDay).category;
  useEffect(() => { soundscape.setMixChangeCallback(() => draw((n) => n + 1)); return () => soundscape.setMixChangeCallback(() => {}); }, []);
  return <div className="sound"><button type="button" className="btn quiet" onClick={() => { soundscape.toggle(kind, c.precipitation, c.windSpeed); draw((n) => n + 1); }}>{on ? 'Stop the sound' : 'Hear the weather'}</button>
    {on && <><Pick label="Sound" value={soundscape.getActivePreset()} options={PRESETS.map(([a, b]) => [a, b])} onPick={(p) => soundscape.applyPreset(p, kind, c.precipitation, c.windSpeed)} />
      {CHANNELS.map(([k, name]) => <Slide key={k} label={name} says={`${Math.round(mix[k] * 100)}%`} min={0} max={1} step={0.05} value={mix[k]} onChange={(e) => soundscape.setChannelLevel(k, +e.target.value)} />)}</>}</div>;
}

/** Nothing but the line, for a screen on the kitchen wall. */
function Calm({ now, weather, unit, hour, setHour, leave }: { now: WeatherData; weather: WeatherData; unit: TempUnit; hour: number; setHour: (h: number) => void; leave: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') leave(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [leave]);
  const c = now.current;
  return <main className="calm"><section className="edge hero"><Poster max={196} wide={300} room={0.96}>{`${deg(c.temperature, unit)}°`}</Poster><p className="big say">{sky(c.weatherCode, !c.isDay)} in {weather.location.name}{hour > 0 && ` at ${at(c.time)}`}. {garmentName[garment(c.apparentTemperature, c.precipitation)]} weather. {nextRain(weather.hourly, hour).line}</p></section><Line {...{ weather, hour, setHour, unit }} /><div className="edge"><button type="button" className="btn" onClick={leave}>Back to the app</button></div></main>;
}
