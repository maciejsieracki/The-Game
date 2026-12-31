# 10-operator-r1 — R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231
GOAL: Kod i komunikaty tools/ignorowane-testy.mjs oraz tools/ignorowane-testy.test.mjs po angielsku, zachowanie bez zmian. KOD-EN na obu plikach: 0 ostrzeżeń.
ZMIANY/COMMIT: commit 2bbe0947db (branch claude-wip/d5-ignor-en, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ignor-en), 2 pliki: tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs. Raport (ten plik) w commicie końcowym tej rundy. Allowlista zachowana: nie zmieniono gra/, workflow, listy JSON ani żadnego innego pliku.

## Zakres zmian

- Przetłumaczone na angielski: nazwy funkcji, stałych, zmiennych i pól obiektów wewnętrznych (np. `czytajAtrybuty` → `readAttributes`, `znajdzIgnorowane` → `findIgnored`, `porownaj` → `compareWithList`, `ocenWynik` → `judgeResult`, `straznik` → `guard`, `uruchomWszystkie` → `runAll`, `wynik` → `result`, `kod` → `code`), komentarze, komunikaty dla ludzi (błędy, sekcja Step Summary, nagłówki tabel) i nazwy testów w pliku testowym.
- Zachowane (K2, uzasadnienie): flagi CLI `--straznik`, `--uruchom`, `--grupy`, `--grupa`, `--tylko`, `--root` (wołane przez `.github/workflows/tauri-gpu3d.yml` i `tools/bramki-przed-push.map.json`); nazwa zadania `ignorowane` (`JOB_IGNOROWANE`, czytane z workflow); nazwy plików (`tools/ignorowane-testy-lista.json`, `.github/workflows/tauri-gpu3d.yml`); klucze pól wpisu listy JSON: `plik`, `funkcja`, `pelnaNazwa`, `powod`, `dzial`, `srodowisko`, `zapisuje`, `limitSekund`, `opis`, `gpu`, `profil`, `cel`, `feature`, `crate`, `id` oraz tablica `testy` (czytane przez `loadList` i przez test sprawdzający pola wpisu); wartości w liście JSON (teksty `opis`/`powod`, pisane po polsku) — plik listy nie jest w allowliście i nie jest sprawdzany przez KOD-EN dla `.mjs`; literały libtest/cargo (`running 1 test`, `test result: ok. 1 passed; 0 failed;`, `SKIPPED`, `TIME real`, `Compiling`), bo ich zmiana zepsułaby wykrywanie wyniku.
- Zachowanie: bez zmian logiki. Te same progi, te same kody wyjścia (0/1/2, TIMEOUT 124/137), ten sam format wpisu listy i ten sam kształt sekcji Step Summary (tylko etykiety po angielsku: `result`, `reason`, `proof`, `cut N measurement lines`, `Running now:`).
- Nieprzestrzeganie K2 w jednym miejscu: nie ma. Nie zmieniono workflow, więc wywołania są nietknięte (K3).

## Pomiar PRZED i PO (K1)

PRZED (base 38e8e9e9, head 774b39e884, stan przed tą rundą):
- `node tools/i18n/check-new-code-en.mjs --base 38e8e9e9 --head 774b39e884 --repo .`: rc 0, `0 hit(s); 22 warning(s); 25539 in-scope added line(s) in 182 file(s)`.
- Podział: 16 ostrzeżeń w `tools/ignorowane-testy.mjs`, 6 w `tools/ignorowane-testy.test.mjs`.

PO (base 38e8e9e9, head 2bbe0947db):
- rc 0, `0 hit(s); 0 warning(s); 25541 in-scope added line(s) in 182 file(s)`.

PO (base 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7, K4):
- rc 0, `0 hit(s); 0 warning(s); 710 in-scope added line(s) in 2 file(s)`.

Uwaga do rozbieżności liczby: 00-dispatch podawał „poz. 110 policzyła 42”, a w obronie r3 padło „43 warning(s)” (commity 2c84f68d1e, d97d58886d, 18a4bea365). Pomiar tej rundy na tym samym bazie 38e8e9e9 i na stanie 774b39e884 daje 22. Różnica wynika z innego zestawu commitów w pomiarze; nie rozstrzygam jej tutaj. Dla oceny zamknięcia liczy się: przed 22, po 0.

## TESTY

- `node --test tools/ignorowane-testy.test.mjs`: 52/52 zielone. Liczba testów taka sama jak w 774b39e884 (52), żaden test nie został usunięty ani dodany.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 767/767 zielone, 0 fail.
- `node tools/ignorowane-testy.mjs --straznik`: rc 0, `OK: 17 #[ignore] in the source, 17 list entries, all with a reason`. (Liczba 17 to stan tej gałęzi, nie wynik tej rundy.)
- `node tools/ignorowane-testy.mjs --grupy`: 5 kluczy grup, JSON jak przed zmianą.
- `node tools/ignorowane-testy.mjs --uruchom --tylko T99`: rc 2 (pusty filtr nie jest zielony; zachowane).
- `actionlint .github/workflows/*.yml`: OK (workflow nietknięty).
- `git diff --check`: OK.
- Dowód REGUŁY PRZECIW SAMOOSZUKIWANIU (mutacje w kopii poza worktree, `/tmp/claude-0/s/978716030049/scratchpad/mut-ignor-en`, nie w commicie):
  - mutant 1: wyłączona detekcja zduplikowanej nazwy `if (inCode.has(key))` → czerwony test `compareWithList: two #[ignore] fns with one name ...` (nr 10).
  - mutant 2: wyłączone wykrywanie `SKIPPED` w `judgeResult` → czerwony test `judgeResult: SKIPPED without an adapter is red ...` (nr 18).
  - Testy, które w mutancie czerwienią także przez REPO (workflow niedostępny w kopii), to skutek kopii, nie mutacji.
- Nie uruchomiono `--uruchom` na GPU (brak cargo i adaptera w tej rundzie, zgodnie z dispatchem: bez natywnej aplikacji Tauri).
- Cargo: nie użyto, więc nie było CARGO_TARGET_DIR do usunięcia. npm ci nie było potrzebne.

## BLOKADY

Brak.

Uwagi (nie blokują):
- Komentarze i komunikaty w `.github/workflows/tauri-gpu3d.yml` nadal po polsku; poza allowlistą tematu, nie zmieniano.
- Teksty `opis` i `powod` w `tools/ignorowane-testy-lista.json` nadal po polsku (dane, nie kod; poza allowlistą).

## RUNDY

1/10. Bez rund korekcyjnych.

## NASTĘPNY KROK

Evaluator: sprawdzić commit 2bbe0947db i commit raportu (allowlista, K1 22→0, K2 zachowania i klucze, K3 workflow nietknięty, K4 testy/actionlint/diff-check). Brak pushu, merge i PR (zgodnie z dispatchem).

DEPLOY/PUSH: NIE WYKONANO
