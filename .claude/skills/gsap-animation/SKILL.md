---
name: gsap-animation
description: The advanced animation driver for the Alexandria Web Builder, powered by GSAP (GreenSock). Use only for effects Motion does poorly — scroll-scrubbed timelines, section pinning, SplitText line/word/character reveals, SVG MorphSVG and DrawSVG, and long orchestrated multi-step sequences. Declared on the JSON canvas via `animation.driver: "gsap"`. Trigger on "scroll-scrub", "parallax tied to scroll", "pin this section", "animate the text word by word", "morph this icon into that one", "draw the SVG line on", or storytelling scroll sequences. For ordinary reveals, hovers, and stagger, use the `motion-animation` skill instead — do NOT reach for GSAP by default.
---

# GSAP Animation — Alexandria's advanced driver

GSAP is the second animation driver in Alexandria, selected per-block with `animation.driver: "gsap"`. It is **not** the default — Motion (`motion-animation`) handles everyday reveals, hovers, and stagger. GSAP earns its place only for the things Motion can't do cleanly. Read `../motion-animation/references/animation-schema.md` first; it is the shared schema both drivers obey.

## License boundary — read before adding GSAP to a client build

GSAP is **100% free including all former Club plugins** (SplitText, MorphSVG, DrawSVG, ScrollTrigger, ScrollSmoother) since April 2025 (v3.13+), commercial use permitted, thanks to Webflow's acquisition. **However**, the standard license prohibits using GSAP inside *tools that let end users build visual animations without code in a way that competes with Webflow's visual animation builder*.

What that means for Alexandria:
- ✅ Using GSAP to animate the **sites Alexandria ships to clients** is a Permitted Use — those are ordinary websites.
- ✅ The engine authoring GSAP directives from a prompt and emitting code is fine — the output is code, not a hosted visual no-code animation canvas.
- ⚠️ If Alexandria ever exposes a **hosted visual, no-code animation builder to third-party end users**, that edges toward the license's Prohibited Use and needs a real legal read before shipping.

This is a genuine boundary, not a formality. Flag it to Timothius before GSAP ships in any end-user-facing animation-builder surface. For agency client sites, you're clear.

## When GSAP, not Motion

| Need | Driver |
|------|--------|
| Fade/rise/scale reveal, hover, tap, stagger | **Motion** (`motion-animation`) |
| Progress tied to scroll position (scrub) | **GSAP** — ScrollTrigger `scrub` |
| Pin a section while its contents advance | **GSAP** — ScrollTrigger `pin` |
| Reveal text by line / word / char | **GSAP** — SplitText |
| Morph one SVG path into another | **GSAP** — MorphSVG |
| Draw an SVG stroke on | **GSAP** — DrawSVG |
| Long multi-step orchestrated timeline | **GSAP** — `gsap.timeline()` |

If it isn't in the GSAP column, use Motion.

## Install & register (React / Next.js on Cloudflare Pages)

```bash
npm install gsap @gsap/react
```

Plugins are now bundled in the free `gsap` package. Register them once, client-side. Everything GSAP touches the DOM, so drivers must run in client components (`"use client"`) and clean up with `useGSAP` (auto-reverts on unmount — critical for SSR/React-strict correctness on Pages).

```tsx
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
```

## The GSAP effect vocabulary (canvas-facing)

Blocks never call `gsap.*`. They declare an `animation.gsap.effect` and options; the `GsapDriver` maps the effect name to a registered implementation. The canonical effect set:

| `effect` | Options | Result |
|----------|---------|--------|
| `scrub-parallax` | `{ yPercent }` | Element translates on scroll, progress scrubbed. |
| `pin-reveal` | `{ end, steps }` | Section pins; children reveal in sequence as you scroll. |
| `split-lines` | `{ stagger, by: "lines"\|"words"\|"chars" }` | Text splits and reveals, respecting the schema stagger. |
| `draw` | `{ duration }` | SVG stroke draws on (DrawSVG). |
| `morph` | `{ to, duration }` | Morph current path to target path id (MorphSVG). |

Register these as reusable GSAP effects (`gsap.registerEffect`) so the driver stays a thin lookup — see `references/gsap-driver.tsx`.

## Directive example (JSON canvas)

```jsonc
{
  "id": "story-1",
  "type": "ScrollStoryBlock",
  "props": { "steps": ["…", "…", "…"] },
  "animation": {
    "driver": "gsap",
    "trigger": "scrub",
    "gsap": { "effect": "pin-reveal", "options": { "end": "+=1200", "steps": 3 } }
  }
}
```

Schema rules enforced in Zod/CI: `driver:"gsap"` requires `gsap.effect`; `trigger:"scrub"` requires `driver:"gsap"`; `preset` is ignored under the GSAP driver.

## Performance & accessibility (non-negotiable)

- Animate transforms and opacity, never layout-affecting properties (top/left/width). GSAP is fast; misuse is what costs frames.
- Load GSAP and plugins **only on pages that use them** — a scroll-story page shouldn't tax the whole site. Prefer dynamic import of the driver.
- `respectReducedMotion`: the driver checks `window.matchMedia("(prefers-reduced-motion: reduce)")` and, when set, skips the animation and renders the final state immediately. Same contract as the Motion driver.
- ScrollSmoother (`theme.motion.gsap.smooth: true`) is opt-in; it hijacks native scroll, so only enable it when the brief genuinely calls for smoothed/parallax storytelling, and test on mobile.
- Always `useGSAP` (scoped context) so animations revert on unmount — prevents ScrollTrigger leaks across client-side navigation.

## Output contract

Emit the **JSON directive**. Touch `GsapDriver.tsx` / the effect registry only when introducing a genuinely new effect, and add it to the vocabulary table above and to the Zod enum in the same change so the canvas, the CI gate, and this skill never drift.
