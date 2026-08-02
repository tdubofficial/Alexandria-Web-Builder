# Alexandria Animation Schema (canvas extension)

Animation is a **canvas concern**. Blocks stay purely presentational; all motion is declared as data in `alexandria-state.json` and executed by a driver at render time. This doc is the single source of truth for the animation schema, shared by the `motion-animation` and `gsap-animation` skills.

## Two drivers, one schema

| Driver   | Package        | Use it for                                                                 |
|----------|----------------|----------------------------------------------------------------------------|
| `motion` | `motion/react` | The default. Enter/exit reveals, hover/tap micro-interactions, layout, `whileInView`. Declarative, cheap, SSR-safe. |
| `gsap`   | `gsap`         | Only what Motion does poorly: scroll-scrubbed timelines, pinning, SplitText line/word reveals, SVG Morph/Draw, long orchestrated sequences. |

Default to `motion`. Reach for `gsap` when the effect is scroll-driven, text-split, SVG-morph, or a multi-step pinned sequence. Never run both drivers on the same block.

## `theme.motion` (global defaults)

```jsonc
"theme": {
  "motion": {
    "enabled": true,               // master switch; false = ship a static site
    "defaultDriver": "motion",     // "motion" | "gsap"
    "duration": { "fast": 0.2, "base": 0.5, "slow": 0.9 },
    "ease": {                      // named eases usable by both drivers
      "standard": [0.4, 0.0, 0.2, 1],
      "entrance": [0.0, 0.0, 0.2, 1],
      "exit":     [0.4, 0.0, 1, 1]
    },
    "stagger": 0.08,               // default gap for grid/list children
    "viewport": { "amount": 0.3, "once": true },   // motion whileInView defaults
    "gsap": {                      // gsap-only defaults
      "scrollTrigger": { "start": "top 80%", "toggleActions": "play none none reverse" },
      "smooth": false              // true enables ScrollSmoother (loads plugin)
    },
    "respectReducedMotion": true   // both drivers hard-disable motion when the OS asks
  }
}
```

## Per-block `animation` directive

Every block MAY carry an `animation` object. Absent = no motion (graceful degradation — a v1.0.0 block with no directive renders static and valid).

```jsonc
{
  "id": "hero-1",
  "type": "HeroBlock",
  "props": { "...": "..." },
  "animation": {
    "driver": "motion",            // optional; falls back to theme.motion.defaultDriver
    "trigger": "inView",           // "load" | "inView" | "scrub" | "hover"
    "preset": "fadeUp",            // motion driver only — one of the 9 presets below
    "delay": 0.1,
    "duration": "base",            // token name from theme.motion.duration, or a number
    "ease": "entrance",            // token name from theme.motion.ease, or a cubic array
    "stagger": true,               // stagger direct children (grids, feature lists)
    "gsap": {                      // REQUIRED when driver === "gsap"; ignored otherwise
      "effect": "scrub-parallax",  // see gsap-animation skill for the effect vocabulary
      "options": { "yPercent": -15 }
    }
  }
}
```

### The 9 motion presets (driver: "motion")

`fade`, `fadeUp`, `fadeDown`, `fadeLeft`, `fadeRight`, `scaleIn`, `blurIn`, `rise`, `none`.
These are the canonical set already implemented in the engine. `none` is an explicit no-op (useful to override a stagger parent). Backward compatible: an older block that only names a preset with no `trigger` defaults to `trigger: "inView"`.

### Triggers

- `load` — animate on mount (hero, above-the-fold).
- `inView` — animate when scrolled into view (`motion` uses `whileInView`; `gsap` uses ScrollTrigger with `toggleActions`).
- `scrub` — progress tied to scroll position. **`gsap` driver only** — Motion's scroll-linked API can do simple cases but scrub timelines belong to GSAP.
- `hover` — micro-interaction on pointer enter/leave (`motion` only; keep it subtle).

## Validation rules (enforce in Zod + CI)

1. `animation.driver === "gsap"` ⇒ `animation.gsap.effect` is required and `preset` is ignored.
2. `trigger === "scrub"` ⇒ `driver` MUST be `"gsap"`.
3. `duration`/`ease` string values MUST resolve to a key in `theme.motion`; numbers/arrays pass through.
4. If ANY block has an `animation` directive, `theme.motion` MUST exist.
5. `respectReducedMotion` is honored at the driver level, not per block — never let a block force motion on a user who opted out.

Keep this file in sync with `src/lib/animation/schema.ts` (the Zod source). If they diverge, the Zod file wins and this doc is updated to match.
