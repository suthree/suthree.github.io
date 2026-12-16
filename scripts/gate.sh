#!/usr/bin/env bash
# suthree.github.io 统一三档门禁（口径对齐 suthree/project-template）：--fast / --skip-db / 默认全量
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 2

mode=full
case " $* " in
  *" --fast "*) mode=fast ;;
  *" --skip-db "*) mode=skip-db ;;
esac
if [ "$mode" = full ] && [ "${SKIP_DB:-0}" = "1" ]; then
  mode=skip-db
fi

for a in "$@"; do
  case "$a" in
    --fast|--skip-db) ;;
    *)
      printf 'unknown argument: %s (supported: --fast, --skip-db)\n' "$a" >&2
      exit 2
      ;;
  esac
done

step=init
trap 'rc=$?; printf "GATE %s @ %s dirty=%s mode=%s step=%s exit=%s\n" "$([ "$rc" -eq 0 ] && echo PASS || echo FAIL)" "$(git rev-parse HEAD 2>/dev/null || echo unknown)" "$([ -n "$(git status --porcelain 2>/dev/null)" ] && echo 1 || echo 0)" "$mode" "$step" "$rc"; exit "$rc"' EXIT

step=hygiene
hygiene=$(command -v check-repo-hygiene || true)
if [ -n "$hygiene" ]; then
  "$hygiene"
else
  printf 'hygiene: host check-repo-hygiene not installed, skipped\n' >&2
fi
git diff --check

step=desensitize-source
node scripts/desensitize-scan.mjs

if [ "$mode" = fast ]; then
  step=unit-tests-fast
  rm -rf dist
  node --test scripts/site.test.mjs
  step=all
  exit 0
fi

step=site-build
pnpm run build

step=site-verify
node --test scripts/site.test.mjs

step=all
