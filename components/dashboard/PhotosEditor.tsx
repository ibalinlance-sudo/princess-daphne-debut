"use client";
import { defaultWedding, photoSlotInfo, type PhotoSlotKey, type Wedding } from "@/lib/wedding";
import { youtubeId } from "@/lib/youtube";
import { Card, Grid, ObjectList, PhotoGrid, PhotoPicker, Section, Text } from "./fields";
import { SlotEditor } from "./OpeningEditor";

/** Dashboard → Photos & Video. */
export default function PhotosEditor({ c, up, connected }: { c: Wedding; up: (fn: (d: Wedding) => void) => void; connected: boolean }) {
  return (
    <Section id="photos" title="Photos" desc="Photos are resized in your browser before uploading, so large camera files are fine.">
      <Card title="Hero slideshow">
        <p className="db-hint">The photos that slowly crossfade behind her name at the top of the site (5 recommended). Add a <b>portrait</b> photo for phones and computers (there it sits in the arched frame), and a <b>landscape</b> one for tablets if you like.</p>
        <ObjectList label="Slides" items={c.photos.heroSlides} uploadsEnabled={connected} addLabel="Add slide"
          onChange={(v) => up((d) => { d.photos.heroSlides = v; })}
          make={() => ({ m: "", d: "" })} titleOf={(_, i) => `Slide ${i + 1}`}
          subOf={(it) => [it.m && "phone & computer", it.d && "tablet"].filter(Boolean).join(" + ") || "no photo yet"}
          fields={[{ key: "m", label: "Phone & computer (portrait)", type: "photo" }, { key: "d", label: "Tablet (landscape)", type: "photo" }]} />
      </Card>
      <Card title="Section photos">
        <p className="db-hint">Each section can have a <b>portrait</b> photo for phones and a <b>landscape</b> one for computers. If only one is set, it&apos;s used everywhere. A new <b>Hero</b> or <b>Save the Date</b> photo is shown first in its slideshow.</p>
        <div className="db-slots">
          {(Object.keys(photoSlotInfo) as PhotoSlotKey[]).filter((k) => !["ceremony", "reception", "card", "envLeft", "envRight", "envCenter"].includes(k)).map((k) => <SlotEditor key={k} c={c} slot={k} up={up} connected={connected} titled />)}
        </div>
      </Card>
      <Card title="Save the Date video">
        <Grid>
          <Text label="Small heading" value={c.video?.eyebrow ?? ""} onChange={(v) => up((d) => { d.video = { ...defaultWedding.video, ...d.video, eyebrow: v }; })} hint="Leave empty to hide it." />
          <Text label="Title" value={c.video?.title ?? ""} onChange={(v) => up((d) => { d.video = { ...defaultWedding.video, ...d.video, title: v }; })} hint="*Stars* make the slanted part." />
        </Grid>
        <Text label="YouTube link" value={c.video?.url ?? ""} placeholder="https://youtu.be/…"
          onChange={(v) => up((d) => { d.video = { ...defaultWedding.video, ...d.video, url: v.trim() }; })}
          hint={!c.video?.url ? "Paste a YouTube link. Leave empty to hide the video section."
            : youtubeId(c.video.url) ? "✓ Video found. It appears right after the Save the Date calendar."
            : "This doesn’t look like a YouTube video link — the section stays hidden until it’s fixed."} />
        <PhotoPicker label="Thumbnail (shown before the video plays)" value={c.video?.thumbnail ?? ""} enabled={connected} maxEdge={1920} prefer="landscape"
          onChange={(v) => up((d) => { d.video = { ...defaultWedding.video, ...d.video, thumbnail: v }; })}
          hint="A landscape photo works best. Leave empty to use YouTube’s own thumbnail." />
      </Card>
      <Card title="Save the Date slideshow">
        <PhotoGrid label="Phone photos" items={c.photos.savedateSlides ?? []} enabled={connected} prefer="portrait"
          onChange={(v) => up((d) => { d.photos.savedateSlides = v; })}
          hint="Portrait photos that crossfade at the top of Save the Date on phones. Computers keep the Save the Date landscape photo. Leave empty to use the single Save the Date photo." />
      </Card>
      <Card title="Gallery">
        <PhotoGrid label="Gallery photos" items={c.photos.gallery} enabled={connected} onChange={(v) => up((d) => { d.photos.gallery = v; })}
          hint="Shown in the Gallery section. Select several files at once to add them together." />
      </Card>
      <Card title="Corner decorations">
        <p className="db-hint">The corals and seaweed in the corners of the sections; the two bottom ones also sit at the foot of the top photo. PNG with a see-through background. The opening screen has its own in <b>Opening → Decor</b>.</p>
        <Grid>
          {([["tl", "Top left"], ["tr", "Top right"], ["bl", "Bottom left"], ["br", "Bottom right"]] as const).map(([k, label]) => (
            <PhotoPicker key={k} label={label} value={c.photos.deco?.[k] ?? ""} enabled={connected} keepPng="alpha" maxEdge={1200} library={false}
              onChange={(v) => up((d) => { d.photos.deco = { ...defaultWedding.photos.deco, ...d.photos.deco, [k]: v }; })} />
          ))}
        </Grid>
        <button type="button" className="db-btn db-btn-ghost" onClick={() => up((d) => { d.photos.deco = { ...defaultWedding.photos.deco }; })}>Original decorations</button>
      </Card>
      <p className="db-hint">The envelope&apos;s photos and the moving sea are in the <b>Opening</b> tab.</p>
    </Section>
  );
}
