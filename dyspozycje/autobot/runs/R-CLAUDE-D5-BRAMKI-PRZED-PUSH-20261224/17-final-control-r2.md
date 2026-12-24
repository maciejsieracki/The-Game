> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17 — Final Control r2

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Jedno polecenie (`node tools/bramki-przed-push.mjs`), które z listy zmienionych plików wybiera szybkie bramki, uruchamia je i mówi wprost, co przeszło, co padło i czego nie sprawdzono (00-dispatch.md).
ZMIANY/COMMIT: etap 3aa5ea8a37a275a52b79340868ecc3feceb0e8ef (gałąź claude-wip/d5-bramki-push). Baza BAZA = 73626cdcf7915316b7fd3e4cee17badb6d63ecad = merge-base(HEAD, origin/rust-port-wip/civ3-claude-20261220). Zakres względem bazy (9 plików, zgodny z allowlistą): tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, .github/workflows/code-language.yml (+5 linii: jeden krok `node --test tools/bramki-przed-push.test.mjs`), pliki w katalogu runs/ tego tematu. Brak zmian w gra/, DZIALY.md, rejestrze, WERSJE.md. Final Control nie zmienił kodu i nie commitował.
TESTY: patrz tabela kryteriów poniżej.
BLOKADY: (1) zarzut 4 — decyzja właściciela o interpretacji K2 (wyjątki ścieżkowe); (2) K9 — NIE WYKONANO (przebieg CI po pushu, poza zakresem agentów); (3) poza tematem: baza BAZA jest czerwona w bramce bridge-contract-engine (patrz ustalenie P1).
RUNDY: 2/5 (Final Control r2). Obrona r3 wymagana (ustalenia F1–F4).
NASTĘPNY KROK: Obrona r3 z ustaleniami F1–F4 (ID i gałąź bez zmian); decyzja właściciela w sprawie zarzutu 4 przed integracją.
DEPLOY/PUSH: NIE WYKONANO

Zakres pracy FC: świeży worktree `fc-AMKI-PRZED-PUSH-20261224-r2` na 3aa5ea8a3 (usunięty na końcu). Dodatkowe worktree `fc-k7-wt` (commity historyczne, usunięty na końcu). Katalogu raportów poprzednich etapów nie czytano (zakaz z zadania); tabele K7 w raportach Operatora i Obrony nie były sprawdzane co do treści, a porównano wyłącznie fakty i liczby podane w zarzucie 5.

Źródła kryteriów: 00-dispatch.md z gałęzi (plik ma 42 linie, RUNDA 1/5, bez osobnych dopisków r2; dopisków nie znaleziono w historii pliku, jedyny commit f9a81a80a), oraz treść zadania (zarzuty 1–5, odpowiedzi, specyfikacja K7).

## Tabela kryteriów końca (K1 — pomiar na 3aa5ea8a3)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: `--base <ref>` domyślnie merge-base z origin, zmiany z `git diff --name-only` także niezacommitowane, plan z bramką, powodem (plik), poleceniem i katalogiem; `--plan` tylko plan | `node tools/bramki-przed-push.mjs --plan` (domyślna baza): 9 plików, 6 bramek szybkich, każda z `powod:` (plik i reguła), `polecenie:`, `katalog:`. Próbka `--plan --base HEAD` z niezacommitowaną zmianą `rust-port/engine/src/lib.rs` oraz nieśledzonym `rust-port/engine/src/fc_probe_tmp.rs`: oba pliki wybrane z powodem „plik w crate rust-port/engine”. Realny przebieg `node tools/bramki-przed-push.mjs --base 73626cdcf7915316b7fd3e4cee17badb6d63ecad`: 6 bramek ZIELONA (bramki-testy, git-diff-check, i18n-kod-en, actionlint, cargo-locked, rust-lint-coverage), `WYNIK: wszystkie wybrane bramki zielone.`, exit 0, ok. 2,5 s (sumarycznie), obciążenie 1,59 | spełnione |
| K2: mapa plik → bramki zgodna z workflow; każdy workflow ma odpowiednik lokalny albo jawny wpis „tylko CI” z powodem; test czerwieni się przy workflow bez wpisu albo ścieżce bez bramki | `node --test tools/bramki-przed-push.test.mjs`: 41/41 ok. Mapa: 11 plików w `.github/workflows` = 11 wpisów w `workflowy`. Mutacje (mapa przywracana i sprawdzana `cmp`): M1 bez `--features gpu3d` w src-tauri-clippy, M2 usunięta rozbieżność parity_suite, M5 przeterminowana rozbieżność, M6 bez `--features gpu` w renderer-clippy, M7 usunięty engine-inputs-clippy z rust-lint lokalne — każda daje CZERWONY test „K2: every cargo, node and actionlint check…” (5/5). Dosłowny wariant K2 („ścieżka z paths nie wywołuje żadnej bramki”): skrypt `fc-k2-literal.mjs` na 75 ścieżkach wszystkich workflow — 0 ścieżek bez jakiejkolwiek bramki. Wariant „lokalna bramka tego workflow”: 25 ścieżek bez lokalnej bramki tego workflow = 16 wyjątków z powodem (13 w tauri-windows-check.yml, po 1 we własnym pliku bridge-contract.yml, rust-engine.yml, frontend-v2.yml) + 9 ścieżek w workflow tylko-CI (wyłączone z testu) | spełnione w wariancie dosłownym; wariant „lokalna bramka workflow” wymaga decyzji (zarzut 4) |
| K3: zmiana samego `src-tauri/src/lib.rs` wybiera test `bridge_contract` silnika i test to pokrywa | Plan (`--base HEAD`, zmiana w lib.rs): bramka `bridge-contract-engine`, katalog `rust-port/engine`, polecenie `cargo test --locked --test bridge_contract`, powód „kontrakt mostu … include_str!”; test K3 ok. Realny przebieg na głowie R1 (7369a34ba, scalenie D2-8): `[CZERWONA] bridge-contract-engine`, kod 101, nieudany `tauri_shell_wires_the_same_command_and_event_contract` (bridge_contract.rs:1623), real 335,2 s, user 477,3 s, obciążenie 9,22, exit 1 | spełnione (bramka wybrana i wykrywa czerwień) |
| K4: zmiana `rust-port/engine/src` wybiera bramki zależnych crate z Cargo.toml path= | Plan dla `rust-port/engine/src/lib.rs`: client-clippy („zależy od rust-port/engine (Cargo.toml path=)”), src-tauri-clippy, engine-inputs-clippy (ten sam powód), bridge-contract-engine, engine-clippy, engine-testy. Test K4 ok (test „K4: … real dependents”) | spełnione |
| K5: tylko szybkie bramki domyślnie; długie i tylko-CI w planie jako NIE URUCHOMIONO, zrobi CI; podsumowanie nie może mówić „wszystko zielone”, gdy coś pominięto | Plan: długie `NIE URUCHOMIONO (dluga; zrobi CI albo --pelne)`. Sekcja „Tylko CI” dla `src-tauri/src/gpu3d/battle.rs`: tauri-gpu3d.yml, tauri-windows.yml, tauri-windows-check.yml; dla `rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs`: rust-renderer.yml, tauri-gpu3d.yml. Podsumowanie realnych przebiegów: R1 `WYNIK: CZERWONA`, R3 `WYNIK: NIEPELNY` (obie z listą „Nie uruchomiono” zawierającą długie i tylko-CI bramki). Przypadek bez czerwieni i bez sprawdzenia, lecz z NIE URUCHOMIONO (mjs:298–299, `szybkie bramki zielone; dlugie i tylko-CI bramki NIE URUCHOMIONO`), pokrywa test „summary: CI-only…” (nie wolno pisać „wszystkie wybrane bramki zielone”) i test „summary: never claims…” (test:193). Luka: podsumowanie nie uwzględnia plików kodu bez bramki ani linii UWAGA (ustalenie F1) | spełnione z uwagą F1 |
| K6: exit 1 po czerwonej bramce, pozostałe biegną; brak narzędzia = nie sprawdzono z nazwą; cargo z prywatnym CARGO_TARGET_DIR usuwanym po sobie | R1: CZERWONA bridge, potem frontend-v2-typecheck nadal wykonany (`NIE SPRAWDZONO`), `WYNIK: CZERWONA`, exit 1. R3: `[NIE SPRAWDZONO] frontend-v2-typecheck powod: brak src-tauri/frontend-v2/node_modules`, `WYNIK: NIEPELNY`, exit 2. Brak narzędzia: test „runner: missing tool…” ok. Po przebiegach `ls -d /tmp/bramki-cargo-*` → 0 katalogów | spełnione |
| K7: 3 prawdziwe zakresy z historii wip (w tym D2-8 7369a34ba), plan i czas każdego | Zob. tabelę K7 poniżej: wszystkie trzy zakresy zmierzone finalnym narzędziem; listy plików zgodne z planami Operatora | spełnione (czasy różne od raportu, zob. F4) |
| K8: `node --test` w kroku istniejącego workflow, bez nowych zależności npm; opis użycia w 5 zdaniach na górze pliku | Krok `Self-test of the pre-push gate selector` w `.github/workflows/code-language.yml` (po kroku check-new-code-en.test.mjs). Brak zmian `package.json`/`package-lock.json` w diffie. Nagłówek `tools/bramki-przed-push.mjs` (linie 2–12): 6 zdań zamiast 5 (ustalenie F2) | spełnione z uwagą F2 |
| K9: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów | Nie da się zmierzyć przed pushem (zakaz pushu i rerunów CI). Wymienione osobno z powodem; nie jest powodem DECISION_REQUIRED | niemierzalne tutaj (NIE WYKONANO, poza zakresem) |
| Regułka „Dowodem doboru bramki jest `--plan`” | Wszystkie wybory bramek w tabelach powyżej pochodzą z `--plan`, nie z opisu | spełnione |
| BRAMKI dispatchu: node --test nowego testu, actionlint, cargo-locked-check.mjs, check-new-code-en --base, git diff --check | Realny przebieg z K1: bramki-testy (41/41 w tym pliku), actionlint (ZIELONA, 11 workflow), cargo-locked (ZIELONA, w tym `cargo-locked-check.mjs`), i18n-kod-en (ZIELONA), git-diff-check (ZIELONA) | spełnione |

## Tabela K7 — finalne narzędzie uruchomione w worktree historycznych stanów

Zakresy zidentyfikowane przez zgodność listy plików z planem Operatora (R1, R2, R3: lista identyczna). Uruchomienie: `node <fc-tool>/tools/bramki-przed-push.mjs --base <baza>` z katalogu historycznego worktree (`fc-k7-wt`), bez kopiowania plików.

| zakres | baza → głowa | plan (FC) | wynik FC (real) | wynik z zarzutu 5 |
|---|---|---|---|---|
| R1 | 6f5b3c098 → 7369a34ba (scalenie D2-8, 18 plików) | bridge-contract-engine, frontend-v2-typecheck (i szybkie, długie jako NIE URUCHOMIONO) | CZERWONA bridge-contract-engine, 335,2 s real (user 477,3 s; cold build cargo 4m46s w tym), exit 1 | CZERWONA 259,0 s |
| R2 | e03524244 → af5f539bd (1 plik: dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md) | git-diff-check | ZIELONA, ok. 0,1 s wall, exit 0 | ZIELONA 0,6 s |
| R3 | 992fa0757 → 4ef41dfb5 (28 plików) | bridge-contract-engine, frontend-v2-typecheck, engine-inputs-clippy | bridge-contract-engine ZIELONA 304,7 s real (user 480,9 s); engine-inputs-clippy ZIELONA 41,9 s real (user 44,9 s); frontend NIE SPRAWDZONO (brak node_modules); `WYNIK: NIEPELNY`, exit 2 | bridge ZIELONA 193,7 s; engine-inputs ZIELONA 44,9 s; NIEPELNY exit 2 |

Obciążenie 1 min w chwili zakończenia bramek: 6,5–9,2 na 4 rdzeniach (równoległe tematy i drugi przebieg cargo). Kolory wyników są zgodne z zarzutem 5; czasy różnią się, bo zależą od obciążenia i stanu cache cargo.

## Orzeczenia per zarzut

1. **NAPRAW (naprawione w 3aa5ea8a3, zweryfikowane).** Zarzut był trafny: CI `rust-lint.yml` job `web-compare-engine-inputs` (linie 115–140, katalog `rust-port/renderer/tools/web_compare/engine_inputs`, `cargo fmt --all -- --check`, `cargo clippy --locked --all-targets -- -D warnings`) nie miał lokalnego odpowiednika. Naprawa: bramka `engine-inputs-clippy` (map:151–160, katalog i argumenty zgodne z CI), wpis crate `rust-port/renderer/tools/web_compare/engine_inputs` z bramką (map:291–293, stary powód usunięty), wpis `rust-lint.yml` lokalne (map:370). Dowody: plan dla `rust-port/engine/src/lib.rs` i dla pliku engine_inputs wybiera bramkę z powodem; realny przebieg ZIELONA (41,9 s real); mutacja M7 (usunięcie z rust-lint lokalne) → CZERWONY test K2. Nota dla zależnych crate bez bramki w kodzie (mjs:221–229). Test K4 wymaga bramki (test „K4: …”), test K5 przepisany jawnie.

2. **NAPRAW (naprawione, zweryfikowane).** Sekcja „Tylko CI” (mjs:251–275 funkcje planCiOnly i loadWorkflowPaths, plan mjs:545–553), wliczenie do NIE URUCHOMIONO (mjs:593–595), wariant podsumowania bez „zielone” (mjs:296–297). Dowód: plany `battle.rs` (tauri-gpu3d.yml, tauri-windows.yml, tauri-windows-check.yml jako NIE URUCHOMIONO z plikiem), `src-tauri/src/lib.rs` (te same trzy), `rust-port/renderer/src/lib.rs` (rust-renderer.yml, tauri-gpu3d.yml, tauri-windows-check.yml). Testy K5 „Tylko CI” (fixture i realna mapa) ok.

3. **NAPRAW (naprawione, zweryfikowane).** Sprawdzone względem CI: `src-tauri-clippy` ma `--features gpu3d` (map:177 = rust-lint.yml:195) i `wymagaSciezek` dla `src-tauri/frontend-v2/dist` (map:173); `renderer-clippy` ma `--features gpu` (map:148 = rust-renderer.yml:80); `i18n-clippy` ma argumenty w kolejności z CI (map:129–130 = rust-engine.yml:126 `cargo clippy --all-targets --locked -- -D warnings`); job msrv (rust-renderer.yml:99–133, jedno polecenie testu gpu) jest opisany jako rozbieżność z powodem (map:374–379) i pokryty przez test. Mutacje M1, M2, M5, M6 → CZERWONY test K2 jobów. Uwaga: test sprawdza kierunek „każde polecenie CI ma odpowiednik lokalny albo rozbieżność”; dodatkowe bramki lokalne bez odpowiednika w CI są dopuszczalne (nie wymaga tego K2).

4. **DO DECYZJI CZŁOWIEKA.** Ustalenia faktyczne: (a) `tauri-windows-check.yml` ma 13 wpisów w `wyjatki.sciezki` (nie 12, jak w zarzucie). (b) Teza zarzutu „literalnie K2 wymaga czerwieni” jest trafna tylko w wariancie „lokalna bramka tego workflow”. W dosłownym brzmieniu K2 („ścieżka z paths workflow nie wywołuje żadnej bramki”) nie ma naruszenia: 0 z 75 ścieżek nie wywołuje żadnej bramki (`fc-k2-literal.mjs`). (c) Test K2 (test:316–343) przyjmuje wariant workflow-lokalny i akceptuje 16 wyjątków z powodem. Final Control nie zmienia progu K2 (zgodnie z 00-dispatch: zmiana progu należy do właściciela). Rekomendacja FC: wariant (a) z Obrony, czyli zaakceptować wyjątki dla workflow hybrydowego i doprecyzować K2 w dispatchu. Rozstrzyga właściciel.

5. **NAPRAW (wykonane w raporcie Obrony; fakty potwierdzone niezależnie).** Pomiar FC potwierdził wszystkie fakty z zarzutu: R1 CZERWONA bridge-contract-engine; R2 ZIELONA; R3 bridge ZIELONA; R3 engine-inputs-clippy ZIELONA; R3 frontend NIE SPRAWDZONO, NIEPELNY exit 2. Czasy różnią się od podanych (R1 335,2 s zamiast 259,0 s; R3 bridge 304,7 s zamiast 193,7 s), co wynika z obciążenia i zimnego cache (zob. F4). Treści tabeli w raportach nie sprawdzono (katalog raportów poza odczytem FC).

## Ustalenia do naprawy przez Obronę (defenseNeeded=true)

F1. [ważne, zakres GOAL i K5] `tools/bramki-przed-push.mjs:555–561` i `:596–598`: podsumowanie wypisuje `WYNIK: wszystkie wybrane bramki zielone.` mimo że plan pokazał plik kodu bez bramki („Bez bramki”) albo uwagę `UWAGA: crate … bez bramki kodowej`. Realny przykład: przebieg K1 i R2 (`fc-k7-R2-run.txt`) — plik ZADANIA-DZIALOW.md w „Bez bramki” i na końcu „wszystkie wybrane bramki zielone”. Dla plików dokumentacji to poprawne, dla plików kodu w crate bez bramki (np. `rust-port/spike-gpu-embed`) podsumowanie mówi „zielone” przy pominiętym kodzie. Poprawka: przekazać do `summarize` listę plików bez bramki kodowej i uwagi; przy takich plikach kodu dopisać linię „bez bramki kodowej: N (patrz plan)” i nie pisać „wszystkie wybrane bramki zielone”; dodać test dla takiego przypadku (rozszerzenie testu „summary: …” w okolicy test:649–655). Plików dokumentacji nie dotyczy.

F2. [nit, K8] Nagłówek `tools/bramki-przed-push.mjs` linie 2–12 ma 6 zdań opisu użycia zamiast 5. Poprawka: scalić dwa zdania (np. o bramkach długich i o tylko-CI).

F3. [nit, raport] W tekście raportu Obrony (zarzut 4) podać liczbę 13 wpisów `wyjatki.sciezki` (nie 12).

F4. [nit, raport K7] Tabela K7 powinna podawać obciążenie (1 min) i liczbę rdzeni przy każdym czasie oraz stan cache cargo, a obok czasów Operatora dopisać pomiar finalny z tabeli wyżej (R1 335,2 s real; R3 bridge 304,7 s real; engine-inputs 41,9 s real / 44,9 s user).

## Ustalenia poza zakresem zarzutów (dla właściciela)

P1. Baza BAZA `73626cdcf` jest czerwona w bramce `bridge-contract-engine`. Scalenie D2-8 (7369a34ba) jest przodkiem BAZY i zmienia `src-tauri/src/lib.rs`; test `tauri_shell_wires_the_same_command_and_event_contract` (bridge_contract.rs:1623) pada, co potwierdza R1. Próbka na stanie etapu (plus nieśledzony plik w `rust-port/engine/src`) dała tę samą CZERWONĄ. Pliki wejściowe testu w stanie etapu są identyczne z głową R1: różnią się tylko komentarze w `rust-port/engine/src/domain/city_panel.rs`, `domain/okolica/auto.rs`, `domain/order_effects_lane.rs`. Czubek wip (07abd09db) zmienia `src-tauri/src/lib.rs` i `bridge_contract.rs` (2 pliki, 7+/8−), więc stanu czubka nie mierzono. Skutek: każda zmiana wybierająca `bridge-contract-engine` zakończy się CZERWONA na bazie, dopóki test nie zostanie naprawiony. To nie jest wada tego etapu, ale właściciel musi o tym wiedzieć przed pushem.

P2. Czasy mierzono przy obciążeniu 6–9 na 4 rdzeniach i przy zimnym cache cargo. Kolory wyników nie zależą od obciążenia, czasy tak.

P3. Ograniczenie źródeł: w 00-dispatch.md na gałęzi nie ma osobnych dopisków r2. Kryteria pochodzą z dispatchu (K1–K9, BRAMKI, GRANICE) oraz z treści zadania. Katalog raportów nie był czytany zgodnie z zadaniem.

## Ocena zakresu

- Merge-base z bazą: 73626cdcf (potwierdzone); diff 9 plików, zgodny z allowlistą (bez gra/, DZIALY.md, rejestru, WERSJE.md).
- Kod po angielsku w komentarzach i nagłówkach (zgodnie z K8 i regułą i18n); komunikaty skryptu po polsku (zgodnie z dispatchem).
- Brak `git add -A`, brak `npm run build`/`dev` w `gra/`, brak instalowania haków Gita.
- Final Control nie pushował, nie mergował, nie tworzył PR, nie uruchamiał natywnej aplikacji Tauri, nie zmieniał kodu.

## Sprzątanie

Worktree `fc-AMKI-PRZED-PUSH-20261224-r2` i `fc-k7-wt` usunięte. Katalogi tymczasowe cargo usunięte przez skrypt (0 pozostałości). Plik raportu zapisany w `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/17-final-control-r2.md` w głównym checkoutcie (nieśledzony, zgodnie z wymaganiem zadania).
