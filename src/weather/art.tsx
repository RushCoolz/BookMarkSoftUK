/** Every picture in the app. Flat, solid shapes in five colours. Details are cut out in the ground colour. */
import React from 'react';
import { Garment } from './plain';

const Y = '#ffd400', O = '#ff8a1f', P = '#ff9ccb', S = '#bfeaff', G = '#2fe07a', W = '#fff', K = 'var(--dark)', C = 'var(--ground)';

const art: Record<string, [string, React.ReactNode]> = {
  raincoat: ['0 0 100 124', <><path d="M33 12 50 0l17 12 6 16-23 10-23-10z" fill={O} /><path d="M32 12 50 24 68 12l24 16 8 50-15 4-7-32 5 72H17l5-72-7 32-15-4 8-50z" fill={Y} /><path d="M48 24h4v98h-4z" fill={K} /><path d="M26 82h16v5H26zM58 82h16v5H58z" fill={K} /><circle cx="59" cy="42" r="3.500" fill={K} /><circle cx="59" cy="60" r="3.500" fill={K} /></>],
  coat: ['0 0 100 124', <><path d="M32 6h36l24 18 8 58-15 4-8-38 5 76H18l5-76-8 38-15-4 8-58z" fill={O} /><path d="M32 6 50 50 68 6h-9l-9 16-9-16z" fill={K} /><path d="M20 66h60v9H20z" fill={K} /><path d="M44 64h12v13H44z" fill={Y} /><path d="M48.500 77h3v47h-3z" fill={K} /></>],
  jumper: ['0 0 100 100', <><path d="M34 6h32l24 14 10 60-16 4-9-34 3 44H22l3-44-9 34L0 80l10-60z" fill={P} /><path d="M36 6h28l-6 9H42z" fill={K} /><path d="M24.500 44h51l.9 12H23.600z" fill={W} /><path d="M23 64h54l.7 9H22.300z" fill={K} /></>],
  shirt: ['0 0 100 104', <><path d="M34 5h32l24 14 10 60-15 4-9-36 4 53H20l4-53-9 36-15-4 10-60z" fill={S} /><path d="M34 5h32L50 26z" fill={W} /><path d="M48.500 26h3v74h-3z" fill={K} /><path d="M60 38h13v15H60z" fill={K} /></>],
  tee: ['0 0 100 96', <><path d="M34 6h32l34 22-12 22-13-7 2 49H23l2-49-13 7L0 28z" fill={W} /><path d="M36 6h28L50 20z" fill={O} /><path d="M25 52h50v12H24.500z" fill={G} /></>],
  trousers: ['0 0 70 120', <><path d="M8 0h54l8 120H44l-9-78-9 78H0z" fill={S} /><path d="M7.500 0h55l.8 11H6.800z" fill={K} /><path d="M31 1h8v9h-8z" fill={Y} /></>],
  shorts: ['0 0 80 62', <><path d="M8 0h64l8 60H46l-6-30-6 30H0z" fill={G} /><path d="M8 0h64l1 10H7z" fill={W} /></>],
  boots: ['0 0 96 92', <><path d="M6 0h26v50l16 16v18H6z" fill={G} /><path d="M48 0h26v50l16 16v18H48z" fill={G} /><path d="M6 14h26v9H6zM48 14h26v9H48zM4 82h45v10H4zM47 82h45v10H47z" fill={K} /></>],
  shoes: ['0 0 104 54', <><path d="M4 8h20l12 10L48 6l26 24 26 6v10H4z" fill={O} /><path d="M2 44h100v10H2z" fill={W} /><path d="m50 14 8-7 4 4-8 7zM59 23l8-7 4 4-8 7z" fill={K} /></>],
  umbrella: ['0 0 100 116', <><path d="M47 40h6v58c0 24-32 24-32 2h6c0 13 20 13 20-2z" fill={O} /><path d="M50 0 100 50H0z" fill={P} /><path d="M50 0 68 50H32z" fill={W} /></>],
  scarf: ['0 0 70 100', <><path d="M6 0h58v24H6z" fill={P} /><path d="M10 20h24v76H10z" fill={P} /><path d="M10 40h24v10H10zM10 62h24v10H10zM40 0h10v24H40z" fill={W} /><path d="M10 96h5v4h-5zM19 96h5v4h-5zM28 96h5v4h-5z" fill={P} /></>],
  sunglasses: ['0 0 110 44', <><path d="M0 0h110v10H0z" fill={K} /><path d="M6 8h42v18L38 38H16L6 28zM62 8h42v20L94 38H72L62 26z" fill={K} /><path d="M14 14h12L14 26zM70 14h12L70 26z" fill={Y} /></>],
  hat: ['0 0 90 64', <><path d="M18 46 26 12h38l8 34z" fill={G} /><path d="M12 44h66v18H12z" fill={W} /><circle cx="45" cy="9" r="9" fill={W} /></>],
  suncream: ['0 0 48 92', <><path d="M6 22h36v70H6z" fill={O} /><path d="M12 0h24v20H12z" fill={W} /><circle cx="24" cy="56" r="12" fill={Y} /></>],
  // Outside
  shoe: ['0 0 200 120', <><path d="M6 12h44l22 22 26-26 54 52 44 12v24H6z" fill={O} /><path d="M2 92h196v24H2z" fill={W} /><path d="m102 24 16-14 8 9-16 14zM120 42l16-14 8 9-16 14z" fill={K} /><path d="M6 56h74v12H6z" fill={Y} /></>],
  golf: ['0 0 160 200', <><path d="M70 0h10v170H70z" fill={W} /><path d="M80 4 154 36 80 68z" fill={P} /><path d="M0 170h160v30H0z" fill={G} /><circle cx="122" cy="154" r="17" fill={W} /></>],
  picnic: ['0 0 180 150', <><path d="M22 70 60 0h60l38 70h-16L112 14H68L38 70z" fill={O} /><path d="M6 62h168l-16 86H22z" fill={Y} /><path d="M6 62h168l-3 18H9z" fill={W} /><path d="M26 62h16v18H26zM60 62h16v18H60zM94 62h16v18H94zM128 62h16v18h-16z" fill={P} /></>],
  boat: ['0 0 180 190', <><path d="M86 0h8v140h-8z" fill={K} /><path d="M80 8v118H10z" fill={W} /><path d="M100 24v102h62z" fill={P} /><path d="M2 138h176l-30 44H32z" fill={O} /><path d="M9 148h162l-7 10H16z" fill={K} /></>],
  telescope: ['0 0 180 180', <><path d="M84 88h12l44 92h-14L90 104l-36 76H40z" fill={W} /><path d="m8 86 118-64 20 38L28 122z" fill={Y} /><path d="m122 14 14-8 32 58-14 8z" fill={O} /><path d="m2 92 14-8 16 30-14 8z" fill={K} /></>],
  drone: ['0 0 200 110', <><path d="M66 40h68l16 34H50z" fill={W} /><path d="M30 28h140v12H30z" fill={K} /><path d="M0 12h76v10H0zM124 12h76v10h-76z" fill={G} /><path d="M32 20h12v22H32zM156 20h12v22h-12z" fill={O} /><circle cx="100" cy="82" r="16" fill={K} /><circle cx="100" cy="82" r="7" fill={S} /></>],
  // Air
  tree: ['0 0 90 120', <><path d="M39 70h12v50H39z" fill={O} /><path d="M45 0 88 82H2z" fill={G} /></>],
  grass: ['0 0 90 100', <path d="M4 100 20 20l8 80zM26 100 44 0l10 100zM52 100 76 28l10 72z" fill={G} />],
  weed: ['0 0 80 120', <><path d="M37 50h6v70h-6z" fill={G} /><path d="M40 88 8 74l10 24zM40 104l32-14-10 24z" fill={G} /><circle cx="40" cy="28" r="28" fill={P} /><circle cx="40" cy="28" r="11" fill={Y} /></>],
  // Travel
  car: ['0 0 100 180', <><path d="M0 34h12v30H0zM88 34h12v30H88zM0 122h12v30H0zM88 122h12v30H88z" fill={K} /><path d="M22 0h56l12 20v142l-10 18H20L10 162V20z" fill={Y} /><path d="M20 112h60l-6 26H26zM24 34h52l-4-14H28z" fill={K} /><path d="M24 44h52v58H24z" fill={O} /><path d="M18 170h14v10H18zM68 170h14v10H68z" fill={W} /></>],
  sheep: ['0 0 130 100', <><path d="M34 70h10v30H34zM54 70h10v30H54zM80 70h10v30H80zM98 70h10v30H98z" fill={P} /><path d="M30 20 46 8h52l18 14 6 26-12 22-20 8H46L28 68 22 46z" fill={W} /><path d="M6 22h30l6 14-10 26H14L4 40z" fill={P} /><circle cx="16" cy="38" r="3" fill={K} /></>],
  train: ['0 0 90 100', <><path d="M16 0h58l12 16v70H4V16z" fill={P} /><path d="M14 18h62v28H14z" fill={K} /><circle cx="20" cy="66" r="8" fill={Y} /><circle cx="70" cy="66" r="8" fill={Y} /><path d="M10 86h12L14 100H2zM68 86h12l8 14H76z" fill={W} /></>],
  bridge: ['0 0 130 90', <><path d="M22 0h12v90H22zM96 0h12v90H96z" fill={O} /><path d="M0 60h130v12H0z" fill={W} /><path d="M28 2 65 52 102 2l8 0-45 60L20 2z" fill={O} /></>],
  plane: ['0 0 130 90', <><path d="M4 36h84l36 14-8 14H16z" fill={W} /><path d="M2 6h16l18 30H12zM54 50h28L52 90H36z" fill={O} /><path d="M92 42h12l8 6H92z" fill={K} /></>],
  // Home
  plant: ['0 0 100 130', <><path d="M46 34h8v52h-8z" fill={G} /><path d="M50 62 8 52 2 18l36 10zM50 50l38-14L98 2 62 14z" fill={G} /><path d="M18 82h64l-10 48H28z" fill={O} /><path d="M14 80h72v12H14z" fill={P} /></>],
  window: ['0 0 110 120', <><path d="M10 0h90v106H10z" fill={W} /><path d="M20 10h30v38H20zM60 10h30v38H60zM20 58h30v38H20zM60 58h30v38H60z" fill={S} /><path d="M0 106h110v14H0z" fill={O} /><path d="M20 10h16L20 30z" fill={W} /></>],
  dog: ['0 0 140 110', <><path d="M34 74h14v36H34zM96 74h14v36H96z" fill={O} /><path d="M26 38h86l22-26 6 8-18 34v32H26z" fill={O} /><path d="M8 6h34l14 14v34H20L0 40V26z" fill={O} /><path d="M34 6h22v34L40 30z" fill={K} /><circle cx="20" cy="22" r="4" fill={K} /><path d="M0 26h10v9H0z" fill={K} /><path d="M24 54h34v8H24z" fill={P} /></>],
  panel: ['0 0 130 90', <><path d="M20 0h90l20 70H0z" fill={S} /><path d="M60 0h10l4 70H56zM13 24h104l3 8H10z" fill={C} /><path d="M58 70h14v20H58z" fill={W} /></>],
  kettle: ['0 0 60 56', <><path d="M14 14h30l8 40H6z" fill={Y} /><path d="M20 4h18v8H20z" fill={K} /><path d="M46 22h14v24H50l-1-6h5V28h-7z" fill={K} /><path d="M12 24 0 16v10l10 10z" fill={Y} /></>],
  pin: ['0 0 20 26', <path d="M10 0 20 10 10 26 0 10z" fill={P} />],
  sun: ['0 0 100 100', <><circle cx="50" cy="50" r="30" fill={Y} /><path d="M46 0h8v14h-8zM46 86h8v14h-8zM0 46h14v8H0zM86 46h14v8H86zM12 18l6-6 10 10-6 6zM72 78l6-6 10 10-6 6zM12 82l10-10 6 6-10 10zM72 22l10-10 6 6-10 10z" fill={Y} /></>],
};

export function Art({ name, h, tilt = 0, className, style }: { name: string; h?: number; tilt?: number; className?: string; style?: React.CSSProperties }) {
  const [box, shape] = art[name];
  return <svg viewBox={box} className={className} style={{ height: h, rotate: tilt ? `${tilt}deg` : undefined, overflow: 'visible', flex: 'none', ...style }} aria-hidden="true">{shape}</svg>;
}
export const ratio = (name: string) => { const [, , w, h] = art[name][0].split(' ').map(Number); return w / h; };

/** A piece of washing on its two pegs. It hangs from the middle of its top edge, so the wind can swing it. */
export function Hung({ what, w, lean }: { what: Garment; w: number; lean: number }) {
  const [box, shape] = art[what];
  const h = w / ratio(what);
  return (
    <svg className="hung" viewBox={box} width={w} height={h} style={{ '--lean': `${lean}deg` } as React.CSSProperties} aria-hidden="true">
      {shape}
      <path d="M35 -5h5v20h-5zM60 -5h5v20h-5z" fill="#d99a55" />
    </svg>
  );
}

export const Drop = ({ snow, size = 12 }: { snow?: boolean; size?: number }) => (
  <svg viewBox="0 0 12 18" height={size * 1.5} width={size} aria-hidden="true">{snow ? <path d="M6 3 12 9 6 15 0 9z" fill={W} /> : <path d="M6 0 12 11a6 6 0 1 1-12 0z" fill={S} />}</svg>
);

/** The moon as it really is tonight: the lit part is a shape, not a shadow. */
export function MoonArt({ phase, className, flip }: { phase: number; className?: string; flip?: boolean }) {
  const r = 100, k = Math.cos(phase * 2 * Math.PI), growing = phase < 0.5;
  // The outer edge is a half circle on the lit side, the inner edge an ellipse as wide as the phase.
  const d = `M0 ${-r}A${r} ${r} 0 0 ${growing ? 1 : 0} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${growing === k > 0 ? 0 : 1} 0 ${-r}z`;
  return (
    <svg viewBox="-100 -100 200 200" className={className} style={{ rotate: '-18deg', scale: flip ? '-1 1' : undefined }} aria-hidden="true">
      <circle r={r} fill="var(--deep)" />
      <path d={d} fill="#f4eedb" />
      <clipPath id="lit"><path d={d} /></clipPath>
      <g clipPath="url(#lit)" fill="#d8cfb4"><circle cx="-34" cy="-38" r="22" /><circle cx="26" cy="-8" r="13" /><circle cx="-14" cy="34" r="29" /><circle cx="50" cy="42" r="15" /><circle cx="38" cy="-58" r="9" /><circle cx="-68" cy="8" r="10" /></g>
    </svg>
  );
}
