"use client";
import { useCallback, useRef, useState } from "react";
import { BG_LIMITS, BG_PARTS, LOOKS, PATTERNS, bannerShade, bgLook, canAddPhoto, drawnPattern, isPicture, patternSrc, photoOf, tintShade, type SectionBg } from "@/lib/backgrounds";
import type { Wedding } from "@/lib/wedding";
import { Slider, Tile } from "./EnvelopeEditor";
import { Card, Grid, PhotoGrid, PhotoPicker, Section, useUploader } from "./fields";
import { Icon } from "./icons";
import { LibraryPicker } from "./Library";
import { SlotEditor } from "./OpeningEditor";
import { HexInput } from "./ThemeEditor";
import SectionFrame from "./SectionFrame";
import { uploadFile } from "./upload";

type Up = (fn: (d: Wedding) => void) => void;
type Part = (typeof BG_PARTS)[number];
const COLORS = [["#fdf3e6", "Ivory"], ["#fbe9d8", "Cream"], ["#f8d7d9", "Blush"], ["#d8dba0", "Sage"], ["#565713", "Olive"], ["#7a1a35", "Burgundy"], ["#4a0e20", "Deep wine"], ["#ffffff", "White"]] as const;

/** Dashboard → Banners & Backgrounds: the banner photo, background colour and pattern of each section. */
export default function BackgroundsEditor({ c, up, connected, onPhotos }: { c: Wedding; up: Up; connected: boolean; onPhotos: () => void }) {
  const [key, setKey] = useState("savedate");
  const [wide, setWide] = useState(false);
  const [picking, setPicking] = useState(false); // phones: the list of sections is folded away until asked for
  const part = BG_PARTS.find((p) => p.key === key)!;
  const all = c.backgrounds ?? {};
  const bg = all[key] ?? {};
  const look = bgLook(part, bg);
  const save = (v: SectionBg | null) => up((d) => {
    const next = { ...d.backgrounds };
    if (v && Object.keys(v).length) next[key] = v; else delete next[key];
    d.backgrounds = next;
  });
  const set = (p: Partial<SectionBg>) => {
    const v = { ...bg, ...p };
    for (const k of Object.keys(v) as (keyof SectionBg)[]) if (v[k] === undefined || v[k] === "") delete v[k];
    save(v);
  };
  const base = look?.color ?? LOOKS[part.look].color;
  const everywhere = () => {
    if (!window.confirm("Use this color and pattern on every section? It replaces the ones you already chose. Photos stay as they are.")) return;
    up((d) => {
      const next = { ...d.backgrounds };
      const { color, pattern, ink, size, strength, mode } = bg;
      for (const p of BG_PARTS) if (!p.kind) next[p.key] = { ...next[p.key], color, pattern, ink, size, strength, mode };
      d.backgrounds = JSON.parse(JSON.stringify(next)); // drops the empty ones
    });
  };

  const setPhoto = (k: "m" | "d", v: string) => {
    const photo = { ...bg.photo };
    if (v) photo[k] = v; else delete photo[k];
    set(Object.keys(photo).length ? { photo } : { photo: undefined, photoAs: undefined, photoStrength: undefined });
  };

  return (
    <Section id="backgrounds" title="Banners & Backgrounds" desc="Choose a section, then change its photo, background color and pattern. The preview is the real section. Press Save to update the live site.">
      <button type="button" className="bg-now" aria-expanded={picking} aria-controls="bg-pick" onClick={() => setPicking(!picking)}>
        <Mini c={c} part={part} />
        <span><small>Section</small><b>{part.label}</b></span>
        <em>{picking ? "Close" : "Change"}<Icon name="down" size={16} /></em>
      </button>
      <div id="bg-pick" className={`bg-pick ${picking ? "is-open" : ""}`} role="group" aria-label="Section to edit">
        {BG_PARTS.map((p) => (
          <button key={p.key} type="button" className={key === p.key ? "on" : ""} aria-pressed={key === p.key} onClick={() => { setKey(p.key); setPicking(false); }}>
            <Mini c={c} part={p} />
            <span>{p.label}</span>
            {all[p.key] && <i title="Changed" />}
          </button>
        ))}
      </div>

      <div className="op bg-op">
        <div className="op-side bg-side">
          <SectionFrame c={c} section={key} label={part.label} wide={wide} fallback={<Preview c={c} part={part} />} />
          <div className="bg-side-text">
            <b className="bg-name">{part.label}</b>
            <div className="op-seg" role="group" aria-label="Preview size">
              <button type="button" className={wide ? "" : "on"} aria-pressed={!wide} onClick={() => setWide(false)}>Phone</button>
              <button type="button" className={wide ? "on" : ""} aria-pressed={wide} onClick={() => setWide(true)}>Computer</button>
            </div>
            {(c.layout?.hidden ?? []).includes(key) && <small className="db-hint">Switched off in Page Layout.</small>}
            <button type="button" className="db-btn db-btn-ghost" disabled={!all[key]} onClick={() => window.confirm(`Go back to the original background of “${part.label}”?`) && save(null)}>Original look</button>
          </div>
        </div>

        <div className="op-main" key={key}>
          {part.photo && (
            <Card title={part.kind ? "Background photo" : "Banner photo"}>
              <SlotEditor c={c} slot={part.photo} up={up} connected={connected} />
              {key === "savedate" && (
                <PhotoGrid label="Phone slideshow" items={c.photos.savedateSlides ?? []} enabled={connected} prefer="portrait"
                  onChange={(v) => up((d) => { d.photos.savedateSlides = v; })} hint="Phones turn through these photos. Remove them all to show only the phone photo above." />
              )}
              {key === "venues" && <p className="db-hint">Shown behind the programme title.</p>}
              {key === "hero" && <p className="db-hint">This photo comes first. The rest of the slideshow is in <button type="button" className="db-linkbtn" onClick={onPhotos}>Photos &amp; Video</button>.</p>}
            </Card>
          )}

          {canAddPhoto(part) && (
            <Card title={part.photo ? "Photo at the top" : "Photo"}>
              {!bg.photo && <p className="db-hint">This section has no photo {part.photo ? "at the top " : ""}yet. Add one and it becomes a banner, like Where to Stay.</p>}
              <div className="db-slot">
                <Grid>
                  <PhotoPicker label="Phone (portrait)" value={bg.photo?.m ?? ""} enabled={connected} maxEdge={1800} prefer="portrait" onChange={(v) => setPhoto("m", v)} />
                  <PhotoPicker label="Computer (landscape)" value={bg.photo?.d ?? ""} enabled={connected} maxEdge={2400} prefer="landscape" onChange={(v) => setPhoto("d", v)} />
                </Grid>
              </div>
              {bg.photo && (
                <div className="op-adjust">
                  <div className="op-seg" role="group" aria-label="How the photo is used">
                    <button type="button" className={bg.photoAs !== "full" ? "on" : ""} aria-pressed={bg.photoAs !== "full"} onClick={() => set({ photoAs: undefined })}>Banner on top</button>
                    <button type="button" className={bg.photoAs === "full" ? "on" : ""} aria-pressed={bg.photoAs === "full"} onClick={() => set({ photoAs: "full" })}>Whole background</button>
                  </div>
                  {bg.photoAs === "full" && <Slider label="Strength" value={bg.photoStrength ?? 18} min={BG_LIMITS.strength[0]} max={BG_LIMITS.strength[1]} onChange={(photoStrength) => set({ photoStrength })} />}
                  <p className="db-hint">{bg.photoAs === "full" ? "Keep the strength low so the words stay easy to read. " : ""}If only one photo is set, it is used on phones and computers.</p>
                </div>
              )}
            </Card>
          )}

          {part.kind !== "photo" && (
            <Card title={part.kind === "tint" ? "Tint over the photo" : "Background color"} aside={
              <button type="button" className="db-btn db-btn-ghost" disabled={!bg.color} onClick={() => set({ color: undefined })}>Reset</button>
            }>
              <div className="bg-colors">
                {COLORS.map(([hex, name]) => (
                  <button key={hex} type="button" className={bg.color === hex ? "on" : ""} style={{ background: hex }} title={name} aria-label={name} aria-pressed={bg.color === hex} onClick={() => set({ color: hex })} />
                ))}
              </div>
              <ColorRow label="Your own color" value={bg.color || base} onChange={(v) => set({ color: v })} />
              <p className="db-hint">{part.kind === "tint" ? "A soft color over the photo, stronger at the bottom." : "The words turn light or dark by themselves, so they stay easy to read."}</p>
            </Card>
          )}

          {!part.kind && (
            <Card title="Pattern">
              <Patterns bg={bg} set={set} base={base} ink={look?.ink} connected={connected} />
            </Card>
          )}

          {part.flowers && (
            <Card title="Corner flowers">
              <label className="db-check">
                <input type="checkbox" checked={bg.flowers !== false} onChange={(e) => set({ flowers: e.target.checked ? undefined : false })} />
                <span>Show the flowers in the corners</span>
              </label>
            </Card>
          )}

          {look && !part.kind && <button type="button" className="db-btn bg-all" onClick={everywhere}>Use this color and pattern on every section</button>}
        </div>
      </div>
    </Section>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="bg-color-row">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value.toLowerCase())} aria-label={label} />
      <strong>{label}</strong>
      <HexInput value={value} onChange={onChange} />
    </div>
  );
}

function Patterns({ bg, set, base, ink, connected }: { bg: SectionBg; set: (p: Partial<SectionBg>) => void; base: string; ink?: string; connected: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const { busy, err, run } = useUploader(connected);
  const [lib, setLib] = useState(false);
  const closeLib = useCallback(() => setLib(false), []);
  const now = bg.pattern ?? "";
  const picture = isPicture(now), drawn = !!drawnPattern(now);
  const usePicture = (src: string) => set({ pattern: src, mode: "cover", size: undefined, strength: undefined });
  const plain = { key: "plain", label: "", anchor: "", look: "cream" } as Part;

  return (
    <>
      <div className="op-tiles">
        <button type="button" className="op-tile op-upload" disabled={busy} onClick={() => input.current?.click()}>
          <span className="op-tile-art"><Icon name="plus" size={22} /></span><span>{busy ? "Uploading…" : "Upload image"}</span>
        </button>
        {picture && <Tile name="Your image" on onClick={() => {}}><img src={now} alt="" /></Tile>}
        <Tile name="None" on={!now} onClick={() => set({ pattern: undefined, ink: undefined, size: undefined, strength: undefined, mode: undefined })}><span className="op-plain" style={{ background: base }} /></Tile>
        {PATTERNS.map((p) => {
          const src = patternSrc(p.id);
          return (
            <Tile key={p.id} name={p.name} on={now === src} onClick={() => set({ pattern: src, mode: undefined, ...(drawn ? {} : { size: undefined, strength: undefined }) })}>
              <span className="op-plain" style={{ background: bgLook(plain, { color: base, ink: bg.ink, pattern: src, strength: 60, size: 70 })!.css }} />
            </Tile>
          );
        })}
      </div>
      <button type="button" className="db-linkbtn op-lib" onClick={() => setLib(true)}>Or use a photo from the library</button>
      <LibraryPicker open={lib} onClose={closeLib} prefer="landscape" current={now} onPick={([src]) => usePicture(src)} />
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) run(async () => usePicture(await uploadFile(f, { keepPng: "alpha", maxEdge: 1800 })));
      }} />
      {err && <small className="db-err">{err}</small>}

      {(picture || drawn) && (
        <div className="op-adjust">
          {drawn && <ColorRow label="Pattern color" value={ink ?? "#9a5a4c"} onChange={(v) => set({ ink: v })} />}
          {picture && (
            <div className="op-seg" role="group" aria-label="How the picture is used">
              <button type="button" className={bg.mode !== "tile" ? "on" : ""} aria-pressed={bg.mode !== "tile"} onClick={() => set({ mode: "cover", size: undefined })}>Fill the section</button>
              <button type="button" className={bg.mode === "tile" ? "on" : ""} aria-pressed={bg.mode === "tile"} onClick={() => set({ mode: "tile" })}>Repeat</button>
            </div>
          )}
          {(drawn || bg.mode === "tile") && <Slider label="Size" value={bg.size ?? 100} min={BG_LIMITS.size[0]} max={BG_LIMITS.size[1]} onChange={(size) => set({ size })} />}
          <Slider label="Strength" value={bg.strength ?? (drawn ? 20 : 30)} min={BG_LIMITS.strength[0]} max={BG_LIMITS.strength[1]} onChange={(strength) => set({ strength })} />
          <p className="db-hint">Keep the strength low so the words stay easy to read.</p>
        </div>
      )}
    </>
  );
}

const shownPhoto = (c: Wedding, p: Part) => {
  const own = photoOf(p, c.backgrounds?.[p.key]);
  if (own) return own.d;
  const s = p.photo && c.photos.slots[p.photo];
  return (s && (s.d || s.m)) || "";
};

function Mini({ c, part }: { c: Wedding; part: Part }) {
  const look = bgLook(part, c.backgrounds?.[part.key]);
  const photo = shownPhoto(c, part);
  return (
    <span className="bg-mini" style={{ background: look?.css ?? LOOKS[part.look].css }}>
      {photo && <img className={part.kind ? "is-full" : ""} src={photo} alt="" loading="lazy" />}
    </span>
  );
}

/** A small likeness of a section that has nothing in it yet: photo, background, words and a white card. */
function Preview({ c, part }: { c: Wedding; part: Part }) {
  const bg = c.backgrounds?.[part.key];
  const look = bgLook(part, bg);
  const photo = shownPhoto(c, part);
  const light = look ? look.dark : !["paper", "cream"].includes(part.look);
  const words = look?.words ?? (light ? { title: "#fffaf5", text: "#fbeee9" } : { title: "#565713", text: "#5a4630" });
  const tint = look?.color ?? LOOKS[part.look].color;
  return (
    <div className={`bg-stage ${part.kind ? "is-full" : photo ? "has-photo" : ""}`} style={{ background: look?.css ?? LOOKS[part.look].css }} aria-label={`Preview of ${part.label}`}>
      {photo && <div className="bg-stage-photo"><img src={photo} alt="" /></div>}
      {photo && <div className="bg-stage-shade" style={{ background: part.kind === "photo" ? "linear-gradient(transparent 40%, rgba(0,0,0,.45))" : part.kind ? tintShade(tint) : bannerShade(tint) }} />}
      {part.flowers && bg?.flowers !== false && <><img className="bg-stage-fl is-tr" src="/decoration/top-right.webp" alt="" /><img className="bg-stage-fl is-bl" src="/decoration/bottom-left.webp" alt="" /></>}
      <div className="bg-stage-words" style={{ color: words.text }}>
        <b style={{ color: words.title }}>{part.label.replace(/ \(.*\)/, "")}</b>
        <span>This is how your words look</span>
      </div>
      {!part.kind && <span className="bg-stage-card" />}
    </div>
  );
}
