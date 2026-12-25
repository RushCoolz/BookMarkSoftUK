import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Bell, CalendarClock, ChevronDown, HeartPulse, Hourglass, LucideIcon, MapPin, MapPinned, MoonStar, Settings2, Smartphone, Sun, WifiOff } from 'lucide-react';
import { CustomWeatherRule, LocationData, SpeedUnit, TempUnit, WeatherData } from './types/weather';
import { Busy, DEFAULT_LOCATION, fetchFullWeather, reverseGeocode } from './services/weatherService';
import { at, deg, nextRain, warnings } from './weather/plain';
import { Roll, Scene, still } from './weather/live';
import { hourAs } from './weather/plan';
import { About } from './weather/pages/About';
import { Ask } from './weather/ask-ui';
import { useInstall } from './weather/install';
import { keep, kept, moveOn } from './weather/keep';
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
  world: { name: 'World events', View: World }, notes: { name: 'Weather diary', View: Notes }, sounds: { name: 'Weather sounds', View: Sounds }, options: { name: 'Options', also: ['more'] }, about: { name: 'Privacy and sources', also: ['privacy'] },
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
  const [weather, setWeather] = useState<WeatherData | null>(() => kept(place)), [failed, setFailed] = useState<false | 'busy' | 'line'>(false), [hour, setHour] = useState(0), [page, setPage] = useState(fromHash);
  const [unit, setUnit] = useState<TempUnit>(() => (stored('aether_temp_unit') === 'fahrenheit' ? 'fahrenheit' : 'celsius')), [wind, setWind] = useState<SpeedUnit>(() => { const v = stored('aether_speed_unit'); return v === 'kmh' || v === 'ms' ? v : 'mph'; });
  const [dark, setDark] = useState(isDark), [finding, setFinding] = useState(false), [calm, setCalm] = useState(false), asked = useRef(0), [asking, setAsking] = useState(false), [saves, setSaves] = useState(0);
  useEffect(() => { const f = () => setSaves((n) => n + 1); addEventListener('saved', f); return () => removeEventListener('saved', f); }, []);

  const load = useCallback((l: LocationData) => {
    const mine = ++asked.current;
    setFailed(false);
    fetchFullWeather(l).then((w) => { keep(w); if (mine === asked.current) { setWeather(w); store('aether_saved_loc', JSON.stringify(l)); } }, (e) => { if (mine === asked.current) setFailed(e instanceof Busy ? 'busy' : 'line'); });
  }, []);
  // What is kept on the device shows at once, and the new forecast takes its place when it arrives.
  const shown = useRef(place);
  useEffect(() => { if (shown.current !== place) { shown.current = place; const old = kept(place); if (old) { setWeather(old); setHour(0); } } load(place); }, [place, load]);
  // An open page stays right: every ten minutes, when you come back to it and when the internet returns it loads again. Without internet the kept hours move on with the clock.
  useEffect(() => {
    const back = () => { if (document.hidden) return; if (!weather) { load(place); return; } if (Date.now() - Date.parse(weather.lastUpdated) < 6e5) return; const on = moveOn(weather); if (on && on !== weather) setWeather(on); load(place); };
    const t = setInterval(back, 6e4 * 5);
    document.addEventListener('visibilitychange', back); addEventListener('online', back);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); };
  }, [weather, place, load]);
  // The chosen hour is a time, not a number, so new weather does not move it. A new place starts at now.
  const was = useRef(weather);
  if (was.current !== weather) { const old = was.current; was.current = weather; if (hour && old && weather) { const i = old.location.latitude === weather.location.latitude && old.location.longitude === weather.location.longitude ? weather.hourly.findIndex((h) => h.time === old.hourly[hour]?.time) : 0; if (i !== hour) setHour(Math.max(0, Math.min(24, i))); } }
  // The old page melts into the new one. Browsers without this simply change the page.
  useEffect(() => { const swap = () => { flushSync(() => setPage(fromHash())); scrollTo(0, 0); }, f = () => { if (document.startViewTransition && !still()) document.startViewTransition(swap); else swap(); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const look = (d: boolean) => { setDark(d); store('bookmarksoft_look', d ? 'dark' : 'light'); };
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#050505' : '#ffffff'); }, [dark]);

  const now = useMemo(() => (weather && hour && weather.hourly[hour] ? { ...hourAs(weather, weather.hourly[hour]), hourly: weather.hourly } : weather), [weather, hour]);
  useEffect(() => { document.title = weather ? `${deg(weather.current.temperature, unit)}° in ${weather.location.name}, BookMarkSoft Weather` : 'BookMarkSoft Weather'; }, [weather, unit]);
  const choose = (l: LocationData) => { setPlace(l); setFinding(false); setAsking(false); location.hash = 'forecast'; scrollTo(0, 0); };
  const here = !!weather && weather.location.latitude === place.latitude && weather.location.longitude === place.longitude;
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
        {failed && here && <button type="button" className="offline" onClick={() => load(place)}>{failed === 'busy' ? <Hourglass /> : <WifiOff />}<span>{failed === 'busy' ? 'The weather service is busy.' : 'No connection.'} This is the forecast from {since(weather!.lastUpdated)}.</span><b>Try again</b></button>}
        {failed && !here && <section className="err"><p>{failed === 'busy' ? 'The weather service is busy right now. Try again later.' : `The weather for ${place.name} did not load. Check your connection, then try again.`}{weather && ` Below is still ${weather.location.name}.`}</p><button type="button" className="btn" onClick={() => load(place)}>Try again</button></section>}
        {page === 'options' ? <><Head title="Options" /><Card>
          <div className="switch">Temperature<span style={{ marginLeft: 'auto' }}><Pick label="Temperature" value={unit} options={[['celsius', '°C'], ['fahrenheit', '°F']]} onPick={(v) => { setUnit(v); store('aether_temp_unit', v); }} /></span></div>
          <div className="switch">Wind<span style={{ marginLeft: 'auto' }}><Pick label="Wind" value={wind} options={[['mph', 'mph'], ['kmh', 'km/h'], ['ms', 'm/s']]} onPick={(v) => { setWind(v); store('aether_speed_unit', v); }} /></span></div>
          <label className="switch">Dark look<input type="checkbox" role="switch" checked={dark} onChange={(e) => look(e.target.checked)} /></label>
          <div className="pair"><button type="button" className="btn quiet" disabled={!weather} onClick={() => setCalm(true)}>Full screen, for a wall or desk</button></div></Card><Install /><More /></>
          : page === 'about' ? <About />
          : now && weather && View ? <Safe key={page}><Suspense fallback={<p className="note">One moment.</p>}><View {...{ now, weather, hour, setHour, unit, wind, choose }} ask={() => setAsking(true)} go={(id) => { location.hash = id; }} /></Suspense></Safe>
            : !failed && <section className="amount"><small>{place.name}</small><h1 aria-hidden="true"><i>00°</i></h1><p className="say">Looking outside.</p></section>}
      </main>
      <footer>{weather && <>Updated {since(weather.lastUpdated)}. <button type="button" className="link" onClick={() => load(place)}>Refresh</button><br /></>}<a className="link" href="https://open-meteo.com/">Weather data by Open-Meteo.com</a> · <a className="link" href="#about">Privacy and sources</a></footer>
      {finding && <Sheet title="Where are you?" close={() => setFinding(false)}><Where choose={choose} /></Sheet>}
      {asking && weather && <Ask {...{ weather, unit, wind, choose }} close={() => setAsking(false)} show={(h) => { setHour(h); setAsking(false); location.hash = 'forecast'; scrollTo(0, 0); }} />}
    </div>
  );
}

/** "8:10 am", or "yesterday, 8:10 am" when it is older. */
function since(iso: string) {
  const d = new Date(iso), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5), t = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
  return days < 1 ? t : `${days === 1 ? 'yesterday' : d.toLocaleDateString('en-GB', { weekday: 'long' })}, ${t}`;
}

/** If one page breaks, the rest of the app stays. It also catches a page that could not be loaded. */
class Safe extends React.Component<{ children: React.ReactNode }, { broken: boolean }> {
  declare props: { children: React.ReactNode }; state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? <section className="err"><p>This page did not open. Loading the app again usually helps.</p><button type="button" className="btn" onClick={() => location.reload()}>Load again</button></section> : this.props.children; }
}

function Install() {
  const { inside, apple, ask } = useInstall();
  if (inside) return null;
  return <Card title="Put it on your phone"><Row icon={Smartphone} title={ask ? 'Add to the home screen' : 'Use it like an app'} sub={ask ? 'It opens full screen, and also without internet' : apple ? 'In Safari tap Share, then Add to Home Screen. It then also opens without internet.' : 'Open the menu of your browser and choose Install or Add to Home Screen.'} onClick={ask ?? undefined} /></Card>;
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
