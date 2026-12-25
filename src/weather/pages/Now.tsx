import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LocationData, WeatherData, TempUnit, SpeedUnit } from '../../types/weather';
import { POPULAR_LOCATIONS } from '../../services/weatherService';
import { Drop, Hung, ratio } from '../art';
import { cityNow, CityNow, usual } from '../data';
import { at, compass, dayName, deg, garment, garmentName, gap, isSnow, lean, minutesOf, mm, nextRain, sky, speed, temp, warnings, wet } from '../plain';
import { PageProps, PlaceField, Poster, useCount, useReading, useSaved, useWidth } from '../ui';

/**
 * The washing line. Its height is the temperature, what hangs on it is what you would wear,
 * the wind swings it, and rain falls from it as drops to count (one per half millimetre).
 */
export function Line({ weather, hour, setHour, unit }: { weather: WeatherData; hour: number; setHour: (h: number) => void; unit: TempUnit }) {
  const W = useWidth(), wide = W >= 800;
  const strip = useRef<HTMLDivElement>(null);
  const pegs = weather.hourly.slice(0, 25).map((h, i) => ({ h, i })).filter(({ i }) => i % 3 === 0);
  const temps = pegs.map((p) => p.h.temperature);
  const top = Math.max(...temps), range = Math.max(5, top - Math.min(...temps));
  const amp = wide ? 130 : 78, first = wide ? 330 : 214, small = wide ? 132 : 84, step = wide ? 190 : 112, lineTop = wide ? 84 : 66;
  // When the wind pushes left, the first piece starts further in, so it stays on the page.
  const left = lean(pegs[0]?.h.windGusts ?? 0, pegs[0]?.h.windDirection ?? 0) > 12;
  const x0 = (wide ? 200 : 82) + (left ? first * 0.45 : 0);
  const pts = pegs.map((p, n) => ({ ...p, x: n ? x0 + first / 2 + small * 0.75 + (n - 1) * step : x0, y: lineTop + ((top - p.h.temperature) / range) * amp }));
  if (!pts.length) return null;
  const length = pts.at(-1)!.x + 120, H = lineTop + amp + (wide ? 420 : 268);
  // Rope sags a little between two pegs, and leaves the page at both ends.
  const rope = `M-40 ${pts[0].y - 26}` + pts.map((p, i) => { const q = i ? pts[i - 1] : { x: -40, y: pts[0].y - 26 }; return `Q${(q.x + p.x) / 2} ${(q.y + p.y) / 2 + (wide ? 22 : 14)} ${p.x} ${p.y}`; }).join('') + `L${Math.max(length, W) + 60} ${pts.at(-1)!.y - 30}`;
  return (
    <div className="strip" ref={strip}>
      <div style={{ width: Math.max(length, W), height: H }}>
        <svg className="rope" width={Math.max(length, W)} height={H} aria-hidden="true"><path d={rope} fill="none" stroke="currentColor" strokeWidth={wide ? 5 : 4} /></svg>
        {pts.map(({ h, i, x, y }, n) => {
          const what = garment(h.apparentTemperature, h.precipitation, h.precipitationProbability);
          const w = n ? small : first, drops = Math.min(9, Math.ceil(h.precipitation / 0.5)), snow = isSnow(h.weatherCode);
          const tall = w / ratio(what), under = y + tall + 14;
          return (
            <React.Fragment key={h.time}>
              <div className="peg" style={{ left: x, top: y, zIndex: n ? 1 : 2 }}><Hung what={what} w={w} lean={lean(h.windGusts, h.windDirection)} /></div>
              {h.precipitation >= 0.1 && <div className="drops" style={{ left: x, top: Math.min(under, H - 74), width: n ? 60 : 130 }}>{Array.from({ length: drops }, (_, d) => <Drop key={d} snow={snow} size={n ? 11 : 15} />)}</div>}
              <button type="button" className="when" aria-pressed={hour === i} onClick={() => setHour(i)} style={{ left: x + (n ? 0 : left ? 0 : wide ? -110 : -30), top: y - lineTop + (wide ? 16 : 8) }}
                aria-label={`${i ? at(h.time) : 'Now'}, ${temp(i ? h.temperature : weather.current.temperature, unit)}, ${garmentName[what]}${h.precipitation >= 0.1 ? `, ${mm(h.precipitation)} ${snow ? 'snow' : 'rain'}` : ''}`}>
                <b>{i ? at(h.time) : 'Now'}</b> {temp(i ? h.temperature : weather.current.temperature, unit)}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export function Now({ now, weather, hour, setHour, unit, wind, go, choose }: PageProps) {
  const c = now.current, today = weather.daily[0], shown = useCount(deg(c.temperature, unit));
  const rain = nextRain(weather.hourly, hour), warn = warnings(weather, wind);
  const minutes = minutesOf(c.time), night = !c.isDay;
  const what = garment(c.apparentTemperature, c.precipitation, weather.hourly[hour]?.precipitationProbability);
  const normal = useReading(() => usual(weather.location.latitude, weather.location.longitude, weather.current.time), [weather.location.latitude, weather.location.longitude, weather.current.time.slice(0, 10)]);
  return (
    <>
      {warn.length > 0 && <details className="warn"><summary><b>{warn.map((w, i) => (i ? w.title.toLowerCase() : w.title)).join(', ')}.</b> <span>What to do</span></summary>{warn.map((w) => <p key={w.id}><b>{w.title}.</b> {w.why} {w.todo}</p>)}<p>This is worked out from the forecast. It is not an official warning.</p></details>}
      <section className="hero edge">
        <Poster max={196} wide={330} room={0.96}>{`${shown}°`}</Poster>
        <div className="say">
          <p className="big">{hour > 0 && <>At {at(c.time)}: </>}{sky(c.weatherCode, night)}, feels like <b>{temp(c.apparentTemperature, unit)}</b>. {rain.line}</p>
          {hour > 0 && <button type="button" className="btn" onClick={() => setHour(0)}>Back to now</button>}
        </div>
      </section>
      <Line weather={weather} hour={hour} setHour={setHour} unit={unit} />
      <section className="edge facts">
        <p>The wind blows from the <b>{compass(c.windDirection)}</b> at <b>{speed(c.windSpeed, wind)}</b>, with gusts of {speed(c.windGusts, wind)}.</p>
        <p>{what === 'tee' || what === 'shirt' ? <>A <b>{what === 'tee' ? 'T-shirt' : 'shirt'}</b> is enough.</> : <>Wear a <b>{garmentName[what].toLowerCase()}</b>.</>} <button type="button" className="link" onClick={() => go('wardrobe')}>See the whole outfit</button></p>
        {today && <p>{minutes < minutesOf(today.sunrise) ? <>The sun comes up at <b>{at(today.sunrise)}</b>.</> : minutes < minutesOf(today.sunset) ? <>It gets dark at <b>{at(today.sunset)}</b>.</> : <>The sun set at {at(today.sunset)}{weather.daily[1] && <> and is back at <b>{at(weather.daily[1].sunrise)}</b></>}.</>}</p>}
        <p>Humidity is <b>{Math.round(c.relativeHumidity)}%</b> and cloud covers <b>{Math.round(c.cloudCover)}%</b> of the sky. {c.uvIndex >= 3 && <>The UV index is <b>{Math.round(c.uvIndex)}</b>, so wear sun cream.</>}</p>
        <p>{pressure(weather)}</p>
        {normal && today && <UsualYears usual={normal} today={today.temperatureMax} unit={unit} date={weather.current.time} />}
      </section>
      <Days weather={weather} unit={unit} wind={wind} />
      <Places here={weather} unit={unit} choose={choose} />
    </>
  );
}

function pressure(w: WeatherData) {
  const a = w.hourly[0]?.pressureMsl, b = w.hourly[6]?.pressureMsl, now = Math.round(w.current.pressureMsl);
  if (a == null || b == null) return <>Air pressure is <b>{now} hPa</b>.</>;
  const d = b - a;
  if (Math.abs(d) < 1.5) return <>Air pressure is steady at <b>{now} hPa</b>.</>;
  return <>Air pressure is {now} hPa and <b>{d < 0 ? 'falling' : 'rising'}</b>{Math.abs(d) >= 5 ? ' fast. Some people get headaches from that.' : d < 0 ? ', often a sign of worse weather.' : ', often a sign of better weather.'}</>;
}

/** One dot per year on the same date, and today as the only strong one. */
function UsualYears({ usual: u, today, unit, date }: { usual: { max: number; years: { year: number; max: number }[] }; today: number; unit: TempUnit; date: string }) {
  const all = [...u.years.map((y) => y.max), today], lo = Math.min(...all), hi = Math.max(...all), x = (v: number) => 3 + ((v - lo) / Math.max(1, hi - lo)) * 94;
  const d = today - u.max, day = new Date(`${date.slice(0, 10)}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return (
    <div className="usual">
      <p>{Math.abs(d) < 0.8 ? <>Today is about <b>as warm as usual</b> for {day}.</> : <>Today is <b>{gap(d, unit)}° {d > 0 ? 'warmer' : 'colder'}</b> than usual for {day}.</>}</p>
      <div className="years" role="img" aria-label={`Highest temperature on ${day} for the last ${u.years.length} years, from ${temp(lo, unit)} to ${temp(hi, unit)}. Today ${temp(today, unit)}.`}>
        {u.years.map((y) => <i key={y.year} style={{ left: `${x(y.max)}%` }} />)}
        <i className="today" style={{ left: `${x(today)}%` }} />
      </div>
      <p className="ends"><span>{temp(lo, unit)}</span><span>{temp(hi, unit)}</span></p>
    </div>
  );
}

/** Ten days on one shared scale: cold on the left, warm on the right. */
function Days({ weather, unit, wind }: { weather: WeatherData; unit: TempUnit; wind: SpeedUnit }) {
  const [open, setOpen] = useState<string | null>(null);
  const lo = Math.min(...weather.daily.map((d) => d.temperatureMin)), hi = Math.max(...weather.daily.map((d) => d.temperatureMax)), pos = (v: number) => ((v - lo) / Math.max(1, hi - lo)) * 100;
  return (
    <section className="days" aria-label="The next ten days">
      <h2 className="edge">The days ahead. Further right is warmer.</h2>
      <ol>{weather.daily.map((d, i) => {
        const what = garment((d.apparentTemperatureMax + d.apparentTemperatureMin) / 2 + 2, 0, d.precipitationProbabilityMax), drops = Math.min(12, Math.round(d.precipitationSum / 2)), snow = isSnow(d.weatherCode);
        return (
          <li key={d.date}>
            <button type="button" className="edge" aria-expanded={open === d.date} onClick={() => setOpen(open === d.date ? null : d.date)}>
              <b className="name">{i ? dayName(d.date) : 'Today'}</b>
              <span className="fall">{drops > 0 ? Array.from({ length: drops }, (_, n) => <Drop key={n} snow={snow} size={8} />) : null}<span className="sr">{mm(d.precipitationSum)} {snow ? 'snow' : 'rain'}</span></span>
              <span className="span" style={{ '--a': pos(d.temperatureMin), '--b': pos(d.temperatureMax) } as React.CSSProperties}>
                <u>{temp(d.temperatureMin, unit)}</u><i /><Hung what={what} w={34} lean={lean(d.windGustsMax * 0.7, d.windDirectionDominant)} /><u>{temp(d.temperatureMax, unit)}</u>
              </span>
            </button>
            {open === d.date && <p className="edge more">{sky(d.weatherCode)}. {d.precipitationSum >= 0.1 ? <><b>{mm(d.precipitationSum)}</b> of {snow ? 'snow' : 'rain'}, with a {d.precipitationProbabilityMax}% chance.</> : 'No rain.'} Gusts of <b>{speed(d.windGustsMax, wind)}</b>. Light from {at(d.sunrise)} to {at(d.sunset)}. {d.uvIndexMax >= 3 && <>UV index {Math.round(d.uvIndexMax)}.</>}</p>}
          </li>
        );
      })}</ol>
    </section>
  );
}

const START = POPULAR_LOCATIONS.filter((l) => ['tok', 'reyk', 'zur', 'nyc'].includes(String(l.id)));
const same = (a: LocationData, b: LocationData) => Math.abs(a.latitude - b.latitude) < 0.05 && Math.abs(a.longitude - b.longitude) < 0.05;

/** Other places, compared with here. The warmer the place, the bigger its name. */
function Places({ here, unit, choose }: { here: WeatherData; unit: TempUnit; choose: (l: LocationData) => void }) {
  const [saved, save] = useSaved<LocationData[]>('aether_pinned_postcards', START);
  const [seen, setSeen] = useState<Record<string, CityNow | null>>({});
  const [adding, setAdding] = useState(false);
  const key = saved.map((l) => l.id).join();
  useEffect(() => {
    let live = true;
    saved.forEach((l) => cityNow(l).then((v) => live && setSeen((s) => ({ ...s, [l.id]: v }))));
    return () => { live = false; };
  }, [key]);
  const list = useMemo(() => saved.filter((l) => !same(l, here.location)).sort((a, b) => (seen[b.id]?.temp ?? -99) - (seen[a.id]?.temp ?? -99)), [saved, seen, here.location]);
  const t = here.current.temperature, add = (l: LocationData) => { if (!saved.some((s) => same(s, l))) save([l, ...saved].slice(0, 8)); setAdding(false); };
  return (
    <section className="edge places">
      <h2>Your other places. The warmer it is, the bigger the name.</h2>
      <ul>{list.map((l) => {
        const v = seen[l.id], d = v ? v.temp - t : 0;
        return (
          <li key={l.id}>
            <button type="button" onClick={() => choose(l)} style={{ '--heat': v ? Math.max(0, Math.min(1, (v.temp + 5) / 38)) : 0.3 } as React.CSSProperties}><b>{l.name}</b></button>
            <p>{v ? <><b>{temp(v.temp, unit)}</b>, {sky(v.code, !v.day).toLowerCase()} at {new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: v.zone }).format(new Date())}. {Math.abs(d) < 0.6 ? 'The same as here.' : `${gap(d, unit)}° ${d > 0 ? 'warmer' : 'colder'} than here.`}</> : v === null ? 'No answer right now.' : 'Getting the weather.'}
              {' '}<button type="button" className="link" aria-label={`Remove ${l.name}`} onClick={() => save(saved.filter((s) => s.id !== l.id))}>Remove</button></p>
          </li>
        );
      })}</ul>
      {!list.length && <p>No other places yet. Add one to compare it with {here.location.name}.</p>}
      {adding ? <PlaceField label="Add a place" onPick={add} autoFocus /> : <div className="row"><button type="button" className="btn" onClick={() => setAdding(true)}>Add a place</button>{!saved.some((s) => same(s, here.location)) && <button type="button" className="btn quiet" onClick={() => add(here.location)}>Keep {here.location.name}</button>}</div>}
    </section>
  );
}
