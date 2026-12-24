> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 21-final-control-r3 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Final Control rundy 3. Rozstrzygnąć zarzuty 1–3 i zmierzyć ponownie kryteria K1–K9 z dispatchu na stanie b2d1c0c77430dce5375e15abd4a75fb49127f63d (gałąź claude-wip/d5-bramki-push).
ZMIANY/COMMIT: Brak zmian w kodzie i brak commitów. Zakres b2d1c0c77 względem merge-base 73626cdcf (przodek HEAD): 11 plików, wszystkie w allowliście: tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, .github/workflows/code-language.yml (+5 linii, jeden krok), runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/ (00, 10, 12, 14, 16, 18, 20). Brak zmian w gra/, DZIALY.md, rejestrze. Ten raport zapisany jako nieśledzony plik w /home/user/The-Game (bez commitu).
TESTY:
- `node --test tools/bramki-przed-push.test.mjs` w worktree b2d1c0c77: pass 44, fail 0.
- `git diff --check 73626cdcf HEAD`: exit 0.
- `actionlint` (wszystkie workflow): exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode warn --base 73626cdcf`: 0 trafień, 1357 dodanych linii w 3 plikach, exit 0.
- `node --test tools/cargo-locked-check.test.mjs` pass 18; `node tools/cargo-locked-check.mjs`: workflow=11 komend-cargo=44 Cargo.lock=8 naruszeń=0, exit 0.
- `node --test tools/rust-lint-coverage.test.mjs` pass 13; `node tools/rust-lint-coverage.mjs`: pokryte=7 wyjatki=1 brak=0, exit 0.
- Pomiary narzędzia w historycznych zakresach: sekcja „Pomiar K7” poniżej.
BLOKADY: Brak blokad procesu. Zob. „Uwagi” (frontend-v2-typecheck nie sprawdzony; stray plik poza repo).
RUNDY: 3/5 (runda 3 zakończona werdyktem PASS-WITH-NOTES; bez wymogu kolejnej rundy).
NASTĘPNY KROK: Decyzja orkiestratora o integracji tego zakresu (bez deployu/pusha). Przed integracją: potwierdzić w raporcie operatora r3 (linia 35), że zdanie o liczbach zostało zastąpione (zob. zarzut 3, zakres sprawdzenia).
DEPLOY/PUSH: NIE WYKONANO

## Źródło kryteriów

Kryteria K1–K9 z pliku `00-dispatch.md` na gałęzi claude-wip/d5-bramki-push (plik nie zawiera dopisków rund). Katalogu raportów poza własnym raportem nie czytano.

## Zarzuty

1. NAPRAW (zarzut ważny, naprawiony).
   - Teza zweryfikowana: w tymczasowym repo (git 2.43.0) `git diff --name-only -z BASE` po przeniesieniu crateA/src/mv.rs → crateB/src/mv.rs zwraca tylko `crateB/src/mv.rs`; z `--no-renames` zwraca obie ścieżki.
   - Poprawka obecna: tools/bramki-przed-push.mjs:348 `gitRaw(['diff', '--name-only', '--no-renames', '-z', baseSha], root)`, komentarz l.346–347.
   - Test obecny: tools/bramki-przed-push.test.mjs:156 („changedFiles: a moved file keeps its old path …”). Z poprawką: pass 1. Mutacja (usunięto `--no-renames`) wykonana w kopii w osobnym tymczasowym repo z kopią workflow (scratchpad/fc-mut): fail 1, AssertionError. Worktree nie zmieniono.
2. NAPRAW (nit, naprawiony).
   - Nagłówek tools/bramki-przed-push.mjs:7 mówi „lists the CI-only parts from the workflow map”. Potwierdzone: planGates czyta tylko `map.reguly` (l.207) i `map.crate` (l.225–236); `map.workflowy` jest użyte wyłącznie w planCiOnly (l.257).
   - Nagłówek ma nadal 5 zdań (policzone).
   - Uwaga poza zarzutem: l.7 ma 125 znaków, reszta nagłówka ok. 100. Kosmetyka, nie blokuje.
3. NAPRAW (liczby poprawne; treść zdania w raporcie operatora nie była przeze mnie czytana).
   - Niezależny pomiar (skrypt pomiarowy poza repo, tylko odczyt, funkcje narzędzia z worktree): 75 wpisów ścieżek workflow, 54 unikalne, 75 z 75 wybiera jakąś bramkę. Klasyfikacja w kolejności: lokalna bramka własnego workflow → wyjątek (`wyjatki.sciezki`) → tylko CI. Wynik: 50 lokalnych, 16 wyjątków (tauri-windows-check 13, bridge-contract 1, frontend-v2 1, rust-engine 1), 9 tylko CI (tauri-gpu3d 7, tauri-windows 2). 50+16+9 = 75, kategoria „inne” = 0.
   - Liczby z zarzutu są więc zgodne z kodem. Zastrzeżenie metodologiczne: klasyfikacja „tylko CI” według samego `planCiOnly` daje inny podział (wpisy tylko-CI ze wszystkich ścieżek), więc liczby zależą od przyjętej definicji. Przyjęta w odpowiedzi definicja (lokalna bramka pierwsza) jest uzasadniona.

## Pomiar kryteriów K1–K9 (stan b2d1c0c77)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 | `node tools/bramki-przed-push.mjs --plan` (domyślna baza): baza 73626cdcf z origin/rust-port-wip/civ3-claude-20261220, 11 zmienionych plików, każda bramka z powodem (plik) i poleceniem oraz katalogiem; na końcu „(--plan: nic nie uruchomiono)”. Próba na czystym 73626cdcf z niezacommitowaną zmianą src-tauri/src/lib.rs i nowym plikiem untracked w rust-port/engine/src: „zmienione pliki: 2 (w tym niezacommitowane lub nowe: 1)”. Zmiany w próbie cofnięto kopią pliku. | spełnione |
| K2 | `ls .github/workflows` = 11 plików; `map.workflowy` = 11 kluczy o tych samych nazwach. Testy „map: every workflow … has a map entry” i „every path … selects one of its local gates, or is an explicit exception (K2)” pass. Mutacja w kopii (usunięto wpis actionlint.yml): test „every workflow” fail 1; po przywróceniu kopią pass 1. | spełnione |
| K3 | Próba: sama zmiana src-tauri/src/lib.rs → plan zawiera bramkę `bridge-contract-engine` (`cargo test --locked --test bridge_contract`, rust-port/engine) z powodem „src-tauri/src/lib.rs jest czytany przez bridge_contract.rs (include_str!)”. Test „K3: a change of src-tauri/src/lib.rs selects the engine bridge_contract gate” pass. Realnie: zakres 7369a34ba (scalenie D2-8) → bridge-contract-engine CZERWONA (test tauri_shell_wires_the_same_command_and_event_contract, tests/bridge_contract.rs:1623). | spełnione |
| K4 | Zależności z Cargo.toml (`path=`): client, src-tauri i renderer/tools/web_compare/engine_inputs zależą od rust-port/engine. Próba: zmiana rust-port/engine/src/bridge.rs → plan dodaje bramki szybkie engine-inputs-clippy oraz długie client-clippy, src-tauri-clippy, engine-clippy, engine-testy; powody z „(Cargo.toml path=)”. Zakres baba3ad37 w planie: to samo. Test „K4: … from Cargo.toml” pass. | spełnione |
| K5 | Domyślnie tylko szybkie bramki uruchamiane; długie w planie jako „NIE URUCHOMIONO (dluga; zrobi CI albo --pelne)”; sekcja „Tylko CI” z powodem; opcja `--pelne` w nagłówku. Podsumowanie R2: „WYNIK: NIEPELNY”, R3: „To nie jest zielony zestaw pelny”. Testy „summary: CI-only and long parts are never reported as green (K5)” pass. | spełnione |
| K6 | Kod wyjścia: czerwona bramka → 1 (summarize), nieprzeliczona → 2 (NIEPELNY), nigdy zielono. R1: po czerwonej bramce bridge uruchomiono dalszą bramkę frontend-v2-typecheck (run biegnie dalej). Brak node_modules → „NIE SPRAWDZONO (brak src-tauri/frontend-v2/node_modules)”. Test „runner: a program that does not exist (exit 127) is not checked, never red (K6)” pass. Cargo: CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, CARGO_TARGET_DIR; katalog tymczasowy usuwany tylko gdy skrypt go utworzył (`own = celCargo === null`, l.404–422; przy `--cel-cargo` zostaje). Sprawdzone przez czytanie kodu i przebiegi z `--cel-cargo`; ścieżki domyślnej (mkdtemp) nie uruchamiano osobno. | spełnione |
| K7 | Trzy zakresy z historii wip, plan i czas (tabela niżej). Zakres scalenia D2-8 7369a34ba → bridge-contract-engine CZERWONA, jak zakłada dispatch. | spełnione (czasy pod obciążeniem) |
| K8 | `.github/workflows/code-language.yml`: jeden krok „Self-test of the pre-push gate selector” z `node --test tools/bramki-przed-push.test.mjs` (+5 linii z komentarzem). Nagłówek narzędzia: 5 zdań. Brak zmian package.json i innych zależności npm w zakresie. | spełnione |
| K9 | Przebieg CI po pushu wykonuje dział; agenci nie mierzą tego i nie uruchamiają rerunów. | nie mierzalne przez agentów (poza zakresem; NIE WYKONANO; nie jest powodem DECISION_REQUIRED) |

## Pomiar K7 (zakresy z historii, prawdziwe uruchomienie narzędzia)

Każdy przebieg: `node <worktree FC>/tools/bramki-przed-push.mjs --base <rodzic> --cel-cargo <katalog tymczasowy>` w worktree na danym commicie. Katalog Cargo tworzony na czas przebiegu i usuwany po nim. Obciążenie systemu 1,9–6,7 na 4 rdzeniach (równoległe tematy), każdy gate kompiluje crate od zera.

| Zakres | Plan (bramki szybkie) | Czas | Wynik |
|---|---|---|---|
| R1: 7369a34ba (scalenie D2-8) względem 6f5b3c098 (18 plików) | git-diff-check; i18n-kod-en; bridge-contract-engine (powód: lib.rs); frontend-v2-typecheck. Długie: bridge-contract-cjs, src-tauri-clippy | całość 4 min 08 s real, 6 min 58 s user; bridge 247,8 s real, 417,8 s user | bridge-contract-engine CZERWONA; frontend-v2-typecheck NIE SPRAWDZONO; kod 1 |
| R2: baba3ad37 (D3-27) względem ff11f39e4 (15 plików) | git-diff-check; i18n-kod-en; bridge-contract-engine; engine-inputs-clippy (zależność path=); frontend-v2-typecheck. Długie: engine-clippy, engine-testy, client-clippy, src-tauri-clippy, renderer-*, bridge-contract-cjs | całość 4 min 18 s real, 8 min 16 s user; bridge 213,9 s real, 447,4 s user; engine-inputs-clippy 43,5 s real | bridge ZIELONA; engine-inputs ZIELONA; frontend-v2-typecheck NIE SPRAWDZONO; NIEPELNY; kod 2 |
| R3: 57fe84519 (test bridge_contract.rs) względem 4c8fab6f7 (1 plik) | git-diff-check; i18n-kod-en; bridge-contract-engine; engine-inputs-clippy. Długie: bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, src-tauri-clippy | całość 4 min 09 s real, 7 min 28 s user; bridge 209,5 s real, 405,1 s user; engine-inputs-clippy 39,6 s real | wszystkie wybrane szybkie ZIELONE; kod 0; długie NIE URUCHOMIONO |

## Uwagi (bez wymogu poprawki przed integracją)

- frontend-v2-typecheck nie został sprawdzony w żadnym zakresie: w worktree FC nie ma src-tauri/frontend-v2/node_modules, a npm ci nie uruchamiano (obciążenie systemu). Narzędzie zgłasza to poprawnie jako NIE SPRAWDZONO. Pełnego zielonego wyniku z tą bramką nie ma.
- Czasy są z jednego przebiegu każdego zakresu na obciążonej maszynie; kompilacja od zera przy każdym przebiegu. Porównania między zakresami należy czytać z tym zastrzeżeniem.
- Plik poza repo: podczas pomiaru przez pomyłkę utworzono pusty plik `/fc-partition.mjs` (w katalogu głównego systemu, 0 bajtów). Usunięcie zablokowało zabezpieczenie przed usuwaniem katalogów systemowych; nie obchodzono go. Do usunięcia przez właściciela. Nie należy do repo ani do zakresu tematu.
- Nagłówek tools/bramki-przed-push.mjs l.7 ma 125 znaków (kosmetyka).

## Sprzątanie

Po raporcie usunięto worktree FC (fc-AMKI-PRZED-PUSH-20261224-r3) i worktree historyczny (fc-hist-r3), katalogi Cargo tymczasowe z przebiegów R1–R3 oraz własne kopie pomiarowe w scratchpadzie. Worktree wip (wt-bramki-push) i gałąź claude-wip/d5-bramki-push nie zostały zmienione.

## Werdykt

PASS-WITH-NOTES. Wszystkie zarzuty rozstrzygnięte NAPRAW (zarzut 3 w zakresie liczb, zob. zastrzeżenie). Kryteria K1–K8 spełnione w pomiarze; K9 poza zakresem agentów. defenseNeeded=false, bez ustaleń do naprawy przed integracją.
