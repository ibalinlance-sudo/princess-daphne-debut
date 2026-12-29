import { DEFAULT_ORDER } from "./sections";
import { WORD_DEFAULTS } from "./words";
import { debutInvites, debutRoles } from "./debutCourt";
import type { PageLink } from "./links";
import type { Backgrounds } from "./backgrounds";
import type { CustomFont, FontRole, Sizes } from "./theme";
import type { PlanItem, PlanTable } from "./floorPlan";
import { LINER_DEFAULT, type CornerArt, type CornerPicture, type EnvFill, type EnvPicture, type DecorSpot } from "./opening";
// ─────────────────────────────────────────────────────────────
//  ALL INVITATION CONTENT LIVES HERE — edit this file per client.
// ─────────────────────────────────────────────────────────────

export const defaultWedding = {
  // The debutante. The template stores two names; `bride` stays empty for a debut (see honoree() below).
  groom: "Princess Daphne",
  bride: "",
  groomFull: "Princess Daphne O. Diesto",
  brideFull: "",
  nickname: "Daphne", // what she is called in a sentence ("a message for Daphne"); "" = the short name
  monogram: ["P", "D"] as [string, string],
  monogramImage: "/monogram/monogram-web.webp", // the pearl shell, always shown in its own colours (made from monogram.png)
  // her name as lettering (loading screen, envelope card, hero), made from "debutant name.png"; "" = typed name instead
  nameImage: "/monogram/couple-name.webp",
  nameImageLight: "/monogram/couple-name-light.webp", // brighter gold, for dark water and photos; "" = nameImage
  hashtag: "", // "" hides it

  // ISO date with Philippine timezone offset (+08:00)
  dateISO: "2027-01-15T17:30:00+08:00",
  dateLabel: "January 15, 2027",
  endISO: "2027-01-15T22:00:00+08:00", // assumed end of the party (for calendars and search engines)

  meta: {
    siteUrl: "", // the live site's address, filled in by itself when the live dashboard saves (for the invitation's QR code)
    title: "Princess Daphne · Queen of Oceania · 18th Birthday Debut",
    description: "Join us as we celebrate the 18th birthday debut of Princess Daphne O. Diesto, a royal celebration beneath the sea. Friday, January 15, 2027, 5:30 PM at Padre Pio, Nature’s Village, Talisay City. Kindly RSVP on or before January 2, 2027.",
    image: "/og/princess-daphne-link.jpg", // link preview shown in Messenger, Viber, WhatsApp, iMessage…
    imageWidth: 1200,
    imageHeight: 630,
  },

  // Background music (loops after the envelope opens)
  music: "/audio/I%20See%20The%20Light%20(From%20Tangled%20).mp3",

  // One celebration, one place: the template's two venues hold the same details, so components/Venues.tsx shows one card.
  ceremony: {
    label: "Reception",
    name: "Padre Pio, Nature’s Village",
    address: "Talisay City, Negros Occidental",
    time: "5:30 PM",
    image: "ceremony",
    images: [] as string[],
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Nature%27s+Village+Resort+Talisay+City+Negros+Occidental",
    wazeUrl: "https://waze.com/ul?q=Nature%27s%20Village%20Resort%20Talisay%20City%20Negros%20Occidental&navigate=yes",
  },
  reception: {
    label: "Reception",
    name: "Padre Pio, Nature’s Village",
    address: "Talisay City, Negros Occidental",
    time: "5:30 PM",
    image: "reception",
    images: ["/images/details/reception.webp"] as string[],
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Nature%27s+Village+Resort+Talisay+City+Negros+Occidental",
    wazeUrl: "https://waze.com/ul?q=Nature%27s%20Village%20Resort%20Talisay%20City%20Negros%20Occidental&navigate=yes",
  },

  // Save the Date film (YouTube), shown right after the calendar. Paste any YouTube link in the dashboard.
  // thumbnail: picture shown before playing (empty = YouTube's own thumbnail)
  video: {
    url: "", // "" hides the section — paste the couple's film link in the dashboard
    thumbnail: "/images/landscape/debut%20(1).webp",
    eyebrow: "A little film for you",
    title: "Save the Date *Film*", // *stars* = the slanted part
  },

  // "About the Debutante": her story in chapters (when, title, text and a photo). Edit in the dashboard.
  loveStory: {
    eyebrow: "About the Debutante",
    title: "Meet Princess Daphne",
    intro: "Artist, athlete, eldest sister and dreamer. Here is a little of the girl we are celebrating.",
    chapters: [
      { when: "The debutante", title: "Simple and Very Creative", image: "/images/portrait/debut%20(6).webp",
        text: "Princess Daphne O. Diesto, Princess or Daphne to those who know her, is a simple and very creative girl. On January 16, 2027, she turns eighteen." },
      { when: "The artist", title: "A World on Paper", image: "/images/portrait/debut%20(8).webp",
        text: "She loves to sketch, draw and paint. Give her a blank page and a quiet afternoon, and she will fill it with color." },
      { when: "The athlete", title: "At Home in the Water", image: "/images/portrait/debut%20(4).webp",
        text: "Daphne is a long-distance swimmer. Her events are the 1500m, 800m and 400m freestyle, the 400m individual medley and the 200m butterfly. A celebration beneath the sea could not suit her better." },
      { when: "The eldest", title: "A Sister and a Student", image: "/images/portrait/debut%20(2).webp",
        text: "The eldest among her siblings, she is now studying Psychology at the University of St. La Salle in Bacolod." },
      { when: "January 15, 2027", title: "Queen of Oceania", image: "/images/portrait/debut%20(7).webp",
        text: "On the eve of her eighteenth birthday, she takes her place as Queen of Oceania, and we would love for you to be there." },
    ] as StoryChapter[],
  },

  // The evening's programme. Only the start time is set; the traditions show their number instead of a time.
  schedule: [
    { time: "5:30 PM", label: "Reception", place: "Padre Pio, Nature’s Village", icon: "shell" },
    { time: "18", label: "Kings’ Tridents", place: "Roses", icon: "trident" },
    { time: "18", label: "Sirens’ Lights", place: "Candles", icon: "siren-light" },
    { time: "18", label: "Abyss Treasures", icon: "treasure" },
    { time: "18", label: "Venom Drops", place: "Shots", icon: "venom" },
    { time: "18", label: "Blue Sea Gems", place: "Blue bills", icon: "gem" },
  ] as { time: string; label: string; place?: string; note?: string; icon?: string }[], // place = small line below; icon: picked from the label (lib/timeline.ts), or name one

  // Where to Stay: recommended hotels for out-of-town guests (the section hides itself when the list is empty)
  accommodation: {
    eyebrow: "For Our Out-of-Town Guests",
    title: "Where to Stay",
    intro: "",
    note: "",
    hotels: [] as Hotel[],
  },

  // "Explore": sights near the venue, for guests staying a day or two.
  explore: {
    eyebrow: "While You’re in Town",
    title: "Explore Talisay",
    intro: "Staying a little longer? Here are a few places nearby.",
    spots: [] as Spot[],
  },

  // Color motif for the guests' attire
  motif: [
    { name: "Coral", hex: "#EE8468" },
    { name: "Shades of Blue", hex: "#5A9FD6" },
    { name: "Shades of Purple", hex: "#A585BF" },
    { name: "Yellow", hex: "#F8D988" },
    { name: "Pink", hex: "#F1B3CC" },
  ],

  dressCode: {
    subtitle: "Queen of Oceania", // under the title; "" = none
    guideImage: "", // one attire illustration under the banner; "" = none
    showGuide: true,
    kind: "Our Color Motif", // heading above the color circles; "" = none
    showMotif: true, // the color circles
    // one item per line = a bulleted list; a line in CAPITALS = its heading. "" = none
    intro: "Come dressed in the colors of the reef: coral, shades of blue, shades of purple, yellow and pink.",
    showGroups: true,
    layout: "cards" as "cards" | "accordion", // cards: every look shown at once; accordion: tap a title to open it
    groups: [] as DressGroup[],
  },

  // Personal letter shown when the link has ?to=<slug> (slug = full name, lowercased, dashes).
  // See /invites for every guest's personal link. The Entourage section is built from the invites
  // (role → group) and shows only Approved people.
  letter: {
    lines: [
      "Yes, you read that right!",
      "As I count down the days to my eighteenth birthday, I keep thinking about the people who have loved me, guided me and cheered me on: the ones I want closest to me that night.",
      "You are one of them.",
    ],
    // a short paragraph for each kind of role, shown just before the question ({nickname} works here too)
    notes: {
      sponsors: "My night would not be complete without you.",
      honor: "You have been there through every chapter of my story.",
      squad: "You have filled my life with laughter, support and so many memories.",
      little: "I have a very special job for you on my big night!",
      special: "You hold a special place in my heart, and I would be honored to have you as part of my eighteen.",
    },
    signoff: "With love,",
    // message the dashboard pre-fills when you share someone's link. {nickname} {name} {role} {couple} {link}
    shareMessage:
      "Hi {nickname}! 💌\n\n{couple} has a special question for you. Open your personal invitation here:\n{link}",
  },
  // Roles of the debut (lib/debutCourt.ts), each with its own heading in the Entourage. Edit in the dashboard (Personal Invites → Roles).
  // label = heading on the site, ask = the "Will you be …?" text. e.g. { label: "Candle Sponsors", ask: "our candle sponsor" }
  customRoles: debutRoles,
  // the line under "The Entourage" heading: a short line ("" = none)
  entourageFamilies: "The Court of the Queen of Oceania",
  // The Entourage while the "Invites" tab of the Google Sheet is empty: placeholder names from lib/debutCourt.ts
  invites: debutInvites,
  // Shown under the Entourage, each person with their part (not personal invites: some also have a role above).
  crew: [] as CrewGroup[],

  invitation:
    "Join us as we celebrate the 18th birthday debut of our daughter, a royal celebration beneath the sea, surrounded by the family and friends who have watched her grow.",

  rsvp: {
    deadline: "January 2, 2027",
    // "A note on guests"
    message:
      "Kindly confirm your attendance through this website on or before January 2, 2027 (Saturday). For inquiries, please contact Princess B. Marie (Mother) at 0961 563 8301.",
    maxGuests: 5,
    // "input": guests type their own name. "search": guests find their name in the guest list
    // (lib/guests.ts, or the list saved in the dashboard) and confirm pax, phone number and message. The list never reaches the browser.
    mode: "input" as RsvpMode,
    guestList: [] as GuestEntry[], // empty here on purpose: lib/content.ts fills it in on the server from lib/guests.ts
    // "search" mode only. false: Entourage members also find themselves in the RSVP search (they are on the guest list with their seats)
    entourageReplyByLink: false,
    // wishes wall below the RSVP: guests' messages, newest first
    showWishes: true,
    hiddenWishes: [] as string[], // submittedAt of messages hidden from the dashboard
  },

  // Reception seating, set in the dashboard (RSVP Responses). Guests look themselves up at /table
  // (the QR code at the venue door). Keyed by the guest's name, slugified, so a re-sent RSVP keeps its table.
  seating: {
    tables: {} as Record<string, string>,
    // the floor plan drawn in the dashboard (lib/floorPlan.ts); table names match the values above
    plan: { tables: [] as PlanTable[], items: [] as PlanItem[] },
  },

  // "FAQs" (the reminders section): a row of small photos, then the questions as cards. Edit them in the dashboard (Reminders).
  reminders: {
    title: "Everything You Need to Know",
    intro: "A few answers, so that all you have to do is come and enjoy the evening.",
    photos: [
      "/images/portrait/debut%20(5).webp", "/images/portrait/debut%20(8).webp", "/images/portrait/debut%20(7).webp",
    ] as string[],
    items: [
      { title: "When is the celebration?", text: "January 15, 2027 (Friday), the eve of Princess Daphne’s eighteenth birthday." },
      { title: "What time does it start?", text: "The reception starts at 5:30 PM." },
      { title: "Where is it?", text: "Padre Pio, Nature’s Village, Talisay City, Negros Occidental. Tap “Get Directions” above to open the map." },
      { title: "What should I wear?", text: "Our color motif is coral, shades of blue, shades of purple, yellow and pink." },
      { title: "What is the theme?", text: "Queen of Oceania: a royal celebration beneath the sea." },
      { title: "How do I RSVP?", text: "Please fill in the RSVP form on this invitation on or before January 2, 2027 (Saturday)." },
      { title: "What are the eighteens?", text: "18 Kings’ Tridents (roses)\n18 Sirens’ Lights (candles)\n18 Abyss Treasures\n18 Venom Drops (shots)\n18 Blue Sea Gems (blue bills)" },
      { title: "Who can I contact?", text: "Princess B. Marie (Mother), 0961 563 8301." },
    ] as { title: string; text: string }[],
  },

  thanks: {
    title: ["Thank You,", "from the bottom of my heart."],
    body:
      "Thank you for being part of my eighteenth birthday. Your love and presence mean so much to me, and I can’t wait to celebrate with you beneath the sea.",
  },

  gifts: {
    intro: "", // the section hides itself while there is no note and no account
    // accountNumber may be masked ("****7060"): it is then shown as is, without a "Copy number" button
    accounts: [] as { bank: string; accountName: string; accountNumber: string; qr: string }[], // account cards appear once one is added
  },

  // Playlist: a few favourite songs (YouTube links). Playing one pauses the background song; pausing or
  // stopping the playlist lets the background song carry on. The section hides itself until a valid link is added.
  playlist: {
    intro: "A few of my favorite songs. Press play, and the background music will wait for you.",
    songs: [] as { title: string; artist: string; url: string }[],
  },

  // Snap & Share: page QR, share buttons and guest photo uploads (saved privately to a "Guest Photos" Drive folder).
  // albumUrl (optional): a shared album link (Google Photos / Drive) shown as "Open the shared album".
  // Snap & Share section. Each part can be switched off in the dashboard (Photos & Video → Snap & Share).
  snap: {
    eyebrow: "Snap & Share",
    title: "Capture the Moments",
    intro: "Scan to open our invitation, share it with family and friends, and send us the photos you take on the night.",
    albumUrl: "",
    scan: true, // QR code + "Save QR"
    share: true, // share buttons, copy link, hashtag
    uploads: true, // guests send their photos
  },

  // "Shared Moments": photos guests sent from Snap & Share, shown on the site (dashboard → Snap & Share).
  // The section appears on its own as soon as there is a guest photo to show (and stays away while there is none).
  moments: {
    enabled: true, // false = never on the site
    approval: false, // true = only photos marked "Show" appear; false = every upload appears unless marked "Hide"
    eyebrow: "From our guests",
    title: "Shared Moments",
    intro: "The night through your eyes. Thank you for every photo you sent us.",
    count: "{n} photos shared", // the little badge under the intro ({n} = number of photos; empty = hidden)
    byLabel: "Shared by", // above the guest's name on each print (empty = just the name)
    cta: "Share your photos", // button under the wall, to Snap & Share's upload (empty = no button)
  },

  // Page layout: order of the sections between the hero and the footer, and which are switched off.
  layout: {
    order: [...DEFAULT_ORDER] as string[],
    hidden: ["explore"] as string[], // Explore: no places listed
    // sections left out on personal invite links (?to=…). RSVP by default: their Yes/No on the letter is their reply.
    inviteHidden: ["rsvp"] as string[],
  },

  // Extra links (dashboard → Custom Links): /inviteOne, /inviteTwo, … each with its own hidden sections.
  links: [] as PageLink[],

  // Fonts & colours (dashboard → Fonts & Colors). Empty = the original design. See lib/theme.ts.
  theme: {
    fonts: { display: "", body: "", script: "" } as Partial<Record<FontRole, string>>,
    customFonts: [] as CustomFont[],
    colors: {} as Record<string, string>,
    sizes: {} as Sizes, // text sizes per part of the site, in % (Fonts & Colors → Text sizes)
  },

  // Background colour and pattern per section (dashboard → Banners & Backgrounds). None = the original design. See lib/backgrounds.ts.
  backgrounds: {} as Backgrounds,

  // Opening screen (the envelope). Dashboard → Opening. Names, date, time and venue come from the other tabs.
  opening: {
    eyebrow: "A Royal Invitation",
    hint: "Tap the shell to open your invitation",
    invited: "You are invited",
    to: "to the 18th birthday debut of",
    showTime: true,
    showVenue: true,
    // lower part of the card (seen while it is drawn out, and when it pops up on "View Invitation")
    cardNote: "Queen of Oceania", // the theme
    showReception: false,
    cardClosing: "A royal celebration beneath the sea",
    showHashtag: true,
    button: "View Invitation",
    countdown: true,
    countText: "to go", // "48 days to go"
    todayText: "Today is the day",
    video: "/images/video_background/inside-the-sea-backgroud-loop.mp4", // looping background of the loading and envelope screens
    videoPoster: "/images/video_background/sea-poster.webp", // its still: while it loads, and for reduced motion
    bouquet: "", // transparent image over an envelope corner; "" = none (see BOUQUETS in lib/opening.ts)
    bouquetSide: "left" as "left" | "right",
    seal: "/monogram/seal.webp", // the pearl shell (made from seal.png; cracks in two on opening); "" = a drawn wax seal
    dust: true, // rising bubbles
    // decorations in the corners and at the sides of the scene (src "" = none); `sides` false hides the side ones
    corners: {
      "top-left": { src: "/decoration/top-left.webp", from: "top-left", mirror: false },
      "top-right": { src: "/decoration/top-right.webp", from: "top-right", mirror: false },
      "bottom-left": { src: "/decoration/bottom-left.webp", from: "bottom-left", mirror: false },
      "bottom-right": { src: "/decoration/bottom-right.webp", from: "bottom-right", mirror: false },
      "side-left": { src: "/decoration/bottom-left.webp", from: "bottom-left", mirror: false },
      "side-left-leaf": { src: "/decoration/top-right.webp", from: "top-right", mirror: false },
      "side-right": { src: "/decoration/top-right.webp", from: "top-right", mirror: false },
    } as Record<DecorSpot, CornerArt>,
    cornerSize: 100, // %
    sides: true,
    cornerPictures: [] as CornerPicture[], // uploaded in the dashboard
    // pattern inside the envelope (liner) and printed on its outside; pictures uploaded for either are kept in `pictures`
    liner: { src: LINER_DEFAULT, mode: "tile", size: 100, ratio: 1.5, strength: 100 } as EnvFill,
    paper: { src: "", mode: "cover", size: 100, ratio: 1, strength: 60 } as EnvFill,
    pictures: [] as EnvPicture[],
    colors: {} as Record<string, string>, // envelope / liner / seal colours, see lib/opening.ts ({} = original)
  },

  // Titles, small lines and buttons without a field of their own (dashboard → Titles & Wording). See lib/words.ts.
  words: { ...WORD_DEFAULTS } as Record<string, string>,

  // Every photo on the site. Local defaults live in /public/images; dashboard uploads become /api/photo/<driveId>.
  // m = portrait crop for phones, d = landscape crop for desktop (either may be missing).
  photos: {
    slots: {
      hero: { m: "/images/hero-m.webp", d: "/images/hero-d.webp" },
      savedate: { m: "/images/savedate-m.webp", d: "/images/savedate-d.webp" },
      ceremony: { d: "/images/details/reception.webp" },
      reception: { d: "/images/details/reception.webp" },
      schedule: { d: "/images/landscape/debut%20(2).webp" }, // Order of the Day banner
      playlist: { m: "/images/portrait/debut%20(6).webp" }, // Wedding Playlist banner
      stay: { d: "/images/landscape/debut%20(1).webp" }, // landscape on phones too
      dresscode: { m: "/images/dresscode-m.webp", d: "/images/dresscode-d.webp" },
      entourage: { d: "/images/landscape/debut%20(1).webp" }, // landscape on phones too
      rsvp: { m: "/images/rsvp-m.webp", d: "/images/rsvp-d.webp" },
      thanks: { m: "/images/thanks-m.webp", d: "/images/thanks-d.webp" },
      card: { d: "/images/card-d.webp" },
      // photos fanned out of the envelope, either side of the card (opening screen)
      envLeft: { m: "/images/portrait/debut%20(7).webp" },
      envRight: { m: "/images/portrait/debut%20(5).webp" },
      envCenter: { m: "/images/portrait/debut%20(4).webp" },
      menu: { d: "/images/landscape/debut%20(1).webp" },
    } as Record<PhotoSlotKey, PhotoSlot>,
    // corals and seaweed in the corners of the sections, and at the foot of the top photo ("" = none)
    deco: { tl: "/decoration/top-left.webp", tr: "/decoration/top-right.webp", bl: "/decoration/bottom-left.webp", br: "/decoration/bottom-right.webp" },
    // Save the Date top photo on phones: crossfades through these portrait photos (empty = use the slot above)
    savedateSlides: [] as string[],
    gallery: [
      "/images/portrait/debut%20(6).webp", "/images/landscape/debut%20(1).webp", "/images/portrait/debut%20(4).webp",
      "/images/portrait/debut%20(8).webp", "/images/portrait/debut%20(1).webp", "/images/landscape/debut%20(2).webp",
      "/images/portrait/debut%20(5).webp", "/images/portrait/debut%20(3).webp", "/images/portrait/debut%20(7).webp",
      "/images/portrait/debut%20(2).webp",
    ] as string[],
    // hero background slideshow (crossfades in a loop); phone = portrait, computer = landscape.
    // Photos used in Save the Date are skipped automatically (components/Hero.tsx).
    heroSlides: [
      { m: "/images/hero-m.webp", d: "/images/hero-d.webp" },
      { m: "/images/portrait/debut%20(5).webp", d: "/images/landscape/debut%20(1).webp" },
      { m: "/images/portrait/debut%20(2).webp", d: "/images/landscape/debut%20(2).webp" },
    ] as { m?: string; d?: string }[],
    // the 12 small prints in Snap & Share
    collage: Array.from({ length: 12 }, (_, i) => `/images/c${i + 1}.webp`) as string[],
  },
};

export type PhotoSlot = { m?: string; d?: string };
/** A recommended place to stay (Where to Stay section). credit/creditUrl: photo attribution, shown on the card. */
export type Hotel = {
  name: string; address: string; mapUrl: string; note?: string; images: string[]; credit?: string; creditUrl?: string; hidden?: boolean;
  wazeUrl?: string; bookingCode?: string; phone?: string; phoneLabel?: string; // booking code: tap to copy; phone: tap to call
};
/** A place worth visiting near the venues (Explore section). credit/creditUrl: photo attribution, shown on the card. */
export type Spot = { name: string; kind?: string; distance?: string; address?: string; note?: string; images: string[]; mapUrl?: string; credit?: string; creditUrl?: string; hidden?: boolean };
/** One dropdown in the Dress Code section (Principal Sponsors, Guests, …). */
export type DressGroup = { title: string; gentlemen: string; ladies: string; colors: string[]; note?: string; image?: string; hidden?: boolean };
/** images: more photos for the chapter, shown after `image` (the frame turns through them gently). */
export type StoryChapter = { when: string; title: string; text: string; image: string; images?: string[]; side?: "auto" | "left" | "right" };
/** The name(s) being celebrated: one for a debut, "A & B" when the second name is filled in too. */
export const honoree = (w: { groom: string; bride: string }) => [w.groom, w.bride].map((n) => n.trim()).filter(Boolean).join(" & ");
export const honoreeFull = (w: { groomFull: string; brideFull: string }) => [w.groomFull, w.brideFull].map((n) => n.trim()).filter(Boolean).join(" & ");
/** Which side a chapter's photo sits on: alternating, unless the chapter sets it. */
export const photoSide = (c: StoryChapter, i: number): "left" | "right" =>
  c.side === "left" || c.side === "right" ? c.side : i % 2 ? "right" : "left";
export type RsvpMode = "input" | "search";
/** A name the couple encoded for the RSVP search, with the number of seats reserved for them. */
export type GuestEntry = { name: string; pax: number };
export type InviteStatus = "pending" | "approved" | "declined";
/** note: small line under the heading on the site ("Roses"). */
export type CustomRole = { label: string; ask: string; note?: string };
/** People listed under the Entourage with their part (singers, musicians, coordinators). */
export type CrewGroup = { title: string; people: { name: string; part?: string }[] };
export type Invite = { name: string; nickname: string; role: string; status?: InviteStatus; respondedAt?: string };
export const photoSlotInfo = {
  hero: "Hero (top of the page)",
  savedate: "Save the Date background",
  ceremony: "Ceremony venue",
  reception: "Reception venue",
  schedule: "Programme banner",
  playlist: "Playlist banner",
  stay: "Where to Stay banner",
  dresscode: "Dress Code banner",
  entourage: "Entourage banner",
  rsvp: "RSVP background",
  thanks: "Thank You background",
  menu: "Menu photo (computers)",
  card: "Invitation card (inside the envelope)",
  envLeft: "Envelope photo — left of the card",
  envRight: "Envelope photo — right of the card",
  envCenter: "Envelope photo — center, in front",
} as const;
export type PhotoSlotKey = keyof typeof photoSlotInfo;

/** page: set only while a custom link is being shown (lib/linkContent.ts), never saved. */
export type Wedding = typeof defaultWedding & { page?: { slug: string; only?: "ceremony" | "reception"; off?: string[] } };

/** Tells an API which custom link the page is ("" on the main page). */
export const linkParam = (w: Wedding, first = "?") => (w.page ? `${first}link=${encodeURIComponent(w.page.slug)}` : "");

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A person's name as a key that ignores a leading title, so "Dr. Rinri Austria" and "Rinri Austria" are the same person
 *  (titles added to names later keep old invite links and guest-list matches working). */
const TITLES = /^(?:(?:dr|dra|mr|mrs|ms|miss|atty|engr|eng|arch|hon|rev|fr|prof|sir|gen|col|capt)-)+/;
export const nameKey = (s: string) => slugify(s).replace(TITLES, "");

export function findInvite(w: Wedding, slug: string | null) {
  if (!slug) return undefined;
  return w.invites.find((i) => slugify(i.name) === slugify(slug)) ?? w.invites.find((i) => nameKey(i.name) === nameKey(slug));
}

/** Content for the browser: the RSVP guest list stays on the server (guests search it through /api/rsvp). */
/** Content safe for the browser: no guest list, no who-sits-where (guests look themselves up through /api/table). */
export const forClient = <T extends Wedding>(w: T): T => ({
  ...w,
  links: [], // one link must not reveal the others
  rsvp: { ...w.rsvp, guestList: [] },
  seating: { ...w.seating, tables: {}, plan: { tables: [], items: [] } },
});

// Saved content wins; objects merge key by key so fields added later still get their defaults.
export function mergeContent<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T;
  if (base && typeof base === "object") {
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(saved as Record<string, unknown>)) {
      out[k] = k in out ? mergeContent(out[k], v) : v;
    }
    return out as T;
  }
  return (saved === undefined || saved === null ? base : saved) as T;
}
