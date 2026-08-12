/**
 * Canvas schema v1.3.0 — additive fields over v1.2.0.
 *
 * Merge these into the existing Zod canvas schema module. Everything here is
 * .optional() so all stored v1.2.0 canvases (including ALFC) continue to
 * validate unchanged; strictness for new canvases lives in canvas-lint.ts
 * with mode: "generated".
 *
 * Destination in repo: merge into src/lib/canvas-schema.ts (bump version literal to "1.3.0")
 */

import { z } from "zod";

// ---------------------------------------------------------------------------
// Design Read — the WPF pipeline's step 1 + 2, persisted on the canvas
// ---------------------------------------------------------------------------

export const DialSchema = z.number().int().min(1).max(10);

export const DesignReadSchema = z.object({
  /** One line: "<page kind> for <audience>, <vibe> language, leaning <aesthetic family>" */
  read: z.string().min(20).max(300),
  dials: z.object({
    variance: DialSchema, // 1 = perfect symmetry, 10 = artsy chaos
    motion: DialSchema,   // 1 = static, 10 = cinematic — gates driver selection
    density: DialSchema,  // 1 = airy, 10 = packed
  }),
});

// ---------------------------------------------------------------------------
// Theme additions — accent voice with its own AA-safe ink variant
// ---------------------------------------------------------------------------

const HexColor = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "hex color required");

export const ThemeColorAdditions = {
  /** Second voice, reserved for <5% emphasis moments. Optional by design. */
  accent: HexColor.optional(),
  /** Darkened accent for text usage, mirroring the primary/primaryInk split. */
  accentInk: HexColor.optional(),
};

// ---------------------------------------------------------------------------
// Block layout bias — makes asymmetry declarable as data
// ---------------------------------------------------------------------------

export const LayoutBiasSchema = z.object({
  bias: z.enum(["left", "right", "center"]).default("center"),
});

/**
 * Merge instructions for the existing per-block props schemas:
 *
 * 1. Add to the shared block-props base:
 *      layout: LayoutBiasSchema.optional(),
 *
 * 2. siteMeta gains:
 *      designRead: DesignReadSchema.optional(),
 *
 * 3. theme.colors object spreads in ThemeColorAdditions.
 *
 * 4. Bump the version literal:
 *      version: z.literal("1.3.0")
 *    …or, to keep accepting stored rows without migration:
 *      version: z.enum(["1.2.0", "1.3.0"])
 *    (recommended — the lint's mode flag already handles strictness).
 *
 * 5. Engine side (once): each block component reads props.layout?.bias and
 *    maps it to its Tailwind alignment variant. Existing animation-tier and
 *    respectReducedMotion enforcement is unchanged.
 */
