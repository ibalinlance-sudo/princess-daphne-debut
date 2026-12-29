import type { Metadata } from "next";
import { headers } from "next/headers";
import { honoreeFull, honoree, defaultWedding, findInvite, type Wedding } from "./wedding";
import { weekdayOf } from "./date";

// Link previews need absolute URLs. Set NEXT_PUBLIC_SITE_URL to the live address (e.g. https://chanandpia.com);
// on Vercel the production domain is picked up automatically.
// An address typed without its https:// (e.g. "localhost:3000") still works.
const withScheme = (u: string | undefined) => !u ? "" : /^https?:\/\//i.test(u) ? u : `${/^(localhost|127\.)/.test(u) ? "http" : "https"}://${u}`;
const LOCAL = /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[)/i;
const own = withScheme(process.env.NEXT_PUBLIC_SITE_URL?.trim());
export const siteUrl =
  (LOCAL.test(own) ? "" : own) || // "localhost" left in the live site's settings would point every preview at nowhere
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
const abs = (u: string, base = siteUrl) => new URL(u, base).toString();
/** The site's public address; when none is set, the address this page was asked for (so previews work on any host). */
export async function publicUrl(): Promise<string> {
  if (!LOCAL.test(siteUrl)) return siteUrl;
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return siteUrl;
  const proto = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() || (LOCAL.test(`http://${host}`) ? "http" : "https");
  return `${proto === "http" ? "http" : "https"}://${host}`;
}
// earlier template defaults that dashboard saves may still hold: they mean "the default preview" now
const LEGACY_IMAGES = new Set(["/og/save-the-date.jpg", "/og/link-preview.jpg"]);

/** The link preview (Messenger, Viber, WhatsApp, Telegram, iMessage…) for the site, or for one guest's personal link.
 *  `extra`: one of the dashboard's Custom Links (/inviteOne). */
export function shareMeta(w: Wedding, to?: string | null, extra = false, base = siteUrl): Metadata {
  // the old template default counts as "not chosen", so an earlier dashboard save still gets the new preview
  const chosen = w.meta.image && !LEGACY_IMAGES.has(w.meta.image) ? w.meta.image : "";
  const img = chosen || defaultWedding.meta.image || w.photos.slots.hero.d || w.photos.slots.hero.m;
  const couple = `${honoree(w)}`;
  const invite = findInvite(w, to ?? null);
  const nick = invite ? invite.nickname.trim() || invite.name.trim().split(/\s+/)[0] : "";

  // a personal link keeps the question a surprise: it only says there is one, just for them
  const title = invite ? `${nick}, ${couple} has a special question for you` : w.meta.title;
  const description = invite
    ? `I’m turning eighteen! Join me on ${weekdayOf(w)}, ${w.dateLabel}. Open your personal invitation from ${couple}.`
    : w.meta.description;
  const alt = `${couple} — 18th birthday debut · ${weekdayOf(w)}, ${w.dateLabel}${w.ceremony.time ? `, ${w.ceremony.time}` : ""} · ${w.ceremony.name}`;
  const type = img?.endsWith(".png") ? "image/png" : img?.endsWith(".webp") ? "image/webp" : "image/jpeg";
  // the built-in picture's real size; any other picture is declared at the usual 1200×630
  const own = img === defaultWedding.meta.image;
  const [width, height] = own ? [defaultWedding.meta.imageWidth, defaultWedding.meta.imageHeight] : [1200, 630];
  const images = img ? [{ url: abs(img, base), secureUrl: abs(img, base), width, height, alt, type }] : [];

  return {
    title, description,
    // personal and custom links: no og:url / canonical (Next would strip the ?to=, and Messenger would then fetch the plain
    // site's preview instead); apps use the shared link itself. They're also kept out of search engines.
    robots: invite || extra ? { index: false, follow: false } : null,
    alternates: { canonical: invite || extra ? null : "/" },
    openGraph: { type: "website", ...(invite || extra ? {} : { url: abs("/", base) }), siteName: `${couple} · Debut`, locale: "en_PH", title, description, images },
    twitter: { card: "summary_large_image", title, description, images: img ? [{ url: abs(img, base), alt }] : [] },
  };
}

/** schema.org Event for search engines: the ceremony, with the reception venue as a second location (one place when they match). */
export function eventJsonLd(w: Wedding) {
  const couple = `${honoree(w)}`;
  const place = (v: { name: string; address: string; mapUrl?: string }) => ({ "@type": "Place", name: v.name, address: v.address, ...(v.mapUrl ? { hasMap: v.mapUrl } : {}) });
  const sameVenue = w.ceremony.name.trim() === w.reception.name.trim();
  const img = (w.meta.image && !LEGACY_IMAGES.has(w.meta.image) ? w.meta.image : defaultWedding.meta.image) || w.photos.slots.hero.d || w.photos.slots.hero.m;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${couple}’s 18th Birthday Debut`,
    description: w.meta.description,
    startDate: w.dateISO,
    ...(w.endISO ? { endDate: w.endISO } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: sameVenue ? place(w.ceremony) : [place(w.ceremony), place(w.reception)],
    isAccessibleForFree: true,
    inLanguage: "en",
    image: img ? [abs(img)] : undefined,
    url: abs("/"),
    organizer: { "@type": "Person", name: `${honoreeFull(w) || honoree(w)}`, url: abs("/") },
  };
}
