import React from "react";
import state from "@data/alexandria-state.json";
import { MotionDriver } from "./animation/MotionDriver";
import { GsapDriver } from "./animation/GsapDriver";
import type { AnimationDirective, MotionTheme } from "./animation/schema";
import HeroBlock from "@/components/blocks/HeroBlock";
import FeatureGridBlock from "@/components/blocks/FeatureGridBlock";
import ContactFormBlock from "@/components/blocks/ContactFormBlock";

const BlockRegistry: Record<string, React.FC<any>> = { HeroBlock, FeatureGridBlock, ContactFormBlock };

/** css driver → compositor-native scroll-driven animation utility (zero JS).
 *  Defined in globals.css behind @supports + prefers-reduced-motion. */
const CSS_CLASS: Record<string, string> = { fadeUp: "sda-fade-up", fade: "sda-fade", rise: "sda-rise" };

export default function DynamicRenderer({ currentPath = "/" }: { currentPath?: string }) {
  const { theme, pages, siteMeta, navigation } = state as any;
  const motionTheme = theme.motion as MotionTheme | undefined;
  const page = pages.find((p: any) => p.path === currentPath);

  if (!page) {
    return <div className="p-10 text-center" role="alert">404 — page not found in canvas.</div>;
  }

  const wrap = (block: any, child: React.ReactNode) => {
    const d = block.animation as AnimationDirective | undefined;
    const driver = d?.driver ?? motionTheme?.defaultDriver ?? "motion";
    if (!d || !motionTheme?.enabled) return <div key={block.id}>{child}</div>;
    if (driver === "css")
      return <div key={block.id} className={CSS_CLASS[d.preset ?? "fadeUp"] ?? "sda-fade-up"}>{child}</div>;
    if (driver === "gsap")
      return <GsapDriver key={block.id} directive={d} theme={motionTheme}>{child}</GsapDriver>;
    return <MotionDriver key={block.id} directive={d} theme={motionTheme}>{child}</MotionDriver>;
  };

  return (
    <div className="min-h-screen flex flex-col"
      style={{ backgroundColor: theme.colors.background, color: theme.colors.textPrimary, fontFamily: theme.typography.fontBody }}>
      <header className="px-6 py-3 flex justify-between items-center sticky top-0 z-40"
        style={{ backgroundColor: theme.colors.surface }}>
        <a href="/" className="font-bold text-xl min-h-11 inline-flex items-center focus-visible:outline focus-visible:outline-2"
          style={{ fontFamily: theme.typography.fontHeading }}>{siteMeta.name}</a>
        <nav aria-label="Primary" className="flex gap-2">
          {navigation.links.map((l: any) => (
            <a key={l.path} href={l.path}
              className="font-medium px-3 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:opacity-70 focus-visible:outline focus-visible:outline-2">
              {l.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="flex-grow">
        {page.blocks.map((block: any) => {
          const Component = BlockRegistry[block.type];
          if (!Component)
            return <div key={block.id} className="p-4 border border-red-500">Missing component: {block.type}</div>;
          return wrap(block, <Component theme={theme} {...block.props} />);
        })}
      </main>
      <footer className="p-6 text-center text-sm" style={{ color: theme.colors.textSecondary }}>
        © {new Date().getFullYear()} {siteMeta.name}. Powered by Alexandria.
      </footer>
    </div>
  );
}
