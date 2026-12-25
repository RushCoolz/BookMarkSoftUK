import React, { useState } from 'react';
import { Bike, Car, Flag, Flower2, Footprints, LucideIcon, PartyPopper, Plane, Plus, Sailboat, Sheet as SheetIcon, Sparkles, Telescope, TrainFront, WashingMachine, Trash2 } from 'lucide-react';
import { WeatherData } from '../../types/weather';
import { at, clock, minutesOf } from '../plain';
import { FIRST_PLAN, fits, grade, judge, Kind, KINDS, plan, Todo } from '../plan';
import { Card, Head, PageProps, Pick, Row, Sheet, useSaved } from '../ui';

export const KIND_ICON: Record<Kind, LucideIcon> = { commute: TrainFront, walk: Footprints, running: Footprints, cycle: Bike, washing: WashingMachine, garden: Flower2, car: Car, events: PartyPopper, golf: Flag, boating: Sailboat, stargazing: Telescope, drone: Plane };

export function Plan({ weather, unit, wind }: PageProps) {
  const [todos, save] = useSaved<Todo[]>('bookmarksoft_plan', FIRST_PLAN), [edit, setEdit] = useState<Todo | 'new' | null>(null), [kind, setKind] = useState<Kind>('walk');
  const u = { unit, wind }, list = plan(weather, todos, u), lost = todos.filter((t) => !list.some((p) => p.todo.id === t.id));
  const hours = weather.hourly.slice(0, 24).map((h, i) => ({ h, i, ...judge(kind, weather, i, u) }));
  const top = hours.filter((x) => fits(weather, kind, x.h.time)).sort((a, b) => b.score - a.score || a.i - b.i)[0];
  return (
    <>
      <Head title="Your day">Say what you do, and see the best hour for it.</Head>
      <div className="cols">
        <div>
          <Card title="Your day">
            {list.map((x) => { const g = grade(x.score); return <Row key={x.todo.id} icon={KIND_ICON[x.todo.kind]} title={x.todo.name} sub={x.why} end={x.when} endSub={x.todo.time ? g.word : `${g.word}, best time`} tone={g.tone} onClick={() => setEdit(x.todo)} />; })}
            {lost.map((t) => <Row key={t.id} icon={KIND_ICON[t.kind]} title={t.name} sub="No fitting hour in this forecast" onClick={() => setEdit(t)} />)}
            <div className="pair"><button type="button" className="btn" onClick={() => setEdit('new')}><Plus />Add something</button></div>
          </Card>
          <Calendar weather={weather} list={list} />
        </div>
        <Card title="Best hour for anything">
          <div style={{ padding: 6 }}><Pick label="What for" value={kind} options={(Object.keys(KINDS) as Kind[]).map((k) => [k, KINDS[k].name])} onPick={setKind} /></div>
          {top && <p className="say2">{grade(top.score).tone === 'bad' ? <>No good hour in the next day. The least bad is {top.i ? at(top.h.time) : 'now'}.</> : <>{top.i ? at(top.h.time) : 'Now'} is best. {top.why}.</>}</p>}
          <ol>{hours.filter((x) => fits(weather, kind, x.h.time)).map((x) => { const g = grade(x.score); return <li key={x.i} className="day" style={{ gridTemplateColumns: '58px minmax(40px,1fr) minmax(0,1.4fr) 40px' }}><span>{x.i ? at(x.h.time) : 'Now'}</span><i style={{ '--a': '0%', '--b': `${x.score}%`, '--from': `var(--${g.tone}-fill)`, '--to': `var(--${g.tone}-fill)` } as React.CSSProperties} /><small>{x.why}</small><small className={g.tone} style={{ textAlign: 'end' }}>{g.word}</small></li>; })}</ol>
        </Card>
      </div>
      {edit && <Edit todo={edit === 'new' ? null : edit} close={() => setEdit(null)} save={(t) => { save(todos.some((x) => x.id === t.id) ? todos.map((x) => (x.id === t.id ? t : x)) : [...todos, t]); setEdit(null); }} remove={(id) => { save(todos.filter((x) => x.id !== id)); setEdit(null); }} />}
    </>
  );
}

function Edit({ todo, close, save, remove }: { todo: Todo | null; close: () => void; save: (t: Todo) => void; remove: (id: string) => void }) {
  const [kind, setKind] = useState<Kind>(todo?.kind ?? 'walk'), [name, setName] = useState(todo && todo.name !== KINDS[todo.kind].name ? todo.name : ''), [fixed, setFixed] = useState(!!todo?.time), [time, setTime] = useState(todo?.time ?? '08:00'), [week, setWeek] = useState(!!todo?.weekdays);
  return (
    <Sheet title={todo ? 'Change' : 'Add to your day'} close={close}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); save({ id: todo?.id ?? `p${Date.now()}`, kind, name: name.trim() || KINDS[kind].name, time: fixed ? time : null, weekdays: fixed && week }); }}>
        <label className="field">What is it?<select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{(Object.keys(KINDS) as Kind[]).map((k) => <option key={k} value={k}>{KINDS[k].name}</option>)}</select></label>
        <label className="field">Your own name for it, if you like<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={kind === 'walk' ? 'Walk the dog' : KINDS[kind].name} /></label>
        <div><Pick label="When" value={fixed ? 'at' : 'best'} options={[['best', 'Find the best hour'], ['at', 'At a set time']]} onPick={(v) => setFixed(v === 'at')} /></div>
        {fixed && <><label className="field">Time<input type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></label><label className="switch">Only on weekdays<input type="checkbox" role="switch" checked={week} onChange={(e) => setWeek(e.target.checked)} /></label></>}
        <button className="btn">Save</button>{todo && <button type="button" className="btn quiet" onClick={() => remove(todo.id)}><Trash2 />Remove</button>}
      </form>
    </Sheet>
  );
}

function download(name: string, type: string, text: string) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Calendar({ weather, list }: { weather: WeatherData; list: ReturnType<typeof plan> }) {
  const place = weather.location.name, stamp = (date: string, m: number) => new Date(Date.parse(`${date}T00:00:00Z`) + m * 6e4).toISOString().slice(0, 19).replace(/[-:]/g, ''), esc = (s: string) => s.replace(/([,;\\])/g, '\\$1');
  const day = weather.daily.find((d) => d.sunset > weather.current.time) ?? weather.daily[0], gold = minutesOf(day.sunset) - 50;
  const ics = (file: string, items: { title: string; date: string; from: number; note?: string }[]) => download(`${file}.ics`, 'text/calendar;charset=utf-8', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BookMarkSoft Weather//EN', ...items.flatMap((x, n) => ['BEGIN:VEVENT', `UID:${Date.now()}-${n}@bookmarksoft`, `DTSTAMP:${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`, `DTSTART;TZID=${weather.timezone}:${stamp(x.date, x.from)}`, `DTEND;TZID=${weather.timezone}:${stamp(x.date, x.from + 60)}`, `SUMMARY:${esc(x.title)}`, `DESCRIPTION:${esc(x.note ?? '')}`, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'));
  return <Card title="Take it with you"><Row icon={Sparkles} title={`Golden light, ${clock(gold)}, to your calendar`} sub="The best hour for photos" onClick={() => ics('golden-light', [{ title: `Golden light in ${place}`, date: day.date, from: gold }])} />
    {list.length > 0 && <Row icon={Flag} title="Your whole day, to your calendar" sub={`${list.length} ${list.length === 1 ? 'thing' : 'things'}, each with its weather`} onClick={() => ics('my-day', list.map((x) => { const h = weather.hourly[x.i]; return { title: x.todo.name, date: h.time.slice(0, 10), from: x.todo.time ? minutesOf(`${h.time.slice(0, 11)}${x.todo.time}`) : minutesOf(h.time), note: x.why }; }))} />}
    <Row icon={SheetIcon} title="The forecast as a table" sub="Every hour, to open in a spreadsheet" onClick={() => download('forecast.csv', 'text/csv;charset=utf-8', [['Time', 'Temperature C', 'Feels like C', 'Rain mm', 'Chance of rain %', 'Wind km/h', 'Gusts km/h', 'Cloud %', 'Humidity %', 'UV index', 'Pressure hPa'], ...weather.hourly.map((h) => [h.time.replace('T', ' '), h.temperature, h.apparentTemperature, h.precipitation, h.precipitationProbability, h.windSpeed, h.windGusts, h.cloudCover, h.relativeHumidity, h.uvIndex, h.pressureMsl ?? ''])].map((r) => r.join()).join('\r\n'))} /></Card>;
}
