"use client";
import { useWedding } from "./WeddingProvider";

// The monogram (the pearl shell, made from public/monogram/monogram.png), always in its own colours. Sized by font-size: 1em high.
export default function Monogram({ className = "" }: { className?: string }) {
  const wedding = useWedding();
  return <img className={`monogram ${className}`} src={wedding.monogramImage} alt={`${wedding.monogram.join("")} monogram`} decoding="async" />;
}
