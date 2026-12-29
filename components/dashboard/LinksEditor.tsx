"use client";
import { useState } from "react";
import { SECTIONS, normalizeOrder, type SectionKey } from "@/lib/sections";
import { cleanSlug, linkProblem, nextSlug, showsPart, withParts, type PageLink } from "@/lib/links";
import { applyLink, scheduleOutside, screenParts, sectionParts, type Part } from "@/lib/linkContent";
import { autoHiddenSections } from "@/lib/autoHidden";
import type { Wedding } from "@/lib/wedding";
import { Card, Section } from "./fields";
import { Icon, type IconName } from "./icons";
import { copy } from "./ShareInvite";

const ICONS: Partial<Record<SectionKey, IconName>> = {
  savedate: "rsvp", video: "video", playlist: "music", story: "story", venues: "venues", stay: "stay", explore: "venues", dresscode: "dress",
  entourage: "entourage", gallery: "photos", snap: "snap", moments: "photos", invitation: "invites", rsvp: "check", wishes: "chat", reminders: "messages",
  thanks: "couple", gifts: "gifts",
};

type Props = {
  w: Wedding;
  links: PageLink[];
  /** the links as last saved: only these open yet */
  saved: PageLink[];
  /** sections switched off in Page Layout: a new link starts with the same ones off */
  siteHidden: string[]; order: string[];
  origin: string;
  onChange: (links: PageLink[]) => void;
};

/** Extra links to the invitation (/inviteOne, /inviteTwo, …), each with its own choice of sections. */
export default function LinksEditor({ w, links, saved, siteHidden, order, origin, onChange }: Props) {
  const [open, setOpen] = useState<number | null>(links.length === 1 ? 0 : null);
  const [copied, setCopied] = useState<number | null>(null);
  // the letter only exists on a guest's personal link
  const sectionsOf = (l: PageLink) => normalizeOrder(l.order?.length ? l.order : order).filter((k) => k !== "letter").map((k) => SECTIONS.find((s) => s.key === k)!);
  const [sorting, setSorting] = useState(false);
  const parts = sectionParts(w);

  const set = (i: number, patch: Partial<PageLink>) => onChange(links.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const add = () => { onChange([...links, { slug: nextSlug(links), hidden: [...siteHidden] }]); setOpen(links.length); };
  const remove = (i: number) => {
    if (!window.confirm(`Delete /${links[i].slug}? Once you save, guests who have this link can no longer open it.`)) return;
    onChange(links.filter((_, k) => k !== i));
    setOpen(null);
  };
  // moments and wishes are one switch each; the others open to a list
  const single = (key: SectionKey) => key === "moments" || key === "wishes";
  /** How a section stands on this link. empty: why it has nothing to show there yet. */
  const stateOf = (l: PageLink, key: SectionKey, auto: Record<string, string>) => {
    const inside = parts[key] ?? [];
    const none = inside.length > 0 && !inside.some((p) => showsPart(l, p.key, p.site));
    const on = !l.hidden.includes(key) && !(none && (single(key) || !!auto[key]));
    return { on, empty: on && auto[key] ? auto[key].replace(/^Not on the site — /, "Nothing to show yet — ") : "" };
  };
  // switching a section on works whatever the main page does: if everything inside is off there, all of it is switched on here
  const turnOn = (l: PageLink, key: SectionKey): PageLink => {
    const inside = parts[key] ?? [];
    const next = { ...l, hidden: l.hidden.filter((h) => h !== key) };
    return inside.some((p) => showsPart(l, p.key, p.site)) ? next : withParts(next, inside.map((p) => p.key), true);
  };
  const toggle = (i: number, key: SectionKey, on: boolean) =>
    set(i, on ? { ...links[i], hidden: [...links[i].hidden, key] } : turnOn(links[i], key));
  const togglePart = (i: number, p: Part) => set(i, withParts(links[i], [p.key], !showsPart(links[i], p.key, p.site)));
  // one part of the day: the Order of the Day follows it (each moment can still be switched by hand)
  const followDay = (l: PageLink, only: PageLink["only"]): PageLink => {
    const rest = (list?: string[]) => (list ?? []).filter((k) => !k.startsWith("schedule/"));
    return { ...l, only, on: rest(l.on), off: [...rest(l.off), ...scheduleOutside(w, only)] };
  };
  const sameAsMain = (l: PageLink): PageLink => {
    const keys = new Set(Object.values(parts).flat().map((p) => p.key));
    const rest = (list?: string[]) => (list ?? []).filter((k) => !keys.has(k));
    return followDay({ ...l, order: undefined, hidden: [...siteHidden], on: rest(l.on), off: rest(l.off) }, l.only);
  };
  const rsvpLabel = (m: PageLink["rsvp"]) => ((m ?? w.rsvp.mode) === "search" ? "Search guest list" : "Input name");
  const copyUrl = async (i: number, url: string) => { if (await copy(url)) { setCopied(i); setTimeout(() => setCopied(null), 1600); } };

  return (
    <Section id="links" title="Custom Links" desc="Make extra links to your invitation and choose which sections each one shows. Your main link stays the same.">
      <button type="button" className="db-btn db-btn-primary db-links-add" onClick={add}><Icon name="plus" size={16} />Generate new link</button>
      {!links.length && (
        <div className="db-links-empty">
          <Icon name="links" size={26} />
          <strong>No links yet</strong>
          <p>Make one for guests invited to the reception only, for example. The first will be <b>/inviteOne</b>, and you can rename it.</p>
        </div>
      )}

      {links.map((l, i) => {
        const problem = linkProblem(links, i);
        const live = !problem && saved.some((s) => s.slug.toLowerCase() === l.slug.toLowerCase());
        const url = `${origin}/${l.slug}`;
        const sections = sectionsOf(l);
        const auto = autoHiddenSections(applyLink(w, l));
        const states = new Map(sections.map((s) => [s.key, stateOf(l, s.key, auto)]));
        const shown = [...states.values()].filter((x) => x.on && !x.empty).length;
        const rsvpOn = states.get("rsvp")?.on;
        return (
          <Card key={i}>
            <div className="db-links-head">
              <label className="db-links-slug">
                <span>{origin.replace(/^https?:\/\//, "")}/</span>
                <input value={l.slug} onChange={(e) => set(i, { slug: cleanSlug(e.target.value) })} aria-label="Link address" aria-invalid={!!problem}
                  autoCapitalize="off" autoCorrect="off" spellCheck={false} />
              </label>
              <div className="db-links-actions">
                <button type="button" className="db-btn" disabled={!!problem} onClick={() => copyUrl(i, url)}>
                  <Icon name={copied === i ? "check" : "copy"} size={16} />{copied === i ? "Copied" : "Copy"}
                </button>
                {live && <a className="db-btn" href={`/${l.slug}`} target="_blank" rel="noopener noreferrer" title="Shows the last saved version"><Icon name="eye" size={16} />View</a>}
                <button type="button" className="db-btn db-btn-ghost" onClick={() => remove(i)} aria-label={`Delete /${l.slug}`} title="Delete this link"><Icon name="trash" size={16} /></button>
              </div>
            </div>
            {problem ? <p className="db-links-warn" role="alert">{problem}</p>
              : !live && <p className="db-links-warn">Press <b>Save</b> to make this link work.</p>}

            <button type="button" className="db-links-toggle" aria-expanded={open === i} onClick={() => { setOpen(open === i ? null : i); setSorting(false); }}>
              <span className="db-links-sum">
                <span><Icon name="venues" size={14} />{l.only ? `${w[l.only].label} only` : "Venue & Programme"}</span>
                <span><Icon name="layout" size={14} />{shown} of {sections.length} sections</span>
                {rsvpOn && <span><Icon name="rsvp" size={14} />{rsvpLabel(l.rsvp)}</span>}
              </span>
              <span className="db-links-edit">{open === i ? "Close" : "Edit"}<Icon name={open === i ? "up" : "down"} size={16} /></span>
            </button>
            {open === i && (
              <>
                <Choice label="Invited to" value={l.only} onChange={(v) => set(i, followDay(l, v))}
                  options={[[undefined, "Both"], ["ceremony", "Ceremony only"], ["reception", "Reception only"]]}
                  hint={l.only && <>The whole page shows only the {l.only} time and place. Text you wrote yourself, like FAQs and messages, may still mention the {l.only === "ceremony" ? "reception" : "ceremony"}.</>} />
                <span className="db-label">Opening screens</span>
                <div className="db-links-grid db-links-screens">
                  {screenParts(w).map((g) => (
                    <Row key={g.title} icon={g.icon} title={g.title} sub={countText(g.parts, l)}>
                      <Parts parts={g.parts} link={l} onToggle={(p) => togglePart(i, p)} />
                    </Row>
                  ))}
                </div>
                <div className="db-links-quick">
                  <span className="db-label">Sections</span>
                  <button type="button" className="db-chip" onClick={() => set(i, sections.reduce((x, s) => turnOn(x, s.key), l))}>Show all</button>
                  <button type="button" className="db-chip" onClick={() => set(i, { hidden: sections.map((s) => s.key) })}>Hide all</button>
                  <button type="button" className="db-chip" onClick={() => set(i, sameAsMain(l))}>Same as main</button>
                </div>
                <button type="button" className={`db-btn db-links-sort ${sorting ? "db-btn-primary" : ""}`} aria-pressed={sorting} onClick={() => setSorting(!sorting)}>
                  <Icon name={sorting ? "check" : "sort"} size={16} />{sorting ? "Done" : "Change order"}
                </button>
                {l.order && !sorting && <span className="db-links-own">This link has its own order.</span>}
                {sorting ? (
                  <OrderList items={sections.map((s) => ({ key: s.key, icon: ICONS[s.key] ?? "layout", muted: !states.get(s.key)!.on, label: s.key === "venues" && l.only ? w[l.only].label : s.label }))}
                    own={!!l.order} onReset={() => set(i, { order: undefined })} onChange={(keys) => set(i, { order: keys })} />
                ) : <div className="db-links-grid">
                  {sections.map((s) => {
                    const { on, empty } = states.get(s.key)!;
                    const inside = single(s.key) ? [] : parts[s.key] ?? [];
                    const isRsvp = s.key === "rsvp";
                    return (
                      <Row key={s.key} icon={ICONS[s.key] ?? "layout"} title={s.key === "venues" && l.only ? w[l.only].label : s.label} muted={!on || !!empty}
                        sub={empty || (!on ? "Hidden" : isRsvp ? `Reply by: ${rsvpLabel(l.rsvp)}` : inside.length ? countText(inside, l, s.key === "venues" ? "moments" : undefined) : undefined)}
                        control={
                          <label className="db-switch">
                            <input type="checkbox" checked={on} onChange={() => toggle(i, s.key, on)} aria-label={`Show ${s.label} on /${l.slug}`} />
                            <span />
                          </label>
                        }>
                        {!on ? null : isRsvp ? (
                          <Choice label="How guests reply" value={l.rsvp} onChange={(v) => set(i, { rsvp: v })}
                            options={[[undefined, "Same as main"], ["input", "Input name"], ["search", "Search list"]]}
                            hint={(l.rsvp ?? w.rsvp.mode) === "search" ? "Only names on your guest list can reply." : `Anyone with this link can reply by typing their name, up to ${w.rsvp.maxGuests} guest${w.rsvp.maxGuests === 1 ? "" : "s"} each.`} />
                        ) : inside.length ? <Parts parts={inside} link={l} onToggle={(p) => togglePart(i, p)} /> : null}
                      </Row>
                    );
                  })}
                </div>}
                <p className="db-hint">The envelope, the top photo and the footer always show. You can switch on sections that are off on the main page. The wording stays the same.</p>
              </>
            )}
          </Card>
        );
      })}
    </Section>
  );
}

/** The sections in their order on this link: arrows everywhere, drag on a computer. */
function OrderList({ items, own, onChange, onReset }: {
  items: { key: string; label: string; icon: IconName; muted: boolean }[]; own: boolean; onChange: (keys: string[]) => void; onReset: () => void;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const end = () => { setDrag(null); setOver(null); };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const keys = items.map((x) => x.key);
    keys.splice(to, 0, ...keys.splice(from, 1));
    onChange(keys);
  };
  return (
    <>
      <p className="db-hint db-links-sorthint">Use the arrows, or drag on a computer. Only this link changes.{own && <> <button type="button" onClick={onReset}>Use the main page’s order</button></>}</p>
      <ol className="db-links-order">
        {items.map((x, i) => (
          <li key={x.key} draggable className={`${x.muted ? "is-off" : ""} ${drag === i ? "is-drag" : ""} ${drag !== null && over === i && drag !== i ? (drag < i ? "is-after" : "is-before") : ""}`}
            onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = "move"; }}
            onDragOver={(e) => { e.preventDefault(); setOver(i); }}
            onDrop={(e) => { e.preventDefault(); if (drag !== null) move(drag, i); end(); }}
            onDragEnd={end}>
            <b>{i + 1}</b>
            <i className="db-links-ic"><Icon name={x.icon} size={18} /></i>
            <span className="db-links-name">{x.label}{x.muted && <small>Hidden</small>}</span>
            <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${x.label} up`}><Icon name="up" size={18} /></button>
            <button type="button" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label={`Move ${x.label} down`}><Icon name="down" size={18} /></button>
          </li>
        ))}
      </ol>
    </>
  );
}

/** A small row of buttons where one is chosen. */
function Choice<T extends string>({ label, value, options, onChange, hint }: {
  label: string; value: T | undefined; options: [T | undefined, string][]; onChange: (v: T | undefined) => void; hint?: React.ReactNode;
}) {
  return (
    <div className="db-links-choice" role="group" aria-label={label}>
      <span className="db-label">{label}</span>
      <div className="db-seg">
        {options.map(([v, t]) => <button key={t} type="button" className={value === v ? "on" : ""} aria-pressed={value === v} onClick={() => onChange(v)}>{t}</button>)}
      </div>
      {hint && <small className="db-hint">{hint}</small>}
    </div>
  );
}

const countText = (parts: Part[], l: PageLink, what = "") =>
  `Showing ${parts.filter((p) => showsPart(l, p.key, p.site)).length} of ${parts.length}${what && ` ${what}`}`;

/** One line: icon, name and what is chosen. Tapping it opens the choices inside, if there are any. */
function Row({ icon, title, sub, muted, control, children }: { icon: IconName; title: string; sub?: string; muted?: boolean; control?: React.ReactNode; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const text = <><i className="db-links-ic"><Icon name={icon} size={18} /></i><span className="db-links-name">{title}{sub && <small>{sub}{children && <Icon name={open ? "up" : "down"} size={13} />}</small>}</span></>;
  return (
    <div className={`db-links-row ${muted ? "is-off" : ""} ${open && children ? "is-open" : ""}`}>
      <div className="db-links-main">
        {children ? <button type="button" className="db-links-open" aria-expanded={open} onClick={() => setOpen(!open)}>{text}</button> : <div className="db-links-open">{text}</div>}
        {control}
      </div>
      {open && children}
    </div>
  );
}

/** A checkbox for each thing that can be shown or left out. */
function Parts({ parts, link, onToggle }: { parts: Part[]; link: PageLink; onToggle: (p: Part) => void }) {
  return (
    <div className="db-links-parts">
      {parts.map((p) => (
        <label key={p.key} className="db-check">
          <input type="checkbox" checked={showsPart(link, p.key, p.site)} onChange={() => onToggle(p)} /><span>{p.label}{!p.site && <small> · off on the main page</small>}</span>
        </label>
      ))}
    </div>
  );
}
