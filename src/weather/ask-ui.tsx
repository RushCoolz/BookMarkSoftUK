import React, { useEffect, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { fetchFullWeather, searchLocations } from '../services/weatherService';
import { LocationData, WeatherData } from '../types/weather';
import { answer, Answer, placeIn } from './ask';
import { Units } from './plan';
import { Sheet } from './ui';

const TRY = ['Can I run at 6 tomorrow?', 'Do I need an umbrella tonight?', 'When can I dry the washing?', 'What do I wear on Saturday?', 'Is it windy this afternoon?', 'Can I see the stars tonight?'];
type Reply = Answer & { town?: LocationData };

/** Looks like a field, because that is what it opens. */
export const AskBar = ({ open }: { open: () => void }) => <button type="button" className="ask" onClick={open}><Search /><span>Ask, like “can I run at 6?”</span></button>;

export function Ask({ weather, close, show, choose, ...u }: Units & { weather: WeatherData; close: () => void; show: (hour: number) => void; choose: (l: LocationData) => void }) {
  const [q, setQ] = useState(''), [reply, setReply] = useState<Reply | null>(null), [wait, setWait] = useState(false), typed = q.trim(), town = placeIn(typed);
  useEffect(() => {
    let live = true; setWait(false);
    if (typed.length < 3) { setReply(null); return; }
    if (!town || weather.location.name.toLowerCase().startsWith(town.toLowerCase())) { setReply(answer(typed, weather, u)); return; }
    setWait(true); setReply(null);
    const t = setTimeout(async () => {
      const l = (await searchLocations(town).catch(() => []))[0];
      const w = l && await fetchFullWeather(l).catch(() => null);
      if (!live) return;
      setWait(false);
      const a = w && answer(typed, w, u);
      setReply(a ? { ...a, hour: undefined, town: l, why: `${[l.name, l.region].filter(Boolean).join(', ')}. ${a.why}` } : { say: l ? `The weather for ${l.name} did not load.` : `I do not know a place called ${town}.`, why: l ? 'Check your connection, then try again.' : 'Check the spelling, or try a bigger town nearby.', page: '' });
    }, 450);
    return () => { live = false; clearTimeout(t); };
  }, [typed, weather, u.unit, u.wind]);
  return (
    <Sheet title="Ask about the weather" close={close}>
      <form className="place" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement)?.blur(); }}><label className="search"><Search /><input aria-label="Your question" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Can I run at 6 tomorrow?" autoComplete="off" enterKeyHint="done" autoFocus /></label></form>
      <div aria-live="polite" className="reply">
        {reply ? <div key={reply.say}><p className="say">{reply.say}</p><p className="why">{reply.why}</p><div className="acts">
          {reply.town ? <button type="button" className="btn" onClick={() => choose(reply.town!)}>Open {reply.town.name}</button> : reply.hour ? <button type="button" className="btn" onClick={() => show(reply.hour!)}>Show that hour</button> : null}
          {reply.page && !reply.town && <a className="btn quiet" href={`#${reply.page}`} onClick={close}>See more<ArrowRight /></a>}</div></div>
          : wait ? <p className="note">Looking at {town}.</p> : typed.length > 5 ? <p className="note">I did not get that. Ask about rain, wind, clothes, sun, or something you want to do, and when.</p> : null}
      </div>
      {!reply && <ul className="try">{TRY.map((t) => <li key={t}><button type="button" onClick={() => setQ(t)}>{t}</button></li>)}</ul>}
    </Sheet>
  );
}
