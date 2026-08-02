"use client";
// src/lib/animation/GsapDriver.tsx
// Alexandria GSAP driver. Blocks stay presentational; this maps a canvas
// `animation.gsap` directive to a registered GSAP effect. Client-only.
//
// Install: npm install gsap @gsap/react   (all plugins are free since GSAP 3.13)

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { useGSAP } from "@gsap/react";
import type { AnimationDirective, MotionTheme } from "./schema";

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, MorphSVGPlugin, useGSAP);

// --- Register the canvas-facing effect vocabulary once, at module load. ---
// Each effect is a thin, reusable GSAP recipe keyed by the `effect` name the
// JSON canvas uses. Keep this table in sync with the gsap-animation skill.

gsap.registerEffect({
  name: "scrub-parallax",
  defaults: { yPercent: -15 },
  effect: (targets: gsap.TweenTarget, cfg: { yPercent: number }) =>
    gsap.to(targets, {
      yPercent: cfg.yPercent,
      ease: "none",
      scrollTrigger: { trigger: targets as Element, start: "top bottom", end: "bottom top", scrub: true },
    }),
});

gsap.registerEffect({
  name: "split-lines",
  defaults: { stagger: 0.08, by: "lines" },
  effect: (targets: gsap.TweenTarget, cfg: { stagger: number; by: "lines" | "words" | "chars" }) => {
    const split = new SplitText(targets as Element, { type: cfg.by });
    const parts = split[cfg.by as "lines" | "words" | "chars"];
    return gsap.from(parts, {
      yPercent: 100,
      opacity: 0,
      stagger: cfg.stagger,
      ease: "power3.out",
      scrollTrigger: { trigger: targets as Element, start: "top 80%", toggleActions: "play none none reverse" },
    });
  },
});

gsap.registerEffect({
  name: "draw",
  defaults: { duration: 1.2 },
  effect: (targets: gsap.TweenTarget, cfg: { duration: number }) =>
    gsap.fromTo(targets, { drawSVG: "0%" }, {
      drawSVG: "100%",
      duration: cfg.duration,
      ease: "power2.inOut",
      scrollTrigger: { trigger: targets as Element, start: "top 80%" },
    }),
});

gsap.registerEffect({
  name: "morph",
  defaults: { duration: 0.8 },
  effect: (targets: gsap.TweenTarget, cfg: { to: string; duration: number }) =>
    gsap.to(targets, { morphSVG: cfg.to, duration: cfg.duration, ease: "power2.inOut" }),
});

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function GsapDriver({
  directive, theme, children,
}: { directive?: AnimationDirective; theme: MotionTheme; children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!directive?.gsap || !theme?.enabled) return;
      if (theme.respectReducedMotion && prefersReducedMotion()) return; // render final state, no motion

      const el = scope.current?.firstElementChild ?? scope.current;
      if (!el) return;

      // "pin-reveal" is a bespoke timeline rather than a one-liner effect.
      if (directive.gsap.effect === "pin-reveal") {
        const { end = "+=1000", steps = 3 } = directive.gsap.options ?? {};
        const items = gsap.utils.toArray<HTMLElement>(scope.current!.querySelectorAll("[data-step]"));
        const tl = gsap.timeline({
          scrollTrigger: { trigger: scope.current, start: "top top", end, pin: true, scrub: true },
        });
        items.slice(0, steps).forEach((item) =>
          tl.from(item, { opacity: 0, y: 40, ease: "power2.out" })
        );
        return;
      }

      // All other effects come from the registered vocabulary above.
      // @ts-expect-error effects is augmented at runtime by registerEffect
      gsap.effects[directive.gsap.effect]?.(el, directive.gsap.options ?? {});
    },
    { scope, dependencies: [directive] }
  );

  return <div ref={scope}>{children}</div>;
}
