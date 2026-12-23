# 17-final-control-r2 — R-CLAUDE-D5-HARNESS-DYSK-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223
GOAL: Skrypt w tools/ bezpiecznie usuwa przestarzałe binarki testowe z podanego katalogu target i nigdy nie rusza binarek w użyciu ani najnowszych.
RUNDA: 2/5
DEFENSE NEEDED: nie

## ZMIANY/COMMIT

- Stan oceniany: 369e81444ac5ad1af87412fab39c6422cc267f35 (gałąź claude-wip/d5-harness-dysk), świeży worktree FC, odłączony HEAD.
- Baza: f212debbe08d1492058f1038894b4a5455af9e79. merge-base(HEAD, baza) = baza.
- Zakres (git diff --name-status baza...HEAD): 9 plików, wszystkie w allowliście:
  - tools/clean-test-binaries.sh (A, +308)
  - tools/clean-test-binaries.test.sh (A, +515)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-DYSK-20261223/ (7 plików raportów tematu; ich treści nie czytałem, zgodnie z zasadą katalogu raportów)
- Poza zakresem: brak zmian w gra/, .github/, rust-port/, src-tauri/.
- git status (FC worktree): czysty. git diff --check baza...HEAD: rc 0.
- Uwaga procesowa: ten raport zapisano w worktree operatora (wt-harness-dysk) jako plik nieśledzony, bez commitu. Nie zmieniono żadnego pliku śledzonego.

## TESTY

Bramki dispatchu: bash -n, shellcheck, test K5, test K6, git diff --check, zakres = allowlista. Wszystkie zielone.

- bash -n tools/clean-test-binaries.sh: rc 0
- bash -n tools/clean-test-binaries.test.sh: rc 0
- shellcheck 0.9.0 (skrypt i test): rc 0, bez ostrzeżeń
- bash tools/clean-test-binaries.test.sh: "== wynik: 85 ok, 0 FAIL, 0 SKIP", rc 0 (ok. 23 s real, 7.3 s user). Uruchomione jako root: testy T12, T12b, T12c nie zostały pominięte, a T10d wykonał prawdziwy cargo build.
- bash tools/clean-test-binaries.test.sh --mutations: "mutacje: zabitych 15 z 15", rc 0. Każda mutacja zabita, żadna nie wypadła z powodu niezastosowania wzorca.
- Kontrola tezy zarzutu 2 (T13 na poprzedniej wersji): poprzednia wersja skryptu (246389b0e, stan przed 594c3466b) z bieżącym testem: "== wynik: 84 ok, 1 FAIL, 0 SKIP", FAIL tylko na T13. Teza potwierdzona.
- Dowód K6 na prawdziwym crate: patrz tabela (wiersz K6). Odchylenie od dispatchu: CARGO_TARGET_DIR wskazuje na prywatny katalog w scratchpadzie FC, a nie na .target w worktree operatora, żeby nie dotykać cudzego worktree. Katalog usunięto po bramkach.

## Tabela kryteriów końca (K1–K7 oraz dopisek R2)

Kryteria z dispatchu, z uwzględnieniem dopisku rundy 2 (K1: flock dozwolony, brak flock = błąd bez usuwania).

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: bash, coreutils/findutils (+flock wg dopisku R2); działa z dowolnego katalogu | `grep -nE '(^\|[\|;&(]\|\$\()\s*grep\b' tools/clean-test-binaries.sh` → brak trafień. Zewnętrzne polecenia skryptu: flock, find, stat, tr, date, sort, printf. Reszta wbudowana (mapfile, case, cd, pwd). `cd / && bash .../clean-test-binaries.sh $K/target` → rc 0; `cd $S && bash .../clean-test-binaries.sh k6-crate/target` → rc 0 | spełnione |
| K1: katalog target jawny, bez wartości domyślnej | `bash clean-test-binaries.sh` (bez argumentu) → "BLAD: brak KATALOG_TARGET", rc 1 (test T2). `cd / && bash ... /` → "BLAD: to nie wyglada na target Cargo", rc 1 | spełnione |
| K1: ścieżka niebędąca targetem Cargo odrzucana z kodem ≠ 0 | test T3: katalog bez znaczników, sam .rustc_info.json, nieistniejący katalog → rc 1 i nic nie usunięto | spełnione |
| K1 (dopisek): brak flock = błąd bez usuwania | linia 135: `command -v flock ... \|\| die`, przed jakimkolwiek usunięciem (die = exit 1) | spełnione |
| K2: domyślnie podgląd (lista + rozmiar), usuwanie tylko z flagą | test T5: podgląd kod 0, "PODGLAD", drzewo bez zmian. Podgląd K6: "kandydat: ... (1068232 B) + .d (224 B)", "kandydaci: 2 plikow, 1068456 B" | spełnione |
| K2: N najnowszych (domyślnie 1) i usuwanie .d razem z binarką | test T9 (--keep 2): druga najnowsza zostaje, najstarsza usunięta. T6: stare binarki usunięte wraz z .d. K6: `--delete` → "usunieto: 2 plikow, odzyskano 1068456 B" | spełnione |
| K2: rlib/rmeta/so i fingerprinty nietknięte | T6: libfoo-*.rlib i libfoo-*.rmeta zostają. Fixture: 3 pliki libfoo-*.so (wykonywalne, 5 dni) → "zostawione: 0, kandydaci: 0", `--delete` rc 0; fingerprint (1 plik) zostaje. Skrypt skanuje tylko katalogi `deps` (linia 221, `-name deps`) | spełnione |
| K2: pusty .d liczony tak samo w podglądzie i w usuwaniu | test T13: podgląd "kandydaci: 2 plikow, 4 B", --delete "usunieto: 2 plikow, odzyskano 4 B" | spełnione |
| K3: pliki w użyciu (/proc/*/exe) pomijane | T6: held-cccc (stara, w użyciu) zostaje, proces żyje (`kill -0`). T8 (--min-age-minutes 0): held nadal zostaje. T11: dowiązanie twarde do binarki w użyciu zostaje | spełnione |
| K3: młode pliki (próg wieku, domyślnie 1440 min w pomocy) pomijane | T6: bar-aaaa (100 min) zostaje mimo rangi. K6 po przebudowie: "pominiete [mlody] ... k6crate-23de..." | spełnione |
| K3: trwająca kompilacja (.cargo-lock) → kod 2, nic nie usunięte | T10a (blokada wyłączna): kod 2, komunikat KOMPILACJA W TOKU, stara binarka nietknięta. T10b (wspólna, jak cargo): kod 2. T10c (.cargo-build-lock): kod 2 | spełnione |
| K3: prawdziwy cargo build | T10d: proces build-script-build wystartował, `--delete` → kod 2, KOMPILACJA W TOKU, stara binarka nietknięta; po teście brak procesów cargo | spełnione |
| K3: nieczytelne exe innych procesów | T12 (proces root czytany jako nobody): podgląd UWAGA, rc 0, nic nie zmienione; --delete rc 3, NIE USUNIETO, nic nie usunięto. T12b (proces spoza targetu): nie blokuje, stara binarka usunięta. T12c (dowiązanie symboliczne do targetu): rc 3 | spełnione |
| K4: nie podąża za dowiązaniami poza target; nazwy ze spacjami | T6: dowiązanie w deps zostaje (find -P); plik poza targetem i katalog deps pod dowiązaniem nietknięte; mutacja `find -L` zabita. "my crate-3333..." usunięta, najnowsza zostaje | spełnione |
| K5: test na sztucznym target w mktemp -d, z prawdziwymi procesami, pokrycie zgodne z kryterium | test linia 83: `WORK=$(mktemp -d)`. `bash tools/clean-test-binaries.test.sh` → "85 ok, 0 FAIL, 0 SKIP", rc 0. Pokrycie: podgląd nic nie usuwa (T5), usuwa tylko stare (T6), zostawia używane (T6, T11), młode (T6, T8), blokowane (T10a-d), zły katalog (T3), symlink (T6), spacje (T6) | spełnione |
| K5: co najmniej 3 mutacje czerwienią test | `bash tools/clean-test-binaries.test.sh --mutations` → "mutacje: zabitych 15 z 15", rc 0 | spełnione |
| K6: dwa buildy z różnym haszem, skrypt usuwa starą, cargo test działa bez „never executed", podane odzyskane bajty | Crate k6crate (lib, bez zależności, poza repo). Build 1: k6crate-bae35bdcd89104cf. Build 2 (--features x): k6crate-23de6a61d11a9c3c. Stara binarka i .d postarzone o 3 dni, domyślny próg. Podgląd: 2 pliki, 1068456 B. `--delete`: "usunieto: 2 plikow, odzyskano 1068456 B", rc 0. `cargo test --features x`: 1 passed, rc 0. `cargo test` bez feature (usunięty hasz): Compiling, Running, 1 passed, rc 0. Brak "never executed" w wyjściu. Odzyskane: 1 068 456 B (binarka 1 068 232 B + .d 224 B) | spełnione |
| K7: --help z przykładem użycia | `bash tools/clean-test-binaries.sh --help` → rc 0, sekcja "Przyklady:" z trzema przykładami (test T1) | spełnione |
| K7: bash -n i shellcheck bez błędów | bash -n obu plików rc 0. shellcheck 0.9.0 obu plików rc 0 bez komunikatów | spełnione |
| Bramki dispatchu: zakres = allowlista, git diff --check | zakres 9 plików w allowliście (sekcja ZMIANY/COMMIT), `git diff --check` rc 0 | spełnione |

Kryteria niemierzalne osobno: brak. Wszystkie kryteria K1–K7 i bramki dispatchu zmierzono.

## BLOKADY

Brak blokad.

Ograniczenia, które nie są wadą wobec kryteriów (opisane w nagłówku i w --help skryptu):
- Wyścig między sprawdzeniem blokady/procesów a usunięciem jest ograniczony ponownym sprawdzeniem tuż przed `rm`, ale nie jest wyeliminowany. Nie da się tego zmierzyć deterministycznie.
- Proces trzymający binarkę przez inny dowiązanie symboliczne niż podane, lub z argv zmienionym po starcie, nie zostanie wykryty. Ograniczenie udokumentowane.

## ODPOWIEDŹ NA ZARZUTY (werdykt per zarzut)

**Zarzut 1 (K1: grep i flock spoza coreutils/findutils): NAPRAW.**
- Część grep: naprawiona w 594c3466b (in_use oparte na `case` po identyfikatorze inode). Weryfikacja: audyt polecenia zewnętrznego nie wykazał grep w skrypcie.
- Część flock: udokumentowana w nagłówku (linie 24–26) i w --help (linie 55–56). Brak flock daje błąd przed jakimkolwiek usunięciem (linia 135). Rozstrzygnięcie dopiskiem dispatchu jest zgodne z R-PROC-AUTOBOT §10: kwestia techniczna bez konsekwencji dla rozgrywki jest rozstrzygana przez orkiestratora, nie właściciela. Dopisek uznaję za obowiązujące kryterium K1.
- Niespójność do poprawy (nieblokująca): komentarz w nagłówku skryptu, linia 26, nadal mówi "Wyjatek czeka na decyzje wlasciciela", co jest sprzeczne z rozstrzygnięciem w dopisku. Zob. ustalenia.

**Zarzut 2 (K2, nit: podgląd nie liczył pustego .d): NAPRAW.**
- Naprawione w 594c3466b: flaga `hasd` ustawiana po istnieniu pliku (linie 267–274), a nie po rozmiarze. Wcześniej `csz > 0`.
- Dowód: test T13 czerwieni poprzednią wersję (84 ok, 1 FAIL na T13). Mutacja "podglad liczy .d po rozmiarze" jest zabijana.
- Uwaga interpretacyjna (nie defekt): K2 mówi "dla każdej pary nazwa-hasz". Implementacja zostawia N najnowszych na nazwę crate (linie 210–247), zgodnie z opisem w --help ("dla kazdej nazwy crate"). Literalne "per para nazwa-hasz" nie miałoby sensu, bo każda para jest unikalna.

## ZWERYFIKOWANE TEZY I PRZYPADKI BRZEGOWE (dodatkowe)

- Proces trzymający już usuniętą z katalogu binarkę (exe z "(deleted)") jest wykrywany przez inode, bo /proc/PID/exe nadal wskazuje na plik. Nie blokuje usuwania innych plików. Hipoteza o fałszywym odrzuceniu nie potwierdziła się.
- Ścieżka względna i absolutna działają identycznie (rc 0). Ścieżka "/" jest odrzucana (rc 1).

## NASTĘPNY KROK

Orkiestrator: decyzja o integracji po werdykcie PASS-WITH-NOTES, z uwagą nieblokującą z ustaleń (poprawa komentarza w linii 26 przy najbliższym commicie). Finalny Control nie integruje.

## DEPLOY/PUSH: NIE WYKONANO

Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano natywnej aplikacji Tauri. Cargo: prywatne katalogi target w scratchpadzie usunięte po bramkach. Worktree FC usunięty po zakończeniu.

## USTALENIA (do naprawy, nieblokujące)

1. tools/clean-test-binaries.sh:26 — zdanie "Wyjatek czeka na decyzje wlasciciela" jest nieaktualne po rozstrzygnięciu dopiskiem (R-PROC §10). Zmienić na "Wyjatek rozstrzygniety przez orkiestratora (dopisek dispatchu R2)". Nie blokuje integracji; poprawka tekstu.
