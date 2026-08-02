import { readFileSync } from "node:fs";
import { AnimationDirectiveSchema, MotionThemeSchema } from "../src/lib/animation/schema";

const state = JSON.parse(readFileSync("data/alexandria-state.json", "utf8"));
let hasAnimation = false;
for (const page of state.pages) for (const block of page.blocks) {
  if (block.animation) { hasAnimation = true; AnimationDirectiveSchema.parse(block.animation); }
}
if (hasAnimation) MotionThemeSchema.parse(state.theme.motion);
console.log("canvas OK — schema v" + state.version);
