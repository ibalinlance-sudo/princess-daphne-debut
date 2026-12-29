"use client";
import { defaultWedding, type Wedding } from "@/lib/wedding";
import { Card, Grid, PhotoPicker, Section, Text } from "./fields";

type Up = (fn: (d: Wedding) => void) => void;

// "2027-05-14T13:30:00+08:00" <-> "2027-05-14T13:30" for <input type="datetime-local">
const toLocal = (iso: string) => iso.slice(0, 16);
const fromLocal = (v: string) => `${v}:00+08:00`;
const inManila = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-US", { ...o, timeZone: "Asia/Manila" });
const dayOf = (iso: string) => inManila(iso, { month: "long", day: "numeric", year: "numeric" });
const timeOf = (iso: string) => inManila(iso, { hour: "numeric", minute: "2-digit" });
const tidy = (s: string) => s.replace(/\s+/g, " ").trim().toUpperCase();

/** A new start: the written date, the end of the party and the venues' time move along (a time written differently is left alone). */
function moveDate(d: Wedding, v: string) {
  const old = d.dateISO, iso = fromLocal(v);
  const length = Date.parse(d.endISO) - Date.parse(old);
  d.dateISO = iso;
  d.dateLabel = dayOf(iso);
  if (length > 0) d.endISO = fromLocal(new Date(Date.parse(iso) + length + 8 * 3600_000).toISOString().slice(0, 16));
  for (const k of ["ceremony", "reception"] as const) if (tidy(d[k].time) === tidy(timeOf(old))) d[k].time = timeOf(iso).replace(/\s/g, " ");
}

/** Dashboard → Name & Date. */
export default function NameEditor({ c, up, connected }: { c: Wedding; up: Up; connected: boolean }) {
  const def = defaultWedding;
  return (
    <Section id="couple" title="Name & Date" desc="Name, date and the monogram shown across the site.">
      <Card title="The debutante">
        <Grid>
          <Text label="Debutante (short name)" value={c.groom} onChange={(v) => up((d) => { d.groom = v; })} />
          <Text label="Debutante (full name)" value={c.groomFull} onChange={(v) => up((d) => { d.groomFull = v; })} />
          <Text label="Nickname in sentences" value={c.nickname ?? ""} onChange={(v) => up((d) => { d.nickname = v; })} hint={`e.g. “A message for ${c.nickname?.trim() || c.groom}”.`} />
          <Text label="Hashtag" value={c.hashtag} onChange={(v) => up((d) => { d.hashtag = v; })} hint="Leave empty to hide it." />
        </Grid>
      </Card>
      <Card title="Name artwork">
        <p className="db-hint">The gold lettering of her name. It is a picture, so changing the name above does not change it: upload a new one, or remove both to show the typed name.</p>
        <Grid>
          <PhotoPicker label="On light backgrounds (invitation card)" value={c.nameImage} enabled={connected} keepPng maxEdge={1600} library={false}
            onChange={(v) => up((d) => { d.nameImage = v; if (d.nameImageLight === def.nameImageLight) d.nameImageLight = ""; })} hint="A PNG with a see-through background." />
          <PhotoPicker label="On the sea and photos (loading screen, top photo)" value={c.nameImageLight} enabled={connected} keepPng maxEdge={1600} library={false}
            onChange={(v) => up((d) => { d.nameImageLight = v; })} hint="A brighter version. Empty = the same picture as the other one." />
        </Grid>
        {(c.nameImage !== def.nameImage || c.nameImageLight !== def.nameImageLight) && (
          <button type="button" className="db-btn db-btn-ghost" onClick={() => up((d) => { d.nameImage = def.nameImage; d.nameImageLight = def.nameImageLight; })}>Original artwork</button>
        )}
      </Card>
      <Card title="Date">
        <Grid>
          <Text label="Start: date & time (Philippine time)" type="datetime-local" value={toLocal(c.dateISO)}
            onChange={(v) => { if (v) up((d) => moveDate(d, v)); }} hint="Drives the countdown and calendars, and moves the end and the venue’s time with it." />
          <Text label="End: date & time" type="datetime-local" value={c.endISO ? toLocal(c.endISO) : ""}
            onChange={(v) => up((d) => { d.endISO = v ? fromLocal(v) : ""; })}
            hint={c.endISO && Date.parse(c.endISO) <= Date.parse(c.dateISO) ? "This is before the start." : "Used when guests add it to their calendar."} />
          <Text label="Date as written" value={c.dateLabel} onChange={(v) => up((d) => { d.dateLabel = v; })} hint="Filled in automatically when you change the date." />
        </Grid>
        <p className="db-hint">Sentences you wrote yourself (the FAQs, the RSVP message, About the Debutante and the sharing description) keep their old date. Change those in their own tabs.</p>
      </Card>
      <Card title="Monogram">
        <Grid>
          <PhotoPicker label="Monogram image" value={c.monogramImage} enabled={connected} keepPng maxEdge={1200} library={false}
            onChange={(v) => up((d) => { d.monogramImage = v || def.monogramImage; })}
            hint="A PNG with a see-through background, shown in its own colors. The envelope’s seal is in Opening." />
          <div>
            <Grid>
              <Text label="Initial 1" value={c.monogram[0]} onChange={(v) => up((d) => { d.monogram[0] = v; })} />
              <Text label="Initial 2" value={c.monogram[1]} onChange={(v) => up((d) => { d.monogram[1] = v; })} />
            </Grid>
            <small className="db-hint">Used for screen readers.</small>
          </div>
        </Grid>
      </Card>
      <Card title="Sharing preview">
        <Grid>
          <Text label="Page title" value={c.meta.title} onChange={(v) => up((d) => { d.meta.title = v; })} />
          <Text label="Description" value={c.meta.description} onChange={(v) => up((d) => { d.meta.description = v; })} />
          <div className="db-wide">
            <PhotoPicker label="Link preview image (1200 × 630)" value={c.meta.image ?? ""} enabled={connected} maxEdge={1200}
              onChange={(v) => up((d) => { d.meta.image = v || def.meta.image; })}
              hint="Shown when the link is shared in Messenger, Viber, WhatsApp and iMessage. Apps cache previews, so changes can take a while to appear." />
          </div>
        </Grid>
      </Card>
    </Section>
  );
}
