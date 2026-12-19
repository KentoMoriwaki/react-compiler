#!/usr/bin/env bash
# Pull changes made to crates/oxc_react_compiler inside oxc into this repo.
#
#   scripts/sync-from-oxc.sh [oxc-rev]     (default: oxc main)
#
# Replays every oxc commit in `$(cat oxc-version)..<oxc-rev>` that touched the crate as
# its own commit (author, date and message preserved, plus an `Oxc-Commit:` trailer),
# skipping oxc commits that were themselves syncs from this repo. Then bumps
# `oxc-version` and the oxc git dependency rev to <oxc-rev>.
source "$(dirname "$0")/sync-common.sh"

require_clean
ensure_sync_worktree

FROM="$(cat "$ROOT/oxc-version")"
TO="$(git -C "$SYNC_DIR" rev-parse "${1:-$OXC_REMOTE/main}")"
if [ "$FROM" = "$TO" ]; then
  echo "Already at oxc@$TO"
  exit 0
fi
git -C "$SYNC_DIR" checkout --quiet --detach "$TO"

PATCHES="$(mktemp -d)"
trap 'rm -rf "$PATCHES"' EXIT

n=0
for c in $(git -C "$SYNC_DIR" rev-list --reverse --no-merges "$FROM..$TO" -- "$PREFIX"); do
  if git -C "$SYNC_DIR" log -1 --format=%s "$c" | grep -qF "$TO_OXC_MARKER"; then
    echo "skip  $(git -C "$SYNC_DIR" log -1 --format='%h %s' "$c")"
    continue
  fi
  n=$((n + 1))
  file="$PATCHES/$(printf '%04d' "$n").patch"
  git -C "$SYNC_DIR" format-patch --quiet --stdout -1 "$c" -- "$PREFIX" > "$file"
  # Add the trailer just before the `---` that ends the commit message.
  awk -v t="$FROM_OXC_TRAILER: $c" '!done && /^---$/ { print ""; print t; done = 1 } { print }' \
    "$file" > "$file.tmp" && mv "$file.tmp" "$file"
  echo "apply $(git -C "$SYNC_DIR" log -1 --format='%h %s' "$c")"
done

if [ "$n" -gt 0 ]; then
  git -C "$ROOT" am --3way --keep-cr "$PATCHES"/*.patch
fi

echo "$TO" > "$ROOT/oxc-version"
sed -i.bak -E "s/rev = \"[0-9a-f]{40}\"/rev = \"$TO\"/" "$ROOT/Cargo.toml" && rm "$ROOT/Cargo.toml.bak"
if ! (cd "$ROOT" && cargo metadata --format-version 1 > /dev/null); then
  cat >&2 <<MSG

The synced commits were applied, but cargo could not resolve the workspace.
If a dependency was added in oxc, copy its entry from oxc's root Cargo.toml into
[workspace.dependencies] here, then finish with:

  git commit -m "chore: bump oxc to ${TO:0:10}" -- oxc-version Cargo.toml Cargo.lock
MSG
  exit 1
fi
git -C "$ROOT" commit --quiet -m "chore: bump oxc to ${TO:0:10}" -- oxc-version Cargo.toml Cargo.lock
echo "Synced $n commit(s) from oxc ${FROM:0:10}..${TO:0:10}"
