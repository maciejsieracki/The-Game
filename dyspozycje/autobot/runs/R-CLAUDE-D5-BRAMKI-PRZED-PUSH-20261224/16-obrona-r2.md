# 16-obrona-r2 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Odpowiedziec na piec zarzutow Evaluatora r2 (15-evaluator-r2.md) i naprawic trafne: bramka engine_inputs (zarzut 1), workflowy tylko-CI w planie (zarzut 2), rozbieznosci jobow z lokalnymi bramkami (zarzut 3), tabela K7 mierzona stara mapa (zarzut 5). Zarzut 4 (wyjatki sciezkowe tauri-windows-check.yml) zostaje jako DO DECYZJI CZLOWIEKA, bez zmiany progu K2.
ZMIANY/COMMIT: allowlista: tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/10-operator-r1.md (nowa sekcja K7 po Obronie r2), runs/.../16-obrona-r2.md. Commit: SHA w polu `commit` wyniku (gałąź claude-wip/d5-bramki-push, baza 93a04a60b). Nie dodano untracked 11/13/15 (poza allowlista). Bez zmian w gra/, workflowach, DZIALY.md, rejestrze.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJE - engine_inputs bez bramki.
   - Poprawka: nowa bramka `engine-inputs-clippy` (tools/bramki-przed-push.map.json:151-161; `fmt --all -- --check` + `clippy --locked --all-targets -- -D warnings`, katalog rust-port/renderer/tools/web_compare/engine_inputs, szybka: true).
   - Wpis crate (map:291-293) ma teraz `bramki: ["engine-inputs-clippy"]`; stary powod "testowane tylko przez rust-renderer.yml" usuniety.
   - rust-lint.yml lokalne (map:370) += "engine-inputs-clippy".
   - Nota dla zaleznych crate bez bramki: tools/bramki-przed-push.mjs:221-229 (`crate X (zalezy od Y) bez bramki kodowej: ...`); test: tools/bramki-przed-push.test.mjs:186-192 (fixture) .
   - Test K4 (test:405-415) wymaga engine-inputs-clippy dla rust-port/engine/src/bridge.rs z powodem "zalezy od rust-port/engine".
   - Test K5 (test:417-429): zmieniony. Poprzednia wersja wymagala braku wlasnej bramki dla engine_inputs; teraz wymaga bramki engine-inputs-clippy (szybka) i jedynej dlugiej bramki bridge-contract-cjs. Zmiana oczekiwania jest jawna i wynika z poprawki.
   - Test porownujacy joby workflow z lokalnymi bramkami (test:619-647, parser test:473-580): kazde polecenie cargo / node / actionlint kazdego joba workflow z lokalnymi bramkami musi byc lokalna bramka TEGO workflow (ten sam katalog i te same argumenty) albo miec wpis w `rozbieznosci` z powodem; przeterminowany wpis czerwieni test. Test sprawdza wiec joby i working-directory, nie tylko `paths:`.
   - Dowod: realny przebieg bramki (runGate, zimny katalog cargo): engine-inputs-clippy ZIELONA, real 44,2 s, user 48,5 s, sys 2,9 s. Mutacja: usuniecie engine-inputs-clippy z rust-lint.yml (lokalne) -> test K2 jobow CZERWONY.

2. PRZYJMUJE - workflowy tylko-CI niewidoczne w planie.
   - tools/bramki-przed-push.mjs: planCiOnly (linie 251-262) i loadWorkflowPaths (264-275). Workflow jest istotny, gdy jedna z jego sciezek `paths:` trafia w zmieniony plik i ma `tylkoCI`, albo zmieniony plik trafia w `wyjatki.sciezki`.
   - Plan: sekcja "Tylko CI (NIE URUCHOMIONO ...)" (linie 545-553) z powodem i plikami.
   - Podsumowanie: pozycje tylko-CI wliczone do wynikow NIE URUCHOMIONO (linia 594), wiec trafiaja do "Nie uruchomiono" i nie daja "wszystko zielone". Nowy wariant WYNIK, gdy nic nie uruchomiono lokalnie (summarize, linie 293-297).
   - Dowod (--plan z tymczasowa zmiana engine_inputs/src/main.rs i src-tauri/src/gpu3d/battle.rs, plikow przywrocono, cmp OK): sekcja "Tylko CI" pokazala rust-renderer.yml (web-compare), tauri-gpu3d.yml, tauri-windows.yml, tauri-windows-check.yml, kazdy ze statusem NIE URUCHOMIONO. Dla src-tauri/src/gpu3d/battle.rs -> tauri-gpu3d.yml jest w planie.
   - Testy: test:438-449 (battle.rs -> tauri-gpu3d.yml z powodem "GPU"; renderer -> rust-renderer.yml; docs bez wpisu), test:451-457 (fixture), test:649-655 (summary nie pisze "wszystkie zielone").

3. PRZYJMUJE - rozbieznosci jobow (cechy, msrv, pozostale polecenia).
   - src-tauri-clippy (map:168-179): dopisane `clippy --locked --all-targets --features gpu3d -- -D warnings` (job civ-desktop z rust-lint.yml:194-195) oraz `wymagaSciezek: ["src-tauri/frontend-v2/dist"]`, bo CI buduje frontend przed clippy. Bez dist bramka daje NIE SPRAWDZONO, nie zielone. Dowod realnego runGate: "NIE SPRAWDZONO, powod: brak src-tauri/frontend-v2/dist".
   - renderer-clippy (map:140-150): dopisane `clippy --locked --all-targets --features gpu -- -D warnings` (rust-renderer.yml:80).
   - msrv (rust-renderer.yml:99-133): jedyne polecenie to test z --features gpu; rozbieznosc z powodem w `rozbieznosci` (map:372-380) wskazuje job msrv i toolchain 1.87.0 (dtolnay/rust-toolchain@1.87.0) oraz lavapipe. Lokalnej bramki MSRV nie ma, co jest jawnie zapisane.
   - i18n-clippy (map:123-132): argumenty clippy w kolejnosci z CI (`--all-targets --locked`).
   - rozbieznosci (jawne, z powodem, z testem przeterminowania): rust-engine.yml (map:339-371: parity_suite, bench compile, bench run, fmt bez --all i test --no-fail-fast w jobie i18n), rust-renderer.yml (gpu test), code-language.yml (argumenty check-new-code-en w CI), frontend-v2.yml (`node --test "${files[@]}"`), tauri-windows-check.yml (`cargo check --locked`, tylko Windows).
   - Dowod: test K2 jobow przechodzi; mutacje (cmp OK po kazdej): M1 usuniecie `--features gpu3d` z src-tauri-clippy -> CZERWONY; M6 usuniecie `--features gpu` z renderer-clippy -> CZERWONY; M2 usuniecie rozbieznosci parity_suite -> CZERWONY; M5 wpis przeterminowany (cargo check w actionlint.yml) -> CZERWONY.

4. DO DECYZJI CZLOWIEKA - wyjatki sciezkowe tauri-windows-check.yml.
   - Fakt: map:401-416 (wyjatki.sciezki, 13 sciezek src-tauri/**, rust-port/*/src/**, locales/** itd.; korekta r3: bylo 12). Test K2 (test:316-343) przyjmuje je jako jawny wyjatek z powodem, wiec nie czerwieni sie. Dosłowny K2 z dispatchu mowi: "sciezka z paths workflow nie wywoluje zadnej bramki -> test czerwony". W tym sensie zarzut jest trafny.
   - Nie usunieto wyjatkow, bo ich usuniecie czerwieniloby test na stale: Windows check (cargo check na windows-latest, kod cfg(windows)) nie ma lokalnego odpowiednika na tym hoscie; lintowanie na Linuksie nie jest tym samym sprawdzeniem.
   - To jest zmiana progu K2 albo jego doslowna realizacja niemozliwa lokalnie, wiec wybor nalezy do Final Control lub wlasciciela (wg Evaluatora r2). Obrona nie zmienia progu.
   - Co juz jest zrobione: wyjatki sa widoczne w planie jako "Tylko CI (NIE URUCHOMIONO)" przy kazdej zmianie w tych sciezkach (patrz odpowiedz 2), wiec nie sa ukryte ani zielone.
   - Opcje: (a) przyjac wyjatki sciezkowe dla workflow hybrydowego i zapisac to w K2 jako swiadomy wyjatek; (b) wymagac substytutu lokalnego (np. cargo check dla hosta Linux), ale to nie jest Windows check; (c) zostawic literalne K2 i test czerwony do czasu runnera Windows lub decyzji. Obrona rekomenduje (a), decyzja nie nalezy do Obrony.

5. PRZYJMUJE - tabela K7 mierzona stara mapa.
   - K7 powtorzone finalnym narzedziem z commita tematu (uruchomione z katalogu historycznego worktree, bez kopiowania plikow). Tabela w 10-operator-r1.md, sekcja "K7 po Obronie r2" (zastepuje tabele r1), oraz ponizej.
   - Plany R1-R3 finalnym narzedziem: /tmp/claude-0/s/978716030049/scratchpad/k7r2-R1-plan.txt, k7r2-R2-plan.txt, k7r2-R3-plan.txt; wyniki: k7r2-R1-run.txt, k7r2-R2-run.txt, k7r2-R3-run.txt.
   - Roznice wzgledem tabeli r1: R1 ma teraz bramki dlugie bridge-contract-cjs i src-tauri-clippy oraz 4 pozycje tylko-CI; R3 ma nowa bramke szybka engine-inputs-clippy (44,9 s) i 5 pozycji tylko-CI.

## TESTY

- `node --test tools/bramki-przed-push.test.mjs`: 41 pass, 0 fail (przed runda: 34 pass; +7 testow: zalezny crate bez bramki, K5 plik spike, Tylko CI x2, K2 parser, K2 jobow, summary CI-only; K5 engine_inputs przepisany).
- Mutacje mapy (kopia pliku, przywracanie, cmp OK): M1 (src-tauri-clippy bez gpu3d) CZERWONY K2 jobow; M2 (bez rozbieznosci parity_suite) CZERWONY K2 jobow; M3 (engine-inputs-clippy poza rust-lint lokalne) CZERWONY K2 jobow; M4 (tauri-gpu3d bez tylkoCI) CZERWONE 2 testy (wpis workflow i Tylko CI); M5 (przeterminowana rozbieznosc) CZERWONY K2 jobow; M6 (renderer-clippy bez gpu) CZERWONY K2 jobow.
- Realne bramki (runGate, prywatny cargo, zimny katalog, usuniety po biegu): engine-inputs-clippy ZIELONA real 44,2 s / user 48,5 s; src-tauri-clippy NIE SPRAWDZONO (brak src-tauri/frontend-v2/dist); frontend-v2-typecheck NIE SPRAWDZONO (brak node_modules).
- `node tools/bramki-przed-push.mjs --plan --base HEAD`: exit 0, sekcja "Tylko CI" obecna.
- `git diff --check` dla zmian w tools/: czysto. Znaki spoza ASCII w dodanych liniach tools/: 0.
- K7 (tabela w 10-operator-r1.md):

| Zakres (head / baza) | Szybkie bramki (wynik, real / user s) | Dlugie / tylko CI (NIE URUCHOMIONO) | Wynik | Wall s | exit |
|---|---|---|---|---|---|
| R1: 7369a34ba / 6f5b3c098 | git-diff-check ZIELONA 0,8; i18n-kod-en ZIELONA 0,1; bridge-contract-engine CZERWONA 259,0 / 509,6; frontend-v2-typecheck NIE SPRAWDZONO | dlugie: bridge-contract-cjs, src-tauri-clippy; tylko CI: frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, tauri-windows-check.yml | CZERWONA (bridge_contract, K3 dziala) | 260,9 | 1 |
| R2: d4df7c63b / e03524244 | git-diff-check ZIELONA 0,2 | brak | ZIELONA | 0,6 | 0 |
| R3: 4ef41dfb5 / 992fa0757 | git-diff-check ZIELONA 0,6; i18n-kod-en ZIELONA 0,1; bridge-contract-engine ZIELONA 193,7 / 427,7; engine-inputs-clippy ZIELONA 44,9 / 48,5; frontend-v2-typecheck NIE SPRAWDZONO | dlugie: bridge-contract-cjs, engine-clippy, engine-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy; tylko CI: frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, tauri-windows-check.yml | NIEPELNY (frontend nie sprawdzony) | 240,2 (user 477,7) | 2 |

Warunki pomiaru tabeli Operatora: 4 rdzenie, maszyna wspoldzielona z innymi tematami, obciazenie 1 min 2,98-5,72 wg naglowkow i linii bramek; cargo w katalogach zimnych (domyslny katalog tymczasowy skryptu, bez `--cel-cargo`), osobnych dla kazdego zakresu, usuwanych po biegu.

K7 z obciazeniem, stanem cache i pomiarem finalnym FC obok czasow Operatora (korekta r3, zarzut 5 Final Control r2):
- Pomiar FC: logi `fc-k7-R1/R2/R3-run.txt` i `fc-k7-R*-plan.txt` w scratchpad; ten sam kod (commit tematu), te same bazy, te same zakresy co u Operatora.
- Rdzenie: 4 we wszystkich przebiegach (naglowek `rdzenie 4`).
- Obciazenie 1 min: pierwsza liczba = naglowek przebiegu (start), dalej = w chwili linii danej bramki.
- Cache cargo: zimny w obu pomiarach (katalog tworzony i usuwany przez skrypt dla kazdego biegu, nie wspoldzielony).

| Zakres (head / baza) | Przebieg | Wynik / exit | bridge-contract-engine real / user s | engine-inputs-clippy real / user s | git-diff-check real s | Wall s | Obciazenie 1 min: start / przy bramce bridge / przy bramce engine-inputs |
|---|---|---|---|---|---|---|---|
| R1: 7369a34ba / 6f5b3c098 | Operator | CZERWONA / 1 | 259,0 / 509,6 | - | 0,8 | 260,9 | 3,62 / 3,45 / - |
| R1 | FC (finalny) | CZERWONA / 1 | 335,2 / 477,3 | - | 0,0 | 335,6 | 1,40 / 9,22 / - |
| R2: d4df7c63b / e03524244 | Operator | ZIELONA / 0 | - | - | 0,2 | 0,6 | 3,25 / - / - |
| R2 | FC (finalny) | ZIELONA / 0 | - | - | 0,0 | 0,1 | 1,52 / - / - |
| R3: 4ef41dfb5 / 992fa0757 | Operator | NIEPELNY / 2 | 193,7 / 427,7 | 44,9 / 48,5 | 0,6 | 240,2 (user 477,7) | 3,15 / 5,72 / 5,46 |
| R3 | FC (finalny) | NIEPELNY / 2 | 304,7 / 480,9 | 41,9 / 44,9 | 0,0 | 347,1 | 9,22 / 8,47 / 6,55 |

Wnioski z tabeli:
- Czas bramki bridge-contract-engine: 193,7-335,2 s real w czterech przebiegach (R1 i R3, Operator i FC). Rozrzut jest zgodny z obciazeniem maszyny (1 min 1,40-9,22 na 4 rdzeniach) i nie jest zmiana kodu. Tych liczb nie wolno uzywac jako progu czasu ani jako dowodu wydajnosci.
- Wyzwalacz dispatchu mowi, ze test trwa ponizej minuty. Pomiar tego nie potwierdza: 3-6 min na 4 rdzeniach. Dzial powinien to wiedziec przed planowaniem czasu bramki.
- R3 nie jest zielony w obu pomiarach: frontend-v2-typecheck NIE SPRAWDZONO (brak node_modules), exit 2.

## BLOKADY

- Zarzut 4: DO DECYZJI CZLOWIEKA (patrz odpowiedz 4). Nie blokuje pozostalych zarzutow.
- Stopka commita: uzyto Co-Authored-By z konfiguracji sesji (Claude Haiku 5.5) zamiast linii `Claude <noreply@anthropic.com>` z dispatchu. Taka sama rozbieznosc jak w Operatorze r2; decyzja orkiestratora. Linia Claude-Session zachowana.
- Obserwacja poza zakresem (z Evaluatora r2, NIE weryfikowana ponownie w tej rundzie): bridge_contract byl czerwony na 93a04a60b (Evaluator: 56 passed, 1 FAILED, tests/bridge_contract.rs:1623), a baza tematu 73626cdcf ma te same src-tauri/rust-port. K7 potwierdza: R1 (7369a34ba) czerwony na tym tescie, R3 (4ef41dfb5, przodek bazy) zielony. Dzial powinien wiedziec o tym przed uzyciem bramki jako dowodu zielonego stanu wip.
- Skutek uboczny (zglaszam jawnie): `git worktree prune` wykonany po sprzataniu moich worktree usunal wpisy administracyjne dwoch cudzych worktree, ktorych katalogi juz nie istnialy (fc-4-TEKSTY-SILNIK-20261224-r4, fc-base-8db48a40). Katalogow nie usuwalem; worktree wt-repin-ui3b i wt-teksty-silnik nie byly ruszane.
- Srodowisko: frontend-v2 bez node_modules i dist; szybkie bramki frontendu i src-tauri zglaszaja NIE SPRAWDZONO, nie zielone. Brak uruchomienia natywnej aplikacji Tauri.

RUNDY: 2/5. Poprzedni werdykt: Evaluator r2 FAIL (zarzuty 1-5). Ta runda: zarzuty 1, 2, 3, 5 przyjete i naprawione z dowodem; zarzut 4 do decyzji.
DECYZJA WYMAGANA: tak, w zakresie zarzutu 4 (progu K2 dla wyjatkow sciezkowych hybrydowego workflow). Nie blokuje Evaluatora r3 ani Final Control na reszcie.
NASTEPNY KROK: Evaluator r3 na nowym commicie w swiezym worktree (sprawdzenie odpowiedzi 1-3 i 5 oraz testu jobow); potem Final Control r3, ktory rozstrzyga zarzut 4 albo kieruje go do wlasciciela.
DEPLOY/PUSH: NIE WYKONANO
