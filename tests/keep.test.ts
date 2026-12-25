import { expect, test } from 'bun:test';
import { moveOn } from '../src/weather/keep';
import { vote, verdict, dayVote, Sure } from '../src/weather/sure';
import { nextRain } from '../src/weather/plain';
import { weather } from './make';
const w = weather((i) => ({ temperature: i })), start = Date.parse('2026-12-25T14:20Z');

test('kept weather moves on with the clock', () => {
  expect(moveOn(w, start)).toBe(w);
  const later = moveOn(w, start + 5 * 36e5)!;
  expect(later.current.time).toBe('2026-12-25T19:20'); expect(later.current.temperature).toBe(5); expect(later.hourly[0].time).toBe('2026-12-25T19:00'); expect(later.current.isDay).toBe(0);
  const next = moveOn(w, start + 20 * 36e5)!;
  expect(next.daily[0].date).toBe('2026-12-26'); expect(next.airQuality).toBeUndefined();
  expect(moveOn(later, start + 7 * 36e5)!.current.temperature).toBe(7);
});
test('weather that is too old is not shown', () => { expect(moveOn(w, start + 9 * 864e5)).toBeNull(); });

const sure = (rain: (v: number, i: number) => number, temp = (v: number) => 9 + v * 0.2): Sure => ({ times: w.hourly.map((h) => h.time), voices: ['A', 'B', 'C', 'D', 'E'].map((name, v) => ({ name, temp: w.hourly.map(() => temp(v)), rain: w.hourly.map((_, i) => rain(v, i)) })) });
test('services that agree make it sure', () => {
  expect(verdict(sure(() => 0), w)!.word).toBe('Sure');
  expect(verdict(sure((v, i) => (v < 3 && i < 20 ? 1 : 0)), w)!.word).toBe('Still open');
  expect(verdict(sure(() => 0, (v) => 5 + v * 3), w)!.word).toBe('Still open');
});
test('rain one hour apart is the same rain', () => { const s = sure((v, i) => (i === 5 + (v % 2) ? 1 : 0)); expect(vote(s, w.hourly[5].time)!.wet).toBe(5); });
test('a missing service is left out, not counted as dry', () => { const s = sure(() => 1); s.voices[4].rain = s.voices[4].rain.map(() => null); expect(vote(s, w.hourly[3].time)).toMatchObject({ of: 4, wet: 4 }); expect(dayVote(s, '2026-12-27')).toMatchObject({ of: 4, wet: 4, trust: 'Sure' }); });
test('dry weather says so', () => { expect(nextRain(w.hourly).line).toBe('No rain in the next 24 hours.'); });
