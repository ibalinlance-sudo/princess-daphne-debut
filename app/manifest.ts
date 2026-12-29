import type { MetadataRoute } from "next";
import { honoree } from "@/lib/wedding";
import { getContent } from "@/lib/content";

// "Add to Home Screen": her name and the pearl shell icon, in the site’s sea colours.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const w = await getContent();
  const couple = `${honoree(w)}`;
  return {
    name: `${couple} · Debut`,
    short_name: couple,
    description: w.meta.description,
    start_url: "/",
    display: "standalone",
    background_color: "#f2f9fb",
    theme_color: "#0a3f56",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
