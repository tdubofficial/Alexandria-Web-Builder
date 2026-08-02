---
name: motion-animation
description: The default animation driver for the Alexandria Web Builder, powered by Motion (motion.dev, formerly Framer Motion), imported from `motion/react`. Use for enter/exit reveals, scroll-into-view reveals, hover/tap micro-interactions, staggered grids, and layout transitions declared on the JSON canvas. This skill owns the 9 built-in presets and the `theme.motion` token system. Trigger whenever a block should fade/rise/scale in, when a request says "animate", "reveal on scroll", "hover effect", "make it feel alive", or when picking motion defaults for a new site. For scroll-scrubbed timelines, SplitText, SVG morph/draw, or pinned sequences, defer to the `gsap-animation` skill instead.
---

# Motion Animation (motion/react) — Alexandria's default driver

Motion is the default animation engine for Alexandria. Animation is a **canvas concern**: you never hardcode transitions inside a block component. You declare an `animation` directive in `alexandria-state.json`, and the Motion driver reads it and applies it. Read `references/animation-schema.md` first — it is the shared schema for both animation drivers.

## Current package (verify before editing imports)

Framer Motion is now **Motion**, maintained by Matt Perry at motion.dev. The React build is the `motion` npm package, imported from **`motion/react`** (not `framer-motion`). The component and hook APIs are identical to Framer Motion — only the package name and import path changed, and it is MIT licensed / free for commercial use.

The engine currently pins Framer Motion v12.42.2. Migrate the imports to the modern path when touching motion code:

```bash
npm uninstall framer-motion
npm install motion            # Motion v12+, imported from motion/react
```

```diff
- import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
+ import { motion, AnimatePresence, useReducedMotion } from "motion/react";
```

The old `framer-motion` package still resolves but is no longer actively developed. Keep everything on `motion/react`.

## What Motion is the right tool for

- Enter reveals: `fadeUp`, `blurIn`, `scaleIn` on heroes, sections, cards.
- `whileInView` scroll-into-view reveals with `viewport={{ once: true }}`.
- Staggered children (feature grids, nav items, lists) via `staggerChildren`.
- Hover/tap micro-interactions (`whileHover`, `whileTap`) — keep them subtle.
- Layout/shared-element transitions (`layout`, `layoutId`) and exit animations (`AnimatePresence`).

If the effect is scroll-**scrubbed**, needs text split into lines/words, morphs an SVG path, or pins a section through a multi-step sequence — that's `gsap-animation`, not this skill.

## The driver, not the component

Blocks stay presentational. A single `MotionDriver` wraps blocks and maps directives → Motion props. Reference implementation:

```tsx
// src/lib/animation/MotionDriver.tsx
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import type { AnimationDirective, MotionTheme } from "./schema";

const PRESETS = {
  fade:      { initial: { opacity: 0 },                 animate: { opacity: 1 } },
  fadeUp:    { initial: { opacity: 0, y: 24 },          animate: { opacity: 1, y: 0 } },
  fadeDown:  { initial: { opacity: 0, y: -24 },         animate: { opacity: 1, y: 0 } },
  fadeLeft:  { initial: { opacity: 0, x: 24 },          animate: { opacity: 1, x: 0 } },
  fadeRight: { initial: { opacity: 0, x: -24 },         animate: { opacity: 1, x: 0 } },
  scaleIn:   { initial: { opacity: 0, scale: 0.92 },    animate: { opacity: 1, scale: 1 } },
  blurIn:    { initial: { opacity: 0, filter: "blur(12px)" }, animate: { opacity: 1, filter: "blur(0px)" } },
  rise:      { initial: { opacity: 0, y: 48 },          animate: { opacity: 1, y: 0 } },
  none:      { initial: {},                             animate: {} },
} as const;

export function MotionDriver({
  directive, theme, children,
}: { directive?: AnimationDirective; theme: MotionTheme; children: ReactNode }) {
  const reduce = useReducedMotion();

  // No directive, motion disabled, or user opted out → render static.
  if (!directive || !theme?.enabled || (theme.respectReducedMotion && reduce)) {
    return <>{children}</>;
  }

  const preset = PRESETS[directive.preset ?? "fadeUp"];
  const duration = resolveToken(theme.duration, directive.duration) ?? theme.duration.base;
  const ease = resolveToken(theme.ease, directive.ease) ?? theme.ease.standard;
  const transition = { duration, ease, delay: directive.delay ?? 0 };

  // Trigger: "load" animates on mount; "inView" waits for viewport.
  const viewProps =
    directive.trigger === "inView"
      ? { whileInView: preset.animate, viewport: theme.viewport, initial: preset.initial }
      : { animate: preset.animate, initial: preset.initial };

  if (directive.stagger) {
    return (
      <motion.div
        initial="hidden"
        {...(directive.trigger === "inView"
          ? { whileInView: "show", viewport: theme.viewport }
          : { animate: "show" })}
        variants={{ show: { transition: { staggerChildren: theme.stagger } }, hidden: {} }}
      >
        {children}
      </motion.div>
    );
  }

  return <motion.div {...viewProps} transition={transition}>{children}</motion.div>;
}

function resolveToken<T>(bag: Record<string, T>, v: unknown): T | undefined {
  if (typeof v === "string") return bag[v];
  return v as T | undefined;   // number/array passthrough
}
```

Wire it in `DynamicRenderer` so every block passes through the driver:

```tsx
{pageData.blocks.map((block) => {
  const Component = BlockRegistry[block.type];
  if (!Component) return <MissingBlock key={block.id} type={block.type} />;
  return (
    <MotionDriver key={block.id} directive={block.animation} theme={theme.motion}>
      <Component theme={theme} {...block.props} />
    </MotionDriver>
  );
})}
```

## Authoring guidance

- Pick motion from the design brief's **posture** (`still` / `restrained` / `lively`), handed over by `alexandria-design`. Restrained is the safe default for client work.
- One orchestrated moment beats scattered effects. A page-load hero sequence + inView section reveals is usually enough. Extra animation is the #1 tell that a page is machine-generated.
- Stagger grids, don't animate every card independently.
- Hover effects: opacity/scale within a few percent. No bouncy springs on business sites unless the brief is playful.
- Always ship the reduced-motion path. `respectReducedMotion: true` in `theme.motion` is non-negotiable for accessibility and the quality floor.

## Output contract

When adding motion, output the **JSON directive(s)**, not component edits. Only touch `MotionDriver.tsx`/`DynamicRenderer.tsx` when the driver itself needs a new capability. Keep the 9 presets stable; if a brief needs something outside them, prefer composing existing presets or escalate to `gsap-animation` rather than hardcoding a bespoke transition in a block.
