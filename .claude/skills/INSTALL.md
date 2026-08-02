# Alexandria Skills — Install & Integration

Four skills, dropped into `.claude/skills/`, following the same vendor-and-bridge pattern as `ui-ux-pro-max`. Each is Alexandria-native: it teaches the engine a capability *and* how that capability maps onto the JSON canvas — not raw library docs.

| Skill | Folder | Role |
|-------|--------|------|
| Claude design skills | `alexandria-design/` | Brief → `theme` tokens + block structure. Sits above `ui-ux-pro-max` (which does token math). |
| Motion Dev animation | `motion-animation/` | **Default** animation driver — `motion/react`. Owns the 9 presets + `theme.motion`. |
| GSAP animation | `gsap-animation/` | **Advanced** driver — scroll-scrub, SplitText, MorphSVG, DrawSVG, pinning. Opt-in per block. |
| Claude Seedance | `seedance-video/` | Shot-by-shot Seedance 2.0 prompts for hero loops / product films that blocks reference by URL. |

## "If not already installed"

These are drop-ins. Copy each folder into your engine's `.claude/skills/`. If a folder already exists, diff rather than overwrite:

```bash
# from the engine repo root, with this tree unpacked alongside as ./incoming
for s in alexandria-design motion-animation gsap-animation seedance-video; do
  if [ -d ".claude/skills/$s" ]; then
    echo "EXISTS — review diff:"; diff -ru ".claude/skills/$s" "incoming/.claude/skills/$s" || true
  else
    cp -r "incoming/.claude/skills/$s" ".claude/skills/$s"; echo "INSTALLED $s"
  fi
done
```

## npm packages the animation drivers need

```bash
# Motion (formerly Framer Motion) — migrate off the old package name
npm uninstall framer-motion
npm install motion            # import from "motion/react"

# GSAP (all plugins free since v3.13) + the React hook
npm install gsap @gsap/react
```

## Engine wiring (one-time)

1. **Schema.** Add the animation-driver fields (`references/animation-schema.md`) to your Zod source at `src/lib/animation/schema.ts`, and bump the canvas to schema **v1.1.0+**. The CI validation gate should enforce: `driver:"gsap"` ⇒ `gsap.effect` present; `trigger:"scrub"` ⇒ `driver:"gsap"`; any `animation` directive ⇒ `theme.motion` present.
2. **Drivers.** Drop `MotionDriver.tsx` (in the motion skill) and `GsapDriver.tsx` (`gsap-animation/references/`) into `src/lib/animation/`. Dispatch by `block.animation.driver` (default `theme.motion.defaultDriver`) inside `DynamicRenderer`.
3. **Reduced motion.** Both drivers already honor `theme.motion.respectReducedMotion`. Keep it `true`.
4. **Registry.** If your engine tracks vendored skills in a manifest, add the four entries from `skills.manifest.json` (in this folder) — adapt the shape to your existing registry format.

## Two things this drop-in can't do for you

- **Push to GitHub.** As of the last session the `alfcpayable` account had no repo, and I can't see your engine repo from here — so these are delivered as a file tree, not a commit. Create the repo (or point me at it via the GitHub connector) and I'll wire schema + drivers + registry directly.
- **Clear the GSAP license boundary.** GSAP is free for the *client sites* Alexandria ships. But its license prohibits use inside a hosted, no-code, visual animation *builder* that competes with Webflow. Alexandria emitting code is fine; an end-user-facing visual animation canvas would need a real legal read first. See `gsap-animation/SKILL.md`. Flag before shipping that surface.
