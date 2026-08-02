import { z } from "zod";

/** v1.2.0 — three drivers: motion (default), gsap (advanced), css (zero-JS compositor tier
 *  via native scroll-driven animations; Chromium+Safari, graceful degradation elsewhere). */
export const MotionPreset = z.enum([
  "fade","fadeUp","fadeDown","fadeLeft","fadeRight","scaleIn","blurIn","rise","none",
]);
export const Driver = z.enum(["motion", "gsap", "css"]);
export const Trigger = z.enum(["load", "inView", "scrub", "hover"]);

export const GsapDirective = z.object({
  effect: z.enum(["scrub-parallax", "pin-reveal", "split-lines", "draw", "morph"]),
  options: z.record(z.any()).optional(),
});

export const AnimationDirectiveSchema = z.object({
  driver: Driver.optional(),
  trigger: Trigger.default("inView"),
  preset: MotionPreset.optional(),
  delay: z.number().min(0).optional(),
  duration: z.union([z.string(), z.number()]).optional(),
  ease: z.union([z.string(), z.array(z.number()).length(4)]).optional(),
  stagger: z.boolean().optional(),
  gsap: GsapDirective.optional(),
}).superRefine((d, ctx) => {
  if (d.driver === "gsap" && !d.gsap)
    ctx.addIssue({ code: "custom", message: 'driver "gsap" requires a gsap.effect' });
  if (d.trigger === "scrub" && d.driver !== "gsap" && d.driver !== "css")
    ctx.addIssue({ code: "custom", message: 'trigger "scrub" requires driver "gsap" or "css"' });
});

export const MotionThemeSchema = z.object({
  enabled: z.boolean().default(true),
  defaultDriver: Driver.default("motion"),
  duration: z.object({ fast: z.number(), base: z.number(), slow: z.number() }),
  ease: z.record(z.array(z.number()).length(4)),
  stagger: z.number().default(0.08),
  viewport: z.object({ amount: z.number(), once: z.boolean() }),
  gsap: z.object({
    scrollTrigger: z.record(z.any()).optional(),
    smooth: z.boolean().default(false),
  }).optional(),
  respectReducedMotion: z.literal(true), // non-negotiable: schema forbids opting out
});

export type AnimationDirective = z.infer<typeof AnimationDirectiveSchema>;
export type MotionTheme = z.infer<typeof MotionThemeSchema>;
