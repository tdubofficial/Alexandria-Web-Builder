#!/usr/bin/env bash
# Install the (adapted) Web Production Framework into the Alexandria-Web-Builder repo.
#
# Differences from the bundle's stock deploy.sh:
#   - Selective skill set (skips web-artifacts-builder + frontend-design; impeccable opt-in)
#   - NEVER overwrites existing skills (claude-design, gsap-animation, motion-animation,
#     seedance-video, ui-ux-pro-max stay untouched)
#   - MERGES playwright/figma into an existing .mcp.json via jq instead of clobbering
#
# Usage:
#   ./install-production-framework.sh /path/to/Web_Production_Framework /path/to/Alexandria-Web-Builder
#   ./install-production-framework.sh <bundle> <repo> --with-impeccable --commit
set -euo pipefail

BUNDLE="${1:-}"
TARGET="${2:-}"
WITH_IMPECCABLE=false
COMMIT=false

shift 2 || { echo "usage: $0 <bundle-dir> <repo-dir> [--with-impeccable] [--commit]" >&2; exit 1; }
for arg in "$@"; do
  case "$arg" in
    --with-impeccable) WITH_IMPECCABLE=true ;;
    --commit) COMMIT=true ;;
    *) echo "unknown flag: $arg" >&2; exit 1 ;;
  esac
done

[[ -d "$BUNDLE/.claude/skills" ]] || { echo "bundle skills not found at $BUNDLE/.claude/skills" >&2; exit 1; }
[[ -d "$TARGET" ]] || { echo "target repo not found: $TARGET" >&2; exit 1; }

SKILLS=(design-taste-frontend emil-design-eng animate review-animations webapp-testing full-output-enforcement)
$WITH_IMPECCABLE && SKILLS+=(impeccable)

mkdir -p "$TARGET/.claude/skills"

installed=()
skipped=()
for s in "${SKILLS[@]}"; do
  if [[ -d "$TARGET/.claude/skills/$s" ]]; then
    skipped+=("$s (already present — not overwritten)")
  elif [[ -d "$BUNDLE/.claude/skills/$s" ]]; then
    cp -r "$BUNDLE/.claude/skills/$s" "$TARGET/.claude/skills/$s"
    installed+=("$s")
  else
    skipped+=("$s (missing from bundle)")
  fi
done

# --- MCP config: merge, never overwrite ------------------------------------
MCP_SRC="$BUNDLE/.mcp.json"
MCP_DST="$TARGET/.mcp.json"
if [[ ! -f "$MCP_DST" ]]; then
  cp "$MCP_SRC" "$MCP_DST"
  echo "created .mcp.json (playwright + figma)"
elif command -v jq >/dev/null 2>&1; then
  tmp="$(mktemp)"
  jq -s '.[0] * {mcpServers: (.[1].mcpServers + .[0].mcpServers)}' "$MCP_DST" "$MCP_SRC" > "$tmp"
  mv "$tmp" "$MCP_DST"
  echo "merged playwright + figma into existing .mcp.json (existing entries win on conflict)"
else
  echo "note: .mcp.json exists and jq is unavailable — merge playwright + figma entries manually from $MCP_SRC"
fi

# --- Framework doc ----------------------------------------------------------
if [[ -f "$(dirname "$0")/PRODUCTION_FRAMEWORK.md" ]]; then
  cp "$(dirname "$0")/PRODUCTION_FRAMEWORK.md" "$TARGET/.claude/PRODUCTION_FRAMEWORK.md"
  echo "installed .claude/PRODUCTION_FRAMEWORK.md"
fi

echo ""
echo "Installed: ${installed[*]:-none}"
echo "Skipped:   ${skipped[*]:-none}"
echo ""
echo "Next steps (manual, one-time):"
echo "  1. lib/canvas-lint.ts        → add, wire into functions/api/generate.ts + CI"
echo "  2. functions/api/generation-prompt.ts → add, import CANVAS_SYSTEM_PROMPT in generate.ts"
echo "  3. lib/canvas-schema.ts      → merge schema-v1.3-additions.ts (version enum 1.2.0|1.3.0)"
echo "  4. CI                        → add playwright-smoke job (see PRODUCTION_FRAMEWORK.md §6)"
echo "  5. Once per machine:           npx playwright install chromium"

if $COMMIT; then
  cd "$TARGET"
  git add .claude .mcp.json
  git commit -m "Add production framework skills + MCP config (adapted for canvas-first pipeline)"
  echo "Committed. Push when ready: git push"
fi
