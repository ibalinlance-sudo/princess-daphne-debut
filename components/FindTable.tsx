"use client";
import { useEffect, useId, useRef, useState } from "react";
import { honoree } from "@/lib/wedding";
import { useWedding } from "./WeddingProvider";
import Words, { useSay } from "./Words";
import Monogram from "./Monogram";
import FindTableSeat, { type SeatLayout } from "./FindTableSeat";

type Match = { name: string; table: string; guests: number };
type Guest = Match & { mates: string[]; layout?: SeatLayout | null };
const SAVED = "ft-last-name"; // the name looked up last on this phone, to show the table again later

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const initials = (n: string) => { const p = n.trim().split(/\s+/); return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };

/** The name with the typed word starts in bold, like a search engine. */
function Bold({ name, q }: { name: string; q: string }) {
  const typed = fold(q).split(/[^a-z0-9]+/).filter(Boolean);
  return <>{name.split(/(\s+)/).map((part, i) => {
    const hit = typed.filter((t) => fold(part).startsWith(t)).sort((a, b) => b.length - a.length)[0];
    return hit ? <span key={i}><b>{part.slice(0, hit.length)}</b>{part.slice(hit.length)}</span> : <span key={i}>{part}</span>;
  })}</>;
}

/** "Find your table": type a name, pick it from the suggestions, see the table big and clear. */
export default function FindTable() {
  const w = useWedding();
  const say = useSay();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ matches: Match[]; suggestions: Match[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [active, setActive] = useState(0);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [opening, setOpening] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const cache = useRef(new Map<string, { matches: Match[]; suggestions: Match[] }>());
  const listId = useId();
  const [last, setLast] = useState("");
  useEffect(() => { try { setLast(localStorage.getItem(SAVED) ?? ""); } catch { /* private mode */ } }, []);

  // suggestions from the first letter (a short pause first), keeping only the newest answer
  useEffect(() => {
    const term = q.trim();
    setActive(0); setErr("");
    if (!term || guest) { setRes(null); setBusy(false); return; }
    const hit = cache.current.get(fold(term));
    if (hit) { setRes(hit); setBusy(false); return; }
    const id = ++seq.current;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/table?q=${encodeURIComponent(term)}`, { cache: "no-store" });
        const data = await r.json();
        if (!data.ok) throw new Error(data.error);
        const out = { matches: data.matches ?? [], suggestions: data.suggestions ?? [] };
        cache.current.set(fold(term), out);
        if (id === seq.current) setRes(out);
      } catch (e) {
        if (id === seq.current) setErr(e instanceof Error && e.message ? e.message : "We couldn’t look that up. Please ask an usher.");
      } finally { if (id === seq.current) setBusy(false); }
    }, 120);
    return () => clearTimeout(t);
  }, [q, guest]);

  const options = res ? (res.matches.length ? res.matches : res.suggestions) : [];
  const open = !guest && !!q.trim() && (busy || !!err || !!res);

  async function pick(m: Match) {
    setOpening(m.name);
    try {
      const r = await fetch(`/api/table?name=${encodeURIComponent(m.name)}`, { cache: "no-store" });
      const data = await r.json();
      if (data.ok && !data.guest && m.name === last && !m.table) { // the remembered name isn't on the list any more
        try { localStorage.removeItem(SAVED); } catch { /* private mode */ }
        setLast(""); return;
      }
      setGuest(data.ok && data.guest ? data.guest : { ...m, mates: [] });
      try { localStorage.setItem(SAVED, m.name); setLast(m.name); } catch { /* private mode */ }
    } catch { setGuest({ ...m, mates: [] }); }
    finally { setOpening(""); input.current?.blur(); }
  }
  const reset = () => { setGuest(null); setQ(""); setTimeout(() => input.current?.focus(), 50); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setQ(""); return; }
    if (!options.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + options.length) % options.length); }
    else if (e.key === "Enter") { e.preventDefault(); pick(options[active]); }
  };

  return (
    <main className="ft">
      <div className={`ft-card ${guest ? "has-guest" : ""}`}>
        <span className="ft-frame" aria-hidden />
        <Monogram />
        <Words k="table.eyebrow" className="ft-eyebrow" />
        <h1 className="ft-title">{say("table.title")}</h1>

        {!guest ? (
          <>
            <Words k="table.lead" className="ft-lead" />
            {last && !q && (
              <button type="button" className="ft-last" onClick={() => pick({ name: last, table: "", guests: 1 })} disabled={!!opening}>
                <span className="ft-ini" aria-hidden>{initials(last)}</span>
                <span>Show my table again<small>{last}</small></span>
                <span className="ft-go" aria-hidden>{opening === last ? "…" : "›"}</span>
              </button>
            )}
            <div className={`ft-combo ${open ? "is-open" : ""}`}>
              <label className="ft-search">
                <span className="sr-only">Your name</span>
                <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></svg>
                <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="e.g. Maria Santos"
                  role="combobox" aria-expanded={open && !!options.length} aria-controls={listId} aria-autocomplete="list"
                  aria-activedescendant={options.length ? `${listId}-${active}` : undefined}
                  autoComplete="off" autoCapitalize="words" enterKeyHint="search" spellCheck={false} autoFocus maxLength={80} />
                {q && <button type="button" className="ft-clear" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear">×</button>}
                {busy && <span className="ft-bar" aria-hidden />}
              </label>

              {open && (
                <div className="ft-pop" aria-live="polite">
                  {err && <p className="ft-pop-note ft-err">{err}</p>}
                  {!err && busy && !res && <p className="ft-pop-note">Looking for you…</p>}
                  {!err && res && !res.matches.length && !!res.suggestions.length && <p className="ft-dym">Did you mean…</p>}
                  {!err && !!options.length && (
                    <ul className="ft-sugg" id={listId} role="listbox" aria-label="Names">
                      {options.map((m, i) => (
                        <li key={m.name}>
                          <button type="button" id={`${listId}-${i}`} role="option" aria-selected={i === active} className={i === active ? "on" : ""}
                            onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(m)} disabled={!!opening}>
                            <span className="ft-ini" aria-hidden>{initials(m.name)}</span>
                            <span className="ft-sname">{res?.matches.length ? <Bold name={m.name} q={q} /> : m.name}</span>
                            <span className="ft-go" aria-hidden>{opening === m.name ? "…" : "›"}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!err && res && !options.length && (
                    <p className="ft-pop-note">No guest named “{q.trim()}”. Try your first or last name only, or ask one of our ushers.</p>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="ft-result" aria-live="polite">
            <div className="ft-one">
              <span className="ft-seal" aria-hidden>{initials(guest.name)}</span>
              <p className="ft-hello">Welcome, {guest.name.split(/\s+/)[0]}</p>
              <p className="ft-fullname">{guest.name}</p>
              <span className="ft-orn" aria-hidden><i /><b>✦</b><i /></span>
              {guest.table ? (
                <>
                  <Words k="table.seated" className="ft-label" />
                  <p className="ft-table">{guest.table}</p>
                  <p className="ft-party">{guest.guests > 1 ? `Party of ${guest.guests} · seated together` : "A seat reserved for you"}</p>
                  {!!guest.layout?.mine.length && <FindTableSeat layout={guest.layout} table={guest.table} />}
                  {!!guest.mates.length && (
                    <div className="ft-mates">
                      <span className="ft-orn" aria-hidden><i /><b>❦</b><i /></span>
                      <Words k="table.mates" className="ft-label" />
                      <ul>{guest.mates.map((n) => <li key={n}>{n}</li>)}</ul>
                    </div>
                  )}
                </>
              ) : (
                <Words k="table.none" className="ft-tba" />
              )}
            </div>
            <button type="button" className="ft-again" onClick={reset}>Not you? Search another name</button>
          </div>
        )}

        <Words k="table.note" className="ft-note" />
        <p className="ft-sign">{honoree(w)}</p>
      </div>
    </main>
  );
}
