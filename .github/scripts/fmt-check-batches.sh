#!/usr/bin/env bash
# Format check partiami: zamiennik `cargo fmt --all -- --check` dla Windows.
# `cargo fmt --all` przekazuje wszystkie ~900 plikow w jednej linii polecenia
# (rust-port/engine/tests ma 595 plikow) i na Windows przekracza limit dlugosci
# (os error 206). Tu rustfmt dostaje po $BATCH plikow. Wynik jest ten sam co
# cargo fmt: ta sama edycja (Cargo.toml) i ten sam rustfmt, tylko krotsze wywolania.
# Uzycie: z katalogu rust-port/engine:  bash ../../.github/scripts/fmt-check-batches.sh
set -u
BATCH="${BATCH:-40}"
rc=0
total=0
files=$(find src tests benches -name '*.rs' -type f | LC_ALL=C sort)
while IFS= read -r batch; do
  [ -z "$batch" ] && continue
  # shellcheck disable=SC2086
  rustfmt --edition 2021 --check $batch || rc=1
done < <(printf '%s\n' "$files" | xargs -n "$BATCH")
total=$(printf '%s\n' "$files" | grep -c .)
echo "fmt-check-batches: plikow=$total, partia=$BATCH, rc=$rc"
exit "$rc"
