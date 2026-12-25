import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Bell, CalendarClock, ChevronDown, HeartPulse, LucideIcon, MapPin, MapPinned, MoonStar, Settings2, Sun } from 'lucide-react';
import { CustomWeatherRule, LocationData, SpeedUnit, TempUnit, WeatherData } from './types/weather';
import { DEFAULT_LOCATION, fetchFullWeather, reverseGeocode } from './services/weatherService';
import { at, deg, nextRain, warnings } from './weather/plain';
import { Roll, Scene, still } from './weather/live';
import { hourAs } from './weather/plan';
import { Card, Head, PageProps, Pick, PlaceField, Row, Sheet, useSaved } from './weather/ui';
import { Today } from './weather/pages/Today';
import { Plan } from './weather/pages/Plan';
import { Air, Pressure, Usual, Wear } from './weather/pages/Body';
import { Home, Outdoor, Travel } from './weather/pages/Out';
import { Alerts, FIRST_RULES, meets, More, Notes, Places, Sounds, World } from './weather/pages/More';

const RainMap = lazy(() => import('./weather/pages/RainMap').then((m) => ({ default: m.RainMap })));
const Night = lazy(() => import('./weather/pages/Night').then((m) => ({ default: m.Night })));

/** The first eight addresses are the ones the app always had, so old links still open. */
const PAGES: Record<string, { name: string; View?: React.ComponentType<PageProps>; also?: string[] }> = {
  forecast: { name: 'Today', View: Today, also: ['overview'] }, radar: { name: 'Rain', View: RainMap }, wardrobe: { name: 'What to wear', View: Wear, also: ['clothing'] }, 'air-pollen': { name: 'Air and pollen', View: Air, also: ['pollen'] },
  commute: { name: 'Travel', View: Travel, also: ['transit'] }, outdoor: { name: 'Going outside', View: Outdoor, also: ['activities'] }, celestial: { name: 'Night sky', View: Night, also: ['astronomy'] }, microclimate: { name: 'Home and garden', View: Home, also: ['botanical'] },
  plan: { name: 'Plan', View: Plan }, pressure: { name: 'Pressure', View: Pressure }, usual: { name: 'Compared with usual', View: Usual }, alerts: { name: 'Alerts', View: Alerts }, places: { name: 'Your places', View: Places },
  world: { name: 'World events', View: World }, notes: { name: 'Weather diary', View: Notes }, sounds: { name: 'Weather sounds', View: Sounds }, options: { name: 'Options', also: ['more'] },
};
/** Five tabs, sorted by what you want to know. Every page is in one of them, and its neighbours are always in sight. */
const TABS: [string, LucideIcon, [string, string][]][] = [
  ['Today', Sun, [['forecast', 'Now'], ['wardrobe', 'What to wear'], ['alerts', 'Alerts'], ['usual', 'Past years']]],
  ['Map', MapPinned, [['radar', 'Rain and wind'], ['places', 'Your places'], ['world', 'World events']]],
  ['Plan', CalendarClock, [['plan', 'Your day'], ['commute', 'Travel'], ['outdoor', 'Outside'], ['microclimate', 'Home']]],
  ['Health', HeartPulse, [['air-pollen', 'Air, pollen and sun'], ['pressure', 'Headaches']]],
  ['Sky', MoonStar, [['celestial', 'Night sky'], ['notes', 'Diary'], ['sounds', 'Sounds']]],
];
const fromHash = () => { const h = location.hash.slice(1).toLowerCase(); return PAGES[h] ? h : Object.keys(PAGES).find((k) => PAGES[k].also?.includes(h)) ?? 'forecast'; };
const stored = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* private mode */ } };
const isDark = () => document.documentElement.classList.contains('dark');

export default function App() {
  const [place, setPlace] = useState<LocationData>(() => { try { return JSON.parse(stored('aether_saved_loc')!) ?? DEFAULT_LOCATION; } catch { return DEFAULT_LOCATION; } });
  const [weather, setWeather] = useState<WeatherData | null>(null), [failed, setFailed] = useState(false), [hour, setHour] = useState(0), [page, setPage] = useState(fromHash);
  const [unit, setUnit] = useState<TempUnit>(() => (stored('aether_temp_unit') === 'fahrenheit' ? 'fahrenheit' : 'celsius')), [wind, setWind] = useState<SpeedUnit>(() => { const v = stored('aether_speed_unit'); return v === 'kmh' || v === 'ms' ? v : 'mph'; });
  const [dark, setDark] = useState(isDark), [finding, setFinding] = useState(false), [calm, setCalm] = useState(false), asked = useRef(0), [saves, setSaves] = useState(0);
  useEffect(() => { const f = () => setSaves((n) => n + 1); addEventListener('saved', f); return () => removeEventListener('saved', f); }, []);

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
  // The old page melts into the new one. Browsers without this simply change the page.
  useEffect(() => { const swap = () => { flushSync(() => setPage(fromHash())); scrollTo(0, 0); }, f = () => { if (document.startViewTransition && !still()) document.startViewTransition(swap); else swap(); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const look = (d: boolean) => { setDark(d); store('bookmarksoft_look', d ? 'dark' : 'light'); };
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#050505' : '#ffffff'); }, [dark]);

  const now = useMemo(() => (weather && hour && weather.hourly[hour] ? { ...hourAs(weather, weather.hourly[hour]), hourly: weather.hourly } : weather), [weather, hour]);
  useEffect(() => { document.title = weather ? `${deg(weather.current.temperature, unit)}° in ${weather.location.name}, BookMarkSoft Weather` : 'BookMarkSoft Weather'; }, [weather, unit]);
  const choose = (l: LocationData) => { setPlace(l); setFinding(false); location.hash = 'forecast'; scrollTo(0, 0); };
  const bell = useMemo(() => { if (!weather) return false; let rules = FIRST_RULES; try { rules = (JSON.parse(stored('aether_custom_rules')!) as CustomWeatherRule[]) ?? FIRST_RULES; } catch { /* first visit */ } return warnings(weather, wind).length > 0 || rules.some((r) => meets(weather, r)); }, [weather, wind, saves]);

  if (calm && weather) return <Calm weather={weather} unit={unit} leave={() => setCalm(false)} />;
  const View = PAGES[page].View, tab = TABS.findIndex(([, , list]) => list.some(([id]) => id === page)), hello = weather ? +weather.current.time.slice(11, 13) : 12;
  return (
    <div className="app">
      <header className="top">
        <button type="button" className="where" onClick={() => setFinding(true)} aria-label={`${place.name}. Change place`}><span className="ring"><MapPin /></span><span><small>Good {hello < 5 ? 'night' : hello < 12 ? 'morning' : hello < 18 ? 'afternoon' : 'evening'}</small><b>{place.name}<ChevronDown /></b></span></button>
        <nav className="tabs" aria-label="Main" style={{ '--at': Math.max(0, tab) } as React.CSSProperties}><i className="pill" aria-hidden="true" style={{ opacity: tab < 0 ? 0 : 1 }} />{TABS.map(([name, I, list], i) => <a key={name} href={`#${list[0][0]}`} aria-current={i === tab ? (page === list[0][0] ? 'page' : 'true') : undefined}><I />{name}</a>)}</nav>
        <a className="round" href="#options" aria-label="Options and all pages" aria-current={page === 'options' ? 'page' : undefined}><Settings2 /></a>
        <a className="round" href="#alerts" aria-label={bell ? 'Alerts, something to see' : 'Alerts'}><Bell />{bell && <i className="badge" />}</a>
      </header>
      {tab >= 0 && <nav className="inside" aria-label={TABS[tab][0]}><Pick key={tab} label={TABS[tab][0]} value={page} options={TABS[tab][2]} to={(id) => `#${id}`} /></nav>}
      <main key={page} aria-busy={!weather}>
        {failed && <section className="err"><p>The weather for {place.name} did not load. Check your connection, then try again.{weather && ` Below is still ${weather.location.name}.`}</p><button type="button" className="btn" onClick={() => load(place)}>Try again</button></section>}
        {page === 'options' ? <><Head title="Options" /><Card>
          <div className="switch">Temperature<span style={{ marginLeft: 'auto' }}><Pick label="Temperature" value={unit} options={[['celsius', '°C'], ['fahrenheit', '°F']]} onPick={(v) => { setUnit(v); store('aether_temp_unit', v); }} /></span></div>
          <div className="switch">Wind<span style={{ marginLeft: 'auto' }}><Pick label="Wind" value={wind} options={[['mph', 'mph'], ['kmh', 'km/h'], ['ms', 'm/s']]} onPick={(v) => { setWind(v); store('aether_speed_unit', v); }} /></span></div>
          <label className="switch">Dark look<input type="checkbox" role="switch" checked={dark} onChange={(e) => look(e.target.checked)} /></label>
          <div className="pair"><button type="button" className="btn quiet" disabled={!weather} onClick={() => setCalm(true)}>Full screen, for a wall or desk</button></div></Card><More /></>
          : now && weather && View ? <Suspense fallback={<p className="note">One moment.</p>}><View {...{ now, weather, hour, setHour, unit, wind, choose }} go={(id) => { location.hash = id; }} /></Suspense>
            : !failed && <section className="amount"><small>{place.name}</small><h1 aria-hidden="true"><i>00°</i></h1><p className="say">Looking outside.</p></section>}
      </main>
      {weather && <footer>Updated at {new Date(weather.lastUpdated).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })}. <button type="button" className="link" onClick={() => load(place)}>Refresh</button><br />Forecast and air from Open-Meteo.</footer>}
      {finding && <Sheet title="Where are you?" close={() => setFinding(false)}><Where choose={choose} /></Sheet>}
    </div>
  );
}

function Where({ choose }: { choose: (l: LocationData) => void }) {
  const [recent, setRecent] = useSaved<LocationData[]>('aether_recent_searches', []), [note, setNote] = useState('');
  const pick = (l: LocationData) => { setRecent([l, ...recent.filter((r) => r.id !== l.id)].slice(0, 5)); choose(l); };
  const locate = () => {
    if (!navigator.geolocation) { setNote('This browser cannot share your location. Type your town instead.'); return; }
    setNote('Finding you.');
    navigator.geolocation.getCurrentPosition((p) => reverseGeocode(p.coords.latitude, p.coords.longitude).then(pick), () => setNote('Your location is switched off for this page. Type your town or postcode instead.'), { timeout: 8000 });
  };
  return <><PlaceField label="Town or UK postcode" onPick={pick} autoFocus /><button type="button" className="btn" onClick={locate}><MapPin />Use my location</button>{note && <p className="note" aria-live="polite">{note}</p>}
    {recent.length > 0 && <div>{recent.map((l) => <Row key={l.id} title={l.name} sub={[l.region, l.country].filter(Boolean).join(', ')} onClick={() => pick(l)} />)}</div>}</>;
}

/** Nothing but the number, the next rain and the weather itself, for a screen on the wall. */
function Calm({ weather, unit, leave }: { weather: WeatherData; unit: TempUnit; leave: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') leave(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [leave]);
  return <main className="calm"><small>{weather.location.name}, {at(weather.current.time)}</small><h1 aria-label={`${deg(weather.current.temperature, unit)}°`}><Roll text={`${deg(weather.current.temperature, unit)}°`} /></h1><p className="say">{nextRain(weather.hourly).line}</p><Scene now={weather} weather={weather} height={260} /><button type="button" className="link" onClick={leave}>Leave full screen</button></main>;
}
