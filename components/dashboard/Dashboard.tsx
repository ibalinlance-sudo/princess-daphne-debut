"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { honoree, defaultWedding, slugify, type Wedding } from "@/lib/wedding";
import { Area, Card, Grid, NumberField, ObjectList, PhotoGrid, PhotoPicker, Section, StringList, Text } from "./fields";
import { Icon } from "./icons";
import Rsvps from "./Rsvps";
import TablePlan from "./TablePlan";
import LayoutEditor from "./LayoutEditor";
import { customRoleFrom, roleCore, roleSuggestions, statusOf } from "@/lib/entourage";
import { youtubeId } from "@/lib/youtube";
import { autoHiddenSections } from "@/lib/autoHidden";
import { normalizePlan } from "@/lib/floorPlan";
import type { InvitesSource } from "@/lib/content";
import EntourageEditor from "./EntourageEditor";
import InvitesTable from "./InvitesTable";
import InvitationButton, { liveAddress } from "./InvitationButton";
import NameEditor from "./NameEditor";
import VenuesEditor from "./VenuesEditor";
import WordsEditor from "./WordsEditor";
import PhotosEditor from "./PhotosEditor";
import StoryEditor from "./StoryEditor";
import ThemeEditor from "./ThemeEditor";
import OpeningEditor from "./OpeningEditor";
import SnapEditor from "./SnapEditor";
import DressCodeEditor from "./DressCodeEditor";
import StayEditor from "./StayEditor";
import LinksEditor from "./LinksEditor";
import BackgroundsEditor from "./BackgroundsEditor";

const NAV = [
  ["couple", "Name & Date"], ["words", "Titles & Wording"], ["opening", "Opening"], ["layout", "Page Layout"], ["style", "Fonts & Colors"], ["backgrounds", "Banners & Backgrounds"], ["venues", "Venue & Programme"], ["photos", "Photos & Video"], ["snap", "Snap & Share"], ["story", "About the Debutante"], ["stay", "Where to Stay"], ["dress", "Dress Code"],
  ["entourage", "Entourage"], ["invites", "Personal Invites"], ["links", "Custom Links"], ["messages", "Messages"], ["rsvp", "Reminders"],
  ["gifts", "Gifts"], ["music", "Music"], ["responses", "RSVP Responses"], ["tables", "Table Plan"],
] as const;
const SHORT: Partial<Record<Tab, string>> = { words: "Wording", stay: "Stay", photos: "Photos", snap: "Snap", layout: "Layout", style: "Style", backgrounds: "Banners", venues: "Venue", invites: "Invites", links: "Links", rsvp: "Reminders", responses: "Responses", tables: "Tables" };
type Tab = (typeof NAV)[number][0];

export default function Dashboard({ initial, connected, invitesSource, sheetUrl, driveUrl, siteUrl }: { initial: Wedding; connected: boolean; invitesSource?: InvitesSource; sheetUrl?: string; driveUrl?: string; siteUrl: string }) {
  const [c, setC] = useState<Wedding>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [tab, setTab] = useState<Tab>("couple");
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "ok" | "err"; msg?: string }>({ kind: "idle" });
  const [menu, setMenu] = useState(false);
  const dirty = useMemo(() => JSON.stringify(c) !== saved, [c, saved]);

  const go = (t: Tab) => { setTab(t); setMenu(false); window.scrollTo({ top: 0 }); };
  const discard = () => { if (window.confirm("Discard all unsaved changes?")) { setC(JSON.parse(saved)); setStatus({ kind: "idle" }); } };

  // lock page scroll + Esc closes while the sections sheet is open
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [menu]);

  const up = useCallback((fn: (d: Wedding) => void) => setC((prev) => { const n = structuredClone(prev); fn(n); return n; }), []);
  // Personal invites are the one list of people; the Entourage tab is a grouped view of them.
  // Changing someone's status from the dashboard stamps it, so the sheet knows it's newer than an older reply.
  const setInvites = useCallback((v: Wedding["invites"]) => up((d) => {
    d.invites = v.map((x, i) => {
      const old = d.invites[i];
      return old && old.name === x.name && statusOf(old) !== statusOf(x) && old.respondedAt === x.respondedAt
        ? { ...x, respondedAt: new Date().toISOString() } : x;
    });
  }), [up]);
  const roles = useMemo(() => roleSuggestions(c), [c]);
  const plan = useMemo(() => normalizePlan(c.seating?.plan), [c.seating?.plan]);
  // a guest's reception table (RSVP Responses "Table" column and the Table Plan tab share it)
  const setTable = useCallback((key: string, table: string) => up((d) => {
    const t = { ...(d.seating?.tables ?? {}) };
    if (table.trim()) t[key] = table; else delete t[key];
    d.seating = { ...defaultWedding.seating, ...d.seating, tables: t };
  }), [up]);
  // a new role (e.g. Candle Sponsors): its people get their own heading in the Entourage
  const addRole = useCallback((r: { label: string; ask: string }) => up((d) => {
    const list = d.customRoles ?? [];
    if (!list.some((x) => roleCore(x.ask) === roleCore(r.ask) || roleCore(x.label) === roleCore(r.label))) d.customRoles = [...list, r];
  }), [up]);
  // names already saved to the sheet: only their links work yet
  const savedNames = useMemo(() => new Set((JSON.parse(saved) as Wedding).invites.map((i) => slugify(i.name))), [saved]);

  const savedLinks = useMemo(() => (JSON.parse(saved) as Wedding).links ?? [], [saved]);

  const save = useCallback(async () => {
    if (!connected) return;
    setStatus({ kind: "saving" });
    try {
      // the live site remembers its own address, so the invitation's QR code is right from any computer afterwards
      const meta = { ...c.meta, siteUrl: liveAddress(siteUrl) || c.meta.siteUrl };
      const res = await fetch("/api/admin/content", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: { ...c, meta, _loadedInvites: [...savedNames] } }) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { window.location.reload(); return; }
      if (!res.ok || !data.ok) throw new Error(data.error || `Save failed (${res.status})`);
      // take the sheet's invite list back: it includes replies that arrived while the dashboard was open
      const next = Array.isArray(data.invites) ? { ...c, invites: data.invites } : c;
      setC(next);
      setSaved(JSON.stringify(next));
      setStatus({ kind: "ok", msg: "Saved — the live site is updated." });
    } catch (e) {
      setStatus({ kind: "err", msg: e instanceof Error ? e.message : "Save failed" });
    }
  }, [c, connected, savedNames, siteUrl]);

  // ⌘/Ctrl + S saves; warn before leaving with unsaved changes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); if (dirty) save(); } };
    const onLeave = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("beforeunload", onLeave); };
  }, [dirty, save]);

  useEffect(() => { if (status.kind === "ok") { const t = setTimeout(() => setStatus({ kind: "idle" }), 3500); return () => clearTimeout(t); } }, [status]);

  const logout = async () => { await fetch("/api/admin/logout", { method: "POST" }); window.location.reload(); };
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const idx = NAV.findIndex(([id]) => id === tab);
  const next = NAV[idx + 1];
  const prev = NAV[idx - 1];
  const showBar = dirty || status.kind === "saving" || status.kind === "err";

  return (
    <div className={`db ${showBar ? "db-has-bar" : ""}`}>
      <header className="db-top">
        <div className="db-top-row">
          <div className="db-brand">
            <span className="db-mono" style={{ WebkitMaskImage: `url("${c.monogramImage}")`, maskImage: `url("${c.monogramImage}")` }} />
            <div>
              <strong>{honoree(c)}</strong>
              <small className="db-desk-only">Invitation dashboard</small>
              <small className={`db-mob-status db-status-${dirty ? "dirty" : status.kind === "err" ? "err" : "ok"}`}>
                {status.kind === "saving" ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
              </small>
            </div>
          </div>
          <div className="db-top-actions">
            <span className={`db-status db-status-${dirty ? "dirty" : status.kind === "err" ? "err" : "ok"}`}>
              {status.kind === "saving" ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
            </span>
            {sheetUrl && (
              <a className="db-btn db-btn-ghost db-icon-btn db-desk" href={sheetUrl} target="_blank" rel="noopener noreferrer" aria-label="Open Google Sheet">
                <Icon name="sheet" /><span>Google Sheet</span>
              </a>
            )}
            <a className="db-btn db-btn-ghost db-icon-btn" href="/" target="_blank" rel="noopener noreferrer" aria-label="View site">
              <Icon name="external" /><span>View site</span>
            </a>
            <button className="db-btn db-btn-ghost db-desk" onClick={logout}><Icon name="logout" />Log out</button>
            <button className="db-btn db-menu-btn db-mob" onClick={() => setMenu(true)} aria-label={`Sections, now on ${NAV[idx][1]}`} aria-expanded={menu}>
              <Icon name="menu" /><b>{SHORT[tab] ?? NAV[idx][1]}</b>
            </button>
          </div>
        </div>
      </header>

      {!connected && (
        <div className="db-banner">
          <strong>Not connected to Google Sheets.</strong> You can look around, but saving and uploads are off until
          <code>APPS_SCRIPT_URL</code> and <code>APPS_SCRIPT_SECRET</code> are set (see <code>google-apps-script/Code.gs</code>).
        </div>
      )}

      <div className="db-body">
        <nav className="db-nav" aria-label="Sections">
          {NAV.map(([id, label]) => (
            <button key={id} className={tab === id ? "on" : ""} onClick={() => go(id)}><Icon name={id} />{label}</button>
          ))}
          <div className="db-nav-links">
            <span>Your files</span>
            <InvitationButton w={c} siteUrl={siteUrl} />
            {sheetUrl && <a href={sheetUrl} target="_blank" rel="noopener noreferrer"><Icon name="sheet" />Google Sheet<Icon name="external" size={13} /></a>}
            {driveUrl && <a href={driveUrl} target="_blank" rel="noopener noreferrer"><Icon name="drive" />Google Drive<Icon name="external" size={13} /></a>}
          </div>
        </nav>

        <main className="db-main">
          {tab === "couple" && <NameEditor c={c} up={up} connected={connected} />}

          {tab === "words" && <WordsEditor c={c} up={up} />}

          {tab === "layout" && (
            <LayoutEditor order={c.layout?.order ?? []} hidden={c.layout?.hidden ?? []} inviteHidden={c.layout?.inviteHidden ?? ["rsvp"]} auto={autoHiddenSections(c)}
              onChange={(order, hidden, inviteHidden) => up((d) => { d.layout = { order: [...order], hidden: [...hidden], inviteHidden: [...inviteHidden] }; })}
              onEdit={(t) => NAV.some(([id]) => id === t) && go(t as Tab)}
              letterUrl={[...savedNames][0]} />
          )}

          {tab === "opening" && <OpeningEditor c={c} up={up} connected={connected} />}

          {tab === "style" && (
            <ThemeEditor theme={c.theme} enabled={connected} couple={`${honoree(c)}`} onChange={(t) => up((d) => { d.theme = { ...t, sizes: t.sizes ?? {} }; })} />
          )}

          {tab === "backgrounds" && <BackgroundsEditor c={c} up={up} connected={connected} onPhotos={() => go("photos")} />}

          {tab === "venues" && <VenuesEditor c={c} up={up} connected={connected} />}

          {tab === "photos" && <PhotosEditor c={c} up={up} connected={connected} />}

          {tab === "snap" && <SnapEditor c={c} up={up} connected={connected} />}

          {tab === "story" && (
            <Section id="story" title="About the Debutante" desc="The timeline of chapters shown after the Save the Date video. Add, reorder or remove chapters, and change each photo.">
              <Card title="Heading">
                <Grid>
                  <Text label="Small heading" value={c.loveStory.eyebrow} onChange={(v) => up((d) => { d.loveStory.eyebrow = v; })} />
                  <Text label="Title" value={c.loveStory.title} onChange={(v) => up((d) => { d.loveStory.title = v; })} />
                </Grid>
                <Area label="Introduction" value={c.loveStory.intro} onChange={(v) => up((d) => { d.loveStory.intro = v; })} />
              </Card>
              <Card title="Chapters">
                <StoryEditor items={c.loveStory.chapters} uploadsEnabled={connected} onChange={(v) => up((d) => { d.loveStory.chapters = v; })} />
              </Card>
            </Section>
          )}
          {tab === "stay" && <StayEditor c={c} up={up} connected={connected} />}
          {tab === "dress" && <DressCodeEditor c={c} up={up} connected={connected} />}

          {tab === "entourage" && (
            <Section id="entourage" title="Entourage"
              desc="Everyone here also has a personal invite, so adding or renaming someone here updates Personal Invites too. Only Approved people appear in the Entourage on the website.">
              <SheetNotice source={invitesSource} />
              <Card>
                <Text label="Line under the title" value={c.entourageFamilies ?? ""} placeholder="e.g. The Court of the Queen of Oceania"
                  onChange={(v) => up((d) => { d.entourageFamilies = v; })} hint="Leave empty to hide the line." />
              </Card>
              <EntourageEditor w={c} onChange={setInvites} />
            </Section>
          )}

          {tab === "invites" && (
            <Section id="invites" title="Personal Invites"
              desc="Each person gets their own link that opens a personal letter (“Hello, Tito Orly … Will you be our Ninong?”). The list is stored in the “Invites” tab of your Google Sheet. An entourage role adds the person to the Entourage, and they appear on the website once their status is Approved.">
              <SheetNotice source={invitesSource} />
              <a className="db-btn db-inv-all" href="/invites" target="_blank" rel="noopener noreferrer"><Icon name="link" size={16} />Invite links</a>
              <InvitesTable w={c} savedNames={savedNames} origin={origin} roles={roles} onChange={setInvites} onAddRole={addRole} />
              <Card title="Roles">
                <p className="db-hint">
                  Built in: Ninong, Ninang, Best Man, Maid of Honor, Groom’s &amp; Bride’s Squad, Bearers and Flower Girls.
                  Add your own below. Anyone whose role matches gets their own heading in the Entourage (once Approved).
                </p>
                <ObjectList label="Your own roles" items={c.customRoles ?? []} addLabel="Add role"
                  onChange={(v) => up((d) => { d.customRoles = v; })}
                  make={() => ({ label: "", ask: "", note: "" })} titleOf={(it) => it.label || "New role"} subOf={(it) => it.ask && `“Will you be ${it.ask}?”`}
                  fields={[{ key: "label", label: "Heading in the Entourage", hint: "e.g. 18 Sirens’ Lights: a number in front is shown large" }, { key: "ask", label: "Role (Will you be …?)", hint: "e.g. one of my 18 Sirens’ Lights" }, { key: "note", label: "Small line under the heading", hint: "e.g. Candles. Leave empty to hide it.", wide: true }]} />
                <div className="db-role-quick">
                  <span className="db-label">Quick add</span>
                  {["our candle sponsor", "our veil sponsor", "our cord sponsor", "our coin sponsor", "our Bible reader", "our offertory sponsor"]
                    .map(customRoleFrom).filter((r) => !(c.customRoles ?? []).some((x) => roleCore(x.ask) === roleCore(r.ask)))
                    .map((r) => <button key={r.ask} type="button" className="db-chip" onClick={() => addRole(r)}>+ {r.label}</button>)}
                </div>
              </Card>
              <Card title="Letter" aside={
                <button className="db-btn db-btn-ghost" onClick={() => window.confirm("Replace the letter paragraphs and role paragraphs with the suggested wording?") &&
                  up((d) => { d.letter.lines = [...defaultWedding.letter.lines]; d.letter.notes = { ...defaultWedding.letter.notes }; })}>Use suggested wording</button>}>
                <p className="db-hint">The letter opens with “Dear {"{nickname}"},”, then these paragraphs, then a paragraph for their role, then the question: “Will you be our Ninong?” with Yes / No buttons.</p>
                <StringList label="Paragraphs" multiline items={c.letter.lines} onChange={(v) => up((d) => { d.letter.lines = v; })} addLabel="Add paragraph" />
                <div className="db-grid db-grid-2">
                  {([["special", "For the eighteens and your own roles"], ["sponsors", "For ninongs & ninangs"], ["honor", "For best man & maid of honor"], ["squad", "For the groom’s & bride’s squads"], ["little", "For bearers & flower girls"]] as const).map(([k, label]) => (
                    <Area key={k} label={label} rows={4} value={c.letter.notes?.[k] ?? ""} onChange={(v) => up((d) => { d.letter.notes = { ...defaultWedding.letter.notes, ...d.letter.notes, [k]: v }; })} />
                  ))}
                </div>
                <Text label="Sign-off" value={c.letter.signoff} onChange={(v) => up((d) => { d.letter.signoff = v; })} />
                <Area label="Share message" rows={4} value={c.letter.shareMessage} onChange={(v) => up((d) => { d.letter.shareMessage = v; })}
                  hint="Pre-filled when you tap Share. Use {nickname}, {name}, {role}, {couple} and {link}." />
              </Card>
            </Section>
          )}

          {tab === "links" && (
            <LinksEditor w={c} links={c.links ?? []} saved={savedLinks} siteHidden={c.layout?.hidden ?? []} order={c.layout?.order ?? []} origin={origin}
              onChange={(v) => up((d) => { d.links = v; })} />
          )}

          {tab === "messages" && (
            <Section id="messages" title="Messages">
              <Card title="Invitation">
                <Area label="Invitation card message" value={c.invitation} onChange={(v) => up((d) => { d.invitation = v; })} />
              </Card>
              <Card title="Thank you">
                <Grid>
                  <Text label="Title line 1" value={c.thanks.title[0]} onChange={(v) => up((d) => { d.thanks.title[0] = v; })} />
                  <Text label="Title line 2" value={c.thanks.title[1]} onChange={(v) => up((d) => { d.thanks.title[1] = v; })} />
                </Grid>
                <Area label="Message" rows={4} value={c.thanks.body} onChange={(v) => up((d) => { d.thanks.body = v; })} />
              </Card>
            </Section>
          )}

          {tab === "rsvp" && (
            <Section id="rsvp" title="Reminders" desc="The “Gentle Reminders” section: a row of small photos, then short notes for your guests.">
              <Card title="Heading">
                <Grid>
                  <Text label="Title" value={c.reminders.title ?? ""} placeholder="Gentle Reminders" onChange={(v) => up((d) => { d.reminders = { ...defaultWedding.reminders, ...d.reminders, title: v }; })} />
                  <Text label="Intro line" value={c.reminders.intro ?? ""} onChange={(v) => up((d) => { d.reminders = { ...defaultWedding.reminders, ...d.reminders, intro: v }; })} hint="Leave empty to hide it." />
                </Grid>
                <PhotoGrid label="Photos above the title" items={c.reminders.photos ?? []} enabled={connected} prefer="portrait"
                  onChange={(v) => up((d) => { d.reminders = { ...defaultWedding.reminders, ...d.reminders, photos: v }; })}
                  hint="Up to 6 small photos, fanned out in a row. Portrait photos look best. Remove them all to hide the row." />
              </Card>
              <Card title="Reminders">
                <ObjectList label="Notes" items={c.reminders.items ?? []} addLabel="Add reminder"
                  onChange={(v) => up((d) => { d.reminders = { ...defaultWedding.reminders, ...d.reminders, items: v }; })}
                  make={() => ({ title: "", text: "" })} titleOf={(it, i) => it.title || `Reminder ${i + 1}`} subOf={(it) => it.text.slice(0, 70)}
                  fields={[{ key: "title", label: "Title", hint: "e.g. Arrival, Dress Code, Parking" }, { key: "text", label: "Note", type: "area" }]} />
              </Card>
            </Section>
          )}

          {tab === "gifts" && (
            <Section id="gifts" title="Gifts">
              <Card>
                <Area label="Introduction" value={c.gifts.intro} onChange={(v) => up((d) => { d.gifts.intro = v; })} />
              </Card>
              <Card title="Accounts">
                <ObjectList label="Accounts" items={c.gifts.accounts} uploadsEnabled={connected} onChange={(v) => up((d) => { d.gifts.accounts = v; })}
                  make={() => ({ bank: "", accountName: "", accountNumber: "", qr: "" })} titleOf={(it) => it.bank} subOf={(it) => it.accountName}
                  fields={[
                    { key: "bank", label: "Bank / wallet" }, { key: "accountName", label: "Account name" },
                    { key: "accountNumber", label: "Account number" }, { key: "qr", label: "QR code", type: "photo" },
                  ]} />
              </Card>
            </Section>
          )}

          {tab === "music" && (
            <Section id="music" title="Music" desc="Plays after the guest opens the envelope, with a play/pause button.">
              <Card>
                <PhotoPicker label="Song (MP3 or M4A, up to 4 MB)" audio accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a" value={c.music} enabled={connected}
                  onChange={(v) => up((d) => { d.music = v; })} hint="TikTok/YouTube links can't be played on the site — download the song as an MP3 first." />
                {c.music !== defaultWedding.music && (
                  <div className="db-music-default">
                    <p className="db-hint">The site also comes with <b>Walong Bilyon (Wedding Version)</b>, which is too large to upload here.</p>
                    <button className="db-btn" onClick={() => up((d) => { d.music = defaultWedding.music; })}><Icon name="music" />Use Walong Bilyon</button>
                  </div>
                )}
              </Card>
              <Card title="Playlist">
                <p className="db-hint">Paste YouTube links of your favourite songs. Guests can play them from the <b>Playlist</b> section — the background song pauses while one plays and continues when they pause or stop. The section stays hidden until at least one valid link is added.</p>
                <Area label="Intro" rows={2} value={c.playlist?.intro ?? ""} onChange={(v) => up((d) => { d.playlist = { ...defaultWedding.playlist, ...d.playlist, intro: v }; })} />
                <ObjectList label="Songs" items={c.playlist?.songs ?? []} addLabel="Add song"
                  onChange={(v) => up((d) => { d.playlist = { ...defaultWedding.playlist, ...d.playlist, songs: v }; })}
                  make={() => ({ title: "", artist: "", url: "" })}
                  titleOf={(it, i) => it.title || `Song ${i + 1}`}
                  subOf={(it) => (!it.url ? "no link yet" : youtubeId(it.url) ? [it.artist, "✓ YouTube link"].filter(Boolean).join(" · ") : "⚠ not a YouTube link")}
                  fields={[{ key: "title", label: "Song title" }, { key: "artist", label: "Artist" }, { key: "url", label: "YouTube link", wide: true }]} />
              </Card>
            </Section>
          )}

          {tab === "responses" && (
            <Rsvps connected={connected} invites={c.invites} onInvites={setInvites} customRoles={c.customRoles} guestList={c.rsvp.mode === "search" || c.links?.some((l) => l.rsvp === "search") ? c.rsvp.guestList ?? [] : undefined}
              onGuestList={(v) => up((d) => { d.rsvp.guestList = v; })} hidden={c.rsvp.hiddenWishes ?? []}
              onToggleHidden={(id) => up((d) => {
                const h = new Set(d.rsvp.hiddenWishes ?? []);
                if (h.has(id)) h.delete(id); else h.add(id);
                d.rsvp.hiddenWishes = [...h];
              })}
              tables={c.seating?.tables ?? {}} onSetTable={setTable} onOpenPlan={() => go("tables")}>
              <Card title="RSVP settings">
                <span className="db-label">How guests reply</span>
                <div className="db-seg db-rsvp-mode">
                  {([["input", "Input name"], ["search", "Search guest list"]] as const).map(([m, t]) => (
                    <button key={m} className={(c.rsvp.mode ?? "input") === m ? "on" : ""} onClick={() => up((d) => { d.rsvp.mode = m; })}>{t}</button>
                  ))}
                </div>
                <p className="db-hint">
                  {(c.rsvp.mode ?? "input") === "search"
                    ? "Guests search for their name from your guest list (add names in Guests & responses below), tap it, then confirm attendance, pax (up to the seats you reserved), phone number and a message. Only names on the list can reply. The list itself is never shown on the website."
                    : "Guests type their own full name, then choose attendance, number of guests (up to the max below), phone number and a message."}
                </p>
                <Grid>
                  <Text label="Deadline" value={c.rsvp.deadline} onChange={(v) => up((d) => { d.rsvp.deadline = v; })} />
                  <NumberField label={c.rsvp.mode === "search" ? "Max guests per reply (input mode)" : "Max guests per reply"} value={c.rsvp.maxGuests} onChange={(v) => up((d) => { d.rsvp.maxGuests = v; })} />
                </Grid>
                <Area label="Message" value={c.rsvp.message} onChange={(v) => up((d) => { d.rsvp.message = v; })} />
                <label className="db-check">
                  <input type="checkbox" checked={c.rsvp.showWishes !== false} onChange={(e) => up((d) => { d.rsvp.showWishes = e.target.checked; })} />
                  <span>Show the wishes wall (guests&apos; RSVP messages) below the RSVP section</span>
                </label>
              </Card>
            </Rsvps>
          )}

          {tab === "tables" && (
            <TablePlan connected={connected} invites={c.invites} guestList={c.rsvp.guestList ?? []} couple={`${honoree(c)}`}
              tables={c.seating?.tables ?? {}} onSetTable={setTable}
              plan={plan} onPlan={(p) => up((d) => { d.seating = { ...defaultWedding.seating, ...d.seating, plan: p }; })} />
          )}

          <div className="db-pager">
            {prev && (
              <button className="db-next db-prev" onClick={() => go(prev[0])}>
                <Icon name="left" /><span><small>Previous</small>{SHORT[prev[0]] ?? prev[1]}</span>
              </button>
            )}
            {next && (
              <button className="db-next" onClick={() => go(next[0])}>
                <span><small>Next</small>{next[1]}</span><Icon name="right" />
              </button>
            )}
          </div>
        </main>
      </div>

      {showBar && (
        <div className={`db-savebar ${status.kind === "err" ? "is-err" : ""}`} role="status">
          <span className="db-savebar-msg">
            {status.kind === "err" ? status.msg : status.kind === "saving" ? "Saving…" : !connected ? "Not connected — can’t save" : "Unsaved changes"}
          </span>
          <span className="db-savebar-actions">
            <button className="db-btn db-btn-ghost" onClick={discard} disabled={!dirty || status.kind === "saving"}>Discard</button>
            <button className="db-btn db-btn-primary" onClick={save} disabled={!dirty || !connected || status.kind === "saving"}>
              {status.kind === "saving" ? "Saving…" : "Save"}
            </button>
          </span>
        </div>
      )}
      {status.kind === "ok" && !dirty && <div className="db-toast" role="status"><Icon name="check" />{status.msg}</div>}

      {menu && (
        <div className="db-sheet-wrap" onClick={() => setMenu(false)}>
          <div className="db-sheet" role="dialog" aria-modal="true" aria-label="Sections" onClick={(e) => e.stopPropagation()}>
            <div className="db-sheet-head">
              <strong>Sections</strong>
              <button className="db-btn db-btn-ghost db-icon-btn" onClick={() => setMenu(false)} aria-label="Close"><Icon name="close" /></button>
            </div>
            <div className="db-sheet-grid">
              {NAV.map(([id, label]) => (
                <button key={id} className={tab === id ? "on" : ""} onClick={() => go(id)}><Icon name={id} size={22} /><span>{label}</span></button>
              ))}
            </div>
            <div className="db-sheet-foot">
              <a className="db-btn" href="/" target="_blank" rel="noopener noreferrer"><Icon name="external" />View site</a>
              <InvitationButton w={c} siteUrl={siteUrl} className="db-btn" />
              {sheetUrl && <a className="db-btn" href={sheetUrl} target="_blank" rel="noopener noreferrer"><Icon name="sheet" />Google Sheet</a>}
              {driveUrl && <a className="db-btn" href={driveUrl} target="_blank" rel="noopener noreferrer"><Icon name="drive" />Google Drive</a>}
              <button className="db-btn" onClick={logout}><Icon name="logout" />Log out</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Explains why no names came from Google, and how to fix it. */
function SheetNotice({ source }: { source?: InvitesSource }) {
  if (source === "old-script") return (
    <div className="db-banner db-sheet-notice">
      <strong>Names can’t load from Google yet: your Apps Script is an older version.</strong> In the Google Sheet open Extensions → Apps Script,
      paste the new <code>google-apps-script/Code.gs</code>, save, then Deploy → Manage deployments → Edit (pencil) → Version: <b>New version</b> → Deploy.
    </div>
  );
  if (source === "no-tab") return (
    <div className="db-banner db-sheet-notice">
      <strong>Your Google Sheet has no “Invites” tab yet.</strong> In Apps Script choose the function <code>setup</code> and click Run. It creates the tab
      with the columns Name, Nickname, Role, Status and Responded At. Then add the names there and reload this page.
    </div>
  );
  return null;
}
