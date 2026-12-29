"use client";
import { useState } from "react";
import type { Wedding } from "@/lib/wedding";
import { Card, Grid, ObjectList, PhotoGrid, Section, Text } from "./fields";
import { SlotEditor } from "./OpeningEditor";

type Up = (fn: (d: Wedding) => void) => void;
type Part = "ceremony" | "reception";

/** Dashboard → Venue & Programme. The site shows one card while both parts have the same place, so one place is edited once. */
export default function VenuesEditor({ c, up, connected }: { c: Wedding; up: Up; connected: boolean }) {
  const [two, setTwo] = useState(() => c.ceremony.name.trim() !== c.reception.name.trim());
  const both: Part[] = ["ceremony", "reception"];

  const card = (parts: Part[], title: string) => {
    const v = c[parts[0]];
    const set = (patch: Partial<Wedding["ceremony"]>) => up((d) => { for (const k of parts) Object.assign(d[k], structuredClone(patch)); });
    return (
      <Card key={parts[0]} title={title}>
        <Grid>
          <Text label="Label on the card" value={v.label} onChange={(label) => set({ label })} hint="e.g. Reception" />
          <Text label="Venue name" value={v.name} onChange={(name) => set({ name })} />
          <Text label="Address / area" value={v.address} onChange={(address) => set({ address })} />
          <Text label="Time" value={v.time} onChange={(time) => set({ time })} />
          <Text label="Google Maps link" value={v.mapUrl} onChange={(mapUrl) => set({ mapUrl })} hint="Also makes the QR code." />
          <Text label="Waze link" value={v.wazeUrl ?? ""} onChange={(wazeUrl) => set({ wazeUrl })} />
        </Grid>
        <PhotoGrid label="Venue photos (slideshow)" items={[...new Set(parts.flatMap((k) => c[k].images ?? []))]} enabled={connected} prefer="landscape"
          onChange={(images) => set({ images })} hint="Landscape photos work best. One photo stays still; more turn one after another." />
      </Card>
    );
  };

  const choose = (v: boolean) => {
    if (v === two) return;
    if (!v && !window.confirm("Use the reception’s place and time for the whole celebration? The first venue’s details are replaced.")) return;
    // one place: both parts hold the same details. Two places: the first starts as a copy to fill in.
    up((d) => {
      if (v) d.ceremony = { ...d.ceremony, label: "Ceremony", name: "", address: "", mapUrl: "", wazeUrl: "", images: [] };
      else d.ceremony = { ...structuredClone(d.reception), image: d.ceremony.image };
    });
    setTwo(v);
  };

  return (
    <Section id="venues" title="Venue & Programme" desc="Where and when the celebration is, and what happens that night. The section titles are in Titles & Wording.">
      <Card>
        <span className="db-label">Where it takes place</span>
        <div className="db-seg db-rsvp-mode">
          <button type="button" className={two ? "" : "on"} aria-pressed={!two} onClick={() => choose(false)}>One place</button>
          <button type="button" className={two ? "on" : ""} aria-pressed={two} onClick={() => choose(true)}>Two places</button>
        </div>
        <p className="db-hint">{two ? "Two cards: for example a Mass first, then the reception." : "One card with the place, time, map and photos."}</p>
      </Card>
      {two ? <>{card(["ceremony"], "First venue")}{card(["reception"], "Second venue")}</> : card(["reception", "ceremony"], "Venue")}
      <Card title="Programme">
        <ObjectList label="Moments" items={c.schedule} onChange={(v) => up((d) => { d.schedule = v; })} addLabel="Add moment"
          make={() => ({ time: "", label: "", place: "", note: "" })} titleOf={(it) => it.label} subOf={(it) => it.time}
          fields={[{ key: "time", label: "Time or number", hint: "A clock time (5:30 PM) shows at the top; a number (18) becomes a pearl card." }, { key: "label", label: "Moment" }, { key: "place", label: "Small line below", wide: true }, { key: "note", label: "Note (optional)", wide: true }]} />
      </Card>
      <Card title="Photo behind the programme title">
        <SlotEditor c={c} slot="schedule" up={up} connected={connected} />
      </Card>
    </Section>
  );
}
