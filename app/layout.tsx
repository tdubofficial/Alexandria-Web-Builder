import "./globals.css";
import state from "@data/alexandria-state.json";
import type { Metadata } from "next";

const meta = (state as any).siteMeta;
const perf = (state as any).performance ?? {};
export const metadata: Metadata = { title: meta.name, description: meta.description ?? meta.name };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts: string | undefined = (state as any).theme?.typography?.googleFontsUrl;
  return (
    <html lang={meta.language ?? "en"}>
      <head>
        {fonts && <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />}
        {fonts && <link rel="stylesheet" href={fonts} />}
        {perf.speculation && (
          <script type="speculationrules" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            prerender: [{ where: { href_matches: "/*" }, eagerness: "moderate" }],
          }) }} />
        )}
      </head>
      <body>{children}</body>
    </html>
  );
}
