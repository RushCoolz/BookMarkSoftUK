import React from 'react';
import { WeatherData } from '../../types/weather';
import { Art, Hung, ratio } from '../art';
import { at, garment, Garment, garmentName, lean, temp, wet } from '../plain';
import { PageProps, Poster, useWidth } from '../ui';

interface Piece { art: string; name: string; why: string; must: boolean }

/** The whole outfit for one hour, from the readings alone. */
export function outfit(w: WeatherData, hour: number): { top: Garment; pieces: Piece[]; take: Piece[] } {
  const c = w.current, feels = c.apparentTemperature, next = w.hourly.slice(hour, hour + 8), rain = c.precipitation >= 0.2 || next.slice(0, 2).some(wet), later = !rain && next.some(wet);
  const top = garment(feels, rain ? 1 : 0), pieces: Piece[] = [], take: Piece[] = [];
  if (top === 'raincoat') pieces.push(feels < 14 ? { art: 'jumper', name: 'A jumper underneath', why: 'The coat keeps you dry, not warm.', must: feels < 9 } : { art: 'tee', name: 'A T-shirt underneath', why: 'It is too warm for more.', must: false });
  if (top === 'coat') pieces.push({ art: 'jumper', name: 'A thick jumper', why: 'You will want two layers.', must: feels < 3 });
  if (top === 'jumper') pieces.push({ art: 'tee', name: 'A T-shirt underneath', why: 'So you can take the jumper off inside.', must: false });
  pieces.push(feels >= 22 ? { art: 'shorts', name: 'Shorts', why: 'Your legs stay cool.', must: false } : { art: 'trousers', name: 'Long trousers', why: rain ? 'Pick a pair that dries fast.' : 'Any pair you like.', must: feels < 12 });
  pieces.push(rain ? { art: 'boots', name: 'Boots', why: 'The ground is wet.', must: true } : { art: 'shoes', name: 'Trainers', why: 'The ground is dry.', must: false });
  if (rain || later) take.push({ art: 'umbrella', name: 'Umbrella', why: c.windGusts > 45 ? 'The gusts may turn it inside out, so rely on the coat.' : rain ? 'It is raining or about to.' : `Rain comes around ${at(next.find(wet)!.time)}.`, must: rain && c.windGusts <= 45 });
  if (feels < 5) take.push({ art: 'scarf', name: 'Scarf', why: 'It is cold on your neck.', must: feels < 0 }, { art: 'hat', name: 'Hat', why: 'And gloves too.', must: feels < 0 });
  if (c.uvIndex >= 3) take.push({ art: 'sunglasses', name: 'Sunglasses', why: 'The sun is strong.', must: false }, { art: 'suncream', name: 'Sun cream', why: `The UV index is ${Math.round(c.uvIndex)}.`, must: true });
  return { top, pieces, take };
}

export function Wear({ now, weather, hour, setHour, unit }: PageProps) {
  const W = useWidth(), wide = W >= 800, { top, pieces, take } = outfit(now, hour), c = now.current;
  const change = weather.hourly.slice(hour, hour + 12).map((h, i) => ({ h, i, g: garment(h.apparentTemperature, h.precipitation, h.precipitationProbability) })).find((x) => x.i > 0 && x.g !== top);
  const w = wide ? Math.min(720, W * 0.5) : Math.min(430, W * 1.05);
  return (
    <>
      <section className="wear edge">
        <Poster max={150} wide={300} room={wide ? 0.6 : 1}>{garmentName[top]}</Poster>
        <p className="big">It feels like <b>{temp(c.apparentTemperature, unit)}</b>{hour > 0 ? ` at ${at(c.time)}` : ' outside'}. {change ? <>From {at(change.h.time)} you would want a <b>{garmentName[change.g].toLowerCase()}</b>.</> : <>That holds for the next 12 hours.</>}</p>
        <div className="giant" style={{ width: w, height: w / ratio(top) }}><span className="rail" /><Hung what={top} w={w} lean={lean(c.windGusts, c.windDirection) * 0.45} /></div>
      </section>
      <section className="edge pieces">
        <h2>Under it and below it.</h2>
        <ul>{pieces.map((p, i) => <li key={p.name} className={p.must ? 'must' : ''}><Art name={p.art} h={p.must ? 150 : 104} tilt={i % 2 ? 4 : -4} /><p><b>{p.name}</b>{p.must && ' is a must'}. {p.why}</p></li>)}</ul>
        <h2>{take.length ? 'Take with you.' : 'Nothing extra to carry.'}</h2>
        {take.length > 0 && <ul>{take.map((p, i) => <li key={p.name} className={p.must ? 'must' : ''}><Art name={p.art} h={p.art === 'sunglasses' ? 44 : p.must ? 130 : 88} tilt={i % 2 ? 5 : -6} /><p><b>{p.name}</b>{p.must && ' is a must'}. {p.why}</p></li>)}</ul>}
        {hour > 0 && <button type="button" className="btn" onClick={() => setHour(0)}>Dress for now</button>}
      </section>
    </>
  );
}
