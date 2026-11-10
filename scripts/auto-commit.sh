#!/usr/bin/env bash
# Auto-commit semua perubahan tracked+untracked (kecuali .env, node_modules, .next)
# Usage: bash scripts/auto-commit.sh ["pesan opsional"]
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
msg="${1:-auto: $(date '+%Y-%m-%d %H:%M:%S')}"
# skip jika bersih
if git diff --quiet && git diff --cached --quiet && [ -z "$(git ls-files --others --exclude-standard)" ]; then
  echo "clean, nothing to commit"
  exit 0
fi
git add -A
git commit -m "$msg"
echo "committed: $msg"
