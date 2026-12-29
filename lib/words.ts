// Small wordings of the site that have no field of their own in another dashboard tab: titles, small lines and buttons.
// Edited in the dashboard (Titles & Wording). `def` is the original wording. *stars* = the slanted part of a title.
// Every wording can use {name} (what she is called), {debutante}, {date}; some have more, named in their hint.
import { SECTIONS } from "./sections";
import type { Wedding } from "./wedding";

/** must: a button or label that cannot be empty (an empty one goes back to the original). Others are hidden when empty. */
export type Word = { key: string; label: string; def: string; hint?: string; must?: boolean };
export type WordGroup = { title: string; note?: string; words: Word[] };

const w = (key: string, label: string, def: string, hint?: string): Word => ({ key, label, def, hint });
const must = (key: string, label: string, def: string, hint?: string): Word => ({ key, label, def, hint, must: true });

export const WORD_GROUPS: WordGroup[] = [
  { title: "Hero (top of the page)", words: [
    w("hero.eyebrow", "Line above her name", "Queen of Oceania"),
    must("hero.button", "Button", "Kindly RSVP"),
    must("hero.today", "On the day (instead of the countdown)", "Tonight, we celebrate {name}"),
    must("hero.days", "Countdown: days", "Days"), must("hero.hours", "Countdown: hours", "Hours"),
    must("hero.minutes", "Countdown: minutes", "Minutes"), must("hero.seconds", "Countdown: seconds", "Seconds"),
  ] },
  { title: "Menu & footer links", words: [
    w("menu.title", "Line at the top of the menu", "The Debut of {debutante}"),
    must("menu.home", "Home", "Home"),
    ...SECTIONS.flatMap((s) => ("menu" in s ? [must(`menu.${s.key}`, s.label, s.menu)] : [])),
  ] },
  { title: "Save the Date", words: [
    must("savedate.title", "Title", "Save the Date"), w("savedate.sub", "Line under the title", "for the debut of {debutante}"),
    must("calendar.title", "Name of the event in guests’ calendars", "{debutante}'s 18th Birthday Debut"),
  ] },
  { title: "Venue & programme", words: [
    w("venues.eyebrow", "Small line", "Beneath the Sea"), w("venues.title", "Title", "The Celebration"),
    w("venues.scan", "Beside the QR code", "Scan the code or"), must("venues.button", "Map button", "Get Directions"),
    w("venues.via", "Under the map button", "opens in Google Maps"), must("venues.waze", "Waze link", "open in Waze"),
    w("schedule.eyebrow", "Programme: small line", "{date}"), w("schedule.title", "Programme: title", "The *Eighteens*"),
  ] },
  { title: "Dress Code", words: [
    w("dress.eyebrow", "Small line", "Dress Code"), w("dress.title", "Title", "What to *Wear*"),
    w("dress.guide", "Under the attire picture", "Attire Inspiration"),
    must("dress.men", "Column: gentlemen", "Gentlemen"), must("dress.women", "Column: ladies", "Ladies"), w("dress.palette", "Beside the colors", "Palette"),
  ] },
  { title: "Entourage", words: [w("entourage.title", "Title", "The Entourage")] },
  { title: "Gallery", words: [
    w("gallery.eyebrow", "Small line", "Moments"), w("gallery.title", "Title", "Her *Story* in Frames"),
    w("gallery.tag", "Above the hashtag", "Help us capture! Please share your photos and videos with us using our official hashtag"),
  ] },
  { title: "Snap & Share", note: "The section’s own title and intro are in the Snap & Share tab.", words: [
    must("snap.scanTitle", "Scan & Share: title", "Scan & Share"), w("snap.scanSub", "Scan & Share: line", "Scan to open our invitation, or send it to family and friends"),
    must("snap.upTitle", "Upload: title", "Upload"), w("snap.upSub", "Upload: line", "Enter your name, then send us the photos you take"),
    must("snap.upButton", "Upload: button", "Send us your photos"), must("snap.shareButton", "Share button", "Share invitation"),
    must("snap.text", "Message guests share", "You're invited to the 18th birthday debut of {debutante}!", "The site’s link is added after it."),
    w("snap.cap1", "Handwritten caption 1", "say cheese"), w("snap.cap3", "Handwritten caption 2", "us, always"), w("snap.cap5", "Handwritten caption 3", "♡"),
    w("snap.cap8", "Handwritten caption 4", "forever"), w("snap.cap10", "Handwritten caption 5", "you & me"),
  ] },
  { title: "Invitation card", note: "Its message is in the Messages tab.", words: [w("invitation.eyebrow", "Line above her name", "A Royal Invitation")] },
  { title: "RSVP", words: [
    w("rsvp.script", "Script line", "Will you join us?"), must("rsvp.title", "Title", "RSVP"), w("rsvp.by", "Before the deadline", "Kindly reply by"),
    must("rsvp.button", "Button", "Respond Now"),
  ] },
  { title: "RSVP form", words: [
    must("form.title", "Title", "Will you join us?"), must("form.name", "Name field", "Full name"), must("form.ask", "Question", "Will you attend?"),
    must("form.yes", "Yes", "Joyfully accept"), must("form.no", "No", "Regretfully decline"),
    must("form.guests", "Number of guests", "Guests"), must("form.phone", "Phone field", "Phone number"),
    must("form.message", "Message field", "A message for {name}"), must("form.messageNo", "Message field, when they can’t come", "A few words for {name}"),
    w("form.placeholder", "Example inside the message", "Share a blessing, a memory or a few kind words…"),
    w("form.shared", "Under the message", "Shared on our wishes wall"), must("form.send", "Send button", "Send RSVP"),
    must("form.doneYes", "After a yes", "Your seat is saved. We can’t wait to celebrate with you."),
    must("form.doneNo", "After a no", "You’ll be missed. Thank you for letting us know."),
  ] },
  { title: "Wishes wall", words: [
    w("wishes.eyebrow", "Small line", "Love Notes"), w("wishes.title", "Title", "Wishes for {debutante}"), must("wishes.button", "Button", "Leave a wish"),
  ] },
  { title: "Thank you", note: "Its title and message are in the Messages tab.", words: [
    w("thanks.eyebrow", "Small line", "A Note of Thanks"), w("thanks.sign", "Above her name", "With all my love,"),
  ] },
  { title: "Gifts", words: [
    w("gifts.script", "Script line", "With Gratitude"), w("gifts.title", "Title", "Gift Suggestion"), w("gifts.note", "Last line", "Your presence is the greatest gift of all."),
  ] },
  { title: "Playlist", words: [w("playlist.eyebrow", "Small line", "My Playlist"), w("playlist.title", "Title", "Songs of *Us*")] },
  { title: "Personal letter", note: "{nickname} is the guest, {role} their role. The paragraphs are in Personal Invites.", words: [
    must("letter.hello", "Greeting", "Dear {nickname},"), must("letter.ask", "Question", "Will you be *{role}*?"),
    must("letter.yes", "Yes button", "Yes, I’d be honored"), must("letter.no", "No button", "Sorry, I can’t"),
    must("letter.thanks", "After a yes", "Thank you, {nickname}! You just made my day."),
    w("letter.listed", "After a yes: next line (with a role)", "Your name is now part of our entourage, and we’ve added you to our guest list, so there’s no need to RSVP separately."),
    w("letter.see", "After a yes: last line", "We’ll see you on {date} at {venue}."),
    must("letter.message", "Message button", "Leave a message for {name}"), must("letter.dress", "Dress code button", "See what to wear"),
    must("letter.undoYes", "Change a yes", "Can’t make it after all?"),
    must("letter.sorry", "After a no", "We understand, {nickname}."), w("letter.sorryText", "After a no: next line", "Thank you for letting us know. You will always be part of my story."),
    w("letter.sorryMore", "After a no: asking for a message", "Even if you can’t be there, a few words from you would mean the world to us."),
    must("letter.wishes", "After a no: button", "Send us your wishes"), must("letter.undoNo", "Change a no", "Changed your mind? Say yes"),
    must("note.title", "Message window: title", "A note for {debutante}?"),
    w("note.yes", "Message window: after a yes", "Thank you for saying yes, {nickname}! While you’re here, would you leave a few words for {name}? A blessing, a favorite memory, or a bit of advice for my next chapter will do."),
    w("note.no", "Message window: after a no", "We’ll miss you, {nickname}, but your words can still be part of our day. A blessing, a favorite memory, or a bit of advice for my next chapter will do."),
  ] },
  { title: "Find your table (page behind the door QR code)", words: [
    w("table.eyebrow", "Small line", "Welcome to our celebration"), must("table.title", "Title", "Find your table"), w("table.lead", "Instruction", "Start typing your name, then tap it."),
    must("table.seated", "Above the table name", "You are seated at"), must("table.mates", "Above the table mates", "Sharing your table"),
    must("table.none", "When no table is set yet", "Your seat is still being arranged. Please approach one of our ushers. They'll take you there."),
    w("table.note", "Note at the bottom", "Our ushers will be happy to help you find your seat."),
  ] },
  { title: "Footer & printed invitation", words: [
    w("footer.love", "Last line of the footer", "Made with love · {year}"), must("footer.top", "Back to top", "Back to top"),
    w("card.qr", "Under the QR code of the printed invitation", "Scan the QR code to open our invitation"),
  ] },
];

const ALL = WORD_GROUPS.flatMap((g) => g.words);
const BY_KEY = new Map(ALL.map((x) => [x.key, x]));
export const WORD_DEFAULTS: Record<string, string> = Object.fromEntries(ALL.map((x) => [x.key, x.def]));

/** What she is called in a sentence ("a message for Daphne"). */
export const callName = (c: Pick<Wedding, "nickname" | "groom">) => c.nickname?.trim() || c.groom.trim();

/** A wording as saved in the dashboard, with its {…} filled in. */
export function say(c: Wedding, key: string, extra: Record<string, string> = {}): string {
  const word = BY_KEY.get(key);
  const saved = c.words?.[key];
  const text = typeof saved === "string" && (saved.trim() || !word?.must) ? saved : word?.def ?? "";
  const vars: Record<string, string> = {
    name: callName(c), debutante: [c.groom, c.bride].map((n) => n.trim()).filter(Boolean).join(" & "),
    date: c.dateLabel, year: c.dateISO.slice(0, 4), venue: c.ceremony.name, ...extra,
  };
  return text.replace(/\{(\w+)\}/g, (all, k: string) => vars[k] ?? all);
}
