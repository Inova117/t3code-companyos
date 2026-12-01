#!/usr/bin/env bash
set -euo pipefail

# Sync this CompanyOS fork with upstream pingdotgg/t3code.
# Usage:
#   ./scripts/sync-upstream.sh          # fetch + merge upstream/main into current branch
#   ./scripts/sync-upstream.sh --check  # dry-run preview of incoming upstream commits

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! git remote get-url upstream >/dev/null 2>&1; then
  git remote add upstream https://github.com/pingdotgg/t3code.git
fi

echo "==> Fetching upstream (pingdotgg/t3code)..."
git fetch upstream main --tags

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
BEHIND_COUNT="$(git rev-list --count HEAD..upstream/main)"

echo "==> Current branch: $CURRENT_BRANCH"
echo "==> Upstream commits behind: $BEHIND_COUNT"

if [[ "$BEHIND_COUNT" -eq 0 ]]; then
  echo "Already up to date with upstream/main."
  exit 0
fi

git log --oneline --max-count=20 HEAD..upstream/main

if [[ "${1:-}" == "--check" ]]; then
  echo ""
  echo "Files touched by CompanyOS in upstream core paths:"
  git diff --stat upstream/main..HEAD -- \
    apps/server/src/server.ts \
    apps/web/src/components/CommandPalette.tsx \
    apps/web/src/components/sidebar/ \
    apps/web/src/components/settings/
  exit 0
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Error: working tree is not clean. Commit or stash changes before syncing." >&2
  exit 1
fi

echo "==> Merging upstream/main into $CURRENT_BRANCH..."
git merge upstream/main --no-edit

echo "==> Re-installing dependencies and verifying CompanyOS..."
if [[ -f "$HOME/.config/vite-plus/env" ]]; then
  # shellcheck disable=SC1090
  source "$HOME/.config/vite-plus/env"
fi

vp i
vp test run apps/server/src/companyos/companyOsDb.test.ts apps/web/src/components/settings/settingsSearch.test.ts
vp run --filter t3 typecheck
vp run --filter @t3tools/web typecheck

echo "==> Sync complete! Review with 'git status' and push when ready."
