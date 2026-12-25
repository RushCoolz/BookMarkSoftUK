import React from 'react';
import { WeatherData } from '../../types/weather';
import { Art, Drop } from '../art';
import { at, isSnow, mm, temp, wet } from '../plain';
import { PageProps, Poster, Slide, useSaved } from '../ui';

/** Minutes for a load of washing to dry outside, or null when it would stay wet. */
export function dryTime(w: WeatherData, hour: number): number | null {
  const c = w.current, next = w.hourly.slice(hour, hour + 3);
  if (c.precipitation > 0 || c.relativeHumidity >= 84 || next.some(wet)) return null;
  const power = Math.max(0.1, ((100 - c.relativeHumidity) / 35) * (1 + c.windSpeed / 25) * (1 + c.temperature / 25) * (c.isDay ? 1.25 : 0.65));
  return Math.max(35, Math.min(600, Math.round(165 / power / 5) * 5));
}

export function Home({ now, weather, hour, unit }: PageProps) {
  const c = now.current, d = weather.daily, dry = dryTime(now, hour), h = dry ? Math.floor(dry / 60) : 0, word = dry ? (h ? `${h}h${dry % 60 ? String(dry % 60).padStart(2, '0') : ''}` : `${dry}m`) : 'Wet';
  const water = Math.round(((d[0]?.precipitationSum ?? 0) + (d[1]?.precipitationSum ?? 0)) * 10) / 10, thirsty = water < 3.5 && c.relativeHumidity < 78, frost = (d[0]?.temperatureMin ?? 9) <= 2.5 || (d[1]?.temperatureMin ?? 9) <= 2.5;
  const a = (17.27 * c.temperature) / (237.7 + c.temperature) + Math.log(Math.max(1, c.relativeHumidity) / 100), dew = (237.7 * a) / (17.27 - a), open = dew < 9.3 && c.precipitation === 0, mist = (d[0]?.temperatureMin ?? 9) < 7 && c.relativeHumidity > 75;
  const ground = c.temperature + (c.isDay ? Math.max(2, (100 - c.cloudCover) * 0.16 + c.uvIndex * 1.4) : 0);
  const soak = dry ? Math.min(92, 12 + dry / 5) : 100;
  return (
    <>
      <section className="laundry" style={{ '--soak': `${soak}%` } as React.CSSProperties}>
        <div className="sheet edge"><Poster max={168} wide={300}>{word}</Poster>
          <p className="big">{dry ? <>is how long a wet sheet needs outside {hour ? `at ${at(c.time)}` : 'right now'}.</> : <>Washing would not dry outside {hour ? `at ${at(c.time)}` : 'right now'}. {c.precipitation > 0 ? (isSnow(c.weatherCode) ? 'It is snowing.' : 'It is raining.') : c.relativeHumidity >= 84 ? `The air is too damp, at ${Math.round(c.relativeHumidity)}% humidity.` : 'Rain is close.'} Hang it inside.</>}</p>
          <div className="drip" aria-hidden="true">{Array.from({ length: dry ? Math.min(12, Math.ceil(dry / 50)) : 12 }, (_, i) => <Drop key={i} size={16} />)}</div></div>
      </section>
      <section className="edge pieces house"><h2>Around the house.</h2><ul>
        <li className={thirsty ? 'must' : ''}><Art name="plant" h={thirsty ? 170 : 120} tilt={-3} /><p><b>{thirsty ? 'Water the plants.' : 'Leave the plants alone.'}</b> {water ? `${mm(water)} of rain falls today and tomorrow.` : 'No rain falls today or tomorrow.'}{frost && <> <b>Frost is coming</b>, so cover or bring in the soft ones.</>}</p></li>
        <li><Art name="window" h={130} tilt={3} /><p><b>{open ? 'Open the windows.' : 'Keep the windows shut.'}</b> {open ? 'The air outside is drier than inside, so ten minutes clears the damp.' : c.precipitation > 0 ? `The ${isSnow(c.weatherCode) ? 'snow' : 'rain'} would come in.` : 'The air outside would bring more damp in.'}{mist && ' Expect wet glass in the morning.'}</p></li>
        <li><Art name="dog" h={110} tilt={-4} /><p><b>{ground >= 52 ? 'Too hot for paws.' : c.temperature <= -2 ? 'Rinse the paws after.' : 'Good for a walk.'}</b> {ground >= 52 ? `The pavement is near ${temp(ground, unit)}. Walk on grass.` : c.temperature <= -2 ? 'There may be ice and road salt.' : `The pavement is about ${temp(ground, unit)}.`}</p></li>
      </ul></section>
      <Solar weather={weather} />
    </>
  );
}

function Solar({ weather }: { weather: WeatherData }) {
  const [size, setSize] = useSaved('bookmarksoft_panels', 4), [price, setPrice] = useSaved('bookmarksoft_price', 25);
  const make = weather.hourly.slice(0, 24).map((h) => ({ h, kwh: ((h.shortwaveRadiation ?? 0) / 1000) * size * 0.84 * (h.temperature > 25 ? 1 - (h.temperature - 25) * 0.0038 : 1) }));
  const total = make.reduce((s, x) => s + x.kwh, 0), best = make.reduce((a, b) => (b.kwh > a.kwh ? b : a), make[0]), kettles = Math.floor(total / 0.11), shown = Math.min(72, Math.round(kettles / 5));
  return (
    <section className="edge solar"><h2>If you had solar panels.</h2>
      <p className="big"><b>{total.toFixed(1)} kWh</b> in the next 24 hours, worth <b>£{((total * price) / 100).toFixed(2)}</b>.{best && best.kwh > 0.05 && <> Run the washing machine around <b>{at(best.h.time)}</b>.</>}</p>
      <div className="kettles" role="img" aria-label={`Enough to boil ${kettles} kettles`}>{Array.from({ length: shown }, (_, i) => <Art key={i} name="kettle" h={34} />)}</div>
      <p>Enough to boil {kettles} kettles.{shown > 0 && ' Each one here stands for five.'}</p>
      <Slide label="Panels of" says={`${size} kW`} min={1} max={12} step={0.5} value={size} onChange={(e) => setSize(+e.target.value)} />
      <Slide label="You pay" says={`${price}p a unit`} min={5} max={60} value={price} onChange={(e) => setPrice(+e.target.value)} /></section>
  );
}
