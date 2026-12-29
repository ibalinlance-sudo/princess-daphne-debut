"use client";
import { Fragment } from "react";
import { say } from "@/lib/words";
import { useWedding } from "./WeddingProvider";

/** "The *Eighteens*" → The <em>Eighteens</em> */
export const rich = (text: string) =>
  text.split(/\*([^*]+)\*/).map((t, i) => (i % 2 ? <em key={i}>{t}</em> : <Fragment key={i}>{t}</Fragment>));

/** The site's wordings (lib/words.ts), as edited in the dashboard: say("hero.button"). */
export function useSay() {
  const wedding = useWedding();
  return (key: string, extra?: Record<string, string>) => say(wedding, key, extra);
}

/** One wording in its own element; nothing at all when it was emptied in the dashboard. */
export default function Words({ k, as: Tag = "p", className, extra }: { k: string; as?: "p" | "h2" | "span" | "small" | "figcaption"; className?: string; extra?: Record<string, string> }) {
  const text = useSay()(k, extra);
  return text.trim() ? <Tag className={className}>{rich(text)}</Tag> : null;
}
