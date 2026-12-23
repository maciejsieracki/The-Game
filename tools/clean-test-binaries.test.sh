#!/usr/bin/env bash
# clean-test-binaries.test.sh - testy skryptu tools/clean-test-binaries.sh.
#
# Testy uruchamiaja prawdziwy skrypt na sztucznych katalogach target (mktemp -d),
# z prawdziwym procesem trzymajacym binarke (/proc/*/exe) i prawdziwa blokada
# flock na .cargo-lock. Nie kopiuja logiki skryptu.
#
#   tools/clean-test-binaries.test.sh               testy
#   tools/clean-test-binaries.test.sh --mutations   kazda mutacja skryptu musi czerwienic testy
#   CLEAN_SCRIPT=/abs/sciezka.sh tools/clean-test-binaries.test.sh   testowany skrypt
set -u

here=$(cd -P -- "$(dirname -- "$0")" && pwd -P)
SCRIPT=${CLEAN_SCRIPT:-$here/clean-test-binaries.sh}
SCRIPT=$(cd -P -- "$(dirname -- "$SCRIPT")" && pwd -P)/$(basename -- "$SCRIPT")

# Mutacje: "opis|wyrazenie sed". Kazda kopia skryptu jest mutowana w katalogu tymczasowym,
# oryginal nie jest dotykany. Mutacja przezyla, gdy testy przechodza.
# shellcheck disable=SC2016  # pojedyncze cudzyslowy: wyrazenia sed maja zostac doslowne
MUTS=(
  'pomija filtr binarek w uzyciu|s/^in_use() {/in_use() { return 1;/'
  'sortowanie odwrotne (usuwa najnowsze)|s/-k1,1nr/-k1,1n/'
  'brak walidacji katalogu target|s/^is_cargo_target() {/is_cargo_target() { return 0;/'
  'usuwa bez --delete|s/if \[ "\$do_delete" -eq 1 \] && /if /'
  'podaza za dowiazaniami (find -L)|s/find -P /find -L /g'
  'ignoruje prog wieku|s/^is_young() {/is_young() { return 1;/'
  'ignoruje blokade .cargo-lock|s/^check_locks() {/check_locks() { return 0;/'
  'nie usuwa pliku .d|s/rm -f -- "\$comp"/true/'
  'keep o jeden za malo (usuwa najnowsza)|s/-le "\$keep"/-lt "$keep"/'
)

if [ "${1:-}" = "--mutations" ]; then
  mut_dir=$(mktemp -d)
  trap 'rm -rf -- "$mut_dir"' EXIT
  survived=0
  total=0
  for entry in "${MUTS[@]}"; do
    name=${entry%%|*}
    expr=${entry#*|}
    total=$(( total + 1 ))
    m="$mut_dir/clean-test-binaries.sh"
    cp -- "$SCRIPT" "$m"
    sed -i -e "$expr" -- "$m"
    if cmp -s -- "$SCRIPT" "$m"; then
      echo "MUTACJA NIE ZASTOSOWANA (wzorzec nie pasuje): $name"
      survived=$(( survived + 1 ))
      continue
    fi
    if CLEAN_SCRIPT="$m" bash "$0" >"$mut_dir/out.txt" 2>&1 </dev/null; then
      echo "PRZEZYLA (testy zielone): $name"
      survived=$(( survived + 1 ))
    else
      echo "zabita: $name"
    fi
  done
  echo "mutacje: zabitych $(( total - survived )) z $total"
  [ "$survived" -eq 0 ]
  exit $?
fi

PASS=0
FAIL=0
ok() { PASS=$(( PASS + 1 )); echo "  ok    $1"; }
bad() { FAIL=$(( FAIL + 1 )); echo "  FAIL  $1"; }
check() {
  local desc=$1
  shift
  if "$@"; then ok "$desc"; else bad "$desc"; fi
}
ex() { [ -e "$1" ] || [ -L "$1" ]; }
gone() { [ ! -e "$1" ] && [ ! -L "$1" ]; }

WORK=$(mktemp -d)
HELD_PID=""
LOCK_PID=""
stop_held() {
  if [ -n "$HELD_PID" ]; then kill "$HELD_PID" 2>/dev/null; wait "$HELD_PID" 2>/dev/null; fi
  HELD_PID=""
}
stop_lock() {
  if [ -n "$LOCK_PID" ]; then
    pkill -P "$LOCK_PID" 2>/dev/null
    kill "$LOCK_PID" 2>/dev/null
    wait "$LOCK_PID" 2>/dev/null
  fi
  LOCK_PID=""
}
cleanup() {
  stop_held
  stop_lock
  rm -rf -- "$WORK"
}
trap cleanup EXIT

NOW=$(date +%s)
setage() { touch -d "@$(( NOW - $2 * 60 ))" -- "$1"; }
mkbin() { printf 'bin\n' >"$1"; chmod 755 "$1"; setage "$1" "$2"; }
mkaux() { printf 'dep\n' >"$1"; setage "$1" "$2"; }

FX=0
ROOT=""
OUT=""
new_fixture() {
  FX=$(( FX + 1 ))
  stop_held
  stop_lock
  ROOT="$WORK/fx$FX/ma rt arget"
  OUT="$WORK/fx$FX/poza targetem"
  mkdir -p -- "$ROOT" "$OUT"
}

# Sztuczny target Cargo: wiek w minutach (5000 = stary, 10 = swiezy).
build_fixture() {
  local r=$ROOT d=$ROOT/debug/deps
  mkdir -p -- "$d" "$ROOT/debug/build/x-5555555555555555" "$ROOT/x86_64-unknown-linux-gnu/debug/deps"
  printf 'Signature: 8a477f597d28d172789f06886806bc55\n' >"$r/CACHEDIR.TAG"
  printf '{}\n' >"$r/.rustc_info.json"
  : >"$r/debug/.cargo-lock"

  # foo: dwie stare (do usuniecia wraz z .d), najnowsza zostaje.
  mkbin "$d/foo-0123456789abcdef" 5000; mkaux "$d/foo-0123456789abcdef.d" 5000
  mkbin "$d/foo-1111111111111111" 3000; mkaux "$d/foo-1111111111111111.d" 3000
  mkbin "$d/foo-2222222222222222" 2000; mkaux "$d/foo-2222222222222222.d" 2000
  # bar: starsza z nich jest mloda (100 min), wiec zostaje mimo rangi.
  mkbin "$d/bar-aaaaaaaaaaaaaaaa" 100; mkaux "$d/bar-aaaaaaaaaaaaaaaa.d" 100
  mkbin "$d/bar-bbbbbbbbbbbbbbbb" 10
  # held: stara, ale uruchomiona w tej chwili -> zostaje.
  cp -L /bin/sleep "$d/held-cccccccccccccccc"
  chmod 755 "$d/held-cccccccccccccccc"
  setage "$d/held-cccccccccccccccc" 5000
  mkbin "$d/held-dddddddddddddddd" 10
  # rlib/rmeta i build-script nie sa binarkami testowymi z deps.
  printf 'lib\n' >"$d/libfoo-0123456789abcdef.rlib"; setage "$d/libfoo-0123456789abcdef.rlib" 5000
  printf 'meta\n' >"$d/libfoo-0123456789abcdef.rmeta"; setage "$d/libfoo-0123456789abcdef.rmeta" 5000
  mkbin "$ROOT/debug/build/x-5555555555555555/build-script-build" 5000
  # nazwa ze spacja: stara do usuniecia, najnowsza zostaje.
  mkbin "$d/my crate-3333333333333333" 5000
  mkbin "$d/my crate-4444444444444444" 10
  # target z triple (glebokosc 3): stara do usuniecia, najnowsza zostaje.
  mkbin "$ROOT/x86_64-unknown-linux-gnu/debug/deps/tri-6666666666666666" 5000
  mkbin "$ROOT/x86_64-unknown-linux-gnu/debug/deps/tri-7777777777777777" 10
  # dowiazania: plik poza targetem i katalog deps poza targetem (przez symlink).
  mkbin "$OUT/victim-8888888888888888" 5000
  mkbin "$OUT/victim-9999999999999999" 10
  ln -s "$OUT/victim-8888888888888888" "$d/link-8888888888888888"
  mkdir -p -- "$OUT/rel/debug/deps"
  mkbin "$OUT/rel/debug/deps/relv-1010101010101010" 5000
  mkbin "$OUT/rel/debug/deps/relv-2020202020202020" 10
  ln -s "$OUT/rel" "$ROOT/rel"

  # Proces trzymajacy binarke held-cccc (stara, w uzyciu).
  "$d/held-cccccccccccccccc" 600 </dev/null >/dev/null 2>&1 &
  HELD_PID=$!
  sleep 0.2
}

# Zajmuje blokade .cargo-lock w tle (jak trwajacy build). Zwraca 0, gdy blokada jest zajeta.
start_lock() {
  ( flock -x 9; sleep 300 ) 9>"$1" </dev/null >/dev/null 2>&1 &
  LOCK_PID=$!
  local _
  for _ in $(seq 50); do
    if ! flock -s -n "$1" -c true 2>/dev/null; then return 0; fi
    sleep 0.1
  done
  return 1
}

RC=0
OUTF="$WORK/out.txt"
run() {
  RC=0
  "$@" >"$OUTF" 2>&1 </dev/null || RC=$?
}
tree() { find "$ROOT" -print 2>/dev/null | sort; }

echo "== testy clean-test-binaries.sh (skrypt: $SCRIPT)"

# T1 pomoc
run bash "$SCRIPT" --help
check "--help: kod 0" [ "$RC" -eq 0 ]
check "--help: opisuje --delete i przyklady" bash -c "grep -q -- '--delete' '$OUTF' && grep -q 'Przyklady' '$OUTF'"

# T2 brak argumentu: brak wartosci domyslnej
run bash "$SCRIPT"
check "brak katalogu target: kod 1" [ "$RC" -eq 1 ]
check "brak katalogu target: komunikat" grep -q 'brak KATALOG_TARGET' "$OUTF"

# T3 walidacja katalogu: bez markerow, polowa markerow, brak katalogu
new_fixture
mkdir -p -- "$WORK/plain/debug/deps"
mkbin "$WORK/plain/debug/deps/foo-0123456789abcdef" 5000
run bash "$SCRIPT" --delete "$WORK/plain"
check "katalog bez markerow Cargo: kod 1" [ "$RC" -eq 1 ]
check "katalog bez markerow Cargo: nic nie usunieto" ex "$WORK/plain/debug/deps/foo-0123456789abcdef"
mkdir -p -- "$WORK/half"
: >"$WORK/half/.rustc_info.json"
run bash "$SCRIPT" --delete "$WORK/half"
check "tylko .rustc_info.json (bez CACHEDIR.TAG): kod 1" [ "$RC" -eq 1 ]
run bash "$SCRIPT" --delete "$WORK/nie-ma-takiego"
check "nieistniejacy katalog: kod 1" [ "$RC" -eq 1 ]

# T4 bledne opcje
new_fixture
build_fixture
for args in "--keep 0" "--keep x" "--min-age-minutes -5" "--bogus" "--keep"; do
  # shellcheck disable=SC2086
  run bash "$SCRIPT" $args "$ROOT"
  check "bledna opcja '$args': kod 1" [ "$RC" -eq 1 ]
done
check "bledna opcja: nic nie usunieto" ex "$ROOT/debug/deps/foo-0123456789abcdef"

# T5 podglad: nic nie zmienia
new_fixture
build_fixture
before=$(tree)
run bash "$SCRIPT" "$ROOT"
check "podglad: kod 0" [ "$RC" -eq 0 ]
check "podglad: komunikat PODGLAD" grep -q 'PODGLAD' "$OUTF"
check "podglad: drzewo plikow bez zmian" [ "$before" = "$(tree)" ]

# T6 usuwanie: stare usuniete z .d, najnowsze/mlode/w uzyciu/rlib/build/poza targetem zostaja
new_fixture
build_fixture
run bash "$SCRIPT" --delete "$ROOT"
check "--delete: kod 0" [ "$RC" -eq 0 ]
d=$ROOT/debug/deps
check "usunieto stara foo-0123 i jej .d" bash -c "[ ! -e '$d/foo-0123456789abcdef' ] && [ ! -e '$d/foo-0123456789abcdef.d' ]"
check "usunieto stara foo-1111 i jej .d" bash -c "[ ! -e '$d/foo-1111111111111111' ] && [ ! -e '$d/foo-1111111111111111.d' ]"
check "najnowsza foo-2222 i jej .d zostaja" bash -c "[ -e '$d/foo-2222222222222222' ] && [ -e '$d/foo-2222222222222222.d' ]"
check "mloda bar-aaaa (poza progiem wieku) zostaje" ex "$d/bar-aaaaaaaaaaaaaaaa"
check "mloda bar-aaaa .d zostaje" ex "$d/bar-aaaaaaaaaaaaaaaa.d"
check "najnowsza bar-bbbb zostaje" ex "$d/bar-bbbbbbbbbbbbbbbb"
check "stara held-cccc w uzyciu zostaje" ex "$d/held-cccccccccccccccc"
check "proces held nadal zyje" kill -0 "$HELD_PID"
check "najnowsza held-dddd zostaje" ex "$d/held-dddddddddddddddd"
check "usunieto stara 'my crate' (nazwa ze spacja)" gone "$d/my crate-3333333333333333"
check "najnowsza 'my crate' zostaje" ex "$d/my crate-4444444444444444"
check "usunieto stara binarke z triple (glebokosc 3)" gone "$ROOT/x86_64-unknown-linux-gnu/debug/deps/tri-6666666666666666"
check "najnowsza binarka z triple zostaje" ex "$ROOT/x86_64-unknown-linux-gnu/debug/deps/tri-7777777777777777"
check "rlib zostaje" ex "$d/libfoo-0123456789abcdef.rlib"
check "rmeta zostaje" ex "$d/libfoo-0123456789abcdef.rmeta"
check "build-script poza deps zostaje" ex "$ROOT/debug/build/x-5555555555555555/build-script-build"
check "dowiazanie w deps nie jest ruszane (plik zostaje)" [ -L "$d/link-8888888888888888" ]
check "plik poza targetem (cel dowiazania) zostaje" ex "$OUT/victim-8888888888888888"
check "katalog deps pod dowiazaniem poza targetem nietkniety" ex "$OUT/rel/debug/deps/relv-1010101010101010"
check "raport: 'usunieto: 6 plikow'" grep -q 'usunieto: 6 plikow' "$OUTF"
check "raport: pominiety [w uzyciu] held-cccc" grep -q '\[w uzyciu\].*held-cccccccccccccccc' "$OUTF"

# T7 powtorne uruchomienie nie zmienia nic (stan ustalony)
t1=$(tree)
run bash "$SCRIPT" --delete "$ROOT"
check "drugi przebieg --delete: kod 0" [ "$RC" -eq 0 ]
check "drugi przebieg --delete: drzewo bez zmian" [ "$t1" = "$(tree)" ]

# T8 prog wieku 0: mloda bar-aaaa idzie, held nadal chroniona
new_fixture
build_fixture
run bash "$SCRIPT" --delete --min-age-minutes 0 "$ROOT"
check "--min-age-minutes 0: kod 0" [ "$RC" -eq 0 ]
check "--min-age-minutes 0: usunieto mloda bar-aaaa" gone "$ROOT/debug/deps/bar-aaaaaaaaaaaaaaaa"
check "--min-age-minutes 0: held nadal zostaje (w uzyciu)" ex "$ROOT/debug/deps/held-cccccccccccccccc"

# T9 --keep 2: zostaja dwie najnowsze foo
new_fixture
build_fixture
run bash "$SCRIPT" --keep 2 --delete "$ROOT"
check "--keep 2: kod 0" [ "$RC" -eq 0 ]
check "--keep 2: druga najnowsza foo-1111 zostaje" ex "$ROOT/debug/deps/foo-1111111111111111"
check "--keep 2: trzecia (najstarsza) foo-0123 usunieta" gone "$ROOT/debug/deps/foo-0123456789abcdef"

# T10 zajety .cargo-lock: kod 2, nic nie usuniete
new_fixture
build_fixture
if start_lock "$ROOT/debug/.cargo-lock"; then
  run bash "$SCRIPT" --delete "$ROOT"
  check "zajety .cargo-lock: kod 2" [ "$RC" -eq 2 ]
  check "zajety .cargo-lock: komunikat KOMPILACJA W TOKU" grep -q 'KOMPILACJA W TOKU' "$OUTF"
  check "zajety .cargo-lock: stara foo-0123 nietknieta" ex "$ROOT/debug/deps/foo-0123456789abcdef"
  stop_lock
else
  bad "zajety .cargo-lock: nie udalo sie zajac blokady w tescie"
fi

echo "== wynik: $PASS ok, $FAIL FAIL"
[ "$FAIL" -eq 0 ]
