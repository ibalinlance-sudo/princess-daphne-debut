// Colours of the opening envelope (dashboard → Opening → Envelope colors). The SVG artwork in components/IntroScene.tsx
// is drawn from the palette built here; light and dark tones are derived from the chosen colours.

export const OPENING_COLORS: { key: string; label: string; hint: string; def: string }[] = [
  { key: "envelope", label: "Envelope", hint: "The paper of the envelope and its flap", def: "#7fa9c0" },
  { key: "print", label: "Outside pattern", hint: "Follows the envelope color until you pick one", def: "" },
  { key: "stripe2", label: "Inside background", hint: "Paper behind the inside pattern", def: "#0c4a60" },
  { key: "stripe1", label: "Inside pattern", hint: "Stripes, dots and checks", def: "#d9b866" },
  { key: "petal", label: "Inside flowers", hint: "Petals, leaves and hearts", def: "#ee8468" },
  { key: "ink", label: "Inside outlines", hint: "Fine line drawing", def: "#0a3f56" },
  { key: "seal", label: "Wax seal", hint: "The seal that cracks open", def: "#c9a24b" },
];

/** What is printed on the envelope: a drawn pattern ("pattern:dots", see components/EnvelopePatterns.tsx), a picture's
 *  address, or "" for plain paper. A picture either fills the envelope or repeats like wrapping paper. */
export type EnvFill = {
  src: string;
  mode: "cover" | "tile";
  size: number;     // %, 100 = natural size
  ratio: number;    // picture height / width, so a repeated picture keeps its shape
  strength: number; // %, how strongly it shows over the envelope paper (outside only)
};
export type EnvPicture = { src: string; ratio: number };
export const LINER_DEFAULT = "pattern:scallops";
export const FILL_LIMITS = { size: [40, 250], strength: [10, 100] } as const;

const clamp = (v: unknown, [lo, hi]: readonly [number, number], def: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
};
/** A saved fill made safe to draw (older saves have none; numbers are kept in range). */
export const fillOf = (v: Partial<EnvFill> | undefined, def: EnvFill): EnvFill => ({
  src: typeof v?.src === "string" ? v.src : def.src,
  mode: v?.mode === "tile" ? "tile" : "cover",
  size: clamp(v?.size, FILL_LIMITS.size, def.size),
  ratio: clamp(v?.ratio, [0.1, 10], def.ratio),
  strength: clamp(v?.strength, FILL_LIMITS.strength, def.strength),
});

const HEX = /^#[0-9a-f]{6}$/i;

// Bouquets included with the site (public/decoration). Tall ones hang down the envelope's side automatically.
export const BOUQUETS: [src: string, name: string, tall: boolean][] = [
  ["/decoration/bottom-left.webp", "Coral & sea blossoms (left)", false],
  ["/decoration/bottom-right.webp", "Coral & hibiscus (right)", false],
];
/** The envelope's bouquet. Bouquets of the earlier template (no longer in public/decoration) that a dashboard save may still
 *  hold mean "the default" now, so the envelope never shows a missing picture. */
const RETIRED = new Set(["/decoration/envelope-flower.webp", "/decoration/envelope-deco.webp", "/decoration/bottom-left-deco.webp", "/decoration/left-corner.webp", "/decoration/peony-corner.webp", "/decoration/orchid-calla.webp", "/decoration/peony-bouquet.webp", "/decoration/bottomleft.webp", "/decoration/rose-corner.webp", "/decoration/corner-deco.webp"]);
export const bouquetSrc = (v: string | undefined, def: string) => (v && RETIRED.has(v) ? def : v ?? def);

// Corner decorations framing the opening scene.
export const CORNERS = [["top-left", "Top left"], ["top-right", "Top right"], ["bottom-left", "Bottom left"], ["bottom-right", "Bottom right"]] as const;
export type Corner = (typeof CORNERS)[number][0];
/** `from` is the corner the picture was made for: anywhere else it is turned around by itself. `mirror` flips it once more. */
export type CornerArt = { src: string; from: Corner; mirror: boolean };
export type CornerPicture = { src: string; from: Corner };
export const CORNER_ART: [src: string, name: string, from: Corner][] = [
  ["/decoration/top-left.webp", "Gold seaweed (left)", "top-left"],
  ["/decoration/top-right.webp", "Gold seaweed (right)", "top-right"],
  ["/decoration/bottom-left.webp", "Coral & sea blossoms", "bottom-left"],
  ["/decoration/bottom-right.webp", "Coral & hibiscus", "bottom-right"],
];
export const FLORA_SIZE = [50, 150] as const;

/** CSS transform that turns a picture made for one corner to suit another. */
export const cornerTurn = (a: CornerArt, at: Corner) => {
  const x = (a.from.endsWith("right") !== at.endsWith("right")) !== a.mirror, y = a.from.startsWith("bottom") !== at.startsWith("bottom");
  return x || y ? `scale(${x ? -1 : 1}, ${y ? -1 : 1})` : undefined;
};

// Sprays reaching in from the sides. They lean inward (see .flora-side-… in globals.css), and the "leaf" one is drawn mirrored.
export const SIDES = [["side-left", "Left flowers"], ["side-left-leaf", "Left leaves"], ["side-right", "Right leaves"]] as const;
export type DecorSpot = Corner | (typeof SIDES)[number][0];
export const SPOTS: DecorSpot[] = [...CORNERS.map(([k]) => k), ...SIDES.map(([k]) => k)];
/** The corner a spot's picture faces like, as seen on screen. */
export const facing = (spot: DecorSpot): Corner =>
  spot === "side-left" ? "bottom-left" : spot === "side-left-leaf" ? "top-left" : spot === "side-right" ? "top-right" : spot;

/** Every spray to draw: the four corners and, unless switched off, the sides. */
export const floraOf = (art: Record<DecorSpot, CornerArt>, sides: boolean) =>
  SPOTS.filter((k) => art[k]?.src && (sides || !k.startsWith("side")))
    .map((k) => ({ spot: k, src: art[k].src, turn: cornerTurn(art[k], k === "side-left-leaf" ? "top-right" : facing(k)) }));
export const floraScale = (size: unknown) => clamp(size, FLORA_SIZE, 100) / 100;

/** Blend a #rrggbb colour toward white (t > 0) or black (t < 0). */
export function tint(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const to = t > 0 ? 255 : 0, k = Math.abs(t);
  const ch = (v: number) => Math.round(v + (to - v) * k).toString(16).padStart(2, "0");
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** Multiply a #rrggbb colour's channels (keeps a red a red when lightening it, unlike blending with white). */
const scale = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.min(255, Math.round(v * f)).toString(16).padStart(2, "0");
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
};

export type OpeningPalette = ReturnType<typeof openingPalette>;

/** Colours for the envelope artwork; light and dark tones are derived from the chosen (or default) colours. */
export function openingPalette(colors: Record<string, string> | undefined) {
  const set = (k: string) => { const v = colors?.[k]; return v && HEX.test(v) ? v.toLowerCase() : null; };
  const def = (k: string) => OPENING_COLORS.find((c) => c.key === k)!.def;
  const env = set("envelope") ?? def("envelope"), petal = set("petal") ?? def("petal"), seal = set("seal") ?? def("seal");
  return {
    env,
    envLight: tint(env, 0.05),
    envLighter: tint(env, 0.08),
    envShade: tint(env, -0.07),
    envDeep: tint(env, -0.11),
    edge: tint(env, 0.45),
    print: set("print") ?? tint(env, 0.32),
    printInk: tint(env, -0.28),
    stripe1: set("stripe1") ?? def("stripe1"),
    stripe2: set("stripe2") ?? def("stripe2"),
    petal,
    petalLight: tint(petal, 0.2),
    ink: set("ink") ?? def("ink"),
    waxHi: scale(seal, 1.48),
    wax: seal,
    waxDark: scale(seal, 0.52),
    waxIn1: scale(seal, 0.74),
    waxIn2: scale(seal, 1.05),
  };
}
