#!/usr/bin/env bash
# clean-test-binaries.test.sh - testy skryptu tools/clean-test-binaries.sh.
#
# Testy uruchamiaja prawdziwy skrypt na sztucznych katalogach target (mktemp -d),
# z prawdziwymi procesami trzymajacymi binarki (/proc/*/exe), prawdziwymi blokadami
# flock na plikach blokad cargo oraz (gdy jest cargo) prawdziwym cargo build.
# Nie kopiuja logiki skryptu. Testy wymagajace roota i uzytkownika nobody sa
# pomijane (SKIP z podanym powodem), a nie zaliczane jako zielone.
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
  'probe blokady wspoldzielony (jak cargo, -s)|s/flock -x -n "\$lock"/flock -s -n "$lock"/'
  'pomija .cargo-build-lock|s/-o -name .cargo-build-lock //'
  'porownuje sciezke zamiast inode|s/id=\$(stat -c .%d:%i. -- "\$1") || return 0/id="$1"/'
  'nieczytelne exe traktowane jak brak procesu|s/unreadable=\$(( unreadable + 1 ))/true/'
  'dopasowanie cmdline tylko po fizycznej sciezce|s/\*"\$root"\*|\*"\$logical"\*)/*"$root"*)/'
  'podglad liczy .d po rozmiarze (pusty .d nie liczony)|s/cand_n=\$(( cand_n + 1 + hasd ))/cand_n=\$(( cand_n + 1 + (csz > 0 ? 1 : 0) ))/'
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
SKIP=0
ok() { PASS=$(( PASS + 1 )); echo "  ok    $1"; }
bad() { FAIL=$(( FAIL + 1 )); echo "  FAIL  $1"; }
skip() { SKIP=$(( SKIP + 1 )); echo "  SKIP  $1"; }
check() {
  local desc=$1
  shift
  if "$@"; then ok "$desc"; else bad "$desc"; fi
}
ex() { [ -e "$1" ] || [ -L "$1" ]; }
gone() { [ ! -e "$1" ] && [ ! -L "$1" ]; }

WORK=$(mktemp -d)
# Uzytkownik nobody (T12) musi moc wejsc do katalogu testu.
chmod 755 -- "$WORK"
# FIFO do blokowania procesow trzymajacych binarki (patrz start_hold).
HOLDFIFO="$WORK/holdfifo"
mkfifo -- "$HOLDFIFO"
HELD_PID=""
LOCK_PID=""
CARGO_PID=""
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
# Procesy builda cargo (build-script-build albo build_script_build, rustc dla build.rs) maja w cmdline katalog
# target albo katalog zrodel testowego crate. Po SIGKILL samego cargo (nie moze juz
# zaspawnowac kolejnych procesow) osierocone potomki (PID 1) zabijamy wzorcem sciezki
# z CARGO_PATS. Zwraca 1, gdy po 5 s zostal zywy proces pasujacy do wzorca.
# Potomkowie (rekurencyjnie) PID-a: build-script-build (lub build_script_build) leży pod cargo niezaleznie od
# tego, czy build-dir jest w target (domyslnie), czy osobno (CARGO_BUILD_BUILD_DIR /
# build.build-dir w konfiguracji runnera). Wzorzec sciezki nie zalezy od layoutu.
descendants() {
  local c
  for c in $(pgrep -P "$1" 2>/dev/null); do
    echo "$c"
    descendants "$c"
  done
}
# 0, gdy pod cargo (CARGO_PID) zyje proces build-script-build. Nazwa zalezy od toolchainu:
# cargo bywa z myslnikami (build-script-build), bywa z podkreslnikami (build_script_build).
# Oba warianty sa dopasowywane. 2>/dev/null przed "<" (bez tego bash wypisuje
# "No such file" przy procesie, ktory zdazyl zniknac).
build_script_alive() {
  local p
  for p in $(descendants "$CARGO_PID"); do
    if 2>/dev/null tr '\0' ' ' <"/proc/$p/cmdline" | grep -Eq 'build[-_]script[-_]build'; then
      return 0
    fi
  done
  return 1
}
# Diagnostyka: pid, ppid i cmdline samego CARGO_PID oraz jego potomkow (bez procesow hosta).
diag_cargo_tree() {
  local p ppid cmd
  for p in "$CARGO_PID" $(descendants "$CARGO_PID"); do
    ppid=$(sed 's/.*) //' "/proc/$p/stat" 2>/dev/null | awk '{print $2}')
    cmd=$(2>/dev/null tr '\0' ' ' <"/proc/$p/cmdline")
    echo "pid=$p ppid=${ppid:-?} ${cmd:-<brak cmdline>}"
  done
}
CARGO_PATS=()
stop_cargo() {
  local pat left kids
  if [ -n "$CARGO_PID" ]; then
    kids=$(descendants "$CARGO_PID")
    kill -KILL "$CARGO_PID" 2>/dev/null
    wait "$CARGO_PID" 2>/dev/null
    # shellcheck disable=SC2086  # PID-y rozdzielone spacja, celowo bez cudzyslowu
    [ -n "$kids" ] && kill -KILL $kids 2>/dev/null
  fi
  CARGO_PID=""
  for _ in $(seq 50); do
    left=0
    for pat in ${CARGO_PATS[@]+"${CARGO_PATS[@]}"}; do
      if pgrep -f -- "$pat" >/dev/null 2>&1; then
        left=1
        pkill -KILL -f -- "$pat" 2>/dev/null
      fi
    done
    if [ "$left" -eq 0 ]; then
      CARGO_PATS=()
      return 0
    fi
    sleep 0.1
  done
  return 1
}
cleanup() {
  stop_held
  stop_lock
  stop_cargo
  rm -rf -- "$WORK"
}
trap cleanup EXIT

NOW=$(date +%s)
setage() { touch -d "@$(( NOW - $2 * 60 ))" -- "$1"; }
mkbin() { printf 'bin\n' >"$1"; chmod 755 "$1"; setage "$1" "$2"; }
mkaux() { printf 'dep\n' >"$1"; setage "$1" "$2"; }

# Proces trzymajacy binarke. Nie kopiujemy /bin/sleep: na Ubuntu 26.04 coreutils to uutils
# (multicall, applet wybierany z argv[0]), wiec kopia o nazwie held-... konczy sie od razu
# ("unknown applet") i test nie ma czego trzymac. Kopia bash dziala pod dowolna nazwa.
# Test nie zalezy od sleep: blokuje sie w read na FIFO (limit 600 s), a jego exe to kopia bash.
HOLD_SRC=$(readlink -f -- "$(command -v bash)")
mkhold() { cp -L -- "$HOLD_SRC" "$1"; chmod 755 -- "$1"; }
# Uruchamia binarke $1 w tle; ustawia HELD_PID.
start_hold() {
  "$1" -c 'read -r -t 600 _ <&9' 9<>"$HOLDFIFO" </dev/null >/dev/null 2>&1 &
  HELD_PID=$!
}

# Uruchomienie jako nobody (T12): wymaga roota i setpriv; inaczej T12 jest pominiety.
NOBODY=(setpriv --reuid=65534 --regid=65534 --clear-groups)
can_nobody() {
  [ "$(id -u)" -eq 0 ] && command -v setpriv >/dev/null 2>&1 && "${NOBODY[@]}" true 2>/dev/null
}

FX=0
ROOT=""
OUT=""
new_fixture() {
  FX=$(( FX + 1 ))
  stop_held
  stop_lock
  stop_cargo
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
  mkhold "$d/held-cccccccccccccccc"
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
  start_hold "$d/held-cccccccccccccccc"
  sleep 0.2
}

# Zajmuje blokade na pliku $1 w tle. Tryb: domyslnie wylaczny; "-s" = wspoldzielony
# (tak cargo trzyma .cargo-lock). Probe testowy jest zawsze wylaczny, wiec wykrywa oba tryby.
# Zwraca 0, gdy blokada jest zajeta.
start_lock() {
  local mode=-x
  [ "${2:-}" = "-s" ] && mode=-s
  ( flock "$mode" 9; sleep 300 ) 9>"$1" </dev/null >/dev/null 2>&1 &
  LOCK_PID=$!
  local _
  for _ in $(seq 50); do
    if ! flock -x -n "$1" -c true 2>/dev/null; then return 0; fi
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
check "--help: opisuje kod 3 i nieczytelne exe" bash -c "grep -q '^3 nieczytelne' '$OUTF' && grep -q 'nieczytelne /proc' '$OUTF'"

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

# T10a zajety .cargo-lock (wylaczny): kod 2, nic nie usuniete
new_fixture
build_fixture
if start_lock "$ROOT/debug/.cargo-lock"; then
  run bash "$SCRIPT" --delete "$ROOT"
  check "zajety .cargo-lock (wylaczny): kod 2" [ "$RC" -eq 2 ]
  check "zajety .cargo-lock (wylaczny): komunikat KOMPILACJA W TOKU" grep -q 'KOMPILACJA W TOKU' "$OUTF"
  check "zajety .cargo-lock (wylaczny): stara foo-0123 nietknieta" ex "$ROOT/debug/deps/foo-0123456789abcdef"
  stop_lock
else
  bad "zajety .cargo-lock (wylaczny): nie udalo sie zajac blokady w tescie"
fi

# T10b .cargo-lock trzymany wspoldzielony, jak robi cargo podczas builda: kod 2, nic nie usuniete
new_fixture
build_fixture
if start_lock "$ROOT/debug/.cargo-lock" -s; then
  run bash "$SCRIPT" --delete "$ROOT"
  check "zajety .cargo-lock (wspoldzielony, jak cargo): kod 2" [ "$RC" -eq 2 ]
  check "zajety .cargo-lock (wspoldzielony): stara foo-0123 nietknieta" ex "$ROOT/debug/deps/foo-0123456789abcdef"
  stop_lock
else
  bad "zajety .cargo-lock (wspoldzielony): nie udalo sie zajac blokady w tescie"
fi

# T10c .cargo-build-lock trzymany wylacznie w profilu: kod 2, nic nie usuniete
new_fixture
build_fixture
: >"$ROOT/debug/.cargo-build-lock"
if start_lock "$ROOT/debug/.cargo-build-lock"; then
  run bash "$SCRIPT" --delete "$ROOT"
  check "zajety .cargo-build-lock: kod 2" [ "$RC" -eq 2 ]
  check "zajety .cargo-build-lock: stara foo-0123 nietknieta" ex "$ROOT/debug/deps/foo-0123456789abcdef"
  stop_lock
else
  bad "zajety .cargo-build-lock: nie udalo sie zajac blokady w tescie"
fi

# T10d prawdziwy cargo build: build.rs usypia proces, a cargo trzyma blokady w katalogu target.
# --delete musi zakonczyc sie kodem 2 i nie ruszyc starej binarki.
if command -v cargo >/dev/null 2>&1; then
  new_fixture
  build_fixture
  LIVE="$WORK/live$FX"
  mkdir -p -- "$LIVE/src"
  printf '[package]\nname = "livecrate"\nversion = "0.1.0"\nedition = "2021"\nbuild = "build.rs"\n' >"$LIVE/Cargo.toml"
  printf 'fn main() { std::thread::sleep(std::time::Duration::from_secs(300)); }\n' >"$LIVE/build.rs"
  printf 'fn main() {}\n' >"$LIVE/src/main.rs"
  # exec env: $! jest PID cargo (nie podpowloki), wiec SIGKILL trafia we wlasciwy proces.
  ( cd -- "$LIVE" || exit 1; exec env CARGO_TARGET_DIR="$ROOT" CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 cargo build --offline -q ) >/dev/null 2>&1 </dev/null &
  CARGO_PID=$!
  CARGO_PATS=("$ROOT/debug/build/" "$LIVE/")
  busy=0
  for _ in $(seq 300); do
    if ! flock -x -n "$ROOT/debug/.cargo-lock" -c true 2>/dev/null; then busy=1; break; fi
    sleep 0.1
  done
  if [ "$busy" -eq 1 ]; then
    # Czekamy, az build.rs usypiajacy proces wystartuje (build-script-build jako potomek cargo),
    # zeby sprawdzic, ze sprzatanie po tescie obejmuje takze ten proces, a nie tylko cargo.
    # Szukamy go wsrod potomkow cargo (nie po sciezce w $ROOT): przy osobnym build-dir
    # (CARGO_BUILD_BUILD_DIR, build.build-dir) build/ nie leży w $ROOT/debug.
    bs=0
    for _ in $(seq 300); do
      if build_script_alive; then bs=1; break; fi
      sleep 0.1
    done
    if [ "$bs" -eq 0 ]; then
      echo "  diag  drzewo procesow cargo (pid $CARGO_PID):"
      diag_cargo_tree | sed 's/^/  diag    /'
      echo "  diag  katalogi build: ${CARGO_BUILD_BUILD_DIR:-<domyslnie w target>}; \$ROOT/debug/build: $(find "$ROOT/debug/build" -mindepth 1 -maxdepth 1 2>/dev/null | wc -l) wpisow"
    fi
    check "prawdziwy cargo build: proces build-script (build-script-build albo build_script_build) wystartowal" [ "$bs" -eq 1 ]
    run bash "$SCRIPT" --delete "$ROOT"
    check "prawdziwy cargo build w toku: --delete kod 2" [ "$RC" -eq 2 ]
    check "prawdziwy cargo build w toku: komunikat KOMPILACJA W TOKU" grep -q 'KOMPILACJA W TOKU' "$OUTF"
    check "prawdziwy cargo build w toku: stara foo-0123 nietknieta" ex "$ROOT/debug/deps/foo-0123456789abcdef"
  else
    bad "prawdziwy cargo build nie zablokowal .cargo-lock w 30 s"
  fi
  check "prawdziwy cargo build: po zakonczeniu nie zostal zaden proces grupy cargo (build-script, rustc)" stop_cargo
else
  skip "T10d prawdziwy cargo build: brak cargo w PATH"
fi

# T11 dowiazanie twarde do binarki w uzyciu (ten sam inode, inna nazwa): zostaje
new_fixture
build_fixture
d=$ROOT/debug/deps
ln -- "$d/held-cccccccccccccccc" "$d/hl-1212121212121212"
setage "$d/hl-1212121212121212" 5000
mkbin "$d/hl-3434343434343434" 10
run bash "$SCRIPT" --delete "$ROOT"
check "--delete: kod 0 (dowiazanie twarde)" [ "$RC" -eq 0 ]
check "dowiazanie twarde do binarki w uzyciu (ten sam inode) zostaje" ex "$d/hl-1212121212121212"
check "raport: pominiety [w uzyciu] dowiazanie twarde" grep -q '\[w uzyciu\].*hl-1212121212121212' "$OUTF"

# T12 nieczytelne exe innego uzytkownika (root-owned held-cccc, czytany jako nobody):
# podglad ostrzega i nic nie zmienia; --delete konczy sie kodem 3 i nic nie usuwa.
if can_nobody; then
  new_fixture
  build_fixture
  # Lock w fixture musi byc zapisywalny dla nobody, zeby flock -x sie otworzyl.
  chmod 666 -- "$ROOT/debug/.cargo-lock"
  cp -- "$SCRIPT" "$WORK/clean-copy.sh"
  chmod 755 -- "$WORK/clean-copy.sh"
  before=$(tree)
  run "${NOBODY[@]}" bash "$WORK/clean-copy.sh" "$ROOT"
  check "nieczytelne exe: podglad kod 0" [ "$RC" -eq 0 ]
  check "nieczytelne exe: podglad ostrzega (UWAGA)" grep -q 'UWAGA' "$OUTF"
  check "nieczytelne exe: podglad nic nie zmienia" [ "$before" = "$(tree)" ]
  run "${NOBODY[@]}" bash "$WORK/clean-copy.sh" --delete "$ROOT"
  check "nieczytelne exe: --delete kod 3" [ "$RC" -eq 3 ]
  check "nieczytelne exe: --delete zglasza NIE USUNIETO" grep -q 'NIE USUNIETO' "$OUTF"
  check "nieczytelne exe: --delete nic nie usuwa (stara foo-0123 zostaje)" ex "$ROOT/debug/deps/foo-0123456789abcdef"
  check "nieczytelne exe: drzewo bez zmian" [ "$before" = "$(tree)" ]
else
  skip "T12 nieczytelne exe: wymaga roota, setpriv i uzytkownika nobody (65534)"
fi

# T12b nieczytelny proces root, ktorego cmdline NIE wskazuje na target (np. PID 1 w kontenerze):
# nie blokuje --delete, a zwykly kandydat zostaje usuniety.
if can_nobody; then
  new_fixture
  build_fixture
  stop_held
  chmod 666 -- "$ROOT/debug/.cargo-lock"
  mkhold "$OUT/outsider"
  start_hold "$OUT/outsider"
  sleep 0.2
  chown -R 65534:65534 -- "$ROOT"
  cp -- "$SCRIPT" "$WORK/clean-copy.sh"
  chmod 755 -- "$WORK/clean-copy.sh"
  run "${NOBODY[@]}" bash "$WORK/clean-copy.sh" --delete "$ROOT"
  check "nieczytelny proces spoza targetu: --delete kod 0" [ "$RC" -eq 0 ]
  check "nieczytelny proces spoza targetu: nie blokuje (brak NIE USUNIETO)" bash -c "! grep -q 'NIE USUNIETO' '$OUTF'"
  check "nieczytelny proces spoza targetu: stara foo-0123 usunieta" gone "$ROOT/debug/deps/foo-0123456789abcdef"
  stop_held
else
  skip "T12b nieczytelny proces spoza targetu: wymaga roota, setpriv i uzytkownika nobody (65534)"
fi

# T12c nieczytelne exe procesu root, ktorego cmdline podaje target przez dowiazanie symboliczne
# (sciezka logiczna, nie fizyczna). --delete wywolany jako nobody przez to samo dowiazanie
# musi zakonczyc sie kodem 3 i nic nie usunac. Pliki sa wlasnoscia nobody, wiec gdyby
# skrypt nie wykryl procesu, usuniecie by sie udalo (kontrola skutku, nie falszywy zielony).
if can_nobody; then
  new_fixture
  build_fixture
  stop_held
  LNK="$WORK/fx$FX/alias"
  ln -s -- "$ROOT" "$LNK"
  chmod 666 -- "$ROOT/debug/.cargo-lock"
  start_hold "$LNK/debug/deps/held-cccccccccccccccc"
  sleep 0.2
  chown -R 65534:65534 -- "$ROOT"
  cp -- "$SCRIPT" "$WORK/clean-copy.sh"
  chmod 755 -- "$WORK/clean-copy.sh"
  before=$(tree)
  run "${NOBODY[@]}" bash "$WORK/clean-copy.sh" --delete "$LNK"
  check "dowiazanie: --delete kod 3" [ "$RC" -eq 3 ]
  check "dowiazanie: --delete zglasza NIE USUNIETO" grep -q 'NIE USUNIETO' "$OUTF"
  check "dowiazanie: held-cccc (nieczytelna, po dowiazaniu) zostaje" ex "$ROOT/debug/deps/held-cccccccccccccccc"
  check "dowiazanie: proces held nadal zyje" kill -0 "$HELD_PID"
  check "dowiazanie: stara foo-0123 zostaje" ex "$ROOT/debug/deps/foo-0123456789abcdef"
  check "dowiazanie: drzewo bez zmian" [ "$before" = "$(tree)" ]
  stop_held
else
  skip "T12c nieczytelne exe przez dowiazanie symboliczne: wymaga roota, setpriv i uzytkownika nobody (65534)"
fi

# T13 pusty plik .d (0 B) przy starej binarce: podglad liczy binarke i .d tak samo jak --delete
# (kandydaci: 2 plikow), a --delete usuwa oba. Liczenie .d po rozmiarze dawalo 1 w podgladzie i 2 przy usuwaniu.
new_fixture
ZR=$ROOT
d=$ZR/debug/deps
mkdir -p -- "$d"
printf 'Signature: 8a477f597d28d172789f06886806bc55\n' >"$ZR/CACHEDIR.TAG"
printf '{}\n' >"$ZR/.rustc_info.json"
mkbin "$d/zz-0123456789abcdef" 5000
: >"$d/zz-0123456789abcdef.d"
setage "$d/zz-0123456789abcdef.d" 5000
mkbin "$d/zz-2222222222222222" 10
run bash "$SCRIPT" "$ZR"
check "pusty .d: podglad kod 0" [ "$RC" -eq 0 ]
check "pusty .d: podglad liczy binarke i pusty .d (kandydaci: 2 plikow, 4 B)" grep -q 'kandydaci: 2 plikow, 4 B' "$OUTF"
run bash "$SCRIPT" --delete "$ZR"
check "pusty .d: --delete kod 0" [ "$RC" -eq 0 ]
check "pusty .d: --delete raportuje te same 2 pliki (usunieto: 2 plikow, odzyskano 4 B)" grep -q 'usunieto: 2 plikow, odzyskano 4 B' "$OUTF"
check "pusty .d: stara binarka i pusty .d usuniete" bash -c "[ ! -e '$d/zz-0123456789abcdef' ] && [ ! -e '$d/zz-0123456789abcdef.d' ]"
check "pusty .d: najnowsza binarka zostaje" ex "$d/zz-2222222222222222"

echo "== wynik: $PASS ok, $FAIL FAIL, $SKIP SKIP"
[ "$FAIL" -eq 0 ]
