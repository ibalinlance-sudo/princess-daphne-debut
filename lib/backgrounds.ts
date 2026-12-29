// Backgrounds of the sections (dashboard → Banners & Backgrounds): a colour and a pattern or picture for each one.
// Turned into CSS in app/layout.tsx. Nothing saved for a section = its original design. The words that sit straight on
// the background turn light or dark by themselves, so they stay readable on any colour.
import { SECTIONS } from "./sections";
import type { PhotoSlotKey } from "./wedding";

/** pattern: "" = plain, "pattern:dots" = a drawn one (PATTERNS), else a picture's address. */
export type SectionBg = {
  color?: string; pattern?: string; ink?: string; size?: number; strength?: number; mode?: "cover" | "tile";
  photo?: { m?: string; d?: string }; // a photo added to a section that has none of its own (m = phones, d = computers)
  photoAs?: "banner" | "full"; // across the top, fading into the background, or behind the whole section
  photoStrength?: number; // "full": how strongly it shows through the colour
  flowers?: boolean; // false hides the flowers in the corners
};
export type Backgrounds = Record<string, SectionBg>;

export const BG_LIMITS = { size: [40, 250], strength: [5, 80] } as const;
const HEX = /^#[0-9a-f]{6}$/i;
const PICTURE = /^\/(?:api\/photo\/[\w-]{10,120}|images\/[\w%()./-]+)$/;
const num = (v: unknown, [lo, hi]: readonly [number, number], def: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;

/* ───────── patterns: small repeating tiles in one colour ───────── */
type Drawn = { id: string; name: string; w: number; h: number; art: string };
const heart = (x: number, y: number) => `<path transform="translate(${x} ${y})" d="M0 8C-12 0-10-9-4.5-9-2-9 0-7 0-5 0-7 2-9 4.5-9 10-9 12 0 0 8Z"/>`;
const flower = (x: number, y: number, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M0-3C-9-8-8-18 0-17 8-18 9-8 0-3Z"/>`).join("")}<circle r="2"/></g>`;
const sprig = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M0 32V-24" fill="none" stroke="INK" stroke-width="1"/>${[22, 7, -8].map((v) => [50, -50].map((a) => `<path transform="translate(0 ${v}) rotate(${a})" d="M0 0C4-4 5-11 0-16-5-11-4-4 0 0Z"/>`).join("")).join("")}<path transform="translate(0 -19)" d="M0 0C4-4 5-11 0-16-5-11-4-4 0 0Z"/></g>`;
export const PATTERNS: Drawn[] = [
  { id: "leaves", name: "Leaves", w: 72, h: 84, art: sprig(18, 42) + sprig(54, 0) + sprig(54, 84) },
  { id: "flowers", name: "Flowers", w: 100, h: 100, art: flower(27, 27) + flower(74, 75, 20) + `<circle cx="76" cy="24" r="2"/><circle cx="24" cy="76" r="2"/>` },
  { id: "hearts", name: "Hearts", w: 56, h: 56, art: heart(14, 14) + heart(42, 42) },
  { id: "lattice", name: "Lattice", w: 44, h: 44, art: `<path d="M22 0 44 22 22 44 0 22Z" fill="none" stroke="INK"/><circle cx="22" cy="22" r="1.6"/><circle r="1.6"/><circle cx="44" r="1.6"/><circle cy="44" r="1.6"/><circle cx="44" cy="44" r="1.6"/>` },
  { id: "scallops", name: "Scallops", w: 48, h: 48, art: `<g fill="none" stroke="INK" stroke-width="1.2">${[24, 16, 8].map((r) => `<path d="M${24 - r} 24a${r} ${r} 0 0 1 ${r * 2} 0M${-r} 48a${r} ${r} 0 0 1 ${r * 2} 0M${48 - r} 48a${r} ${r} 0 0 1 ${r * 2} 0"/>`).join("")}</g>` },
  { id: "sparkles", name: "Sparkles", w: 80, h: 80, art: `<path d="M20 8 22.5 17.5 32 20 22.5 22.5 20 32 17.5 22.5 8 20 17.5 17.5ZM60 52 61.5 58.5 68 60 61.5 61.5 60 68 58.5 61.5 52 60 58.5 58.5Z"/><circle cx="60" cy="18" r="1.5"/><circle cx="20" cy="62" r="1.5"/>` },
  { id: "dots", name: "Dots", w: 36, h: 36, art: `<circle cx="9" cy="9" r="3"/><circle cx="27" cy="27" r="3"/>` },
  { id: "stripes", name: "Stripes", w: 48, h: 48, art: `<path d="M12 0h24v48H12Z"/>` },
  { id: "pinstripe", name: "Pinstripe", w: 24, h: 24, art: `<path d="M11 0h2v24h-2Z"/>` },
  { id: "gingham", name: "Gingham", w: 40, h: 40, art: `<g fill-opacity=".5"><path d="M0 0h20v40H0Z"/><path d="M0 0h40v20H0Z"/></g>` },
];
const PREFIX = "pattern:";
export const patternSrc = (id: string) => PREFIX + id;
export const drawnPattern = (src: string | undefined) => (src?.startsWith(PREFIX) ? PATTERNS.find((p) => p.id === src.slice(PREFIX.length)) : undefined);
export const isPicture = (src: string | undefined): src is string => !!src && PICTURE.test(src);

/* ───────── each part of the page ───────── */
type Look = "paper" | "cream" | "burgundy" | "olive" | "dusk" | "photo";
/** The original designs, as a base colour (used under a pattern when no colour is chosen) and a likeness for the dashboard. */
export const LOOKS: Record<Look, { color: string; css: string }> = {
  paper: { color: "#eff6f9", css: "#eff6f9" },
  cream: { color: "#e4f0f5", css: "#e4f0f5" },
  burgundy: { color: "#1a576e", css: `linear-gradient(rgba(22, 75, 94,.8), rgba(22, 75, 94,.8)), #1a576e` },
  olive: { color: "#124459", css: "radial-gradient(ellipse 90% 80% at 50% 45%, #a98635, #124459 55%, #0b2834)" },
  dusk: { color: "#0f3749", css: "var(--dusk-bg)" },
  photo: { color: "#144a62", css: "#144a62" },
};
/** text: words lying straight on the background. cards: see-through cards, made solid on a dark colour.
 *  shade: the veil over the photo. kind "tint" = the photo fills the section, so the colour is only a tint over it. */
type Part = {
  key: string; label: string; anchor: string; look: Look; photo?: PhotoSlotKey; kind?: "tint" | "photo"; flowers?: boolean;
  text?: string; wide?: string; cards?: string; shade?: [selector: string, how: "banner" | "bottom" | "veil" | "tint"];
};
const HEAD = ".eyebrow,.title,.title em,.rule";
const OWN: Record<string, Omit<Part, "key" | "label" | "anchor">> = {
  letter: { look: "paper" },
  savedate: { look: "cream", photo: "savedate", shade: [".sd-photo .shade", "bottom"] },
  video: { look: "olive", text: `${HEAD},.vid-cap` },
  playlist: { look: "burgundy", photo: "playlist", text: `${HEAD},.pl-intro`, shade: [".pl-hero .shade", "banner"] },
  story: { look: "dusk", flowers: true, text: `${HEAD},.story-intro`, wide: ".story-when,.story-title,.story-body" },
  venues: { look: "paper", photo: "schedule", flowers: true, text: `.sec-head .eyebrow,.sec-head .title,.sec-head .title em,.sec-head .rule`, shade: [".sched-hero .shade", "banner"] },
  stay: { look: "burgundy", photo: "stay", text: `${HEAD},.stay-intro,.stay-foot`, shade: [".dress-hero .shade", "banner"] },
  explore: { look: "paper", text: `${HEAD},.stay-intro` },
  dresscode: { look: "paper", photo: "dresscode", text: `${HEAD},.dress-sub,.dress-kind,.dress-note,.dress-guide figcaption,.motif-name,.look-title,.look-text,.look-note`, cards: ".dress-rules,.acc-item", shade: [".dress-hero .shade", "banner"] },
  entourage: { look: "burgundy", photo: "entourage", text: ".ent-heading,.ent-families,.ent-role,.ent-count,.ent-court-name,.ent-note,.ent-names li,.ent-part", shade: [".ent-hero .shade", "banner"] },
  gallery: { look: "paper", flowers: true, text: `${HEAD},.gal-tag-hint,.gal-tag-name,.gal-tag-copy` },
  snap: { look: "olive", text: ".snap-eyebrow,.snap-title,.snap-intro", shade: [".snap-shade", "veil"] },
  moments: { look: "burgundy", text: ".mo-eyebrow,.mo-title,.mo-intro,.mo-orn,.mo-count" },
  invitation: { look: "paper", cards: ".invite-card" },
  rsvp: { look: "photo", photo: "rsvp", kind: "tint", shade: [".shade", "tint"] },
  wishes: { look: "olive", text: ".wishes-eyebrow,.wishes-title,.wishes-count", shade: [".wishes-veil", "veil"] },
  reminders: { look: "paper", flowers: true, text: ".gr-title,.gr-intro", cards: ".gr-item" },
  thanks: { look: "photo", photo: "thanks", kind: "tint", text: ".thanks-eyebrow,.thanks-script,.thanks-sub,.thanks-body,.thanks-with,.thanks-names", shade: [".shade", "tint"] },
  gifts: { look: "paper", flowers: true, text: ".title,.rule,.gifts-script,.gifts-intro,.gifts-note" },
};
export const BG_PARTS: Part[] = [
  { key: "hero", label: "Hero (top of the page)", anchor: "home", look: "photo", photo: "hero", kind: "photo" },
  ...SECTIONS.map((s) => ({ key: s.key, label: s.label, anchor: s.anchor, ...OWN[s.key] })),
  { key: "footer", label: "Footer", anchor: "footer", look: "dusk", text: ".monogram,.footer-names,.footer-names span,.footer-date,.footer-hash,.footer-links a,.footer-love,.footer-credit,.footer-credit a,.to-top" },
];

/* ───────── colours ───────── */
const light = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const alpha = (hex: string, a: number) => hex + Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, "0");
const ON_DARK = { title: "#f9fcfd", text: "#f1f7fa" }, ON_LIGHT = { title: "#18242c", text: "#21333e" };
export const isDark = (color: string) => contrast(color, ON_DARK.text) >= contrast(color, ON_LIGHT.text);

/** Everything needed to draw a section's background, or null while it keeps its original design. */
export function bgLook(part: Part, bg: SectionBg | undefined) {
  if (!bg || part.kind === "photo") return null;
  const pattern = part.kind === "tint" ? "" : bg.pattern ?? "";
  const drawn = drawnPattern(pattern), picture = !drawn && isPicture(pattern) ? pattern : "";
  const chosen = HEX.test(bg.color ?? "");
  if (!chosen && !drawn && !picture) return null;
  const color = (chosen ? bg.color! : LOOKS[part.look].color).toLowerCase();
  const dark = isDark(color);
  const ink = HEX.test(bg.ink ?? "") ? bg.ink! : dark ? "#f4e0aa" : "#2888ab";
  const size = num(bg.size, BG_LIMITS.size, 100) / 100;
  const strength = num(bg.strength, BG_LIMITS.strength, drawn ? 20 : 30) / 100;
  let layers = "";
  if (drawn) {
    const w = Math.round(drawn.w * size), h = Math.round(drawn.h * size);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${drawn.w} ${drawn.h}"><g fill="${ink}" opacity="${strength}">${drawn.art.replaceAll("INK", ink)}</g></svg>`;
    layers = `url("data:image/svg+xml,${encodeURIComponent(svg)}") center top / ${w}px ${h}px repeat,`;
  } else if (picture) {
    const veil = alpha(color, 1 - strength); // the colour lies over the picture, so the words stay readable
    layers = `linear-gradient(${veil},${veil}),url("${picture}") center top / ${bg.mode === "tile" ? `${Math.round(420 * size)}px auto repeat` : "cover no-repeat"},`;
  }
  return { color, dark, ink, layers, css: `${layers}${color}`, words: dark ? ON_DARK : ON_LIGHT };
}

export const bannerShade = (c: string) => `linear-gradient(180deg,${alpha(c, 0)} 32%,${alpha(c, 0.5)} 62%,${alpha(c, 0.72)} 84%,${alpha(c, 0)} 100%)`;
export const tintShade = (c: string) => `linear-gradient(180deg,${alpha(c, 0.12)} 0%,${alpha(c, 0.45)} 55%,${alpha(c, 0.82)} 100%)`;

/** Sections without a banner of their own can be given one (Ceremony & Reception too: its own sits lower, at the timeline). */
export const canAddPhoto = (part: Part) => !part.photo || part.key === "venues";
export const photoOf = (part: Part, bg: SectionBg | undefined) => {
  const m = isPicture(bg?.photo?.m) ? bg.photo.m : "", d = isPicture(bg?.photo?.d) ? bg.photo.d : "";
  return canAddPhoto(part) && (m || d) ? { m: m || d, d: d || m } : null;
};
const BANNER_H = "clamp(320px,62vw,620px)"; // like the banners of Where to Stay and the Entourage

/** CSS for every changed section ("" when nothing changed). Checked here, so a saved value can never break the page. */
export function backgroundsCss(all: Backgrounds | undefined): string {
  const out: string[] = [];
  for (const part of BG_PARTS) {
    const bg = all?.[part.key];
    if (!bg || typeof bg !== "object") continue;
    const id = `html:not(:has(.db)) #${part.anchor}`;
    const rule = (sel: string, css: string) => out.push(`${sel.split(",").map((s) => `${id}${s ? ` ${s}` : ""}`).join(",")}{${css}}`);
    if (part.flowers && bg.flowers === false) rule(".sdeco-flower", "display:none");
    const look = bgLook(part, bg);
    const photo = photoOf(part, bg);
    const addPhoto = () => {
      if (!photo) return;
      const c = look?.color ?? LOOKS[part.look].color, full = bg.photoAs === "full";
      const over = full ? `linear-gradient(${alpha(c, 1 - num(bg.photoStrength, BG_LIMITS.strength, 18) / 100)} 0 0)` : bannerShade(c);
      const mask = full ? "none" : "linear-gradient(180deg,#000 45%,transparent 94%)";
      const paintPhoto = (src: string) => `${over},url("${src}") center ${full ? "center" : "35%"} / cover no-repeat`;
      out.push(`${id}{position:relative;isolation:isolate${full ? "" : `;padding-top:calc(${BANNER_H} * .74)`}}`);
      out.push(`${id}::before{content:"";display:block;position:absolute;inset:0${full ? "" : ` 0 auto;height:${BANNER_H}`};z-index:-1;pointer-events:none;opacity:1;mix-blend-mode:normal;-webkit-mask:${mask};mask:${mask};background:${paintPhoto(photo.m)}}`);
      if (photo.d !== photo.m) out.push(`@media(min-width:760px){${id}::before{background:${paintPhoto(photo.d)}}}`);
      rule(".sea-film,.snap-bg,.wd-cols,.wishes-veil,.sdeco-wash,.gr-glow,.mo-head::before", "display:none"); // backgrounds that would cover the photo
    };
    if (!look) { addPhoto(); continue; }
    const { color, dark, words } = look;
    if (part.kind !== "tint") {
      out.push(`${id}${id.includes("#reminders") ? ".reminders" : ""}{background:${look.css}}`);
      out.push(`${id}::before,${id} .sdeco-wash,${id} .gr-glow,${id} .mo-head::before{display:none}`); // washes painted for the original colour
    }
    addPhoto();
    if (part.key === "invitation") rule(".sea-film", "display:none"); // the chosen background instead of the moving sea
    if (part.shade) {
      const [sel, how] = part.shade;
      rule(sel, `background:${how === "banner" ? bannerShade(color) : how === "tint" ? tintShade(color)
        : how === "bottom" ? `linear-gradient(180deg,${alpha(color, 0)} 62%,${alpha(color, 0.55)} 86%,${color} 100%)`
        : `${look.layers}radial-gradient(ellipse 80% 70% at 50% 50%,${alpha(color, 0.95)} 0%,${alpha(color, 0.85)} 58%,${alpha(color, 0.5)} 100%)`}`);
    }
    if (part.key === "thanks") rule(".thanks-inner", `background:${alpha(color, 0.8)}`);
    if (part.key === "footer") rule(".footer-bottom", "background:rgba(0,0,0,.12)");
    if (part.cards && dark) rule(part.cards, "background:rgba(249, 252, 253,.95)");
    const paint = (list: string) => {
      const shadow = dark ? "" : ";text-shadow:none";
      const sels = list.split(",");
      const rules = sels.filter((s) => s === ".rule" || s.endsWith(" .rule") || s === ".tl-icon");
      const titles = sels.filter((s) => !rules.includes(s) && /title|heading|names$|script/.test(s));
      const rest = sels.filter((s) => !rules.includes(s) && !titles.includes(s));
      if (rules.length) rule(rules.join(","), `background:${words.text}`);
      if (titles.length) rule(titles.join(","), `color:${words.title}${shadow}`);
      if (rest.length) rule(rest.join(","), `color:${words.text}!important${shadow}`);
    };
    if (part.text) paint(part.text);
    if (part.wide) { out.push("@media(min-width:760px){"); paint(part.wide); out.push("}"); }
  }
  return out.join("");
}
