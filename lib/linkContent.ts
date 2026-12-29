// What a custom link shows: the site's content cut down to the choices made for that link (dashboard → Custom Links).
// Runs on the server before the content is sent, so what is left out never reaches the guest's browser.
import { honoree, slugify, type Wedding } from "./wedding";
import { weekdayOf } from "./date";
import { findLink, showsPart, type PageLink } from "./links";
import type { SectionKey } from "./sections";

/** site: whether the main page shows it. */
export type Part = { key: string; label: string; site: boolean };
const named = <T,>(kind: string, items: T[] | undefined, name: (x: T) => string | undefined, site: (x: T) => boolean = () => true): Part[] => {
  const seen = new Set<string>();
  return (items ?? []).map((x) => ({ key: partKey(kind, name(x)), label: (name(x) ?? "").trim(), site: site(x) }))
    .filter((p) => p.label && !seen.has(p.key) && seen.add(p.key));
};
const partKey = (kind: string, name: string | undefined) => `${kind}/${slugify(name ?? "")}`;
const account = (a: { bank: string; accountName: string }) => [a.bank, a.accountName].filter(Boolean).join(" · ");

/** The things inside each section that a link can show or leave out one by one. */
export function sectionParts(w: Wedding): Partial<Record<SectionKey, Part[]>> {
  return {
    venues: named("schedule", w.schedule, (x) => x.label),
    story: named("story", w.loveStory?.chapters, (x) => x.title),
    playlist: named("song", w.playlist?.songs, (x) => x.title),
    stay: named("hotel", w.accommodation?.hotels, (x) => x.name, (x) => !x.hidden),
    explore: named("spot", w.explore?.spots, (x) => x.name, (x) => !x.hidden),
    dresscode: named("dress", w.dressCode?.groups, (x) => x.title, (x) => !x.hidden && w.dressCode.showGroups !== false),
    reminders: named("faq", w.reminders?.items, (x) => x.title),
    gifts: named("gift", w.gifts?.accounts, account),
    snap: ([["scan", "QR code"], ["share", "Share buttons"], ["uploads", "Photo uploads"]] as const)
      .map(([k, label]) => ({ key: `snap/${k}`, label, site: w.snap?.[k] !== false })),
    // one switch each: the whole section
    moments: [{ key: "moments/wall", label: "Shared moments", site: w.moments?.enabled !== false }],
    wishes: [{ key: "wishes/wall", label: "Wishes wall", site: w.rsvp.showWishes !== false }],
  };
}

/** Details on the two opening screens (the envelope, then the top photo) a link can show or leave out. */
export function screenParts(w: Wedding): { title: string; icon: "opening" | "photos"; parts: Part[] }[] {
  const o = w.opening;
  const envelope: [string, string, boolean][] = [
    ["date", "Date", true], ["time", "Time", o.showTime !== false], ["venue", "Venue", o.showVenue !== false],
    ["countdown", "Countdown", o.countdown !== false],
    ...(w.hashtag ? [["hashtag", "Hashtag", o.showHashtag !== false] as [string, string, boolean]] : []),
  ];
  const hero: [string, string][] = [["date", "Date"], ["time", "Time"], ["venue", "Venue"], ["countdown", "Countdown"], ["rsvp", "RSVP button"]];
  return [
    { title: "Opening envelope", icon: "opening", parts: envelope.map(([k, label, site]) => ({ key: `envelope/${k}`, label, site })) },
    { title: "Hero (top photo)", icon: "photos", parts: hero.map(([k, label]) => ({ key: `hero/${k}`, label, site: true })) },
  ];
}

/** "6:00 PM" → "18:00"; null when it isn't written as a time. */
function clock(time: string): string | null {
  const m = /(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m/i.exec(time ?? "");
  if (!m) return null;
  const h = (Number(m[1]) % 12) + (m[3].toLowerCase() === "p" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`;
}

/** Moments of the Order of the Day outside the chosen part: before the reception starts, or from then on. */
export function scheduleOutside(w: Wedding, only: PageLink["only"]): string[] {
  const start = clock(w.reception.time);
  if (!only || !start) return [];
  return w.schedule.filter((s) => {
    const t = clock(s.time);
    return !!t && (only === "ceremony" ? t >= start : t < start);
  }).map((s) => partKey("schedule", s.label));
}

export function applyLink<T extends Wedding>(site: T, link: PageLink): T {
  const w: T = structuredClone(site);
  const show = (key: string, onSite = true) => showsPart(link, key, onSite);
  const keep = <X extends object>(kind: string, items: X[] | undefined, name: (x: X) => string | undefined, onSite: (x: X) => boolean = () => true) =>
    (items ?? []).filter((x) => show(partKey(kind, name(x)), onSite(x))).map((x) => ("hidden" in x ? { ...x, hidden: false } : x));

  w.layout = { ...w.layout, hidden: [...(link.hidden ?? [])], order: link.order?.length ? [...link.order] : w.layout.order };
  w.schedule = keep("schedule", w.schedule, (x) => x.label);
  w.loveStory.chapters = keep("story", w.loveStory.chapters, (x) => x.title);
  w.playlist.songs = keep("song", w.playlist.songs, (x) => x.title);
  w.accommodation.hotels = keep("hotel", w.accommodation.hotels, (x) => x.name, (x) => !x.hidden);
  w.explore.spots = keep("spot", w.explore.spots, (x) => x.name, (x) => !x.hidden);
  const looks = w.dressCode.showGroups !== false;
  w.dressCode.groups = keep("dress", w.dressCode.groups, (x) => x.title, (x) => looks && !x.hidden);
  w.dressCode.showGroups = w.dressCode.groups.length > 0;
  w.reminders.items = keep("faq", w.reminders.items, (x) => x.title);
  w.gifts.accounts = keep("gift", w.gifts.accounts, account);
  for (const k of ["scan", "share", "uploads"] as const) w.snap[k] = show(`snap/${k}`, w.snap[k] !== false);
  w.moments.enabled = show("moments/wall", w.moments.enabled !== false);
  w.rsvp.showWishes = show("wishes/wall", w.rsvp.showWishes !== false);

  const o = w.opening = { ...w.opening };
  o.showTime = show("envelope/time", o.showTime !== false);
  o.showVenue = show("envelope/venue", o.showVenue !== false);
  o.countdown = show("envelope/countdown", o.countdown !== false);
  o.showHashtag = show("envelope/hashtag", o.showHashtag !== false);

  if (link.rsvp === "input" || link.rsvp === "search") w.rsvp.mode = link.rsvp;

  const only = link.only === "ceremony" || link.only === "reception" ? link.only : undefined;
  if (only) {
    const { ceremony, reception } = site;
    const chosen = structuredClone(site[only]);
    // same place and no photos of its own: the other part's photos show it just as well
    if (!chosen.images?.length && ceremony.name.trim() === reception.name.trim()) chosen.images = [...((only === "reception" ? ceremony : reception).images ?? [])];
    const starts = clock(reception.time);
    // both hold the chosen part: the envelope, top photo, calendar and footer then all speak of that one
    w.ceremony = chosen;
    w.reception = structuredClone(chosen);
    if (only === "reception" && starts) w.dateISO = site.dateISO.replace(/T\d{2}:\d{2}/, `T${starts}`);
    if (only === "ceremony") w.endISO = starts ? site.dateISO.replace(/T\d{2}:\d{2}/, `T${starts}`) : "";
    o.cardNote = "";
    o.showReception = false;
    w.meta.description = `${honoree(w)} joyfully invites you to the ${only} on ${weekdayOf(w)}, ${w.dateLabel}${chosen.time ? `, ${chosen.time}` : ""}${chosen.name ? ` at ${chosen.name}` : ""}.`;
  }
  w.page = { slug: link.slug, only, off: (link.off ?? []).filter((k) => /^(envelope|hero)\//.test(k)) };
  return w;
}

/** The content behind an address: the link's own version when `slug` is a custom link, else the site's. */
export function contentFor<T extends Wedding>(site: T, slug: unknown): T {
  const link = typeof slug === "string" ? findLink(site.links, slug) : undefined;
  return link ? applyLink(site, link) : site;
}
