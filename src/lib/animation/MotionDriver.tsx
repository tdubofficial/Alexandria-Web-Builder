"use client";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import type { AnimationDirective, MotionTheme } from "./schema";

const PRESETS = {
  fade:      { initial: { opacity: 0 }, animate: { opacity: 1 } },
  fadeUp:    { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 } },
  fadeDown:  { initial: { opacity: 0, y: -24 }, animate: { opacity: 1, y: 0 } },
  fadeLeft:  { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 } },
  fadeRight: { initial: { opacity: 0, x: -24 }, animate: { opacity: 1, x: 0 } },
  scaleIn:   { initial: { opacity: 0, scale: 0.92 }, animate: { opacity: 1, scale: 1 } },
  blurIn:    { initial: { opacity: 0, filter: "blur(12px)" }, animate: { opacity: 1, filter: "blur(0px)" } },
  rise:      { initial: { opacity: 0, y: 48 }, animate: { opacity: 1, y: 0 } },
  none:      { initial: {}, animate: {} },
} as const;

function tok<T>(bag: Record<string, T> | undefined, v: unknown): T | undefined {
  return typeof v === "string" ? bag?.[v] : (v as T | undefined);
}

export function MotionDriver({ directive, theme, children }:
  { directive?: AnimationDirective; theme?: MotionTheme; children: ReactNode }) {
  const reduce = useReducedMotion();
  if (!directive || !theme?.enabled || reduce) return <>{children}</>;

  const p = PRESETS[directive.preset ?? "fadeUp"];
  const durations = theme.duration as unknown as Record<string, number>;
  const duration: number =
    typeof directive.duration === "number" ? directive.duration
    : typeof directive.duration === "string" ? (durations[directive.duration] ?? theme.duration.base)
    : theme.duration.base;
  const ease = (tok(theme.ease, directive.ease) ?? theme.ease.standard) as [number, number, number, number];
  const transition = { duration, ease, delay: directive.delay ?? 0 };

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

  const view = directive.trigger === "inView"
    ? { whileInView: p.animate, viewport: theme.viewport, initial: p.initial }
    : { animate: p.animate, initial: p.initial };
  return <motion.div {...view} transition={transition}>{children}</motion.div>;
}
