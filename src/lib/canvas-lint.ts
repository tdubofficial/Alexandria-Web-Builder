/**
 * Alexandria Canvas Lint — anti-slop structural gates, adapted from the
 * Web Production Framework (design-taste-frontend + Hallmark gate concept
 * + emil/animate motion doctrine) for canvas-authoring time.
 *
 * Runs AFTER Zod schema validation (this lint assumes a structurally valid
 * canvas). Wire into:
 *   - functions/api/generate.ts  → lintCanvas(canvas, { mode: "generated" })
 *   - CI validate-canvas step    → lintCanvas(canvas, { mode: "stored" })
 *
 * Errors block; warnings surface in the /build preview UI.
 *
 * Destination in repo: src/lib/canvas-lint.ts
 */

export type LintSeverity = "error" | "warn";

export interface LintFinding {
  rule: string;
  severity: LintSeverity;
  message: string;
  path: string; // JSON-pointer-ish location in the canvas
}

export interface LintResult {
  ok: boolean; // false when any error-severity finding exists
  findings: LintFinding[];
}

export interface LintOptions {
  /** "generated" = fresh output from /build (strict). "stored" = legacy rows (designRead downgraded to warn). */
  mode: "generated" | "stored";
}

// ---------------------------------------------------------------------------
// Minimal structural types (subset of the v1.3.0 canvas the lint touches).
// Keep loose — the Zod schema owns strict validation.
// ---------------------------------------------------------------------------

interface CanvasBlock {
  id: string;
  type: string;
  props?: Record<string, unknown> & {
    layout?: { bias?: "left" | "right" | "center" };
    animation?: { driver?: "css" | "motion" | "gsap" };
    features?: Array<{ title?: string; description?: string }>;
    services?: Array<{ title?: string; description?: string }>;
    headline?: string;
    subheadline?: string;
    backgroundImage?: string;
  };
}

interface CanvasPage {
  path: string;
  title: string;
  blocks: CanvasBlock[];
}

export interface Canvas {
  version: string;
  siteMeta: {
    name: string;
    domain?: string;
    language?: string;
    designRead?: {
      read: string;
      dials: { variance: number; motion: number; density: number };
    };
  };
  theme: {
    colors: {
      primary: string;
      primaryInk?: string;
      accent?: string;
      accentInk?: string;
      background: string;
      surface: string;
      textPrimary: string;
      textSecondary: string;
    };
    typography: {
      fontHeading: string;
      fontBody: string;
      baseSize?: string;
    };
    borderRadius?: string;
  };
  pages: CanvasPage[];
  navigation?: { links: Array<{ label: string; path: string }> };
}

// ---------------------------------------------------------------------------
// Color utilities — WCAG 2.1 relative luminance + contrast ratio
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const lin = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(fg: string, bg: string): number | null {
  const a = hexToRgb(fg);
  const b = hexToRgb(bg);
  if (!a || !b) return null; // non-hex (oklch etc.) — skip computed check
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

function colorDistance(a: string, b: string): number | null {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  if (!ra || !rb) return null;
  return Math.sqrt(
    (ra[0] - rb[0]) ** 2 + (ra[1] - rb[1]) ** 2 + (ra[2] - rb[2]) ** 2
  );
}

// ---------------------------------------------------------------------------
// Rule data
// ---------------------------------------------------------------------------

/** LLM-default palette tells. Distance threshold catches near-matches. */
const DEFAULT_PALETTE_TELLS: Array<{ hex: string; label: string }> = [
  { hex: "#0A84FF", label: "iOS system blue (template default)" },
  { hex: "#007AFF", label: "iOS system blue" },
  { hex: "#3B82F6", label: "Tailwind blue-500 default" },
  { hex: "#2563EB", label: "Tailwind blue-600 default" },
  { hex: "#8B5CF6", label: "AI-purple (violet-500)" },
  { hex: "#7C3AED", label: "AI-purple (violet-600)" },
  { hex: "#A855F7", label: "AI-purple (purple-500)" },
  { hex: "#6366F1", label: "indigo-500 gradient staple" },
];
const PALETTE_DISTANCE_THRESHOLD = 24;

/** Slop copy phrases (case-insensitive). */
const SLOP_PHRASES = [
  "welcome to",
  "lorem ipsum",
  "unlock the",
  "unlock your",
  "elevate your",
  "seamless",
  "empower your",
  "take your .* to the next level",
  "supercharge",
  "revolutioniz",
  "game-chang",
  "cutting-edge solutions",
  "your one-stop",
];

const PLACEHOLDER_PATTERNS = [/\bTODO\b/i, /\bTBD\b/i, /\[placeholder\]/i, /\bFIXME\b/i, /lorem ipsum/i];

/** Block types treated as "feature/service grid" for the equal-3-cards check. */
const GRID_PROP_KEYS = ["features", "services"] as const;

/** Template Unsplash image left in place. */
const TEMPLATE_IMAGE_FRAGMENT = "photo-1550439062-609e1531270e";

// ---------------------------------------------------------------------------
// Lint
// ---------------------------------------------------------------------------

export function lintCanvas(canvas: Canvas, opts: LintOptions): LintResult {
  const findings: LintFinding[] = [];
  const add = (rule: string, severity: LintSeverity, message: string, path: string) =>
    findings.push({ rule, severity, message, path });

  const { theme, siteMeta, pages } = canvas;
  const c = theme.colors;
  const t = theme.typography;

  // -- 1. Design Read presence -------------------------------------------------
  if (!siteMeta.designRead || !siteMeta.designRead.read?.trim()) {
    add(
      "design-read/missing",
      opts.mode === "generated" ? "error" : "warn",
      'Canvas has no siteMeta.designRead. Every canvas must open with a one-line read: "<page kind> for <audience>, <vibe> language, leaning <aesthetic family>".',
      "/siteMeta/designRead"
    );
  } else {
    const d = siteMeta.designRead.dials;
    for (const key of ["variance", "motion", "density"] as const) {
      const v = d?.[key];
      if (typeof v !== "number" || v < 1 || v > 10) {
        add(
          "design-read/dials",
          "error",
          `designRead.dials.${key} must be a number 1–10 (got ${String(v)}).`,
          `/siteMeta/designRead/dials/${key}`
        );
      }
    }
  }

  // -- 2. Paired typefaces -----------------------------------------------------
  const headFam = firstFamily(t.fontHeading);
  const bodyFam = firstFamily(t.fontBody);
  if (headFam && bodyFam && headFam.toLowerCase() === bodyFam.toLowerCase()) {
    add(
      "type/single-font",
      "error",
      `fontHeading and fontBody resolve to the same family ("${headFam}"). Paired typefaces (display + body) are mandatory — single-font pages are the #1 AI tell.`,
      "/theme/typography"
    );
  }

  // -- 3. LLM-default palette --------------------------------------------------
  for (const [key, value] of Object.entries({ primary: c.primary, accent: c.accent ?? "" })) {
    if (!value) continue;
    for (const tell of DEFAULT_PALETTE_TELLS) {
      const dist = colorDistance(value, tell.hex);
      if (dist !== null && dist <= PALETTE_DISTANCE_THRESHOLD) {
        add(
          "palette/llm-default",
          "error",
          `theme.colors.${key} (${value}) is within ${PALETTE_DISTANCE_THRESHOLD} RGB units of ${tell.label} (${tell.hex}). Pick an anchor hue specific to this brief.`,
          `/theme/colors/${key}`
        );
        break;
      }
    }
  }

  // -- 4. Accent discipline ----------------------------------------------------
  if (c.accent) {
    const dist = colorDistance(c.accent, c.primary);
    if (dist !== null && dist < 30) {
      add(
        "palette/accent-indistinct",
        "warn",
        `accent (${c.accent}) is nearly identical to primary (${c.primary}). The accent exists for <5% emphasis moments; make it a deliberate second voice or omit it.`,
        "/theme/colors/accent"
      );
    }
  }

  // -- 5. Computed WCAG AA contrast (Apple HIG directive, made checkable) ------
  const contrastPairs: Array<[string, string | undefined, string, string]> = [
    ["textPrimary on background", c.textPrimary, c.background, "/theme/colors/textPrimary"],
    ["textPrimary on surface", c.textPrimary, c.surface, "/theme/colors/textPrimary"],
    ["textSecondary on background", c.textSecondary, c.background, "/theme/colors/textSecondary"],
    ["primaryInk on background", c.primaryInk, c.background, "/theme/colors/primaryInk"],
  ];
  for (const [label, fg, bg, path] of contrastPairs) {
    if (!fg || !bg) continue;
    const ratio = contrastRatio(fg, bg);
    if (ratio !== null && ratio < 4.5) {
      add(
        "a11y/contrast",
        "error",
        `${label} contrast is ${ratio.toFixed(2)}:1 — below WCAG AA 4.5:1.`,
        path
      );
    }
  }

  // -- 6. Copy quality ---------------------------------------------------------
  const slopRegexes = SLOP_PHRASES.map((p) => new RegExp(p, "i"));
  for (const page of pages) {
    for (const block of page.blocks) {
      const texts = collectStrings(block.props ?? {});
      for (const { value, path } of texts) {
        for (const re of PLACEHOLDER_PATTERNS) {
          if (re.test(value)) {
            add(
              "copy/placeholder",
              "error",
              `Placeholder text ("${truncate(value)}") in ${block.type}. Canvases ship production copy — no lorem, no TODO.`,
              `/pages${path ? "" : ""}${page.path}#${block.id}${path}`
            );
            break;
          }
        }
        for (const re of slopRegexes) {
          if (re.test(value)) {
            add(
              "copy/slop-phrase",
              "warn",
              `Slop phrase matched /${re.source}/ in ${block.type}: "${truncate(value)}". Rewrite with subject-specific language.`,
              `/pages${page.path}#${block.id}${path}`
            );
            break;
          }
        }
      }
    }
  }

  // -- 7. Structural variety ---------------------------------------------------
  const variance = siteMeta.designRead?.dials?.variance ?? 7;

  // 7a. Exactly-3 equal cards
  for (const page of pages) {
    for (const block of page.blocks) {
      for (const key of GRID_PROP_KEYS) {
        const items = block.props?.[key];
        if (Array.isArray(items) && items.length === 3) {
          const lens = items.map((i) => (i.description ?? "").length);
          const maxLen = Math.max(...lens, 1);
          const minLen = Math.min(...lens);
          if (maxLen - minLen <= Math.max(12, maxLen * 0.2)) {
            add(
              "structure/three-equal-cards",
              "warn",
              `${block.type} on ${page.path} has exactly 3 near-equal ${key} cards — the canonical AI grid. Vary count (2, 4, 5) or make one card structurally dominant.`,
              `/pages${page.path}#${block.id}/props/${key}`
            );
          }
        }
      }
    }
  }

  // 7b. Every page opens with a centered hero
  const heroOpeners = pages.filter((p) => {
    const first = p.blocks[0];
    if (!first || !/hero/i.test(first.type)) return false;
    const bias = first.props?.layout?.bias ?? "center";
    return bias === "center";
  });
  if (pages.length >= 2 && heroOpeners.length === pages.length && variance >= 6) {
    add(
      "structure/uniform-hero-openers",
      "warn",
      `All ${pages.length} pages open with a center-biased hero at variance ${variance}. Bias at least one opener left/right or lead an interior page with a different block.`,
      "/pages"
    );
  }

  // -- 8. Motion doctrine ------------------------------------------------------
  const motionDial = siteMeta.designRead?.dials?.motion ?? 6;
  for (const page of pages) {
    for (const block of page.blocks) {
      const driver = block.props?.animation?.driver;
      if (!driver) continue;
      if (driver === "gsap" && motionDial < 8) {
        add(
          "motion/gsap-unjustified",
          "warn",
          `${block.type} on ${page.path} declares the gsap driver but designRead.dials.motion is ${motionDial}. GSAP's lazy bundle is justified at motion ≥ 8; use css or motion instead.`,
          `/pages${page.path}#${block.id}/props/animation`
        );
      }
      if (/nav/i.test(block.type)) {
        add(
          "motion/frequency-gate",
          "error",
          `Navigation block ${block.id} declares an animation driver. Nav is a 100+/day interaction — the frequency gate forbids animating it.`,
          `/pages${page.path}#${block.id}/props/animation`
        );
      }
    }
  }

  // -- 9. Template residue -----------------------------------------------------
  for (const page of pages) {
    for (const block of page.blocks) {
      const bg = block.props?.backgroundImage;
      if (typeof bg === "string" && bg.includes(TEMPLATE_IMAGE_FRAGMENT)) {
        add(
          "residue/template-image",
          "warn",
          `${block.type} on ${page.path} still uses the Alexandria template Unsplash hero. Replace with brief-specific imagery.`,
          `/pages${page.path}#${block.id}/props/backgroundImage`
        );
      }
    }
  }

  return { ok: !findings.some((f) => f.severity === "error"), findings };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function firstFamily(stack: string): string | null {
  if (!stack) return null;
  const first = stack.split(",")[0]?.trim().replace(/^['"]|['"]$/g, "");
  return first || null;
}

function collectStrings(
  obj: Record<string, unknown>,
  base = ""
): Array<{ value: string; path: string }> {
  const out: Array<{ value: string; path: string }> = [];
  for (const [k, v] of Object.entries(obj)) {
    const p = `${base}/${k}`;
    if (typeof v === "string" && v.length > 2 && !v.startsWith("http") && !v.startsWith("#") && !v.startsWith("/")) {
      out.push({ value: v, path: p });
    } else if (Array.isArray(v)) {
      v.forEach((item, i) => {
        if (item && typeof item === "object") {
          out.push(...collectStrings(item as Record<string, unknown>, `${p}/${i}`));
        }
      });
    } else if (v && typeof v === "object") {
      out.push(...collectStrings(v as Record<string, unknown>, p));
    }
  }
  return out;
}

function truncate(s: string, n = 60): string {
  return s.length > n ? s.slice(0, n) + "…" : s;
}

// ---------------------------------------------------------------------------
// CLI entry for CI:  npx tsx src/lib/canvas-lint.ts data/alexandria-state.json
// ---------------------------------------------------------------------------

// No top-level await — this module is also imported by the edge Function,
// so the CLI path uses a dynamic import inside a promise chain.
if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("canvas-lint.ts")) {
  import("node:fs").then((fs) => {
    const file = process.argv[2];
    if (!file) {
      console.error("usage: tsx src/lib/canvas-lint.ts <canvas.json> [--generated]");
      process.exit(2);
    }
    const canvas = JSON.parse(fs.readFileSync(file, "utf8")) as Canvas;
    const mode = process.argv.includes("--generated") ? "generated" : "stored";
    const result = lintCanvas(canvas, { mode });
    for (const f of result.findings) {
      const tag = f.severity === "error" ? "✖ ERROR" : "⚠ warn ";
      console.log(`${tag} [${f.rule}] ${f.path}\n         ${f.message}`);
    }
    console.log(
      `\n${result.findings.filter((f) => f.severity === "error").length} errors, ` +
        `${result.findings.filter((f) => f.severity === "warn").length} warnings — ${result.ok ? "PASS" : "FAIL"}`
    );
    process.exit(result.ok ? 0 : 1);
  });
}
