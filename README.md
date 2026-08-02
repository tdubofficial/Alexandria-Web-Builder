# Alexandria™ Web Builder

AI-orchestrated, edge-first web engine. A production website is a single JSON canvas
(`data/alexandria-state.json`) rendered by a Next.js block engine and deployed to
Cloudflare Pages with D1, KV, and R2. Claude is the orchestration layer; GitHub is
the source of truth.

**Engine vs. client:** this repo is the one-time engine. Every client site is just a
new `alexandria-state.json`.

## Architecture
- **Canvas** — `data/alexandria-state.json` (schema v1.2.0): content, theme tokens, motion, performance flags.
- **Renderer** — `src/lib/DynamicRenderer.tsx` maps canvas blocks → React components.
- **Motion (3 tiers)** — `css` (native scroll-driven animations, zero JS) → `motion` (motion/react, default) → `gsap` (scrub/pin/split/morph). Declared per block; reduced-motion respected at schema level.
- **Platform** — Speculation Rules prerender + cross-document View Transitions (Interop 2026 baseline), security headers via `public/_headers`.
- **Dynamic** — Cloudflare Pages Functions (`functions/api/`) + D1 (`db-schema.sql`) + KV rate limiting.
- **Skills** — `.claude/skills/` teach the orchestrating agent design, motion, and video-prompt capabilities.
- **Rules** — `rules/alexandria-web-rules.md`: performance budgets, security, HIG floor.

## Deploy (once per site)
1. Cloudflare → Pages → connect this repo. Build: `npm run build`, output `out/`.
2. Create D1 (`alexandria_db`) + KV; paste IDs into `wrangler.toml`; bind in Pages settings.
3. `wrangler d1 execute alexandria_db --file=db-schema.sql`
4. Custom domain + DNS.
