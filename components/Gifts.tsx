"use client";
import { useState } from "react";
import { useWedding } from "./WeddingProvider";
import Words, { useSay } from "./Words";
import Monogram from "./Monogram";
import { IconCopy, IconCheck } from "./Icons";
import { useToast, copyText } from "./useToast";
import SectionDeco from "./SectionDeco";

// a line that starts with an emoji, dash or bullet is an item of the wish list
const ITEM = /^\s*(\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*(?:\u200D\p{Extended_Pictographic}\uFE0F?)*|[-•*])\s*(\S.*)$/u;
type Block = { kind: "text"; text: string } | { kind: "list"; title: string; items: { mark: string; text: string }[] };

/** Splits the dashboard's introduction into paragraphs and wish lists (two or more item lines, titled by the line just above). */
function parseIntro(intro: string): Block[] {
  const blocks: Block[] = [];
  const lines = intro.split(/\r?\n/);
  let text: string[] = [];
  const flush = () => { const t = text.join("\n").trim(); if (t) blocks.push({ kind: "text", text: t }); text = []; };
  for (let i = 0; i < lines.length; ) {
    let end = i;
    while (end < lines.length && ITEM.test(lines[end])) end++;
    if (end - i < 2) { text.push(lines[i++]); continue; }
    const title = text.pop()?.trim() ?? "";
    flush();
    blocks.push({ kind: "list", title, items: lines.slice(i, end).map((l) => { const m = l.match(ITEM)!; return { mark: m[1], text: m[2].trim() }; }) });
    i = end;
  }
  flush();
  return blocks;
}

export default function Gifts() {
  const wedding = useWedding();
  const say = useSay();
  const { intro, accounts } = wedding.gifts;
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(-1);
  const toast = useToast();
  // the gift note shows on its own; account cards appear once one is added
  if (!accounts.length && !intro.trim()) return null;

  const copy = async (k: number, bank: string, num: string) => {
    if (!(await copyText(num.replace(/\s/g, "")))) return;
    toast.show(`${bank} number copied`);
    setCopied(k);
    setTimeout(() => setCopied((c) => (c === k ? -1 : c)), 2200);
  };

  return (
    <section id="gifts" className="section sec-cream grain center gifts has-deco">
      <SectionDeco spots={["tr", "bl"]} frame={false} />
      <div className="container">
        <header className="reveal">
          <Words k="gifts.script" className="gifts-script" />
          <Words as="h2" k="gifts.title" className="title" />
          <div className="rule" />
        </header>
        {parseIntro(intro).map((b, i) => b.kind === "text" ? <p key={i} className="gifts-intro reveal d1">{b.text}</p> : (
          <div key={i} className="gift-list reveal d1">
            {b.title && <h3>{b.title}</h3>}
            <ul>
              {b.items.map((it, k) => <li key={k}><span className="gift-list-mark" aria-hidden>{it.mark}</span><span>{it.text}</span></li>)}
            </ul>
          </div>
        ))}

        {accounts.length > 1 && (
          <div className="gift-tabs reveal d2" role="tablist" aria-label="Gift accounts">
            {accounts.map((acc, k) => (
              <button key={acc.bank + k} role="tab" aria-selected={k === active} className={k === active ? "on" : ""} onClick={() => setActive(k)}>{acc.bank}</button>
            ))}
          </div>
        )}

        {accounts.length > 0 && <div className={`gift-cards gift-n${Math.min(accounts.length, 3)} reveal d2`}>
          {accounts.map((a, k) => {
            // a masked number ("****7060") is shown as it is: there is nothing useful to copy
            const masked = /[*•x]{3,}/i.test(a.accountNumber);
            const hasNumber = /\d/.test(a.accountNumber) && !masked;
            const soon = !/\d/.test(a.accountNumber);
            return (
              <article key={a.bank + k} className={`gift-card ${k === active ? "is-active" : ""}`} aria-label={`${a.bank} details`}>
                <span className="gift-frame" aria-hidden />
                <span className="gift-watermark" aria-hidden><Monogram /></span>
                <span className="gift-corner gift-corner-tl" aria-hidden><Monogram /></span>
                <span className="gift-corner gift-corner-br" aria-hidden><Monogram /></span>
                <p className="gift-bank"><span>{a.bank}</span></p>

                <div className="gift-qr">
                  {a.qr ? <img src={a.qr} alt={`${a.bank} QR code`} loading="lazy" /> : (
                    <div className="gift-qr-empty"><Monogram /><span>QR code coming soon</span></div>
                  )}
                </div>

                <dl className="gift-details">
                  {a.accountName.trim() && (
                    <div>
                      <dt className="gift-label">Account name</dt>
                      <dd className="gift-name">{a.accountName}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="gift-label">Account number</dt>
                    <dd className={`gift-num ${soon ? "is-soon" : ""}`}>
                      {hasNumber ? (
                        <button type="button" className="gift-num-copy" onClick={() => copy(k, a.bank, a.accountNumber)} aria-label={`Copy ${a.bank} account number ${a.accountNumber}`}>
                          <span>{a.accountNumber}</span>
                          {copied === k ? <IconCheck width={15} height={15} /> : <IconCopy width={15} height={15} />}
                        </button>
                      ) : a.accountNumber}
                    </dd>
                  </div>
                </dl>

                {(hasNumber || a.qr) && (
                  <div className="gift-actions">
                    {hasNumber && (
                      <button className={`gift-btn ${copied === k ? "is-done" : ""}`} onClick={() => copy(k, a.bank, a.accountNumber)}>
                        {copied === k ? <><IconCheck width={14} height={14} /> Copied</> : <><IconCopy /> Copy number</>}
                      </button>
                    )}
                    {a.qr && <a className="gift-btn gift-btn-ghost" href={a.qr} download={`${a.bank.replace(/\W+/g, "-")}-QR`}>Save QR</a>}
                  </div>
                )}
              </article>
            );
          })}
        </div>}

        {say("gifts.note") && <p className="gifts-note reveal"><span aria-hidden /> {say("gifts.note")} <span aria-hidden /></p>}
      </div>
      {toast.node}
    </section>
  );
}
