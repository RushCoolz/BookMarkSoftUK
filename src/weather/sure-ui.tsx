import React, { useMemo } from 'react';
import { WeatherData } from '../types/weather';
import { at, temp } from './plain';
import { Units } from './plan';
import { dayVote, Sure as Voices, verdict, vote } from './sure';
import { Card } from './ui';

const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];
/** Five weather services side by side. A blue cell is an hour in which that service sees rain. */
export function Sure({ sure, weather, hour, unit }: Pick<Units, 'unit'> & { sure: Voices | null | undefined; weather: WeatherData; hour: number }) {
  const v = useMemo(() => (sure ? verdict(sure, weather) : null), [sure, weather]);
  if (!sure || !v) return null;
  const hours = weather.hourly.slice(0, 25), idx = hours.map((h) => sure.times.findIndex((t) => t.slice(0, 13) === h.time.slice(0, 13))), one = vote(sure, hours[hour]?.time ?? ''), split = one && one.wet > 0 && one.wet < one.of;
  const wetAny = sure.voices.some((s) => idx.some((i) => i >= 0 && (s.rain[i] ?? 0) >= 0.1));
  return (
    <Card title="How sure is this?">
      <p className="say2">{v.word === 'Sure' ? 'Quite sure' : v.word} for the next 24 hours.</p>
      <p className="note pad" style={{ paddingTop: 0, paddingBottom: 12, color: 'var(--ink)' }}>{one ? `${hour ? `At ${at(hours[hour].time)}` : 'Right now'} ${split ? `${NUM[one.wet].toLowerCase()} of ${NUM[one.of].toLowerCase()} services ${one.wet === 1 ? "sees" : "see"} rain or snow` : one.wet ? `all ${NUM[one.of].toLowerCase()} services see rain or snow` : `all ${NUM[one.of].toLowerCase()} services say dry`}, ${Math.round(one.high - one.low) < 1 ? temp(one.low, unit) : `${temp(one.low, unit)} to ${temp(one.high, unit)}`}.` : ''}</p>
      <div className="voices" role="img" aria-label={sure.voices.map((s) => { const n = idx.filter((i) => i >= 0 && (s.rain[i] ?? 0) >= 0.1).length; return `The ${s.name} service: ${n ? `rain in ${n} of the next ${hours.length} hours` : 'dry'}`; }).join('. ')}>
        {sure.voices.map((s) => <div key={s.name}><span>{s.name}</span><p>{idx.map((i, n) => { const r = i < 0 ? null : s.rain[i]; return <i key={n} className={`${n === hour ? 'on ' : ''}${r == null ? 'none' : ''}`} style={{ '--r': r && r >= 0.1 ? Math.min(1, 0.4 + r / 4) : 0, '--n': n } as React.CSSProperties} />; })}</p></div>)}
      </div>
      <p className="note pad">{wetAny ? 'Blue is rain or snow. The more the rows look alike, the surer it is.' : 'None of them sees rain in the next 24 hours.'}</p>
    </Card>
  );
}
/** The same for one whole day, in a sentence. */
export function DaySure({ sure, date, unit }: { sure: Voices | null | undefined; date: string } & Pick<Units, 'unit'>) {
  const v = sure && dayVote(sure, date); if (!v) return null;
  return <p className="why">{v.trust === 'Sure' ? 'Quite sure' : v.trust}. {v.wet === 0 ? `All ${NUM[v.of].toLowerCase()} services say dry` : v.wet === v.of ? `All ${NUM[v.of].toLowerCase()} services see rain or snow` : `${NUM[v.wet]} of ${NUM[v.of].toLowerCase()} services ${v.wet === 1 ? "sees" : "see"} rain or snow`}, and the warmest hour is {Math.round(v.high - v.low) < 1 ? temp(v.high, unit) : `${temp(v.low, unit)} to ${temp(v.high, unit)}`}.</p>;
}
