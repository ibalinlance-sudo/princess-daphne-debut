"use client";
import { useCallback, useMemo, useState } from "react";
import { useWedding } from "./WeddingProvider";
import Words from "./Words";
import { IconCopy } from "./Icons";
import { useToast, copyText } from "./useToast";
import SectionDeco from "./SectionDeco";
import Lightbox from "./Lightbox";

// photos never shown in "Our Story in Frames", even if they are in the gallery list
const HIDDEN = new Set<string>([]);
const isHidden = (src: string) => {
  try { return HIDDEN.has(decodeURI(src.split(/[?#]/)[0])); } catch { return HIDDEN.has(src); }
};

export default function Gallery() {
  const [idx, setIdx] = useState<number | null>(null);
  const wedding = useWedding();
  const srcs = useMemo(() => wedding.photos.gallery.filter((s) => !isHidden(s)), [wedding.photos.gallery]);
  const toast = useToast();
  const close = useCallback(() => setIdx(null), []);

  // wide photos take two places in the grid: guessed from the folder, then corrected from the picture itself
  const [wide, setWide] = useState<Record<string, boolean>>({});
  const measure = useCallback((src: string, img: HTMLImageElement | null) => {
    if (!img?.complete || !img.naturalWidth) return;
    const w = img.naturalWidth > img.naturalHeight;
    setWide((m) => (m[src] === w ? m : { ...m, [src]: w }));
  }, []);
  const isWide = (src: string) => wide[src] ?? /\/landscape\//.test(src);

  return (
    <section id="gallery" className="section sec-ivory has-deco">
      <SectionDeco spots={["tr", "bl"]} frame={false} />
      <div className="container">
        <header className="sec-head reveal">
          <Words k="gallery.eyebrow" className="eyebrow" />
          <Words as="h2" k="gallery.title" className="title" />
          <div className="rule" />
        </header>
        {wedding.hashtag && (
          <div className="gal-tag reveal">
            <Words k="gallery.tag" className="gal-tag-hint" />
            <p className="gal-tag-name">
              {wedding.hashtag}
              <button type="button" className="gal-tag-copy" aria-label="Copy hashtag" title="Copy hashtag"
                onClick={async () => (await copyText(wedding.hashtag)) && toast.show("Hashtag copied")}>
                <IconCopy />
              </button>
            </p>
          </div>
        )}
        <div className="gallery-grid">
          {srcs.map((src, i) => (
            <button key={src} type="button" className={`g-item reveal ${isWide(src) ? "is-wide" : ""}`} onClick={() => setIdx(i)} aria-label={`Open photo ${i + 1}`}>
              <img ref={(el) => measure(src, el)} src={src} alt="" loading="lazy" decoding="async" onLoad={(e) => measure(src, e.currentTarget)} />
            </button>
          ))}
        </div>
      </div>

      {idx !== null && <Lightbox srcs={srcs} start={idx} onClose={close} />}
      {toast.node}
    </section>
  );
}
