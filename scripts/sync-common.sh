# Shared settings for scripts/sync-*.sh. Sourced, not executed.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# The synced directory has the same path in both repos.
PREFIX="crates/oxc_react_compiler"
# Main oxc checkout; only used to own the sync worktree.
OXC_DIR="${OXC_DIR:-$ROOT/../oxc}"
# Dedicated oxc worktree for syncing, so the main oxc checkout is never touched.
SYNC_DIR="${OXC_SYNC_DIR:-$ROOT/../oxc-sync}"
OXC_REMOTE="${OXC_REMOTE:-origin}"
# Subject marker of the oxc commit that applies react-compiler changes.
TO_OXC_MARKER="sync from react-compiler@"
# Trailer added to react-compiler commits imported from oxc.
FROM_OXC_TRAILER="Oxc-Commit"

ensure_sync_worktree() {
  git -C "$OXC_DIR" fetch --quiet "$OXC_REMOTE" main
  if [ ! -e "$SYNC_DIR/.git" ]; then
    git -C "$OXC_DIR" worktree add --quiet --detach "$SYNC_DIR" "$OXC_REMOTE/main"
  fi
  if [ -n "$(git -C "$SYNC_DIR" status --porcelain)" ]; then
    echo "error: $SYNC_DIR has uncommitted changes" >&2
    exit 1
  fi
}

require_clean() {
  if [ -n "$(git -C "$ROOT" status --porcelain)" ]; then
    echo "error: react-compiler has uncommitted changes" >&2
    exit 1
  fi
}
