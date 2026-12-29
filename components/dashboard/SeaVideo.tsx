"use client";
import { useRef } from "react";
import { defaultWedding, type Wedding } from "@/lib/wedding";
import { Card, PhotoPicker, Text, useUploader } from "./fields";
import { uploadVideo } from "./upload";

type Opening = Wedding["opening"];

/** Dashboard → Opening → Photos: the moving sea behind the opening screen, the top of the page (computers) and the invitation card. */
export default function SeaVideo({ o, set, connected }: { o: Opening; set: (patch: Partial<Opening>) => void; connected: boolean }) {
  const def = defaultWedding.opening;
  const input = useRef<HTMLInputElement>(null);
  const { busy, err, run } = useUploader(connected);
  return (
    <Card title="Moving background">
      <p className="db-hint">The sea behind the loading and envelope screens, the top of the page on computers, and the “Royal Invitation” card.</p>
      <div className="db-field">
        <span className="db-label">Video (MP4, up to 4 MB, no sound needed)</span>
        <div className="db-photo">
          <div className="db-photo-preview">
            {o.video ? <video key={o.video} src={o.video} poster={o.videoPoster || undefined} muted loop playsInline controls preload="metadata" style={{ width: "100%" }} /> : <span>Still picture only</span>}
            {busy && <span className="db-photo-busy">Uploading…</span>}
          </div>
          <div className="db-photo-actions">
            <button type="button" className="db-btn" disabled={busy} onClick={() => input.current?.click()}>Upload new</button>
            {o.video !== def.video && <button type="button" className="db-btn db-btn-ghost" onClick={() => set({ video: def.video, videoPoster: def.videoPoster })}>Original sea</button>}
            {o.video && <button type="button" className="db-btn db-btn-ghost" onClick={() => set({ video: "" })}>Remove</button>}
          </div>
          <input ref={input} type="file" accept="video/mp4,.mp4" hidden onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) run(async () => set({ video: await uploadVideo(f) }));
          }} />
        </div>
        {err && <small className="db-err">{err}</small>}
      </div>
      <Text label="Or a link to an MP4 file" value={/^https:/.test(o.video) ? o.video : ""} placeholder="https://…/sea.mp4" onChange={(v) => set({ video: v.trim() || def.video })} hint="For a bigger video. YouTube links don’t work here." />
      <PhotoPicker label="Still picture (while the video loads)" value={o.videoPoster} enabled={connected} maxEdge={1920} prefer="landscape" onChange={(v) => set({ videoPoster: v })}
        hint="Use a frame of the same video, so the change isn’t noticed." />
    </Card>
  );
}
