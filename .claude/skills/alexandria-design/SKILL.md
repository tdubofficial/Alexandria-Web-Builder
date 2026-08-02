---
name: alexandria-design
description: Design intelligence for the Alexandria Web Builder. Use whenever a client brief, redesign request, or "make it look like X" prompt needs to be turned into concrete `alexandria-state.json` theme tokens and block choices. Translates a design brief into palette, typography, spacing, radius, and motion tokens on the canvas, choosing which blocks tell the page's story. Sits ABOVE the vendored `ui-ux-pro-max` token engine: this skill decides the design direction and page structure; `ui-ux-pro-max` (via `alexandria-design-bridge.py`) does the token math and WCAG AA contrast validation. Trigger on "design a site for…", "restyle the hero", "give this a brand", "match this reference", "pick fonts/colors", or any request that changes how a site looks rather than what data it stores.
---

# Alexandria Design Intelligence

Turn a design brief into a valid `alexandria-state.json` — never into loose CSS or one-off inline styles. In Alexandria, **design is a canvas concern**: every color, typeface, radius, spacing step, and motion default lives in `theme`, and every layout decision is a choice of blocks and their props. If a design change can't be expressed as a change to the JSON, it doesn't belong in the engine.

## Where this skill sits in the pipeline

```
Client brief ──► alexandria-design (this skill)         ── direction + structure
                    │  decides palette intent, type pairing,
                    │  block selection, motion posture
                    ▼
                 ui-ux-pro-max  (vendored, v2.10.0)      ── token math
                    │  generates the semantic token set
                    ▼
                 alexandria-design-bridge.py             ── schema adapter
                    │  maps shadcn-style tokens → theme.*
                    ▼
                 validate-theme.py (WCAG AA gate, CI)    ── contrast proof
                    ▼
                 alexandria-state.json  (source of truth)
```

Do not hand-tune hex values that `ui-ux-pro-max` is meant to derive. Your job is the *direction* ("warm editorial, ink-on-bone, one clay accent, restrained motion") and the *structure* (which blocks, in what order). Feed that intent to the bridge; let the gate prove contrast.

## Ground every design in the subject

If the brief doesn't pin down the subject, pin it yourself before choosing anything: name the one concrete thing the site is for, its audience, and the single job of the landing page. Distinctive choices come from the subject's own world — a Nashville church (ALFC) is not a SaaS startup and should not inherit SaaS defaults. State your choice in one line, then design to it.

Avoid the current AI-design cluster, which reads as a tell rather than a decision: cream `#F4F1EA` background + high-contrast serif + terracotta near `#D97757`; near-black + one acid-green accent; broadsheet hairline-rule columns. Any of these is fine only when the brief actually asks for it. Where the brief leaves an axis free, don't spend that freedom on a default.

## Two-pass method

**Pass 1 — plan (do this in thinking, show the user only high-confidence output).** Draft a compact token intent and a block list:

- **Color** — 4–6 named roles with intent, not final hex (e.g. "ink text on bone surface, single clay accent for CTAs only, muted sage for secondary"). The bridge resolves these to `theme.colors.{primary,background,surface,textPrimary,textSecondary,...}`.
- **Type** — a display face used with restraint and a body face, named for a reason ("a humanist serif for warmth, a neutral grotesque for the body"). Resolve to `theme.typography.{fontHeading,fontBody,baseSize}`. Fonts must be injectable by `DynamicRenderer` (Google Fonts) — confirm availability before committing.
- **Structure** — the ordered block list. The hero is a thesis: open with the most characteristic thing in the subject's world. Numbered markers (01/02/03) are only honest when the content is a real sequence.
- **Signature** — the one element this page is remembered by. Spend boldness here; keep everything around it quiet.
- **Motion posture** — one word (still / restrained / lively) that sets `theme.motion` defaults and which blocks get animation directives. Hand this to `motion-animation` (declarative default) and `gsap-animation` (only for scroll-scrub, split-text, morph, pin).

**Pass 2 — critique before building.** Re-derive the plan for a generic version of the same brief. Anything that matches the generic version is a default, not a choice — revise it and say what changed and why. Only then emit JSON.

## Output contract

Always output a valid `alexandria-state.json` (full file for a new site, or a minimal diff for an edit) at schema **v1.1.0** or later, with:

- Enriched `theme` token set the validation gate expects (don't emit the thin v1.0.0 template — it fails the CI gate).
- `theme.motion` present when any block declares an `animation` directive.
- Every interactive element meeting Apple HIG: ≥ 44×44pt hit targets, high-contrast type, fluid Tailwind spacing.
- No `TODO`s, no placeholder lorem unless the user asked to keep copy for later.

Write the copy too. Generic copy makes a design feel as templated as generic type. Name things by what the user controls, use active voice, keep buttons consistent through a flow ("Publish" → toast "Published"), and treat empty/error states as direction, not mood.

## Restraint

Before shipping, remove one accessory. Cut any block or decoration that doesn't serve the brief. Maintain the quality floor silently: responsive to mobile, visible keyboard focus, `prefers-reduced-motion` respected (the animation skills enforce this at the driver level). Elegance is executing one clear vision well, not stacking effects.

## Handoff to the token engine

When you've settled the direction, call the bridge rather than writing final tokens by hand:

```bash
python .claude/skills/../alexandria-design-bridge.py \
  --intent "warm editorial; ink-on-bone; single clay accent; humanist serif + neutral grotesque; restrained motion" \
  --out alexandria-state.json
python validate-theme.py alexandria-state.json   # WCAG AA gate — must pass before commit
```

If the gate fails on contrast, adjust the *intent* (darker ink, higher-contrast accent) and regenerate — never silently override a failing token to force the gate green.
