"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import qrcode from "qrcode-generator";
import { useWedding } from "./WeddingProvider";
import { useSay } from "./Words";
import { honoree, linkParam } from "@/lib/wedding";
import { QR } from "./Venues";
import Monogram from "./Monogram";
import { IconCopy, IconCheck } from "./Icons";
import { useToast, copyText } from "./useToast";
import { resizeImage, blobToBase64 } from "./dashboard/upload";

// while sending: how far along; when finished: what to tell the guest in the thank-you dialog
type Progress = { at: number; total: number };
type Result = { sent: number; failed: number; error?: string };
const MAX_FILES = 10; // per selection

/** Draw the QR into a PNG (white margin, navy modules) so guests can save it to their phone. */
function qrPng(value: string, scale = 16) {
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount(), pad = 3, size = (n + pad * 2) * scale;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#0c4a62";
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) ctx.fillRect((k + pad) * scale, (r + pad) * scale, scale, scale);
  return c.toDataURL("image/png");
}

const ic = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const Icons = {
  share: <svg viewBox="0 0 24 24" {...ic}><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5" /><path d="M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12" /></svg>,
  facebook: <svg viewBox="0 0 24 24" {...ic}><path d="M14.5 8H17V4.5h-2.5C12 4.5 10.5 6 10.5 8.6V11H8v3.5h2.5V21H14v-6.5h2.6l.5-3.5H14V9c0-.6.4-1 .5-1z" /></svg>,
  messenger: <svg viewBox="0 0 24 24" {...ic}><path d="M12 3C7 3 3 6.7 3 11.4c0 2.6 1.2 4.9 3.2 6.4V21l3-1.6c.9.2 1.8.4 2.8.4 5 0 9-3.7 9-8.4S17 3 12 3z" /><path d="m7.5 13.5 3-3.2 2.2 2 3.8-2.8-3 3.2-2.2-2z" /></svg>,
  whatsapp: <svg viewBox="0 0 24 24" {...ic}><path d="M4 20l1.2-3.6A8.5 8.5 0 1 1 8 19z" /><path d="M9.2 8.5c.3 2.6 2.2 4.9 5 5.8l1-1.2-1.6-.9-.7.7c-1-.4-1.8-1.2-2.2-2.2l.7-.7-.9-1.6z" /></svg>,
  viber: <svg viewBox="0 0 24 24" {...ic}><path d="M12 3c-4.6 0-8 1.6-8 7.3 0 3 .8 5 2.6 6V20l2.8-2.5c.8.1 1.7.2 2.6.2 4.6 0 8-1.6 8-7.4S16.6 3 12 3z" /><path d="M9.4 8.3c.2 2.4 2 4.4 4.4 4.9l.8-.9-1.3-.8-.6.5c-.8-.4-1.5-1.1-1.9-1.9l.5-.6-.8-1.3zM13 6.6a3 3 0 0 1 2.6 2.7" /></svg>,
  x: <svg viewBox="0 0 24 24" {...ic}><path d="M4.5 4h4l11 16h-4zM19.5 4l-6.3 7.2M10.8 12.8 4.5 20" /></svg>,
  link: <svg viewBox="0 0 24 24" {...ic}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>,
  camera: <svg viewBox="0 0 24 24" {...ic}><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" /><circle cx="12" cy="13" r="3.5" /></svg>,
  download: <svg viewBox="0 0 24 24" {...ic}><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" /></svg>,
};

export default function SnapShare() {
  const wedding = useWedding();
  const snap = wedding.snap;
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [touch, setTouch] = useState(false);
  const [copied, setCopied] = useState(false);
  const [guest, setGuest] = useState("");
  const [noName, setNoName] = useState(false); // tried to send without a name
  const nameBox = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [fromQr, setFromQr] = useState(false); // this visit came from scanning the upload QR
  const busy = progress !== null;
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);

  // the address of this page (the site, or a custom link like /inviteOne) — never the guest's personal ?to= link
  useEffect(() => {
    setUrl(`${((/localhost|127\.0/.test(process.env.NEXT_PUBLIC_SITE_URL ?? "localhost") ? "" : process.env.NEXT_PUBLIC_SITE_URL) || window.location.origin).replace(/\/$/, "")}${window.location.pathname}`);
    setCanShare(typeof navigator.share === "function");
    setTouch(navigator.maxTouchPoints > 0);
    setFromQr(new URLSearchParams(window.location.search).has("upload"));
  }, []);
  // the upload QR opens the site straight on this card (components/Opening.tsx skips the envelope for ?upload=1)
  const uploadUrl = url && `${url}?upload=1`;

  const couple = `${honoree(wedding)}`;
  const say = useSay();
  const text = `${say("snap.text")} ${wedding.hashtag ?? ""}`.trim();
  const links = useMemo(() => {
    if (!url) return [];
    const u = encodeURIComponent(url), t = encodeURIComponent(text), ut = encodeURIComponent(`${text} ${url}`);
    type L = { key: keyof typeof Icons; label: string; href: string };
    return [
      { key: "facebook", label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
      ...(touch ? [{ key: "messenger", label: "Messenger", href: `fb-messenger://share/?link=${u}` }] : []),
      { key: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${ut}` },
      { key: "viber", label: "Viber", href: `viber://forward?text=${ut}` },
      { key: "x", label: "X", href: `https://x.com/intent/post?text=${t}&url=${u}` },
    ] as L[];
  }, [url, text, touch]);

  const copyLink = async () => {
    if (!(await copyText(url))) return;
    toast.show("Link copied");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const nativeShare = () => navigator.share({ title: say("calendar.title"), text, url }).catch(() => {});
  const saveQr = (value = url, kind = "invitation") => {
    const a = document.createElement("a");
    a.href = qrPng(value);
    a.download = `${honoree(wedding)}-${kind}-QR.png`.replace(/\s+/g, "-");
    a.click();
  };

  // Photos go one by one; nothing is kept in the card. When all are done a thank-you dialog opens and the
  // Shared Moments wall (if it is on this page) reloads so the new photos are already there.
  const hasName = () => {
    if (/[\p{L}\p{N}]/u.test(guest)) return true;
    setNoName(true);
    nameBox.current?.focus();
    return false;
  };
  const choose = () => { if (hasName()) input.current?.click(); };
  const onFiles = async (files: File[]) => {
    if (!hasName()) return;
    const pics = files.filter((f) => f.type.startsWith("image/")).slice(0, MAX_FILES);
    if (files.length > MAX_FILES) toast.show(`Sending the first ${MAX_FILES} photos`);
    if (!pics.length || busy) return;
    let sent = 0, failed = 0, error: string | undefined;
    for (const [k, f] of pics.entries()) {
      setProgress({ at: k + 1, total: pics.length });
      try {
        const blob = await resizeImage(f, { maxEdge: 2000 });
        const res = await fetch(`/api/guest-photos${linkParam(wedding)}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: f.name, mimeType: blob.type, data: await blobToBase64(blob), guest: guest.trim() }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || "Upload failed");
        sent++;
      } catch (e) {
        failed++;
        error ??= e instanceof Error ? e.message : "Upload failed";
      }
    }
    setProgress(null);
    setResult({ sent, failed, error });
    if (sent && !wedding.moments?.approval) window.dispatchEvent(new CustomEvent("moments-refresh"));
  };

  // the Shared Moments wall is on this page (switched on, and not left out of a personal link)
  const [wallHere, setWallHere] = useState(false);
  useEffect(() => { setWallHere(!!document.getElementById("shared-moments")); }, [result]);
  // the dialog: Esc closes it, the page behind doesn't scroll
  useEffect(() => {
    if (!result) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setResult(null); };
    document.body.classList.add("locked");
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.classList.remove("locked"); };
  }, [result]);
  const toWall = () => { setResult(null); window.dispatchEvent(new CustomEvent("moments-refresh", { detail: { scroll: true } })); };
  const sendMore = () => { setResult(null); choose(); };
  const showScan = snap?.scan !== false, showShare = snap?.share !== false, showUpload = snap?.uploads !== false;
  if (!showScan && !showShare && !showUpload) return null;

  // all twelve opening-collage prints, scattered around the card (polaroids carry a handwritten caption)
  const prints = Array.from({ length: 12 }, (_, i) => wedding.photos.collage?.[i] ?? `/images/c${i + 1}.webp`);
  const caps = prints.map((_, i) => ([1, 3, 5, 8, 10].includes(i + 1) ? say(`snap.cap${i + 1}`) : ""));

  return (
    <section id="snap-share" className="snap">
      {/* the opening scene's mood: burgundy glow, scattered prints, linen grain and a slow light leak */}
      <div className="snap-bg" aria-hidden>
        {prints.map((src, i) => (
          <figure key={i} className={`snap-print sp${i + 1} ${caps[i] ? "pola" : ""}`}>
            <img src={src} alt="" loading="lazy" decoding="async" />
            {caps[i] && <figcaption>{caps[i]}</figcaption>}
          </figure>
        ))}
        <div className="snap-shade" />
        <div className="intro-linen" />
        <div className="intro-leak" />
      </div>

      <div className="snap-inner">
        <header className="snap-head reveal">
          {snap?.eyebrow !== "" && <p className="snap-eyebrow">{snap?.eyebrow ?? "Snap & Share"}</p>}
          <h2 className="snap-title">{snap?.title || "Capture the Moments"}</h2>
          {snap?.intro && <p className="snap-intro">{snap.intro}</p>}
        </header>

        {/* two rows, each with its QR code on the left and what to do on the right */}
        <div className="snap-panel reveal d1">
          <span className="snap-seal" aria-hidden><Monogram /></span>
          {(showScan || showShare) && (
            <div className={`snap-row ${showScan && showShare ? "" : "is-single"}`}>
              <RowHead title={showScan && showShare ? say("snap.scanTitle") : showScan ? "Scan" : "Share"}
                sub={showScan && showShare ? say("snap.scanSub") : showScan ? "Open the invitation on any phone" : "Send it to family and friends"} />
              {showScan && <QrSide value={url} label={`QR code for ${url}`} onSave={() => saveQr()} />}
              {showShare && (
                <div className="snap-body">
                  <ul className="snap-socials">
                    {links.map((l) => (
                      <li key={l.key}>
                        <a href={l.href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${l.label}`} title={l.label}>{Icons[l.key]}</a>
                      </li>
                    ))}
                    <li>
                      <button type="button" onClick={copyLink} disabled={!url} aria-label="Copy link" title="Copy link">
                        {copied ? <IconCheck width={18} height={18} /> : Icons.link}
                      </button>
                    </li>
                  </ul>
                  {canShare && <button type="button" className="snap-btn" onClick={nativeShare}>{Icons.share} {say("snap.shareButton")}</button>}
                </div>
              )}
              {showShare && wedding.hashtag && (
                <button type="button" className="snap-tag" onClick={async () => (await copyText(wedding.hashtag)) && toast.show("Hashtag copied")}>
                  <span>{wedding.hashtag}</span> <IconCopy width={13} height={13} />
                </button>
              )}
            </div>
          )}

          {showUpload && (
            <div className={`snap-row ${fromQr ? "snap-row-hi" : ""}`}>
              <RowHead title={say("snap.upTitle")} sub={fromQr ? "Welcome! Enter your name, then pick your photos" : say("snap.upSub")} />
              {/* opens this upload card on another phone (or printed at the venue) */}
              <QrSide value={uploadUrl} label="QR code to upload photos" onSave={() => saveQr(uploadUrl, "photo-upload")} />
              <div className="snap-body">
                <div className="snap-namebox">
                  <input ref={nameBox} className="snap-name" value={guest} onChange={(e) => { setGuest(e.target.value); setNoName(false); }} maxLength={60} required
                    placeholder="Your name" autoComplete="name" aria-label="Your name (required)" aria-invalid={noName} aria-describedby={noName ? "snap-name-err" : undefined} />
                  {noName && <p id="snap-name-err" className="snap-err" role="alert">Please enter your name first.</p>}
                </div>
                <button type="button" className="snap-drop" disabled={busy} onClick={choose}
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) onFiles(Array.from(e.dataTransfer.files)); }}>
                  {Icons.camera}
                  <span><b>{busy ? "Sending…" : say("snap.upButton")}</b><small>Up to {MAX_FILES} at a time</small></span>
                </button>
                <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  onFiles(files);
                }} />
                {progress && (
                  <div className="snap-sending" aria-live="polite">
                    <span className="snap-bar"><i style={{ width: `${((progress.at - 0.5) / progress.total) * 100}%` }} /></span>
                    <p className="snap-progress">Sending {progress.at} of {progress.total}…</p>
                  </div>
                )}
                {snap?.albumUrl && <a className="snap-album" href={snap.albumUrl} target="_blank" rel="noopener noreferrer">Open the shared album →</a>}
              </div>
            </div>
          )}
        </div>
      </div>
      {result && createPortal(
        <div className="snap-done-wrap" onClick={() => setResult(null)}>
          <div className="snap-done" role="dialog" aria-modal="true" aria-labelledby="snap-done-title" onClick={(e) => e.stopPropagation()}>
            <span className={`snap-done-seal ${result.sent ? "" : "is-fail"}`} aria-hidden>
              {result.sent
                ? <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                : <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 7v6M12 17h.01" /></svg>}
            </span>
            <h3 id="snap-done-title" className="snap-done-title">{result.sent ? (result.failed ? "Almost there" : "Thank you!") : "Not sent"}</h3>
            <p className="snap-done-text">
              {result.sent
                ? <>{result.sent === 1 ? "Your photo was" : result.sent === 2 && !result.failed ? "Both of your photos were" : result.failed ? `${result.sent} of your photos were` : `All ${result.sent} of your photos were`} sent to {couple}{guest.trim() ? `, ${guest.trim().split(" ")[0]}` : ""}.</>
                : "Your photos couldn't be sent. Please check your connection and try again."}
            </p>
            {result.failed > 0 && result.sent > 0 && <p className="snap-done-warn">{result.failed} photo{result.failed === 1 ? "" : "s"} couldn&apos;t be sent{result.error ? ` (${result.error})` : ""}. You can try those again.</p>}
            {result.sent > 0 && wallHere && (
              <p className="snap-done-note">
                {wedding.moments?.approval
                  ? `They'll appear on the Shared Moments wall once ${couple} approves them.`
                  : "They're now on the Shared Moments wall with everyone else's."}
              </p>
            )}
            <div className="snap-done-actions">
              {result.sent > 0 && wallHere && !wedding.moments?.approval && (
                <button type="button" className="snap-done-main" onClick={toWall} autoFocus>
                  See them on the wall
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M6 13l6 6 6-6" /></svg>
                </button>
              )}
              <button type="button" className={result.sent > 0 && wallHere && !wedding.moments?.approval ? "snap-done-alt" : "snap-done-main"} onClick={sendMore}>
                {result.sent ? "Send more photos" : "Try again"}
              </button>
              <button type="button" className="snap-done-close" onClick={() => setResult(null)}>Close</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
      {toast.node}
    </section>
  );
}

function RowHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="snap-rowhead">
      <h3>{title}</h3>
      <p>{sub}</p>
    </div>
  );
}

/** The left side of a row: its QR code, with a small button on its bottom right corner to save it as a picture. */
function QrSide({ value, label, onSave }: { value: string; label: string; onSave: () => void }) {
  return (
    <div className="snap-side">
      <div className="snap-qr">
        {value ? <QR value={value} label={label} /> : <span className="snap-qr-wait" />}
        <button type="button" className="snap-save" onClick={onSave} disabled={!value} aria-label={`Save the ${label}`} title="Save QR">{Icons.download}</button>
      </div>
    </div>
  );
}
