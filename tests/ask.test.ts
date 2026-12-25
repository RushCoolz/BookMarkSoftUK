import { expect, test } from 'bun:test';
import { answer, placeIn, when } from '../src/weather/ask';
import { weather } from './make';
const u = { unit: 'celsius', wind: 'mph' } as const, dry = weather();
/** Rain on Friday from 7 pm to 10 pm, and all Sunday. */
const rainy = weather((i, t) => ((i >= 5 && i <= 7) || t.startsWith('2026-12-27') ? { precipitation: 2, precipitationProbability: 85, weatherCode: 61 } : {}));
const say = (q: string, w = dry) => answer(q, w, u)?.say.replace(/\u00a0/g, ' ');
const hour = (q: string, w = dry) => { const t = when(q, w); return t && w.hourly[t.list[0]].time; };

test('understands when', () => {
  expect(hour('can I run at 6 tomorrow')).toBe('2026-12-26T18:00');
  expect(hour('can I run at 6am tomorrow')).toBe('2026-12-26T06:00');
  expect(hour('can I run at 6 tomorrow morning')).toBe('2026-12-26T06:00');
  expect(hour('walk at 5')).toBe('2026-12-25T17:00');
  expect(hour('walk at 9')).toBe('2026-12-25T21:00');
  expect(hour('walk at 10:30 on Sunday')).toBe('2026-12-27T10:00');
  expect(hour('bbq on monday at noon')).toBe('2026-12-28T12:00');
  expect(hour('rain in 3 hours')).toBe('2026-12-25T17:00');
  expect(hour('rain at the weekend')).toBe('2026-12-26T00:00');
  expect(hour('rain this morning')).toBe('2026-12-26T06:00');
  expect(hour('rain tonight')).toBe('2026-12-25T19:00');
  expect(when('rain tonight', dry)!.list.length).toBe(11);
  expect(hour('run at 13:00')).toBe('2026-12-26T13:00');
  expect(when('run on friday at 25', dry)).toBeNull();
});
test('finds a town, and does not mistake a time for one', () => {
  expect(placeIn('will it rain in Leeds tomorrow')).toBe('Leeds');
  expect(placeIn('Weather in New York?')).toBe('New York');
  expect(placeIn('is it windy in st. ives on saturday')).toBe('st. ives');
  for (const q of ['will it rain in the morning', 'can I run in 3 hours', 'rain in two hours', 'what do I wear in summer', 'umbrella for work tomorrow', 'best time for a walk', 'when is good for running', 'is it dry for washing', 'coat for tomorrow', 'umbrella for tonight', 'rain in an hour', 'umbrella for saturday']) expect([q, placeIn(q)]).toEqual([q, null]);
});
test('answers rain', () => {
  expect(say('will it rain tonight')).toBe('No, it stays dry tonight.');
  expect(say('will it rain tonight', rainy)).toBe('Yes, rain from 7 pm.');
  expect(say('do I need an umbrella', rainy)).toBe('Yes, rain from 7 pm.');
  expect(say('is it dry on sunday', rainy)).toBe('No, rain on Sunday.');
  expect(say('is it dry tomorrow', rainy)).toBe('Yes, it stays dry tomorrow.');
  expect(say('umbrella at 8', rainy)).toBe('Yes, rain at 8 pm.');
});
test('answers things to do', () => {
  expect(say('can I run at 6 tomorrow')).toBe('Yes, tomorrow at 6 pm.');
  expect(say('can I run at 7pm', rainy)).not.toStartWith('Yes');
  expect(say('when can I dry the washing')).toStartWith('Yes, best');
  expect(say('walk the dog at 8pm')).toContain('8 pm');
  expect(answer('walk the dog at 8pm', dry, u)!.why).toContain('It is dark then');
});
test('answers the rest', () => {
  expect(say('what do I wear tomorrow')).toBe('A jumper tomorrow.');
  expect(say('is it windy this afternoon')).toBe('No, not much wind in the afternoon.');
  expect(say('will it snow')).toBe('No snow in the next 24 hours.');
  expect(say('do I need sun cream')).toBe('No sun cream needed in the next 24 hours.');
  expect(say('when is sunset')).toBe('Sunset is at 3:56 pm.');
  expect(say('is it windy tomorrow afternoon')).toBe('No, not much wind tomorrow afternoon.');
  expect(say('rain tomorrow night')).toBe('No, it stays dry tomorrow night.');
  expect(say('rain at midnight')).toBe('No, it stays dry tomorrow at midnight.');
  expect(say('how cold is it tomorrow at 9am')).toBe('9° and some cloud tomorrow at 9 am.');
  expect(say('weather on saturday')).toBe('9° and some cloud on Saturday.');
  expect(answer('tell me a joke', dry, u)).toBeNull();
});
test('never says undefined or NaN', () => {
  for (const q of ['rain', 'snow', 'wind', 'sun cream', 'wear', 'run', 'stars', 'washing', 'sunset', 'weather', 'cold', 'golf', 'sail', 'drone', 'garden', 'bbq', 'wash the car', 'commute']) for (const t of ['', ' now', ' tonight', ' tomorrow', ' at 7', ' at 3am', ' on sunday', ' at the weekend', ' in 5 hours', ' tomorrow evening', ' next friday']) for (const w of [dry, rainy]) { const a = answer(q + t, w, u); expect([q + t, /undefined|NaN|null|  /.test(`${a?.say} ${a?.why}`)]).toEqual([q + t, false]); }
});
