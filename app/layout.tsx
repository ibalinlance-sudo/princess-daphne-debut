import type { Metadata, Viewport } from "next";
import { honoreeFull, honoree } from "@/lib/wedding";
import { Cormorant_Garamond, EB_Garamond, Pinyon_Script } from "next/font/google";
import { getContent } from "@/lib/content";
import { say } from "@/lib/words";
import { publicUrl, shareMeta } from "@/lib/seo";
import { themeCss } from "@/lib/theme";
import { backgroundsCss } from "@/lib/backgrounds";
import "./globals.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-display" });
const garamond = EB_Garamond({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-body" });
const script = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-script" });

export async function generateMetadata(): Promise<Metadata> {
  const w = await getContent();
  const couple = `${honoree(w)}`;
  const base = await publicUrl();
  return {
    metadataBase: new URL(base),
    applicationName: couple,
    keywords: [...new Set([couple, honoreeFull(w), `${couple} debut`, "debut invitation", "18th birthday", say(w, "hero.eyebrow"), "under the sea debut", "Talisay City debut", "RSVP", w.dateLabel, w.reception.name].filter(Boolean))],
    authors: [{ name: couple }],
    creator: couple,
    category: "event",
    appleWebApp: { capable: true, title: couple, statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false, email: false, address: false },
    ...shareMeta(w, null, false, base),
  };
}

export const viewport: Viewport = { themeColor: "#062f44", colorScheme: "light", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // fonts & colours chosen in the dashboard (validated in lib/theme.ts)
  const content = await getContent();
  const theme = themeCss(content.theme);
  // the dashboard keeps the original fonts, whatever the site uses
  const fonts = theme && `${theme}html:root:has(.db){--font-display:${cormorant.style.fontFamily};--font-body:${garamond.style.fontFamily};--font-script:${script.style.fontFamily}}`;
  const css = fonts + backgroundsCss(content.backgrounds); // section backgrounds, checked in lib/backgrounds.ts
  return (
    <html lang="en" className={`${cormorant.variable} ${garamond.variable} ${script.variable}`}>
      {css && <head><style id="wedding-theme" dangerouslySetInnerHTML={{ __html: css }} /></head>}
      <body>{children}</body>
    </html>
  );
}
