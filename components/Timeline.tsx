"use client";
import Monogram from "./Monogram";
// The programme, in type alone: moments with a clock time stand centred at the top; the counted ones ("18") follow as a
// overlapping pearl cards, the numeral in a gold-ringed medallion (side by side on computers).

type Item = { time: string; label: string; place?: string; note?: string };

const counted = (s: Item) => /^\d+$/.test(s.time.trim());

export default function Timeline({ items }: { items: Item[] }) {
  return (
    <ol className="tl reveal">
      {items.map((s, i) => (
        <li key={s.label + i} className={`tl-item ${counted(s) ? "tl-count" : "tl-lead"}`}>
          {!counted(s) && <span className="tl-crest" aria-hidden><Monogram /></span>}
          <span className="tl-time">{s.time}</span>
          <span className="tl-text">
            <span className="tl-label">{s.label}</span>
            {s.place && <span className="tl-place">{s.place}</span>}
            {s.note && <span className="tl-note">{s.note}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
