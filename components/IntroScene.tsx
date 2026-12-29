"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useWedding } from "./WeddingProvider";
import { weekdayOf } from "@/lib/date";
import Monogram from "./Monogram";
import CoupleName from "./CoupleName";
import SealBurst from "./SealBurst";
import { honoree, defaultWedding } from "@/lib/wedding";
import { EnvelopeFront, EnvelopeLiner, FlapInner, FlapOuter, SealBody } from "./EnvelopeArt";
import { BOUQUETS, bouquetSrc, fillOf, floraOf, floraScale, openingPalette } from "@/lib/opening";

// closed → opening (seal + flap) → rising (card drawn out) → ready (card stays in the envelope, photos fan out,
// "View Invitation" button) → leaving → open
export type Stage = "closed" | "opening" | "rising" | "ready" | "leaving" | "open";

// Card geometry, in envelope heights (H). Keep in sync with .env-card-wrap / .env-card in globals.css.
const CARD_TOP = 0.04;   // card's top edge sits just inside the envelope
const CARD_H = 2.1;      // card is taller than the envelope (the rest is hidden in the pocket)
const RISE = 1.7;        // how far it is pulled out — its bottom stays tucked inside (CARD_TOP + CARD_H - RISE = 0.44H)
const SPREAD = 1.06;      // width of envelope + photos, in envelope widths (the photos stay inside the envelope's width)
const ctaSpace = (vh: number) => (vh < 760 ? 124 : 150); // px kept free below the envelope for the countdown + button (tighter on short phones, see globals.css)

// Deterministic "random" dust (same on server and client → no hydration mismatch)
const rand = (i: number, n: number) => { const x = Math.sin(i * 91.37 + n * 12.9) * 43758.5453; return +(x - Math.floor(x)).toFixed(3); };
const dust = Array.from({ length: 26 }, (_, i) => ({
  left: rand(i, 1) * 100, delay: -rand(i, 2) * 18, dur: 12 + rand(i, 3) * 14,
  size: 2 + rand(i, 4) * 3.5, drift: Math.round((rand(i, 5) - 0.5) * 120), op: 0.3 + rand(i, 6) * 0.5,
}));

// Bubbles released by the envelope once the flap opens: [left %, size px, delay s, climb s, drift px]
const AIR: [number, number, number, number, number][] = [
  [18, 14, 2.3, 3.4, -46], [28, 26, 2.6, 4.2, 30], [37, 10, 2.4, 3.0, -18], [45, 34, 2.9, 4.6, 24], [52, 16, 2.5, 3.6, -30],
  [60, 22, 3.1, 4.0, 38], [68, 12, 2.7, 3.2, 20], [77, 28, 3.3, 4.4, 52], [33, 18, 3.6, 3.8, -40], [56, 12, 3.8, 3.2, 14], [71, 16, 4.1, 3.7, -22], [41, 20, 4.3, 4.1, 34],
];

export default function IntroScene({ stage, onOpen, onView }: { stage: Stage; guest?: string; onOpen: () => void; onView: () => void }) {
  const wedding = useWedding();
  const weekday = weekdayOf(wedding);
  const slots = wedding.photos.slots;
  const o = { ...defaultWedding.opening, ...wedding.opening };
  o.bouquet = bouquetSrc(o.bouquet, defaultWedding.opening.bouquet);
  const pal = useMemo(() => openingPalette(o.colors), [o.colors]);
  const liner = fillOf(o.liner, defaultWedding.opening.liner), paper = fillOf(o.paper, defaultWedding.opening.paper);
  const cardPhoto = slots.card.d ?? slots.card.m;
  const sidePhotos = ([["l", slots.envLeft], ["r", slots.envRight], ["c", slots.envCenter]] as const)
    .map(([side, s]) => [side, s?.m ?? s?.d] as const).filter(([, src]) => !!src);
  const cta = useRef<HTMLButtonElement>(null);
  // "48 days to go" above the button (worked out in the browser, so the server render never disagrees)
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => { setDays(Math.floor((new Date(wedding.dateISO).getTime() - Date.now()) / 86_400_000)); }, [wedding.dateISO]);
  const scene = useRef<HTMLDivElement>(null);
  // tall, cascading bouquets hang down the envelope's side; wide ones sit in the corner (see .env-deco-tall)
  const decoImg = useRef<HTMLImageElement>(null);
  // included bouquets are known up front (so the bouquet arrives with the envelope, already in place); an uploaded one is
  // measured when it loads and stays invisible until then (no jump from the corner to the side)
  const knownTall = BOUQUETS.find(([src]) => src === o.bouquet)?.[2];
  const [measuredTall, setMeasuredTall] = useState<boolean | null>(null);
  const tallDeco = knownTall ?? measuredTall;
  const checkDeco = useCallback(() => { const i = decoImg.current; if (i?.naturalWidth) setMeasuredTall(i.naturalHeight > i.naturalWidth * 1.5); }, []);
  useEffect(() => { setMeasuredTall(null); checkDeco(); }, [o.bouquet, checkDeco]);
  const envRef = useRef<HTMLButtonElement>(null);
  const sealRef = useRef<HTMLSpanElement>(null);

  // The scene waits (monogram and name over the sea) until its lettering, seal, flowers and fonts have arrived, so it appears whole;
  // never longer than 4 seconds. Pictures still on their way after that stay hidden and fade in one by one.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const sc = scene.current;
    if (!sc) return;
    let live = true;
    const arrived = (i: HTMLImageElement) => i.complete ? Promise.resolve() : new Promise<void>((done) => {
      i.addEventListener("load", () => done(), { once: true });
      i.addEventListener("error", () => done(), { once: true });
    });
    const show = () => {
      if (!live) return;
      live = false;
      sc.querySelectorAll<HTMLImageElement>(".flora img, .env-deco img, .intro-names img").forEach((i) => {
        if (i.complete) return;
        i.dataset.wait = "1"; // a data attribute: React never touches it
        arrived(i).then(() => { delete i.dataset.wait; });
      });
      setLoaded(true);
    };
    const main = [...sc.querySelectorAll<HTMLImageElement>(".intro-names img, .env-seal img, .env-deco img, .flora img")].map(arrived);
    Promise.all([...main, document.fonts?.ready.catch(() => {})]).then(show);
    const limit = setTimeout(show, 4000);
    return () => { live = false; clearTimeout(limit); };
  }, []);

  // React doesn't write the muted attribute, and phones only autoplay silent video: set it by hand and press play.
  // Guests who ask for reduced motion keep the still picture.
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = film.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.removeAttribute("autoplay"); v.pause(); return; }
    v.muted = true;
    v.play().catch(() => {}); // low-power mode: the still stays
  }, []);

  const stageNow = useRef(stage);
  stageNow.current = stage;
  const hasPics = sidePhotos.length > 0;

  // Fit everything to the screen the guest actually has. Measured from the scene itself (not window.innerHeight),
  // and again whenever it changes size: phone toolbars showing/hiding, rotation, in-app browsers, late-loading fonts.
  const fit = useCallback(() => {
    const sc = scene.current, env = envRef.current;
    if (!sc || !env) return;
    const content = env.parentElement as HTMLElement; // .intro-content
    const vw = sc.clientWidth, vh = Math.min(sc.clientHeight, window.visualViewport?.height ?? Infinity);
    const st = stageNow.current;

    if (st === "closed") {
      // closed: shrink the envelope if the title + envelope + "Tap the seal" hint would not fit (short screens)
      env.style.width = "";
      const others = content.offsetHeight - env.offsetHeight;
      const maxW = ((vh - others - 12) * 600) / 440;
      if (env.offsetWidth > maxW) env.style.width = `${Math.max(170, Math.floor(maxW))}px`;
    }
    // 1% of the card's width, for phones without container-query units (see .env-card in globals.css)
    env.style.setProperty("--cq-px", `${((env.offsetWidth * 0.92) / 100).toFixed(2)}px`);

    if (st !== "rising" && st !== "ready") return;
    // open: fit envelope + pulled-out card + fanned photos above the button: scale down if needed and re-centre.
    // Untransformed position (offsetTop ignores the transform this sets, so it can be re-run while open)
    const H = env.offsetHeight, W = env.offsetWidth;
    const envTop = content.offsetTop + env.offsetTop;
    const top = envTop + (CARD_TOP - RISE) * H;
    const bottom = envTop + H + 0.06 * H;
    const CTA_SPACE = ctaSpace(vh);
    const room = vh - CTA_SPACE - vh * 0.035;
    const s = Math.min(1, room / (bottom - top), (vw * 0.98) / (W * (hasPics ? SPREAD : 1.04)));
    // centre envelope + button together, the button just below the envelope
    const groupH = (bottom - top) * s;
    const blockTop = Math.max(vh * 0.02, (vh - groupH - CTA_SPACE) / 2);
    const cy = envTop + H / 2;
    const ty = blockTop - cy - (top - cy) * s;
    sc.style.setProperty("--cta-b", `${Math.max(16, sc.clientHeight - blockTop - groupH - CTA_SPACE + 20).toFixed(1)}px`);
    sc.style.setProperty("--rs", s.toFixed(4));
    sc.style.setProperty("--rty", `${ty.toFixed(1)}px`);
    // "View Invitation": the card pops up (lifted by 5% of its 5H-tall wrap) and then comes forward until it covers the
    // screen. Its on-screen box after the pop → the zoom's origin, offset to the screen centre and scale.
    const cardTop = cy + (envTop + (CARD_TOP - RISE) * H - cy) * s + ty - 0.25 * H * s;
    const cardH = CARD_H * H * s, cardW = 0.92 * W * s;
    const cx = content.offsetLeft + env.offsetLeft + W / 2, cardCy = cardTop + cardH / 2;
    const k = Math.max(vw / cardW, vh / cardH) * 1.12;
    sc.style.setProperty("--zx", `${(cx - content.offsetLeft).toFixed(1)}px`);
    sc.style.setProperty("--zy", `${(cardCy - content.offsetTop).toFixed(1)}px`);
    sc.style.setProperty("--ztx", `${(vw / 2 - cx).toFixed(1)}px`);
    sc.style.setProperty("--zty", `${(sc.clientHeight / 2 - cardCy).toFixed(1)}px`);
    sc.style.setProperty("--zk", k.toFixed(3));
    sc.style.setProperty("--bx", `${(vw / 2).toFixed(1)}px`);
    sc.style.setProperty("--by", `${(sc.clientHeight / 2).toFixed(1)}px`);
  }, [hasPics]);

  useLayoutEffect(() => { if (stage === "closed" || stage === "rising") fit(); }, [stage, fit, loaded]);

  useEffect(() => {
    let raf = 0;
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    window.addEventListener("resize", again);
    window.addEventListener("orientationchange", again);
    window.visualViewport?.addEventListener("resize", again);
    document.fonts?.ready.then(again).catch(() => {});
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", again);
      window.removeEventListener("orientationchange", again);
      window.visualViewport?.removeEventListener("resize", again);
    };
  }, [fit]);

  useEffect(() => { if (stage === "ready") cta.current?.focus({ preventScroll: true }); }, [stage]);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !scene.current) return;
    scene.current.style.setProperty("--px", ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
    scene.current.style.setProperty("--py", ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
  };

  return (
    <div ref={scene} className={`intro stage-${stage} ${loaded ? "" : "is-loading"}`} onPointerMove={onMove}>
      <div className="intro-bg" style={{ backgroundImage: `url("${o.videoPoster}")` }}>
        {o.video && <video ref={film} className="intro-film" src={o.video} poster={o.videoPoster} autoPlay muted loop playsInline preload="auto" disablePictureInPicture aria-hidden tabIndex={-1} />}
      </div>
      <div className={`intro-load ${loaded ? "is-done" : ""}`} role="status" aria-label="Loading the invitation"><Monogram /><CoupleName onDark /><i /></div>

      <div className="intro-shade" />
      <div className="intro-linen" />
      <div className="intro-leak" />

      {/* sprays framing the scene, like the printed invitation (dashboard → Opening → Decor) */}
      <div className="intro-flora" aria-hidden style={{ ["--fk" as string]: floraScale(o.cornerSize) }}>
        {floraOf(o.corners, o.sides !== false).map((f) => (
          <span key={f.spot} className={`flora flora-${f.spot}`}><img src={f.src} alt="" fetchPriority="high" decoding="async" style={{ transform: f.turn }} /></span>
        ))}
      </div>

      {o.dust !== false && <div className="intro-dust" aria-hidden>
        {dust.map((d, i) => (
          <span key={i} style={{
            left: `${d.left}%`, width: d.size, height: d.size, opacity: d.op,
            animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s`, ["--drift" as string]: `${d.drift}px`,
          }} />
        ))}
      </div>}

      <div className="intro-content">
        <header className="intro-head">
          {o.eyebrow && <p className="intro-eyebrow">{o.eyebrow}</p>}
          <h1 className="intro-names"><CoupleName onDark /></h1>
          <p className="intro-date">{weekday} <i /> {wedding.dateLabel}</p>
        </header>

        <button ref={envRef} className={`env ${sidePhotos.some(([side]) => side === "c") ? "env-3" : ""}`} onClick={onOpen} aria-label="Open the invitation">
          <span className="env-shadow" />
          <span className="env-back"><EnvelopeLiner p={pal} fill={liner} /></span>

          {/* photos tucked in behind the card; they fan out to the left and right once it is drawn out */}
          <span className="env-card-wrap">
            <span className="env-card">
              {/* full-width photo, monogram medallion pressed over its lower edge */}
              <span className="card-photo">
                <img src={cardPhoto} alt="" fetchPriority="low" />
                <span className="card-medal"><Monogram /></span>
              </span>
              <span className="card-body">
                {o.invited && <span className="card-invited">{o.invited}</span>}
                {o.to && <span className="card-to">{o.to}</span>}
                <span className="card-names">{wedding.nameImage ? <CoupleName /> : <>{honoree(wedding)}</>}</span>
                {!wedding.page?.off?.includes("envelope/date") && <span className="card-when">
                  <span>{weekday.slice(0, 3)}</span>
                  <b>{Number(wedding.dateISO.slice(8, 10))}</b>
                  <span>{wedding.dateLabel.split(" ")[0].slice(0, 3)} {wedding.dateISO.slice(0, 4)}</span>
                </span>}
                {o.showTime !== false && wedding.ceremony.time && <span className="card-time">{wedding.page?.only && `${wedding.ceremony.label} `}at {wedding.ceremony.time}</span>}
                {o.showVenue !== false && wedding.ceremony.name && (
                  <span className="card-venue">
                    {wedding.ceremony.name}
                    {wedding.ceremony.address && <small>{wedding.ceremony.address}</small>}
                  </span>
                )}
                {/* lower part of the card: an ornament + reception right under the text (in view while the card is drawn out,
                    before the photos rise), and a closing line at the very bottom (seen when the card pops up) */}
                <span className="card-orn" aria-hidden><Flourish /></span>
                {(o.cardNote || (o.showReception !== false && wedding.reception.name)) && (
                  <span className="card-foot">
                    {o.cardNote && <span className="card-note">{o.cardNote}</span>}
                    {o.showReception !== false && wedding.reception.name && <span className="card-rec">{wedding.reception.name}</span>}
                  </span>
                )}
                <span className="card-end">
                  <span className="card-sprig" aria-hidden><Flourish sprig /></span>
                  {o.cardClosing && <span className="card-closing">{o.cardClosing}</span>}
                  {o.showHashtag !== false && wedding.hashtag && <span className="card-tag">{wedding.hashtag}</span>}
                </span>
              </span>
            </span>
          </span>

          {/* in front of the card, behind the envelope's front. Clipped so a photo can only reach past the envelope's sides
              above its opening — it comes out of the envelope */}
          {sidePhotos.length > 0 && (
            <span className="env-pics" aria-hidden>
              {sidePhotos.map(([side, src]) => (
                <span key={side} className={`env-pic env-pic-${side}`}><img src={src} alt="" fetchPriority="low" decoding="async" /></span>
              ))}
            </span>
          )}

          {/* air bubbles that rise out of the envelope once the flap is open */}
          {stage !== "closed" && <span className="env-air" aria-hidden>
            {AIR.map(([x, size, delay, dur, drift], i) => (
              <i key={i} style={{ left: `${x}%`, width: size, height: size, animationDelay: `${delay}s`, animationDuration: `${dur}s`, ["--drift" as string]: `${drift}px` }} />
            ))}
          </span>}

          <span className="env-pocket">
            <EnvelopeFront p={pal} fill={paper} />
          </span>

          <span className="env-flap">
            <span className="flap-out"><FlapOuter p={pal} fill={paper} /></span>
            <span className="flap-in"><FlapInner p={pal} fill={liner} /></span>
          </span>

          {/* bouquet tucked over a bottom corner (mirrored for the right corner) */}
          {o.bouquet && (
            <span className={`env-deco ${o.bouquetSide === "right" ? "env-deco-r" : ""} ${tallDeco ? "env-deco-tall" : ""} ${tallDeco === null ? "env-deco-wait" : ""}`} aria-hidden>
              <img ref={decoImg} src={o.bouquet} alt="" fetchPriority="high" onLoad={checkDeco} />
            </span>
          )}

          <span ref={sealRef} className="env-seal">
            <span className="seal-half seal-l"><SealBody id="l" p={pal} src={o.seal} /></span>
            <span className="seal-half seal-r"><SealBody id="r" p={pal} src={o.seal} /></span>
          </span>
        </button>

        {/* hidden the moment the seal is tapped (kept in the layout so the envelope doesn't jump) */}
        {o.hint && <p className="intro-hint" aria-hidden={stage !== "closed"}>{o.hint}</p>}
      </div>

      {/* the surprise: light, sparks and petals burst from the seal when it is tapped */}
      <SealBurst fire={stage !== "closed"} origin={sealRef} />

      <div className="intro-cta-wrap" aria-hidden={stage !== "ready"}>
        {o.countdown !== false && days !== null && days >= 0 && (
          <p className="intro-count">
            {days === 0 ? <span className="intro-count-txt">{o.todayText}</span>
              : <><b>{days}</b><span className="intro-count-txt">{days === 1 ? "day" : "days"} {o.countText}</span></>}
          </p>
        )}
        <button ref={cta} type="button" className="intro-cta" onClick={onView} tabIndex={stage === "ready" ? 0 : -1}>
          <span className="intro-cta-label">{o.button || "View Invitation"}</span>
          <span className="intro-cta-arrow" aria-hidden>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </button>
      </div>
    </div>
  );
}

/* thin olive flourish for the card: a centred diamond with leaves and fading rules (`sprig`: a small leafy branch) */
function Flourish({ sprig }: { sprig?: boolean }) {
  if (sprig) return (
    <svg viewBox="0 0 80 26" fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round">
      <path d="M8 20 C 26 12, 54 12, 72 20" />
      {[16, 26, 36, 44, 54, 64].map((x, i) => (
        <path key={x} d={i % 2 ? `M${x} 14.5 q 3 -7 9 -8 q -2 6 -9 8 Z` : `M${x} 15.5 q -3 -7 -9 -8 q 2 6 9 8 Z`} fill="currentColor" fillOpacity=".18" />
      ))}
      <circle cx="40" cy="9" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
  return (
    <svg viewBox="0 0 160 14" fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round">
      <defs><linearGradient id="orn-fade-l" x1="0" x2="1"><stop offset="0" stopOpacity="0" stopColor="currentColor" /><stop offset="1" stopColor="currentColor" /></linearGradient></defs>
      <path d="M6 7 H62" stroke="url(#orn-fade-l)" /><path d="M98 7 H154" stroke="url(#orn-fade-l)" transform="rotate(180 126 7)" />
      <path d="M80 2 L85 7 L80 12 L75 7 Z" fill="currentColor" fillOpacity=".25" />
      <path d="M74 7 q -6 -6 -12 -3 q 5 4 12 3 Z M86 7 q 6 -6 12 -3 q -5 4 -12 3 Z" fill="currentColor" fillOpacity=".2" />
    </svg>
  );
}
