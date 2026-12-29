"use client";
import { useEffect, useState } from "react";
import { honoree, findInvite, slugify, type Invite, type Wedding } from "@/lib/wedding";
import { slotOf, statusOf, type Group } from "@/lib/entourage";
import { useWedding } from "./WeddingProvider";
import Monogram from "./Monogram";
import LetterMessage from "./LetterMessage";
import { rich, useSay } from "./Words";
import { firstName } from "./RsvpFinder";

type NoteKey = keyof Wedding["letter"]["notes"];
const NOTE_FOR: Record<Group, NoteKey> = {
  parentsGroom: "special", parentsBride: "special",
  ninongs: "sponsors", ninangs: "sponsors", candleSponsors: "sponsors", veilSponsors: "sponsors", cordSponsors: "sponsors",
  bestMan: "honor", maidOfHonor: "honor",
  groomSquad: "squad", brideSquad: "squad", bearers: "little", flowerGirls: "little", custom: "special",
};

// Shown only when the URL has ?to=<slug>, e.g. /?to=orlando-balbuena
export default function PersonalLetter() {
  const wedding = useWedding();
  const say = useSay();
  const [invite, setInvite] = useState<Invite>();
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<"approved" | "declined">();
  const [err, setErr] = useState("");
  const [msgOpen, setMsgOpen] = useState(false);
  const [msgSent, setMsgSent] = useState(false);
  useEffect(() => {
    const found = findInvite(wedding, new URLSearchParams(window.location.search).get("to"));
    setInvite(found);
    if (!found) return;
    // a personal invite is answered right here, so the RSVP form (and links to it) are hidden
    document.documentElement.classList.add("is-invite");
    window.dispatchEvent(new CustomEvent("invite:guest", { detail: found }));
    return () => document.documentElement.classList.remove("is-invite");
  }, []);
  if (!invite) return null;

  const nick = invite.nickname.trim() || firstName(invite.name);
  const status = statusOf(invite);
  const slot = slotOf(invite.role, wedding.customRoles);
  const note = slot ? wedding.letter.notes?.[NOTE_FOR[slot.group]]?.replace(/\{nickname\}/g, nick) : "";
  const showDress = !(wedding.layout?.hidden ?? []).includes("dresscode");

  const answer = async (a: "approved" | "declined") => {
    setBusy(true); setSaving(a); setErr("");
    try {
      const res = await fetch("/api/invite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: slugify(invite.name), answer: a }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "We couldn’t save your answer. Please try again.");
      setInvite({ ...invite, status: a, respondedAt: data.respondedAt });
      // a yes: invite them to leave a few words for Daphne (once the thank-you has settled in)
      if (a === "approved" && !msgSent) setTimeout(() => setMsgOpen(true), 1100);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "We couldn’t save your answer. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="letter" className="section sec-ivory grain">
      <article className="letter reveal in">
        <Monogram />
        <p className="letter-hello">{say("letter.hello", { nickname: nick })}</p>
        {wedding.letter.lines.map((l, i) => <p key={i} className={i === 0 ? "letter-big" : ""}>{l}</p>)}
        {note && <p className="letter-note">{note}</p>}

        <div className={`letter-question is-${status}`}>
          {status === "pending" && (
            <p className="letter-ask">
              {rich(say("letter.ask", { nickname: nick, role: invite.role }))}
            </p>
          )}

          <div className="letter-reply" aria-live="polite">
            {status === "pending" && (
              <div className="letter-actions">
                <button className="btn btn-gold" disabled={busy} onClick={() => answer("approved")}>{busy && saving === "approved" ? "Saving…" : say("letter.yes")}</button>
                <button className="btn btn-outline" disabled={busy} onClick={() => answer("declined")}>{busy && saving === "declined" ? "Saving…" : say("letter.no")}</button>
              </div>
            )}

            {status === "approved" && (
              <div className="letter-thanks">
                <p className="letter-answer">{say("letter.thanks", { nickname: nick })}</p>
                <p>{slot ? say("letter.listed") : "We’ve added you to our guest list, so there’s no need to RSVP separately."}</p>
                <p>{say("letter.see")}</p>
                {msgSent
                  ? <p className="letter-sent">✓ Your message is on its way to {honoree(wedding)}.</p>
                  : <button className="btn btn-gold btn-sm" onClick={() => setMsgOpen(true)}>{say("letter.message")}</button>}
                {showDress && slot && <a className="btn btn-outline btn-sm" href="#dress-code">{say("letter.dress")}</a>}
                <button className="letter-change" disabled={busy} onClick={() => answer("declined")}>{say("letter.undoYes")}</button>
              </div>
            )}

            {status === "declined" && (
              <div className="letter-thanks">
                <p className="letter-answer">{say("letter.sorry", { nickname: nick })}</p>
                <p>{say("letter.sorryText")}</p>
                <div className="letter-encourage">
                  {msgSent
                    ? <p className="letter-sent">✓ Your message is on its way to {honoree(wedding)}.</p>
                    : <>
                        <p>{say("letter.sorryMore")}</p>
                        <button className="btn btn-gold btn-sm" onClick={() => setMsgOpen(true)}>{say("letter.wishes")}</button>
                      </>}
                </div>
                <button className="letter-change" disabled={busy} onClick={() => answer("approved")}>{say("letter.undoNo")}</button>
              </div>
            )}
            {err && <p className="letter-err" role="alert">{err}</p>}
          </div>
        </div>

        {msgOpen && <LetterMessage invite={invite} nick={nick} declined={status === "declined"} onClose={() => setMsgOpen(false)} onSent={() => setMsgSent(true)} />}

        <p className="letter-sign">{wedding.letter.signoff}<br /><span>{honoree(wedding)}</span></p>
      </article>
    </section>
  );
}
