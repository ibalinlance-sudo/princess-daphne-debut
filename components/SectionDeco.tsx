"use client";
import { useWedding } from "./WeddingProvider";
// Soft background for a light section: blush watercolour washes, a fine frame, and the magenta lily & rose
// sprays in some corners. Each corner has its own artwork (photos.deco, set in the dashboard); the side sprigs reuse the
// bottom ones. Purely decorative: sits behind the content and ignores clicks.
type Spot = "tl" | "tr" | "bl" | "br" | "ml" | "mr";

const CORNER = { tl: "tl", tr: "tr", bl: "bl", br: "br", ml: "bl", mr: "br" } as const;

export default function SectionDeco({ spots, frame = true }: { spots: Spot[]; frame?: boolean }) {
  const { deco } = useWedding().photos;
  return (
    <div className="sdeco" aria-hidden>
      <span className="sdeco-wash" />
      {frame && <span className="sdeco-frame" />}
      {spots.map((s) => deco[CORNER[s]] && <img key={s} className={`sdeco-flower sdeco-${s}`} src={deco[CORNER[s]]} alt="" loading="lazy" decoding="async" />)}
    </div>
  );
}
