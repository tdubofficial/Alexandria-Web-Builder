# Alexandria Production Framework

Distilled and adapted from the **Web Production Framework** bundle (design-taste-frontend, emil-design-eng, animate, review-animations, impeccable, webapp-testing, full-output-enforcement, Hallmark concepts, Anthropic frontend-design) into Alexandria's canvas-first architecture.

**Destination in repo:** `.claude/PRODUCTION_FRAMEWORK.md`

---

## 1. The Core Conflict, Resolved

The WPF bundle assumes Claude authors bespoke components per project. Alexandria's law is the opposite: **the engine is built once; all client variation lives in `alexandria-state.json`.**

Resolution — relocate the entire pipeline from *code-authoring time* to *canvas-authoring time*:

| WPF concept | Alexandria adaptation |
|---|---|
| Design Read before code | `designRead` field in `siteMeta`, authored first by the generation model |
| Three Dials (variance / motion / density) | `siteMeta.designRead.dials` — drives block selection, layout bias, animation tier |
| Token discipline (anchor hue, accent <5%, paired typefaces, 4px spacing) | Theme schema v1.3.0 fields + canvas lint gates |
| Hallmark 57-gate anti-slop check | `src/lib/canvas-lint.ts` — structural lint on the canvas, run in `/build` API and CI |
| Emil motion rules + frequency gate | Rules on the canvas `animation` declarations; the three drivers (css/motion/gsap) already implement the mechanics |
| Playwright verification | CI smoke stage on the static export (see §6) |
| Full-output enforcement | Generation prompt bans lorem/placeholder copy in canvases; already policy for engine code |
| Impeccable detector | **Optional** — heavy, Claude Code hook-based; the canvas lint covers the structural subset |
| web-artifacts-builder | **Excluded** — targets claude.ai artifacts, not shipped Next.js apps (WPF's own advice) |

Craft skills (emil-design-eng, animate) still apply directly — but only to **engine-side block development**, which happens once per block, not per site.

## 2. Pipeline (canvas edition)

**Read the room → set dials → lock tokens → compose blocks with variety → lint → preview → ship.**

1. **Design Read.** Every generated canvas opens with a one-line read in `siteMeta.designRead.read`: `"<page kind> for <audience>, <vibe> language, leaning <aesthetic family>"`. Never a default aesthetic.
2. **Dials.** `variance` (1–10), `motion` (1–10), `density` (1–10). Baselines: SaaS landing 7/6/4 · agency 9/8/3 · church/community 5/4/4 · trust-first/regulated 3/2/5. Dials gate block layout bias and animation tier selection.
3. **Tokens.** One anchor hue (`primary` + `primaryInk` for text — WCAG AA already enforced). `accent` distinct from primary, used sparingly (CTA emphasis only). `fontHeading` ≠ `fontBody` (paired typefaces are mandatory). Spacing stays on Tailwind's 4px scale by construction.
4. **Compose.** Structural variety: not every page is Hero → 3 features → CTA. Bias layouts via `props.layout.bias` (`"left" | "right" | "center"`); center is a deliberate choice, not the default, at variance ≥ 6.
5. **Lint.** `canvas-lint.ts` runs after Zod validation in `functions/api/generate.ts` and in CI. Errors block; warnings surface in the preview UI.
6. **Verify.** Playwright smoke on the exported build (console errors, layout, reduced-motion).

## 3. Motion Doctrine (three-tier mapping)

Distilled from `animate` + `review-animations`, mapped to Alexandria's drivers:

| Rule | Enforcement point |
|---|---|
| Frequency gate: nav/keyboard/100+-per-day interactions never animate | Generation prompt + lint (no `animation` on nav blocks) |
| Entrances: `ease-out`, never `ease-in`, never `scale(0)` — start `scale(0.95)` + opacity | CSS/Motion/GSAP drivers (engine-side, once) |
| Strong curves: `cubic-bezier(0.23,1,0.32,1)` out · `cubic-bezier(0.77,0,0.175,1)` in-out · `cubic-bezier(0.32,0.72,0,1)` drawer | Driver token file — extend, don't fork |
| UI motion < 300ms; scroll-driven reveals may exceed | Drivers |
| `transform`/`opacity` only (GPU); Motion full transform strings, not `x`/`y` shorthands | Drivers |
| `respectReducedMotion` gentler-not-zero (keep opacity, drop movement) | Already schema-enforced; drivers implement gentler fallback |
| Motion dial → tier: 1–3 `css` only · 4–7 `css`+`motion` · 8–10 `gsap` permitted | Generation prompt + lint |

Tool-selection order (cheapest that works): `css` → `motion` → `gsap`. GSAP stays lazy-loaded; the lint warns when a canvas declares `gsap` with motion dial < 8 (bundle cost unjustified).

## 4. Anti-Slop Gates (canvas lint)

`src/lib/canvas-lint.ts` — see file. Errors (block ship): identical heading/body fonts; LLM-default palette (#0A84FF-family default blues, AI-purple #8B5CF6-family as primary); AA contrast failure (computed, not assumed); placeholder/lorem copy; missing `designRead`. Warnings: exactly-3-equal-feature grids; every page opening with a centered hero; generic slop copy ("Welcome to", "unlock", "elevate", "seamless", "empower your"); `accent` equal to `primary`; `gsap` tier under-justified by motion dial; Unsplash hero URLs left from the template.

## 5. Skills Vendoring Plan (merge, don't clobber)

Existing `.claude/skills/`: `claude-design`, `gsap-animation`, `motion-animation`, `seedance-video`, `ui-ux-pro-max`.

| From WPF | Action | Reason |
|---|---|---|
| `design-taste-frontend` | **Add** | Primary direction/anti-slop; feeds block dev and prompt maintenance |
| `emil-design-eng` | **Add** | Block polish bar (engine-side) |
| `animate` | **Add** | Motion *decision* layer; complements driver-specific `gsap-animation`/`motion-animation` (which stay) |
| `review-animations` | **Add** | Critique pass for driver code changes |
| `webapp-testing` | **Add** | Playwright helpers for CI smoke |
| `full-output-enforcement` | **Add** | Cheap, universal |
| `frontend-design` | **Skip** | Overlaps `claude-design` + `ui-ux-pro-max` already installed |
| `impeccable` | **Optional** | ~1 MB of Claude Code hook scripts; install only if you want automated visual audits locally |
| `web-artifacts-builder` | **Skip** | Wrong target (artifacts, not shipped apps) |

`.mcp.json`: **merge** `playwright` + `figma` entries into any existing file (installer uses jq; never overwrites). Figma MCP unlocks pulling real tokens from Untitled UI / Landify / shadcn Figma kits into theme generation instead of inventing palettes.

## 6. CI Addition (after `next build`)

```yaml
  playwright-smoke:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run build
      - name: Smoke test static export
        run: |
          npx serve out -l 4173 &
          sleep 2
          node scripts/smoke.mjs http://localhost:4173
```

`scripts/smoke.mjs` (add to repo): for each page path in the canvas — navigate, fail on console errors, screenshot, re-check under `prefers-reduced-motion: reduce` emulation, assert nav links resolve. The `webapp-testing` skill's `with_server.py` covers local interactive debugging; the smoke script covers CI.

## 7. Reference Sources (for theme generation & block dev)

- Awwwards Figma category — live high-craft references for Study passes
- Free token sources via Figma MCP: Untitled UI (free tier), Landify, shadcn/ui Figma, Preline, Flowbite
- Hallmark (`npx skills add nutlope/hallmark`) — optional in Claude Code local sessions; its gate concept is already absorbed into the canvas lint for the hosted pipeline

## 8. Schema Version Note

These additions ship as **canvas schema v1.3.0** — strictly additive over v1.2.0 (`designRead`, `theme.colors.accent`/`accentInk`, `props.layout.bias`). Existing v1.2.0 canvases (including ALFC) validate unchanged; the lint treats missing `designRead` as an error only for **newly generated** canvases (the `/build` path), and a warning for stored legacy rows.
