"use client";
import { useEffect, useRef, useState } from "react";
import { useWedding, useHiddenSections } from "./WeddingProvider";
import CoupleName from "./CoupleName";
import SeaFilm from "./SeaFilm";
import Words, { useSay } from "./Words";
import { weddingDate, weekdayOf } from "@/lib/date";
import { honoree, defaultWedding, type PhotoSlot } from "@/lib/wedding";

const SLIDE_MS = 6500;

function diff(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now());
  const s = Math.floor(ms / 1000);
  return { done: ms === 0, units: { Days: Math.floor(s / 86400), Hours: Math.floor((s % 86400) / 3600), Minutes: Math.floor((s % 3600) / 60), Seconds: s % 60 } };
}

export default function Hero() {
  const wedding = useWedding();
  const say = useSay();
  const ref = useRef<HTMLElement>(null);
  const [t, setT] = useState<ReturnType<typeof diff> | null>(null);
  const [play, setPlay] = useState(false);
  const [slide, setSlide] = useState(0);

  // slideshow photos, minus anything shown in Save the Date; falls back to the single hero photo
  const key = (u?: string) => { try { return u ? decodeURI(u) : ""; } catch { return u ?? ""; } };
  const sd = wedding.photos.slots.savedate ?? {};
  const taken = new Set([...(wedding.photos.savedateSlides ?? []), sd.m, sd.d].filter(Boolean).map(key));
  // only the built-in default slides are de-duplicated; a photo picked in the dashboard is always shown
  // (Save the Date's slides are phone photos, so de-duplicating picked ones hid them on phones only)
  const builtIn = new Set(defaultWedding.photos.heroSlides.flatMap((s) => [s.m, s.d]).filter(Boolean).map(key));
  const drop = (u?: string) => !!u && builtIn.has(key(u)) && taken.has(key(u));
  const slides = (wedding.photos.heroSlides ?? [])
    .map((s): PhotoSlot => ({ m: drop(s.m) ? undefined : s.m || undefined, d: drop(s.d) ? undefined : s.d || undefined }))
    .filter((s) => s.m || s.d);
  // a Hero photo picked in the dashboard (Section photos) leads the slideshow; otherwise it's only the fallback.
  // If only one of phone/computer was picked, it's used on both (as the dashboard says).
  const hero = wedding.photos.slots.hero ?? {};
  const defHero = defaultWedding.photos.slots.hero;
  const lead: PhotoSlot = { m: hero.m !== defHero.m ? hero.m : undefined, d: hero.d !== defHero.d ? hero.d : undefined };
  if (lead.m || lead.d) slides.unshift({ m: lead.m ?? lead.d, d: lead.d ?? lead.m });
  if (!slides.length) slides.push(hero);

  useEffect(() => {
    const target = weddingDate(wedding);
    setT(diff(target));
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [wedding]);

  // Start the entrance once the envelope intro has finished and the page unlocks.
  useEffect(() => {
    const check = () => !document.body.classList.contains("locked") && (setPlay(true), true);
    let mo: MutationObserver | undefined;
    const t0 = setTimeout(() => {
      if (check()) return;
      mo = new MutationObserver(() => { if (check()) mo?.disconnect(); });
      mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }, 50);
    // or earlier: "View Invitation" reveals the hero while the envelope is still fading out
    const reveal = () => setPlay(true);
    window.addEventListener("wedding:reveal", reveal);
    return () => { clearTimeout(t0); mo?.disconnect(); window.removeEventListener("wedding:reveal", reveal); };
  }, []);

  // Crossfade loop (paused for reduced motion).
  useEffect(() => {
    if (!play || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setSlide((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearInterval(id);
  }, [play, slides.length]);

  // Gentle scroll parallax.
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty("--p", Math.min(1, Math.max(0, window.scrollY / el.offsetHeight)).toFixed(4)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); };
  }, []);

  const rsvpOn = !useHiddenSections().includes("rsvp");
  // a custom link can leave out some of these details
  const show = (k: string) => !wedding.page?.off?.includes(`hero/${k}`);
  const units = Object.entries(t?.units ?? { Days: 0, Hours: 0, Minutes: 0, Seconds: 0 });

  return (
    <section id="home" ref={ref} className="hero" data-play={play} style={{ "--slide-ms": `${SLIDE_MS}ms` } as React.CSSProperties}>
      {/* computers: the moving sea, with the portraits in an arched frame beside the words; phones: the portrait fills the screen */}
      <SeaFilm />
      <div className="hero-bg">
        {slides.map((s, i) => (
          <picture key={i} className={`hero-slide ${i === slide ? "on" : ""}`}>
            {s.m && s.d && <source media="(min-width: 760px) and (max-width: 899px)" srcSet={s.d} />}
            <img src={s.m ?? s.d} alt={i === 0 ? `${honoree(wedding)}` : ""}
              loading={i < 2 ? "eager" : "lazy"} decoding="async" fetchPriority={i === 0 ? "high" : "auto"} />
          </picture>
        ))}
      </div>
      <div className="shade" />

      {/* the bottom watercolour sprays of the envelope scene, so the hero follows on from it */}
      <div className="hero-flora" aria-hidden>
        {([["bottom-left", "bl"], ["bottom-right", "br"]] as const).map(([f, k]) => wedding.photos.deco[k] && (
          <img key={f} className={`hflora hflora-${f}`} src={wedding.photos.deco[k]} alt="" decoding="async" />
        ))}
      </div>

      <div className="hero-inner">
        <Words k="hero.eyebrow" className="hero-eyebrow" />
        <h1><CoupleName onDark /></h1>

        {show("date") && <p className="hero-date">{weekdayOf(wedding)}, {wedding.dateLabel}</p>}
        {(show("time") || show("venue")) && (
          <p className="hero-meta">
            {show("time") && <span className="hm-time">{wedding.page?.only && `${wedding.ceremony.label} · `}{wedding.ceremony.time}</span>}
            {show("time") && show("venue") && <span className="hm-dot">·</span>}
            {show("venue") && <span className="hm-venue">{wedding.ceremony.name}</span>}
          </p>
        )}

        {!show("countdown") ? null : t?.done ? (
          <Words k="hero.today" className="hero-today" />
        ) : (
          <div className="countdown" role="timer" aria-label="Countdown to the debut">
            {units.map(([label, n]) => (
              <div key={label} className="unit">
                <div className="num" suppressHydrationWarning>{t ? String(n).padStart(2, "0") : "--"}</div>
                <div className="lbl">{say(`hero.${label.toLowerCase()}`)}</div>
              </div>
            ))}
          </div>
        )}

        {rsvpOn && show("rsvp") && (
          <div className="hero-cta">
            <a className="hero-btn" href="#rsvp">{say("hero.button")}</a>
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <div className="hero-dots" aria-hidden>
          {slides.map((_, i) => <i key={i} className={i === slide ? "on" : ""} />)}
        </div>
      )}
    </section>
  );
}
