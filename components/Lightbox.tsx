"use client";
// The gallery's full-screen viewer. Rendered on <body>, so no section can hold it under the site's top bar.
// Photos sit side by side in a snapping strip: swipe on phones, arrows / keys on computers, or tap a thumbnail.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function Lightbox({ srcs, start, onClose }: { srcs: string[]; start: number; onClose: () => void }) {
  const [idx, setIdx] = useState(start);
  const target = useRef(start); // where the strip is heading, so quick taps add up
  const strip = useRef<HTMLDivElement>(null), thumbs = useRef<HTMLDivElement>(null), close = useRef<HTMLButtonElement>(null);
  const n = srcs.length;

  const show = useCallback((i: number) => {
    const el = strip.current;
    if (!el) return;
    const to = (i + n) % n;
    const near = Math.abs(to - target.current) === 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.current = to;
    el.scrollTo({ left: to * el.clientWidth, behavior: near ? "smooth" : "instant" });
  }, [n]);

  useEffect(() => {
    const el = strip.current!, opener = document.activeElement as HTMLElement | null;
    el.scrollTo({ left: start * el.clientWidth, behavior: "instant" });
    close.current?.focus({ preventScroll: true });
    document.body.classList.add("locked");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") show(target.current + 1);
      if (e.key === "ArrowLeft") show(target.current - 1);
    };
    // turning the phone changes the width of a slide: stay on the same photo
    const onResize = () => el.scrollTo({ left: target.current * el.clientWidth, behavior: "instant" });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.classList.remove("locked");
      opener?.focus({ preventScroll: true });
    };
  }, [start, onClose, show]);

  // keep the current thumbnail in the middle of its row
  useEffect(() => {
    const row = thumbs.current, t = row?.children[idx] as HTMLElement | undefined;
    if (row && t) row.scrollTo({ left: t.offsetLeft - (row.clientWidth - t.offsetWidth) / 2, behavior: "smooth" });
  }, [idx]);

  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onScroll = () => {
    const el = strip.current!;
    const i = Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    setIdx(i);
    clearTimeout(settle.current);
    settle.current = setTimeout(() => { target.current = i; }, 140);
  };

  return createPortal(
    <div className="lb" role="dialog" aria-modal="true" aria-label="Photo viewer">
      <div className="lb-top">
        <span className="lb-count" aria-live="polite"><b>{idx + 1}</b> of {n}</span>
        <button ref={close} type="button" className="lb-btn" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <div ref={strip} className="lb-strip" onScroll={onScroll}>
        {srcs.map((src, i) => (
          <div key={src} className="lb-slide" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <img src={src} alt={`Photo ${i + 1}`} loading={Math.abs(i - idx) < 2 ? "eager" : "lazy"} decoding="async" draggable={false} />
          </div>
        ))}
      </div>
      {n > 1 && <>
        <button type="button" className="lb-btn lb-prev" aria-label="Previous photo" onClick={() => show(target.current - 1)}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button type="button" className="lb-btn lb-next" aria-label="Next photo" onClick={() => show(target.current + 1)}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <div ref={thumbs} className="lb-thumbs">
          {srcs.map((src, i) => (
            <button key={src} type="button" className={i === idx ? "on" : ""} aria-label={`Show photo ${i + 1}`} aria-current={i === idx} onClick={() => show(i)}>
              <img src={src} alt="" decoding="async" draggable={false} />
            </button>
          ))}
        </div>
      </>}
    </div>,
    document.body,
  );
}
