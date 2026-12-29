"use client";
// The looping sea behind a section: fetched only as the section comes near, and paused while it is off screen.
import { useEffect, useRef } from "react";
import { useWedding } from "./WeddingProvider";

export default function SeaFilm() {
  const { video, videoPoster } = useWedding().opening;
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = film.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the still picture stays
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { rootMargin: "300px 0px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <div className="sea-film" style={{ backgroundImage: `url("${videoPoster}")` }} aria-hidden>
      {video && <video ref={film} src={video} muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1} />}
    </div>
  );
}
