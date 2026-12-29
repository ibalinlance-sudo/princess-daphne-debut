// Draws the printable invitation: the card from the opening's envelope (photo, monogram, details), with a QR code to the
// main page in its lower part. Half-letter size, 5.5 × 8.5 in. Keep it in step with .env-card in app/globals.css.
import { say } from "@/lib/words";
import qrcode from "qrcode-generator";
import { honoree, defaultWedding, type Wedding } from "@/lib/wedding";
import { weekdayOf } from "@/lib/date";

const W = 1500, H = 2318, CX = W / 2, U = W / 100; // U = 1% of the card's width, like the card's --cq
const PHOTO = 47 * U;
const LINE = "rgba(166,170,60,.75)";

// a picture that fails to load is left out rather than stopping the invitation
const load = (src: string) => new Promise<HTMLImageElement | null>((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  setTimeout(() => resolve(null), 15_000);
  img.src = src;
});

/** The site's own font for a role: the dashboard itself always shows the original fonts, so a chosen one is read from the theme. */
function siteFont(role: "display" | "body" | "script") {
  const theme = document.getElementById("wedding-theme")?.textContent?.split("html:root:has(.db)")[0] ?? "";
  return new RegExp(`--font-${role}:([^;}]+)`).exec(theme)?.[1].trim() || getComputedStyle(document.documentElement).getPropertyValue(`--font-${role}`).trim() || "serif";
}

/** `scale` 2 prints at about 545 dpi. */
async function drawInvitation(w: Wedding, url: string, scale: number): Promise<HTMLCanvasElement> {
  const cv = Object.assign(document.createElement("canvas"), { width: W * scale, height: H * scale });
  const g = cv.getContext("2d")!;
  g.scale(scale, scale);
  g.imageSmoothingQuality = "high";
  const css = getComputedStyle(document.documentElement);
  const color = (name: string, def: string) => css.getPropertyValue(name).trim() || def;
  const WINE = color("--wine", "#8a1f3d"), OLIVE = color("--olive-dark", "#565713"), MUTED = color("--muted", "#7a6a5e"), INK = "#732636";
  const display = siteFont("display"), body = siteFont("body"), script = siteFont("script");
  const o = { ...defaultWedding.opening, ...w.opening };
  const slot = w.photos.slots.card;
  const pic = slot?.d ?? slot?.m;
  const [photo, mono, names] = await Promise.all([
    pic ? load(pic) : null, load(w.monogramImage), w.nameImage ? load(w.nameImage) : null,
    ...[`400 40px ${display}`, `italic 400 40px ${display}`, `italic 400 40px ${body}`, `400 40px ${body}`, `400 40px ${script}`].map((f) => Promise.race([document.fonts.load(f).catch(() => []), new Promise((r) => setTimeout(r, 5000))])),
  ]);

  // white paper with a faint warm falloff toward the edges
  const paper = g.createRadialGradient(CX, H * 0.45, 0, CX, H * 0.45, H * 0.62);
  paper.addColorStop(0, "#ffffff"); paper.addColorStop(0.6, "#fefbfa"); paper.addColorStop(1, "#faf3ec");
  g.fillStyle = paper; g.fillRect(0, 0, W, H);

  // the photo across the top, cropped like the card's (heads kept in frame)
  if (photo) {
    const s = Math.max(W / photo.width, PHOTO / photo.height), sw = W / s, sh = PHOTO / s;
    g.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) * 0.22, sw, sh, 0, 0, W, PHOTO);
  }
  // monogram medallion pressed over the photo's lower edge
  const disc = (r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(CX, PHOTO, r, 0, Math.PI * 2); g.fill(); };
  const R = 7.5 * U;
  disc(R + 1.1 * U + 2, LINE); disc(R + 1.1 * U, "#fff"); disc(R + 2, LINE); disc(R, "#fdf8f4");
  if (mono) {
    const s = Math.min((8.6 * U) / mono.height, (11.4 * U) / mono.width);
    g.drawImage(mono, CX - (mono.width * s) / 2, PHOTO - (mono.height * s) / 2, mono.width * s, mono.height * s);
  }

  // one centred line, made smaller when it would be wider than `max`
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  const line = (text: string | undefined, y: number, size: number, st: { color?: string; font?: string; style?: string; max?: number; space?: number; x?: number } = {}) => {
    if (!text) return;
    const { color: ink = INK, font = display, style = "400", max = 86 * U, space = 0, x = CX } = st;
    const set = (k: number) => { g.letterSpacing = `${(space * k).toFixed(2)}px`; g.font = `${style} ${(size * k).toFixed(2)}px ${font}`; };
    set(1);
    const wide = g.measureText(text).width;
    if (wide > max) set(max / wide);
    g.fillStyle = ink;
    g.fillText(text, x + (space && "letterSpacing" in g ? space / 2 : 0), y); // the last letter's spacing would pull it off centre
    g.letterSpacing = "0px";
  };
  const rule = (a: number, b: number, y: number) => { g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); };

  line(o.invited, 985, 11.5 * U, { font: script, color: WINE });
  line(o.to.toUpperCase(), 1058, 2.8 * U, { style: "italic 400", color: MUTED, space: 12 });
  if (names) {
    const s = Math.min((62 * U) / names.width, 285 / names.height);
    g.drawImage(names, CX - (names.width * s) / 2, 1218 - (names.height * s) / 2, names.width * s, names.height * s);
  } else line(`${honoree(w)}`, 1250, 8 * U);

  // weekday | day | month and year
  line(weekdayOf(w).toUpperCase(), 1467, 36, { color: WINE, space: 6, x: CX - 240, max: 270 });
  line(String(Number(w.dateISO.slice(8, 10))), 1495, 9 * U, { color: WINE });
  line(`${w.dateLabel.split(" ")[0].toUpperCase()} ${w.dateISO.slice(0, 4)}`, 1467, 36, { color: WINE, space: 6, x: CX + 240, max: 270 });
  for (const c of [CX - 240, CX + 240]) { rule(c - 145, c + 145, 1412); rule(c - 145, c + 145, 1492); }
  line(w.ceremony.time && `at ${w.ceremony.time}`, 1570, 3.7 * U, { font: body, style: "italic 400", color: OLIVE });
  line(w.ceremony.name, 1645, 4 * U);
  line(w.ceremony.address, 1694, 2.5 * U, { font: body, style: "italic 400", color: MUTED });
  const elsewhere = w.reception.name && w.reception.name.trim() !== w.ceremony.name.trim();
  line(elsewhere ? `Reception at ${w.reception.name}` : o.cardNote, 1742, 2.4 * U, { style: "italic 400", color: MUTED });

  // QR code: whole-pixel squares with a quiet margin, so phones read it easily
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  const n = q.getModuleCount(), m = Math.floor(360 / (n + 8)), side = m * (n + 8), x = Math.round(CX - side / 2), y = 1778;
  g.fillStyle = "#fff"; g.fillRect(x, y, side, side);
  g.strokeStyle = LINE; g.lineWidth = 2; g.strokeRect(x, y, side, side);
  g.fillStyle = "#5e1529";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + (c + 4) * m, y + (r + 4) * m, m, m);
  // fading rules either side of the code, like the card's ornament
  for (const d of [-1, 1]) {
    const a = CX + d * (side / 2 + 50), b = CX + d * 640, mid = y + side / 2;
    const fade = g.createLinearGradient(a, 0, b, 0);
    fade.addColorStop(0, "rgba(166,170,60,.9)"); fade.addColorStop(1, "rgba(166,170,60,0)");
    g.strokeStyle = fade; g.lineWidth = 2; g.beginPath(); g.moveTo(a, mid); g.lineTo(b, mid); g.stroke();
    g.save(); g.translate(a, mid); g.rotate(Math.PI / 4); g.fillStyle = OLIVE; g.fillRect(-6, -6, 12, 12); g.restore();
  }
  line(say(w, "card.qr"), y + side + 46, 2.6 * U, { font: body, style: "italic 400", color: OLIVE });
  line(o.cardClosing, 2236, 4.1 * U, { font: script, color: WINE });
  line(o.showHashtag !== false ? w.hashtag : "", 2278, 1.9 * U, { color: OLIVE, space: 4 });
  return cv;
}

const blobOf = (cv: HTMLCanvasElement, type: string, quality?: number) => new Promise<Blob>((ok, fail) =>
  cv.toBlob((b) => (b ? ok(b) : fail(new Error("Could not draw the invitation"))), type, quality));

/** The invitation as a one-page PDF: the page is a single full-bleed picture, so no PDF library is needed. */
export async function invitationPdf(w: Wedding, url: string): Promise<Blob> {
  const cv = await drawInvitation(w, url, 2);
  const jpg = await blobOf(cv, "image/jpeg", 0.94);
  const pw = 396, ph = 612; // 5.5 × 8.5 in, in points
  const draw = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  const parts: BlobPart[] = [], at: number[] = [];
  let size = 0;
  const add = (p: string | Blob) => { parts.push(p); size += typeof p === "string" ? p.length : p.size; }; // strings are plain ASCII
  const obj = (id: number, content: string, stream?: string | Blob) => {
    at[id] = size;
    add(`${id} 0 obj\n${content}\n`);
    if (stream !== undefined) { add("stream\n"); add(stream); add("\nendstream\n"); }
    add("endobj\n");
  };
  add("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.size} >>`, jpg);
  obj(5, `<< /Length ${draw.length} >>`, draw);
  const xref = size;
  add(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  cv.width = cv.height = 0; // phones: give the large canvas's memory back now
  return new Blob(parts, { type: "application/pdf" });
}
