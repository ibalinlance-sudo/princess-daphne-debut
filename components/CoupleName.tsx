"use client";
import { useWedding } from "./WeddingProvider";
import { honoree } from "@/lib/wedding";

// The couple's names as lettering (wedding.nameImage). "ink" shows the artwork's own colours (light backgrounds);
// "light" paints it in the surrounding text colour through a CSS mask (dark photos). No image = typed names.
// onDark: use the brighter lettering (wedding.nameImageLight) when there is one.
export default function CoupleName({ tone = "ink", className = "", amp = "&", onDark = false }: { tone?: "ink" | "light"; className?: string; amp?: string; onDark?: boolean }) {
  const w = useWedding();
  const src = (onDark && w.nameImageLight) || w.nameImage;
  if (!src) return <>{w.groom}{w.bride && <> <span className="amp">{amp}</span> {w.bride}</>}</>;
  const label = `${honoree(w)}`; // as the lettering reads
  if (tone === "ink") return <img className={`couple-name ${className}`} src={src} alt={label} fetchPriority="high" decoding="async" />;
  const mask = `url("${src}")`;
  return <span className={`couple-name couple-name-mask ${className}`} role="img" aria-label={label} style={{ WebkitMaskImage: mask, maskImage: mask }} />;
}
