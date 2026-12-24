# 00-dispatch — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 73626cdcf7915316b7fd3e4cee17badb6d63ecad
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bramki-push, gałąź claude-wip/d5-bramki-push

## WYZWALACZ
Rejestr D5 poz. 50. Wip d4df7c63b zaczerwienił się po scaleniu D2-8, bo zmiana src-tauri/src/lib.rs łamie test silnika rust-port/engine/tests/bridge_contract.rs, a nikt go przed pushem nie uruchomił. Test trwa poniżej minuty, CI pokazało błąd po ok. 30 minutach. Działy same zgadują, które bramki dotyczą ich plików.

## GOAL
Jedno polecenie, które z listy zmienionych plików wybiera właściwe szybkie bramki, uruchamia je i mówi wprost, co przeszło, co padło i czego nie sprawdzono.

## KRYTERIA KOŃCA (binarne)
- K1: `node tools/bramki-przed-push.mjs --base <ref>` (domyślnie merge-base z origin/rust-port-wip/civ3-claude-20261220) bierze zmiany z `git diff --name-only`, także niezacommitowane, i drukuje plan: bramka, powód (który plik ją wywołał), polecenie, katalog. `--plan` tylko drukuje plan.
- K2: mapa plik → bramki w jednym pliku danych, zgodna z workflow: każdy workflow z .github/workflows portu ma w mapie odpowiednik lokalny albo jawny wpis „tylko CI” z powodem. Test czerwieni się, gdy dojdzie workflow bez wpisu albo ścieżka z `paths` workflow nie wywołuje żadnej bramki.
- K3: przypadek, od którego zaczął się temat: zmiana samego src-tauri/src/lib.rs wybiera test bridge_contract silnika; test na to.
- K4: zależności między crate'ami: zmiana rust-port/engine/src wybiera też bramki crate'ów, które z niego korzystają (odczyt z Cargo.toml path=…, nie lista z ręki).
- K5: tylko szybkie bramki domyślnie; długie (pełny zestaw testów silnika, gpu3d, przeglądarka) w planie jako „NIE URUCHOMIONO, zrobi CI” i pod `--pelne`. W podsumowaniu nie wolno napisać „wszystko zielone”, jeśli coś pominięto.
- K6: kod wyjścia 1 po każdej czerwonej bramce, ale pozostałe biegną dalej; brak narzędzia (np. actionlint) = „nie sprawdzono” z nazwą, nie zielone. Rust: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR podany opcją albo tymczasowy, usuwany na końcu tylko wtedy, gdy skrypt sam go utworzył.
- K7: pomiar: 3 prawdziwe zakresy z historii wip (w tym scalenie D2-8 7369a34ba, które ma dać czerwony bridge_contract), plan i czas każdego.
- K8: testy `node --test` w kroku istniejącego workflow bez nowych zależności npm; opis użycia w 5 zdaniach na górze pliku.
- K9: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Dowodem doboru bramki jest wynik `--plan`, nie opis. Czas podawaj z pomiaru z liczbą rdzeni i informacją o obciążeniu. Jeśli bramka nie ruszyła, napisz to.

## ALLOWLISTA
tools/bramki-przed-push.mjs, tools/bramki-przed-push.*.json, tools/bramki-przed-push.test.mjs, jeden krok testu w istniejącym workflow w .github/workflows/, raporty w runs/<ID>/. Bez zmian w kodzie, pozostałych bramkach, DZIALY.md, rejestrze i gra/. Bez instalowania haków Gita.

## BRAMKI
node --test nowego testu, actionlint, tools/cargo-locked-check.mjs, tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Kod i komentarze po angielsku; komunikaty skryptu dla ludzi po polsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU — po Final Control rundy 3 (2026-12-24)
Po dołączeniu wip test mapy zaczerwienił się zgodnie z zamiarem, bo doszedł workflow msrv.yml. Dział dopisał w tools/bramki-przed-push.map.json bramkę msrv-spojnosc, jej regułę i wpis workflow (kompilacja na 1.88 = tylko CI) oraz poprawił numer wersji w opisie joba renderera. Zmiana danych po Final Control; sprawdza ją test i CI.
