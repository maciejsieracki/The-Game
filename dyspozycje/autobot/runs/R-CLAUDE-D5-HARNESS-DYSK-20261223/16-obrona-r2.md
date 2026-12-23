STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223
GOAL: Istnieje skrypt w tools/, ktory bezpiecznie usuwa przestarzale binarki testowe z podanego katalogu target i nigdy nie rusza binarek w uzyciu ani najnowszych.
ZMIANY/COMMIT:
- Baza obrony: fc98f4e0e74b90c8e99dd91afad85db189cc17d8 (claude-wip/d5-harness-dysk).
- Commit kodu obrony R2: 594c3466b184fede2c060cef350049f964e2345f (tools/clean-test-binaries.sh, tools/clean-test-binaries.test.sh). Tylko pliki z allowlisty.
- Commit tego raportu jest kolejnym, ostatnim commitem na galezi; jego pelny SHA jest w polu commit wyniku (nie wpisywany tutaj, zeby nie tworzyc zaleznosci kolistej).
- Nie dodano nieSledzonych artefaktow Evaluatora: 11-evaluator-r1.md i 15-evaluator-r2.md pozostaja nieśledzone.
- gra/, .github/, rust-port/, src-tauri/ nietkniete. Bez push, merge, PR, deployu, uruchomienia natywnej aplikacji Tauri.
- Zmiany w tools/clean-test-binaries.sh:
  - linie 175-182, in_use: grep -Fxq zastapiony testem bashowym: `case $'\n'"$inuse" in *$'\n'"$id"$'\n'*) return 0 ;; esac; return 1`. Linia stat (177) z fail-closed `|| return 0` bez zmian.
  - linie 267-274, liczenie kandydatow: flaga hasd=1 ustawiana po istnieniu pliku .d (-f, nie -L); cand_n=$(( cand_n + 1 + hasd )). Liczenie nie zalezy juz od rozmiaru.
  - naglowek (linie 24-26) i --help (linie 55-56): zaleznosci bash, coreutils, findutils oraz flock (util-linux); flock jest jawnym wyjatkiem od K1 i czeka na decyzje wlasciciela.
- Zmiany w tools/clean-test-binaries.test.sh:
  - T13 (linie 493-512): pusty .d przy starej binarce. Sprawdza podglad "kandydaci: 2 plikow, 4 B", --delete "usunieto: 2 plikow, odzyskano 4 B", usuniecie obu plikow i zostawienie najnowszej binarki.
  - mutacja 15: "podglad liczy .d po rozmiarze (pusty .d nie liczony)" (linia 37).
- Commit konwencja: trailery Co-Authored-By i Claude-Session wg reguly atrybucji tej sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>), a nie dosłowny "Claude <noreply@anthropic.com>" z zlecenia. Ta sama decyzja co w rundach 1 i 2.

ODPOWIEDZI NA ZARZUTY EVALUATORA R2 (numer = numer zarzutu):
1. PRZYJMUJĘ (czesc a: grep) — grep nie nalezy do coreutils/findutils. Naprawione: tools/clean-test-binaries.sh:184-187 (case $'\n'"$inuse" ...; return 1). `grep -c '\bgrep\b' tools/clean-test-binaries.sh` daje 0. Dowod dzialania: pelny zestaw testow 85 ok, 0 FAIL, 0 SKIP (T11 dowiazanie twarde do binarki w uzyciu i T-held-cccc w uzyciu zielone; zadne nie zostalo pominiete, bo test uruchomiony jako root). Mutacja "pomija filtr binarek w uzyciu" (in_use zawsze false) nadal zabita.
1. DO DECYZJI CZŁOWIEKA (czesc b: flock) — flock (util-linux) nie nalezy do coreutils/findutils, a K1 wymaga "bez zaleznosci poza coreutils/findutils". Wytwor sam tej rozbieznosci nie rozstrzyga: K3 wymaga wykrywania trwajacej kompilacji przez blokade .cargo-lock, a w bashu bez flock nie ma prostego sposobu na to. Udokumentowalem flock jako wyjatek w naglowku (linie 24-26) i w --help (linie 55-56), ale akceptacja wlasciciela nie zostala uzyskana. Mozliwa alternatywa bez flock (np. odczyt /proc/locks) NIE byla sprawdzona i zmienilaby mechanizm; wymagalaby nowej rundy. Decyzja: (i) zaakceptowac flock jako wyjatek od K1 albo (ii) zlecic zmiane mechanizmu blokad.
2. PRZYJMUJĘ — podglad liczyl .d tylko gdy csz > 0 (przed poprawka linia 263). Naprawione: tools/clean-test-binaries.sh:267-274 (hasd po istnieniu pliku, -f i nie -L; liczenie po hasd, nie po rozmiarze). Repro przed poprawka (pusty .d, starsza binarka): poprzednia wersja skryptu (HEAD) daje w tescie T13 FAIL "pusty .d: podglad liczy binarke i pusty .d (kandydaci: 2 plikow, 4 B)" (wynik: 84 ok, 1 FAIL). Po poprawce: T13 zielony, "kandydaci: 2 plikow, 4 B" i "usunieto: 2 plikow, odzyskano 4 B" zgodne (zob. TESTY). Mutacja 15 "podglad liczy .d po rozmiarze" zabita.

TESTY (wszystko uruchomione jako root, uid 0; T12, T12b, T12c i T10d wykonane, nie pominiete; CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0):
- tools/clean-test-binaries.test.sh (po poprawkach): 85 ok, 0 FAIL, 0 SKIP, rc 0 (dwa niezalezne przebiegi, takze po dodaniu mutacji; czas jednego przebiegu ok. 17 s real, 7.7 s user).
- tools/clean-test-binaries.test.sh --mutations: 15 z 15 zabitych, rc 0.
- Ten sam test na poprzedniej wersji skryptu (HEAD) przez CLEAN_SCRIPT: 84 ok, 1 FAIL (T13 preview), co potwierdza, ze T13 wykrywa wada zgloszona przez Evaluatora.
- bash -n (oba pliki): OK. shellcheck (oba pliki): 0 uwag. git diff --check: OK.
- K6 na prawdziwym crate (k6crate, bez zaleznosci, feature alt): dwa buildy `cargo test --no-run` (domyslne i --features alt) -> dwa hasze w deps; starsza binarka k6crate-bae35bdcd89104cf (1068176 B) + .d (240 B) postarzona touch -d "2 days ago". Podglad: "kandydaci: 2 plikow, 1068416 B". --delete: "usunieto: 2 plikow, odzyskano 1068416 B", rc 0. Ponowny podglad: "kandydaci: 0 plikow". `cargo test` (domyslne features) rc 0: cargo sam odbudowal usunieta binarke i ja uruchomil ("test result: ok. 1 passed"), bez "never executed". `cargo test --features alt` rc 0, ok.
- Sprzatanie po bramkach: katalog .target w worktree usuniety; katalog crate k6r3 w scratchpad usuniety. Katalog worktree tematu nie usuniety.
- §0c (informacyjnie, CLAUDE.md): nie dotyczy tego tematu (nie rejestruje pytan).

BLOKADY:
1. Decyzja wlasciciela: flock jako wyjatek od K1 (zob. odpowiedz 1, czesc b). Bez decyzji nie mozna uznac K1 za spelnione, a temat nie przechodzi do Evaluatora r3.
2. Dopasowanie cmdline (T12c, wyjatek przez dowiazanie) pozostaje ograniczone jak w rundzie 2: nie wykrywa innego dowiazania symbolicznego, sciezki wzglednej ani zmienionego argv (opisane w --help).
3. Okno wyscigu miedzy kontrola /proc/*/exe a usunieciem istnieje nadal (ponowna kontrola przed usunieciem ogranicza, nie zamyka).
4. T10d zalezy od cargo w PATH i wymaga startu build-script-build w 30 s; na mocno obciazonej maszynie moze dac FAIL bez bledu skryptu (zamierzone).

NASTEPNY KROK: Decyzja wlasciciela w odpowiedzi 1 (czesc b, flock). Po decyzji: Evaluator r3 w nowym worktree (ponowne testy, --mutations, K6), potem Final Control. Jesli wlasciciel nie zaakceptuje flock, potrzebna nowa runda z innym mechanizmem blokad. Integracja wylacznie przez orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO
