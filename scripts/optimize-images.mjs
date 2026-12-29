// Builds every image the site uses from the client's originals. Run: pnpm images
//  • photos: public/images/portrait (mobile) + public/images/landscape (desktop) → small WebP files in public/images
//  • brand: monogram, couple-name lettering, wax seal, corner flowers, envelope liner/bouquet, arches background
//  • icons: favicon.ico, app/icon.png, app/apple-icon.png, public/icon-192.png / icon-512.png (from the monogram)
// Edit MAP and THUMBS to change which photo goes where.
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const find = (dir, n) => {
  for (const ext of EXTS) {
    const file = `${dir}/debut (${n}).${ext}`;
    if (fs.existsSync(file)) return file;
  }
  console.error(`Missing photo: ${dir}/debut (${n}).{${EXTS.join(',')}}`);
  process.exit(1);
};
const M = (n) => find('public/images/portrait', n);
const D = (n) => find('public/images/landscape', n);
const log = (f) => console.log(f, Math.round(fs.statSync(f).size / 1024) + 'K');

// name -> { m: mobile (portrait) source, d: desktop (landscape) source }
// Available: 8 portraits (P1–P8) and 2 landscapes (L1 close-up, L2 full gown on the stairs), so photos repeat.
// Neighbouring sections and gallery prints use different photos where possible.
const MAP = {
  hero:      { m: M(4), d: D(2) },   // sea princess; stairs
  savedate:  { m: M(3), d: D(1) },
  ceremony:  { d: D(2) },
  dresscode: { m: M(1), d: D(2) },
  entourage: { m: M(7), d: D(1) },
  rsvp:      { m: M(2), d: D(2) },
  thanks:    { m: M(5), d: D(1) },
  card:      { d: D(1) },            // opening card
  g1: { m: M(1) }, g2: { d: D(1) }, g3: { m: M(4) }, g4: { d: D(2) },
  g5: { m: M(3) }, g6: { d: D(1) }, g7: { m: M(8) }, g8: { d: D(2) },
  g9: { m: M(5) }, g10: { d: D(1) }, g11: { m: M(2) }, g12: { d: D(2) },
};

const out = 'public/images';
fs.mkdirSync(out, { recursive: true });

for (const [name, src] of Object.entries(MAP)) {
  for (const [kind, file] of Object.entries(src)) {
    const width = kind === 'm' ? 1080 : 2000;
    const dest = path.join(out, `${name}-${kind}.webp`);
    await sharp(file).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 72 }).toFile(dest);
    log(dest);
  }
}

// Small prints for the opening-screen collage (c1..c12); c1–c6 also show in Snap & Share.
const THUMBS = [M(5), D(2), M(7), D(1), M(4), M(6), M(3), M(8), D(2), M(1), D(1), M(2)];
for (const [i, file] of THUMBS.entries()) {
  const dest = path.join(out, `c${i + 1}.webp`);
  await sharp(file).rotate().resize({ width: 520, withoutEnlargement: true }).webp({ quality: 70 }).toFile(dest);
  log(dest);
}

// ───────── brand artwork ─────────
const dec = 'public/decoration', mono = 'public/monogram';
const webp = async (src, dest, width, quality = 80, trim = false) => {
  if (!fs.existsSync(src)) return console.warn(`Skipped ${dest}: source missing (${src})`);
  let img = sharp(src);
  if (trim) img = sharp(await img.trim().toBuffer());
  await img.resize({ width, withoutEnlargement: true }).webp({ quality, alphaQuality: 90 }).toFile(dest);
  log(dest);
};

// corner flowers for light sections
for (const c of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) await webp(`${dec}/${c}.png`, `${dec}/${c}.webp`, 600, 82, true);
// envelope bouquet (bottom-left corner of the envelope), envelope liner, classical arches background
await webp(`${dec}/envelope.png`, `${dec}/envelope-deco.webp`, 900, 82, true);
fs.mkdirSync('public/images/details', { recursive: true });
await webp(`${dec}/Vintage Watercolor Rose Botanical Pattern.png`, 'public/images/details/envelope-liner.webp', 1000, 78);
// aged parchment behind the light sections
await webp('public/images/details/reception.png', 'public/images/details/reception.webp', 1411, 80); // the venue
await webp('public/images/details/background.png', 'public/images/details/background.webp', 1200, 78);

// wax seal, name lettering (its own gold + a brighter copy for dark water), monogram mask.
// Sources may be gone once the WebPs are made: the existing WebP/PNG outputs are then kept as they are.
const coupleName = [`${mono}/debutant name.png`, `${mono}/couplenamadisplay.png`, `${mono}/coupleName.png`, `${mono}/couplename.png`].find((f) => fs.existsSync(f));
await webp(`${mono}/seal.png`, `${mono}/seal.webp`, 560, 85, true);
if (coupleName) {
  await webp(coupleName, `${mono}/couple-name.webp`, 1400, 88, true);
  // The copy for dark water: the antique gold is lifted to champagne and its hairlines made a touch fuller;
  // flowers, ribbons and pearls keep their own colours.
  const { data, info } = await sharp(coupleName).trim().resize({ width: 1400 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const gold = Buffer.alloc(width * height);
  for (let p = 0; p < gold.length; p++) {
    const [r, g, b, a] = data.subarray(p * 4, p * 4 + 4);
    const warm = r > g && g > b && (r - b) > 28 && (g - b) > (r - g) * 0.9; // yellow-gold, not pink or coral
    if (!warm && !(r < 120 && r > b)) continue; // the darkest edges of the gold count too
    gold[p] = a;
    const l = Math.min(1, ((r * 0.3 + g * 0.59 + b * 0.11) / 255) * 1.15) ** 1.05;
    data[p * 4] = Math.min(255, 208 + 60 * l); data[p * 4 + 1] = Math.min(255, 146 + 118 * l); data[p * 4 + 2] = Math.min(255, 48 + 190 * l);
  }
  const fuller = await sharp(gold, { raw: { width, height, channels: 1 } }).blur(2.2).linear(3.2, -40).toColourspace('b-w').raw().toBuffer();
  const under = await sharp({ create: { width, height, channels: 3, background: '#f6dc9c' } }).joinChannel(fuller, { raw: { width, height, channels: 1 } }).png().toBuffer();
  await sharp(under).composite([{ input: data, raw: { width, height, channels: 4 } }])
    .webp({ quality: 88, alphaQuality: 90 }).toFile(`${mono}/couple-name-light.webp`);
  log(`${mono}/couple-name-light.webp`);
}
await webp(`${mono}/monogram.png`, `${mono}/monogram-web.webp`, 640, 88, true);
const monoTrim = await sharp(fs.existsSync(`${mono}/monogram.png`) ? `${mono}/monogram.png` : `${mono}/monogram-web.webp`).trim().toBuffer();

// ───────── icons: the pearl shell on deep sea ─────────
const BLUSH = '#0a3f56';
const icon = async (size, pad) => {
  const inner = Math.round(size * (1 - pad * 2));
  const m = await sharp(monoTrim).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: BLUSH } }).composite([{ input: m, gravity: 'center' }]).png().toBuffer();
};
const save = (buf, f) => { fs.writeFileSync(f, buf); log(f); };
save(await icon(192, 0.2), 'public/icon-192.png'); // maskable: keep the art inside the safe zone
save(await icon(512, 0.2), 'public/icon-512.png');
save(await icon(512, 0.1), 'app/icon.png');
save(await icon(180, 0.14), 'app/apple-icon.png');
{ // favicon.ico holding 16/32/48 PNGs
  const sizes = [16, 32, 48];
  const pngs = await Promise.all(sizes.map((s) => icon(s, 0.04)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((s, i) => {
    const e = 6 + i * 16;
    head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(pngs[i].length, e + 8); head.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  save(Buffer.concat([head, ...pngs]), 'app/favicon.ico');
}
