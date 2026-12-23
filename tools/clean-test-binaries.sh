#!/usr/bin/env bash
# clean-test-binaries.sh - usuwa przestarzale binarki testowe Cargo z katalogu target.
#
# Dotyczy plikow wykonywalnych <nazwa>-<16 znakow hex> w katalogach deps
# (<target>/<profil>/deps oraz <target>/<triple>/<profil>/deps) i ich
# towarzyszacych plikow <binarka>.d. Nie rusza rlib, rmeta, so, fingerprintow,
# build/ ani niczego poza katalogami deps.
#
# Zasady:
#   - katalog target podajesz jawnie (brak wartosci domyslnej); w korzeniu musi
#     byc CACHEDIR.TAG i .rustc_info.json, inaczej kod 1,
#   - dla kazdej nazwy crate w danym deps zostaje --keep najnowszych (domyslnie 1),
#   - pliki mlodsze niz --min-age-minutes (domyslnie 1440) sa pomijane,
#   - binarki uruchomione w tej chwili (/proc/*/exe) sa pomijane,
#   - gdy ktorys .cargo-lock jest zajety (trwa kompilacja), kod 2 i nic nie usuwa,
#   - find -P: dowiazania symboliczne nie sa sledzone, usuwane sa tylko zwykle pliki,
#   - domyslnie tryb podgladu; usuwanie wymaga --delete.
#
# Kody wyjscia: 0 ok, 1 blad uzycia lub walidacji, 2 kompilacja w toku.
set -euo pipefail

die() {
  echo "BLAD: $*" >&2
  exit 1
}

usage() {
  cat <<'EOF'
Uzycie:
  clean-test-binaries.sh [opcje] KATALOG_TARGET

Usuwa przestarzale binarki testowe Cargo (np. foo-0123456789abcdef) oraz ich
pliki .d z katalogow deps w KATALOG_TARGET. Bez --delete tylko pokazuje, co
zostaloby usuniete.

Opcje:
  --keep N              zostaw N najnowszych binarek dla kazdej nazwy crate (domyslnie 1, min. 1)
  --min-age-minutes M   pomijaj pliki mlodsze niz M minut (domyslnie 1440 = 24 h)
  --delete              usun kandydatow (bez tej flagi nic nie jest zmieniane)
  -h, --help            ta pomoc

KATALOG_TARGET jest wymagany (brak wartosci domyslnej) i musi byc katalogiem
target Cargo: zawiera CACHEDIR.TAG i .rustc_info.json.

Zawsze pomijane: binarki uruchomione w tej chwili, pliki mlodsze niz prog,
rlib/rmeta/so, fingerprinty, dowiazania symboliczne. Gdy trwa kompilacja
(zablokowany .cargo-lock), skrypt konczy sie kodem 2 bez zmian.

Kody wyjscia: 0 ok, 1 blad uzycia lub walidacji, 2 kompilacja w toku.

Przyklady:
  clean-test-binaries.sh /home/me/proj/target
  clean-test-binaries.sh --min-age-minutes 60 --keep 2 /home/me/proj/target
  clean-test-binaries.sh --delete /home/me/proj/target
EOF
}

keep=1
min_age=1440
do_delete=0
target=""

while [ $# -gt 0 ]; do
  case $1 in
    -h|--help)
      usage
      exit 0
      ;;
    --keep)
      [ $# -ge 2 ] || die "--keep wymaga wartosci"
      keep=$2
      shift 2
      ;;
    --min-age-minutes)
      [ $# -ge 2 ] || die "--min-age-minutes wymaga wartosci"
      min_age=$2
      shift 2
      ;;
    --delete)
      do_delete=1
      shift
      ;;
    -*)
      die "nieznana opcja: $1 (patrz --help)"
      ;;
    *)
      [ -z "$target" ] || die "podaj dokladnie jeden katalog target"
      target=$1
      shift
      ;;
  esac
done

[ -n "$target" ] || die "brak KATALOG_TARGET; podaj go jawnie (patrz --help)"
case $keep in
  ''|*[!0-9]*) die "--keep: oczekiwano liczby calkowitej >= 1" ;;
esac
[ "$keep" -ge 1 ] || die "--keep musi byc >= 1"
case $min_age in
  ''|*[!0-9]*) die "--min-age-minutes: oczekiwano liczby calkowitej >= 0" ;;
esac
[ -d "$target" ] || die "nie jest katalogiem: $target"
root=$(cd -P -- "$target" && pwd -P) || die "nie mozna rozwiazac sciezki: $target"
[ -d /proc/self ] || die "wymagany /proc (Linux)"
command -v flock >/dev/null 2>&1 || die "wymagany flock (util-linux)"

is_cargo_target() {
  [ -f "$1/CACHEDIR.TAG" ] && [ -f "$1/.rustc_info.json" ]
}
is_cargo_target "$root" || die "to nie wyglada na target Cargo (brak CACHEDIR.TAG lub .rustc_info.json): $root"

# Zajety .cargo-lock = trwa kompilacja; wtedy nic nie ruszamy.
check_locks() {
  local lock
  while IFS= read -r -d '' lock; do
    if ! flock -s -n "$lock" -c true 2>/dev/null; then
      echo "KOMPILACJA W TOKU: zablokowany $lock - nic nie usunieto." >&2
      exit 2
    fi
  done < <(find -P "$root" -maxdepth 3 -type f -name .cargo-lock -print0)
}

# Realne sciezki binarek uruchomionych w tej chwili.
snapshot_inuse() {
  local p
  for p in /proc/[0-9]*; do
    readlink "$p/exe" 2>/dev/null || true
  done | sed 's/ (deleted)$//' | sort -u
}
in_use() {
  grep -Fxq -- "$1" <<<"$inuse"
}

now=$(date +%s)
threshold=$(( min_age * 60 ))
is_young() {
  [ $(( now - $1 )) -lt "$threshold" ]
}

check_locks
inuse=$(snapshot_inuse)

# Grupowanie: klucz = katalog deps + nazwa crate; wartosc = "mtime<TAB>sciezka" na linie.
declare -A groups=()
while IFS= read -r -d '' dir; do
  while IFS= read -r -d '' f; do
    base=${f##*/}
    if [[ $base =~ ^([^.][^/]*)-[0-9a-f]{16}$ ]]; then
      name=${BASH_REMATCH[1]}
      mt=$(stat -c %Y -- "$f")
      groups["$dir|$name"]+="$mt"$'\t'"$f"$'\n'
    fi
  done < <(find -P "$dir" -mindepth 1 -maxdepth 1 -type f -perm -u+x -print0)
done < <(find -P "$root" -mindepth 2 -maxdepth 4 -type d -name deps -print0)

del_list=()
skip_list=()
n_keep=0
for key in "${!groups[@]}"; do
  mapfile -t rows < <(printf '%s' "${groups[$key]}" | sort -t$'\t' -k1,1nr)
  rank=0
  for row in "${rows[@]}"; do
    rank=$(( rank + 1 ))
    mt=${row%%$'\t'*}
    f=${row#*$'\t'}
    if [ "$rank" -le "$keep" ]; then
      n_keep=$(( n_keep + 1 ))
      continue
    fi
    if is_young "$mt"; then
      skip_list+=("[mlody] $f")
      continue
    fi
    if in_use "$f"; then
      skip_list+=("[w uzyciu] $f")
      continue
    fi
    del_list+=("$f")
  done
done

echo "katalog target: $root"
echo "prog wieku: $min_age min | zostaw najnowszych na nazwe crate: $keep"
if [ "$do_delete" -eq 1 ]; then
  echo "tryb: USUWANIE"
else
  echo "tryb: PODGLAD (nic nie zostanie usuniete; dodaj --delete)"
fi
echo "zostawione (najnowsze lub wymagane): $n_keep"
for s in ${skip_list[@]+"${skip_list[@]}"}; do
  echo "  pominiete $s"
done

cand_n=0
cand_b=0
for f in ${del_list[@]+"${del_list[@]}"}; do
  sz=$(stat -c %s -- "$f")
  csz=0
  note=""
  if [ -f "$f.d" ] && [ ! -L "$f.d" ]; then
    csz=$(stat -c %s -- "$f.d")
    note=" + .d ($csz B)"
  fi
  printf '  kandydat: %s (%s B)%s\n' "$f" "$sz" "$note"
  cand_n=$(( cand_n + 1 + (csz > 0 ? 1 : 0) ))
  cand_b=$(( cand_b + sz + csz ))
done
echo "kandydaci: $cand_n plikow, $cand_b B (binarki + .d)"

if [ "$do_delete" -eq 1 ] && [ "${#del_list[@]}" -gt 0 ]; then
  # Ponowna kontrola tuz przed usunieciem: build mogl wystartowac, proces mogl ruszyc binarke.
  check_locks
  inuse=$(snapshot_inuse)
  removed=0
  freed=0
  for f in "${del_list[@]}"; do
    if in_use "$f"; then
      echo "  pominiete ponownie [w uzyciu] $f"
      continue
    fi
    if [ ! -f "$f" ] || [ -L "$f" ]; then
      continue
    fi
    sz=$(stat -c %s -- "$f")
    rm -f -- "$f"
    removed=$(( removed + 1 ))
    freed=$(( freed + sz ))
    comp="$f.d"
    if [ -f "$comp" ] && [ ! -L "$comp" ]; then
      csz=$(stat -c %s -- "$comp")
      rm -f -- "$comp"
      removed=$(( removed + 1 ))
      freed=$(( freed + csz ))
    fi
  done
  echo "usunieto: $removed plikow, odzyskano $freed B"
fi

exit 0
