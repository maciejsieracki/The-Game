#!/usr/bin/env bash
# Removes the build artifacts of local packages from a cargo target directory
# before the CI cache is saved. Local packages are the ones whose source is null
# in `cargo metadata` (workspace members and path dependencies). What stays in
# the cache is the registry and the artifacts of registry dependencies, so the
# next run always rebuilds the project's own code and never reuses a stale result.
#
# Usage, from the crate directory:
#   bash ../../.github/scripts/ci-cargo-cache-prune.sh [Cargo.toml]
#
# Exit status: non-zero if no local package was found or if artifacts of a local
# package are still present afterwards. The caller skips the cache save in that
# case; the build itself is not affected.
set -euo pipefail

manifest="${1:-Cargo.toml}"
target_dir="${CARGO_TARGET_DIR:-target}"

metadata="$(cargo metadata --locked --format-version 1 --manifest-path "$manifest")"
mapfile -t local_names < <(
  jq -r '.packages[] | select(.source == null) | .name' <<<"$metadata" | sort -u
)
if [ "${#local_names[@]}" -eq 0 ]; then
  echo "prune: no local packages in $manifest" >&2
  exit 1
fi
# Target names (lib, bin, test, bench, example) of the local packages. Their
# artifacts are the integration test binaries and the final binaries in target/.
mapfile -t local_targets < <(
  jq -r '.packages[] | select(.source == null) | .targets[].name' <<<"$metadata" | sort -u
)

for name in "${local_names[@]}"; do
  cargo clean --manifest-path "$manifest" -p "$name" >/dev/null
done

# Cargo names library artifacts with underscores; fingerprints keep the package name.
# The check covers package names and target names: .fingerprint, build, deps (lib,
# bin and test binaries) and the final binaries in target/<profile>/.
leftovers=0
for name in "${local_names[@]}" "${local_targets[@]}"; do
  underscored="${name//-/_}"
  # Anchored patterns: deps/<name>-<hash> (bin, test), deps/lib<name>-<hash> (lib);
  # final binaries are files directly in target/<profile>/.
  found="$(find "$target_dir" \( \
    -path "*/.fingerprint/${name}-*" -o \
    -path "*/build/${name}-*" -o \
    -path "*/deps/${name}-*" -o \
    -path "*/deps/${underscored}-*" -o \
    -path "*/deps/lib${underscored}-*" -o \
    \( -path "*/debug/${name}" -o -path "*/release/${name}" \) -type f \) 2>/dev/null | head -n 5 || true)"
  if [ -n "$found" ]; then
    echo "prune: artifacts of local package or target $name still present:" >&2
    echo "$found" >&2
    leftovers=1
  fi
done

if [ "$leftovers" -ne 0 ]; then
  exit 1
fi
echo "prune: removed artifacts of ${#local_names[@]} local packages: ${local_names[*]}"
