---
name: seedance-video
description: Generate shot-by-shot AI video prompts for Seedance 2.0, scoped for the Alexandria Web Builder — hero background loops, product films, brand films, and scroll-linked video moments that get referenced from a block's props (e.g. HeroBlock.backgroundVideo). Use whenever a client site needs generated motion footage: "hero video", "background loop", "product film", "brand film", "Seedance prompt", "shot list", or any brief describing a visual sequence to generate. Produces a structured four-section prompt (timeline, effects inventory, density map, energy arc) ready to paste into Seedance. It writes prompts; it does not fetch or host the resulting file — that URL goes into alexandria-state.json and R2.
---

# Seedance Video Prompt Builder — Alexandria edition

Turn a creative brief into a cinematic, shot-by-shot Seedance 2.0 prompt. In Alexandria the output is not an end in itself — it produces footage that a block references by URL (hero loop, section background, product film). Keep that destination in mind: web background loops have different constraints than a standalone ad.

Read `references/effects-breakdown-reference.txt` before writing to calibrate the expected level of detail.

## Alexandria-specific constraints

Before writing shots, decide the footage's role, because it changes the brief:

- **Hero / section background loop** — must **loop seamlessly** (last frame flows into first), tolerate a text overlay (keep a calm negative-space region, avoid busy centers where headlines sit), survive heavy compression, and hold up muted. Favor slow, continuous motion over rapid cuts. Target 6–10s, seamless.
- **Product film / brand film** — full creative latitude; the four-section structure below applies at full strength. Target 15–20s.
- **Scroll-linked moment** — footage whose playback is scrubbed by scroll via the `gsap-animation` driver. Design it as one continuous move (a slow push-in, an orbit) rather than cut-heavy, so scroll scrubbing reads cleanly.

State the role in one line at the top of your output, then design to it.

## Output structure — always all four sections, in order

### 1. SHOT-BY-SHOT EFFECTS TIMELINE
Each shot as a block:
```
SHOT [N] ([timestamp]) — [Shot Name]
• EFFECT: [primary] + [stacked secondary effects]
• [what happens visually]
• [camera: angle, movement, lens]
• [speed / timing]
• [how it exits into the next shot — transition type]
```
Name effects precisely ("speed ramp (deceleration)", "digital zoom (scale-in)"), describe stacked effects explicitly, and treat transitions as shots. Describe the visual *result*, not editing-software steps ("the frame scales inward rapidly", not "keyframe a scale in After Effects"). Call out the one signature shot.

### 2. MASTER EFFECTS INVENTORY
Numbered list of every distinct effect: name, usage count, which shots, one-line role. Group by category (speed, camera, digital, transitions, compositing, optical).

### 3. EFFECTS DENSITY MAP
Segment the timeline into ~3–6s chunks, each rated HIGH / MEDIUM / LOW:
```
[range] = [LEVEL] ([effects] — [count] effects in [duration])
```

### 4. ENERGY ARC
The energy structure as a narrative arc (three-act by default; two beats for a short loop, four for a 30s film). How it grabs, develops, and lands.

## Duration calibration

- 5–10s: 4–7 shots, one signature effect. **(background loops live here — bias toward seamless, low density.)**
- 10–20s: 8–14 shots, room for contrast, 1–2 signatures. **(default for product/brand films.)**
- 20–30s: 12–20 shots, full arc, 2–3 signatures.
- 30s+: scale up but keep density contrast — don't fill every second.

Default to 15–20s if unspecified, **except** background loops, which default to 6–8s seamless.

## Creative principles

1. Contrast drives impact — alternate high- and low-density moments.
2. Every film needs one hero effect; call it out.
3. Transitions are creative moments, not throwaways.
4. Specificity over vagueness ("rotates clockwise ~15–20°", "~20–25% speed").
5. Energy must resolve — the final beat should feel intentional.

## Tone

Director's shot notes, not a marketing brief. Direct, technical, concise. No "stunning"/"breathtaking" — describe what happens and let it speak.

## Handoff back to the canvas

The prompt is the deliverable in chat. Once footage is generated and uploaded to R2, its URL goes into the block props, e.g.:

```jsonc
{ "id": "hero-1", "type": "HeroBlock",
  "props": { "headline": "…", "backgroundVideo": "https://<r2-bucket>/hero-loop.mp4", "poster": "https://…/hero-poster.jpg" } }
```

Always pair a video background with a `poster` still (first frame) for the pre-load and reduced-data state, and never autoplay with sound. If the footage is scroll-scrubbed, coordinate with `gsap-animation` (`effect: "scrub-parallax"` or a scrubbed timeline) rather than looping it.
