import React, { useMemo, useState } from 'react';
import { Art } from '../art';
import { PageProps, Pick, Poster, useWidth } from '../ui';

const level = (v: number) => (v > 50 ? 3 : v > 25 ? 2 : v > 10 ? 1 : 0);
const said = ['low', 'moderate', 'high', 'very high'];
const grade = (v: number): [string, string] => v <= 20 ? ['Clean', 'Breathe in. There is nothing to worry about.'] : v <= 40 ? ['Fine', 'Good enough for anything outside.'] : v <= 60 ? ['So-so', 'You may notice it if your lungs are sensitive.'] : v <= 80 ? ['Poor', 'Take it easy outside if you have asthma.'] : ['Bad', 'Keep hard exercise indoors today.'];

/** The page is the air. Each speck is one point of the air quality index, so dirty air fills the page. */
function Specks({ n, W, H }: { n: number; W: number; H: number }) {
  const all = useMemo(() => {
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), wide = W >= 800;
    return Array.from({ length: 150 }, (_, i) => {
      const big = i % 9 === 0, x = wide ? W * (0.46 + r() * 0.58) : r() * (W + 30) - 15, y = wide ? r() * H : H * (0.02 + r() * 0.96);
      return { x, y, r: (big ? 22 + r() * 20 : 4 + r() * 10) * (wide ? 1.7 : 1), t: r() * 60, c: ['#ffd400', '#ff9ccb', '#ff8a1f', '#fff'][i % 4], sides: 5 + (i % 3) };
    });
  }, [W, H]);
  return <svg className="specks" width={W} height={H} aria-hidden="true">{all.slice(0, Math.min(150, Math.round(n))).map((p, i) => <polygon key={i} fill={p.c} points={Array.from({ length: p.sides }, (_, k) => { const a = p.t + (k / p.sides) * 2 * Math.PI, q = p.r * (k % 2 ? 0.8 : 1); return `${(p.x + Math.cos(a) * q).toFixed(1)},${(p.y + Math.sin(a) * q).toFixed(1)}`; }).join(' ')} />)}</svg>;
}

export function Air({ now }: PageProps) {
  const a = now.airQuality, uv = now.current.uvIndex, W = useWidth(), wide = W >= 800;
  const [skin, setSkin] = useState(2);
  if (!a) return <section className="edge hero"><Poster max={120} wide={260}>No answer</Poster><p className="big say">The air quality service did not reply for {now.location.name}. Try again in a few minutes.</p></section>;
  const [word, line] = grade(a.europeanAqi);
  const pollen = [
    { name: 'Tree', art: 'tree', v: a.birchPollen == null && a.alderPollen == null ? null : (a.birchPollen ?? 0) + (a.alderPollen ?? 0) },
    { name: 'Grass', art: 'grass', v: a.grassPollen ?? null },
    { name: 'Weed', art: 'weed', v: a.ragweedPollen == null && a.mugwortPollen == null ? null : (a.ragweedPollen ?? 0) + (a.mugwortPollen ?? 0) },
  ];
  const burn = Math.max(10, Math.min(180, Math.round((200 * [0, 0.8, 1, 1.6, 2.5][skin]) / (Math.max(0.1, uv) * 3))));
  return (
    <>
      <section className="air edge">
        <Poster max={170} wide={330} room={wide ? 0.55 : 1}>{word}</Poster>
        <p className="big say">{line}</p>
        <div className="sky"><Specks n={a.europeanAqi} W={W} H={wide ? 640 : 330} /></div>
      </section>
      <section className="edge"><p className="count">Count them: <b>{Math.round(a.europeanAqi)}</b> specks for an air quality index of {Math.round(a.europeanAqi)}. Under 20 is clean, over 80 is bad.</p></section>
      <section className="edge pollen"><h2>Pollen. The taller the plant, the more of it in the air.</h2>
        {pollen.every((p) => p.v === null) ? <p>Pollen is only measured in Europe, and only in season, so there is no figure for {now.location.name}.</p> :
          <ul>{pollen.map((p) => <li key={p.name}><Art name={p.art} h={(wide ? [70, 150, 240, 340] : [54, 100, 160, 220])[p.v === null ? 0 : level(p.v)]} /><p><b>{p.name}</b> {p.v === null ? 'has no figure' : `is ${said[level(p.v)]}`}</p></li>)}</ul>}</section>
      <section className="edge facts">
        <p>Fine dust, the kind that reaches your lungs, is at <b>{Math.round(a.pm25)} µg/m³</b>. The world health limit for a day is 15.</p>
        <p>Coarse dust is at <b>{Math.round(a.pm10)}</b>, with a limit of 45.</p>
        <p>Exhaust gas (nitrogen dioxide) is at <b>{Math.round(a.nitrogenDioxide)}</b>, with a limit of 25.</p>
        <p>Ozone is at <b>{Math.round(a.ozone)}</b>, with a limit of 100.</p>
      </section>
      <section className="edge burn"><h2>The sun on your skin.</h2>
        <p className="big">{uv < 1 ? <>The UV index is <b>{Math.round(uv)}</b>. You will not burn now.</> : <>At a UV index of <b>{Math.round(uv)}</b>, bare skin can start to burn after roughly <b>{burn >= 180 ? 'three hours' : `${burn} minutes`}</b>.</>}</p>
        <Pick label="Your skin" value={skin} options={[[1, 'Very fair'], [2, 'Fair'], [3, 'Olive'], [4, 'Dark']]} onPick={setSkin} />
        <p>A rough guide only. Cover up sooner if you burn easily.</p></section>
    </>
  );
}
