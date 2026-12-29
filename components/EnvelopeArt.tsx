// Envelope artwork (SVG): matte envelope, patterned liner, wax seal. Colours and patterns come from the dashboard
// (lib/opening.ts). Shared by the opening scene and the dashboard's preview, one envelope per page (fixed SVG ids).
import Monogram from "./Monogram";
import { FillPattern } from "./EnvelopePatterns";
import type { EnvFill, OpeningPalette } from "@/lib/opening";

const SHADOW = "#06283c"; // deep sea: the envelope's fold and drop shadows
type P = { p: OpeningPalette };
type F = P & { fill: EnvFill };

// matte paper: fine tooth + soft mottling, multiplied over the flat colour
function PaperDefs({ id }: { id: string }) {
  return (
    <>
      <filter id={`grain-${id}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="4" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.14  0 0 0 0 0.2  0 0 0 0.11 0" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <filter id={`mottle-${id}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="3" seed="11" result="m" />
        <feColorMatrix in="m" type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.2  0 0 0 0 0.3  0 0 0 0.09 -0.02" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      {/* paper tooth lit from the top-left: tiny highlights and pits */}
      <filter id={`tooth-${id}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="t" />
        <feDiffuseLighting in="t" surfaceScale="0.9" lightingColor="#fff" result="l"><feDistantLight azimuth="225" elevation="58" /></feDiffuseLighting>
        <feColorMatrix in="l" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.16 0 0 0 -0.1" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
    </>
  );
}

const Paper = ({ d, id }: { d: string; id: string }) => (
  <>
    <path d={d} fill="#fff" filter={`url(#mottle-${id})`} />
    <path d={d} fill="#fff" filter={`url(#tooth-${id})`} />
    <path d={d} fill="#fff" filter={`url(#grain-${id})`} />
  </>
);

// the pattern printed on the outside, under the paper's texture
const Print = ({ d, id, fill }: { d: string; id: string; fill: EnvFill }) =>
  fill.src ? <path d={d} fill={`url(#${id})`} opacity={fill.strength / 100} /> : null;
const printColors = (p: OpeningPalette) => ({ bg: null, main: p.print, petal: p.print, ink: p.printInk });
const linerColors = (p: OpeningPalette) => ({ bg: p.stripe2, main: p.stripe1, petal: p.petal, ink: p.ink });

export function EnvelopeFront({ p, fill }: F) {
  // side flaps meet under the bottom flap; the bottom flap rises in a soft curved V to a rounded point
  const left = "M0 6 Q0 0 6 2 L292 214 Q300 222 292 230 L6 412 Q0 414 0 408 Z";
  const right = "M600 6 Q600 0 594 2 L308 214 Q300 222 308 230 L594 412 Q600 414 600 408 Z";
  const bottomEdge = "M0 398 C 96 336, 196 268, 270 214 Q300 190 330 214 C 404 268, 504 336, 600 398";
  const bottom = `${bottomEdge} L600 408 Q600 414 594 414 L6 414 Q0 414 0 408 Z`;
  return (
    <svg className="env-svg" viewBox="0 0 600 414" preserveAspectRatio="none" aria-hidden>
      <defs>
        <PaperDefs id="front" />
        <FillPattern id="print-front" fill={fill} c={printColors(p)} />
        <linearGradient id="sideL" x1="0" y1="0" x2="1" y2=".3">
          <stop offset="0" stopColor={p.env} /><stop offset=".7" stopColor={p.envShade} /><stop offset="1" stopColor={p.envDeep} />
        </linearGradient>
        <linearGradient id="sideR" x1="1" y1="0" x2="0" y2=".3">
          <stop offset="0" stopColor={p.env} /><stop offset=".7" stopColor={p.envShade} /><stop offset="1" stopColor={p.envDeep} />
        </linearGradient>
        <linearGradient id="bottomG" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={p.env} /><stop offset=".75" stopColor={p.envLight} /><stop offset="1" stopColor={p.envLighter} />
        </linearGradient>
        {/* the bottom flap sits on top of the side flaps: soft contact shadow just above its edge */}
        <filter id="foldShadow" x="-10%" y="-30%" width="120%" height="160%">
          <feDropShadow dx="0" dy="-1.5" stdDeviation="2.2" floodColor={SHADOW} floodOpacity="0.3" />
        </filter>
        <filter id="sideShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor={SHADOW} floodOpacity="0.22" />
        </filter>
      </defs>
      <path d={left} fill="url(#sideL)" filter="url(#sideShadow)" />
      <path d={right} fill="url(#sideR)" filter="url(#sideShadow)" />
      <Print d={left} id="print-front" fill={fill} />
      <Print d={right} id="print-front" fill={fill} />
      {/* keeps the side flaps a touch darker than the bottom one when a picture covers their shading */}
      {fill.src && <path d={`${left} ${right}`} fill={SHADOW} opacity=".09" />}
      <Paper d={left} id="front" />
      <Paper d={right} id="front" />
      <path d={bottom} fill="url(#bottomG)" filter="url(#foldShadow)" />
      <Print d={bottom} id="print-front" fill={fill} />
      <Paper d={bottom} id="front" />
      {/* crisp folded edge: bright lip, then a hairline shadow under it */}
      <path d={bottomEdge} fill="none" stroke={p.edge} strokeOpacity=".75" strokeWidth="1.1" transform="translate(0 1)" />
      <path d={bottomEdge} fill="none" stroke={SHADOW} strokeOpacity=".22" strokeWidth=".8" transform="translate(0 -.6)" />
      {/* slight crease where the side flaps fold at the outer edges */}
      <path d="M1.5 8 L1.5 406 M598.5 8 L598.5 406" stroke={p.edge} strokeOpacity=".35" strokeWidth="1" />
    </svg>
  );
}

export function FlapOuter({ p, fill }: F) {
  const edge = "M0 4 C 104 72, 214 158, 270 204 Q300 230 330 204 C 386 158, 496 72, 600 4";
  const shape = `M0 4 Q0 0 6 0 L594 0 Q600 0 600 4 C 496 72, 386 158, 330 204 Q300 230 270 204 C 214 158, 104 72, 0 4 Z`;
  return (
    <svg className="env-svg flap-svg" viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden>
      <defs>
        <PaperDefs id="flap" />
        <FillPattern id="print-flap" fill={fill} c={printColors(p)} />
        <linearGradient id="flapG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.envShade} /><stop offset=".45" stopColor={p.env} /><stop offset="1" stopColor={p.envLighter} />
        </linearGradient>
        <filter id="flapShadow" x="-5%" y="-5%" width="110%" height="140%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.4" floodColor={SHADOW} floodOpacity="0.3" />
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor={SHADOW} floodOpacity="0.14" />
        </filter>
      </defs>
      <path d={shape} fill="url(#flapG)" filter="url(#flapShadow)" />
      <Print d={shape} id="print-flap" fill={fill} />
      <Paper d={shape} id="flap" />
      <path d={edge} fill="none" stroke={p.edge} strokeOpacity=".7" strokeWidth="1.1" transform="translate(0 -.8)" />
      <path d="M0 1 L600 1" stroke={p.edge} strokeOpacity=".4" strokeWidth="1.2" />
    </svg>
  );
}

export function FlapInner({ p, fill }: F) {
  const d = "M0 240 L600 240 L600 236 C 496 168, 386 82, 330 36 Q300 10 270 36 C 214 82, 104 168, 0 236 Z";
  return (
    <svg className="env-svg flap-svg" viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden>
      <defs><FillPattern id="liner-flap" fill={fill} c={linerColors(p)} /></defs>
      <path d={d} fill={p.env} />
      {/* liner sits inside an olive border, like a lined envelope */}
      {fill.src && <path d={d} fill="url(#liner-flap)" transform="translate(300 240) scale(.9) translate(-300 -240)" />}
    </svg>
  );
}

export function EnvelopeLiner({ p, fill }: F) {
  return (
    <svg className="env-svg" viewBox="0 0 600 414" preserveAspectRatio="none" aria-hidden>
      <defs><FillPattern id="liner-back" fill={fill} c={linerColors(p)} /></defs>
      <rect width="600" height="414" rx="5" fill={p.env} />
      {fill.src && <rect x="22" y="20" width="556" height="394" rx="3" fill="url(#liner-back)" />}
    </svg>
  );
}

// the seal: the couple's own wax-seal picture (opening.seal) when set, else the drawn one in the envelope colours
export function SealBody({ id, p, src }: P & { id: string; src?: string }) {
  if (src) return <img className="seal-img" src={src} alt="" fetchPriority="high" />;
  return (
    <>
      <WaxSeal id={id} p={p} />
      <span className="seal-mono seal-mono-shadow"><Monogram /></span>
      <span className="seal-mono seal-mono-light"><Monogram /></span>
      <span className="seal-mono"><Monogram /></span>
    </>
  );
}

// warm wine wax seal (no blue in the reds, so it never reads violet) with a soft gold rim and the stamped monogram
function WaxSeal({ id, p }: P & { id: string }) {
  return (
    <svg className="seal-svg" viewBox="0 0 120 120" aria-hidden>
      <defs>
        <radialGradient id={`waxG-${id}`} cx="36%" cy="30%" r="75%">
          <stop offset="0" stopColor={p.waxHi} /><stop offset=".45" stopColor={p.wax} /><stop offset="1" stopColor={p.waxDark} />
        </radialGradient>
        <radialGradient id={`waxInner-${id}`} cx="60%" cy="65%" r="70%">
          <stop offset="0" stopColor={p.waxIn1} /><stop offset="1" stopColor={p.waxIn2} />
        </radialGradient>
        <filter id={`waxShadow-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="1" dy="4" stdDeviation="3.5" floodColor="#06283c" floodOpacity=".55" />
        </filter>
      </defs>
      {/* irregular poured-wax edge */}
      <path filter={`url(#waxShadow-${id})`} fill={`url(#waxG-${id})`}
        d="M60 4 C 74 3, 82 9, 92 12 C 104 16, 109 26, 113 37 C 118 48, 116 58, 117 68 C 118 82, 111 92, 102 101 C 93 110, 82 115, 68 116 C 55 118, 44 117, 33 111 C 21 105, 12 97, 7 85 C 2 73, 3 62, 4 51 C 5 39, 10 27, 19 19 C 29 10, 44 5, 60 4 Z" />
      {/* stamped recess */}
      <circle cx="60" cy="60" r="38" fill={`url(#waxInner-${id})`} />
      <circle cx="60" cy="60" r="38" fill="none" stroke="#5a430f" strokeOpacity=".5" strokeWidth="2" />
      <circle cx="60" cy="60" r="40.5" fill="none" stroke="#f3dca0" strokeOpacity=".32" strokeWidth="1.5" />
      {/* glossy highlight */}
      <ellipse cx="40" cy="30" rx="16" ry="7" fill="#fff" fillOpacity=".16" transform="rotate(-30 40 30)" />
    </svg>
  );
}
