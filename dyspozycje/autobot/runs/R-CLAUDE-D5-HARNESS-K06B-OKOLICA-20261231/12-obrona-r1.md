# 12-obrona-r1 — R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231
GOAL: Poz. 190: karta okolicy (buildOkolicaDetailCard) w run-k06b-units rzuca TypeError "trim" po obu stronach (pin i port), więc harness porównuje ją tylko częściowo. Harness ma porównywać kartę w całości.
ZMIANY/COMMIT: ostatni commit gałęzi claude-wip/d5-okol (poprawka Obrony r1 na bazie 44537978991937237112a0a17d9f7795076b17e8). Allowlista: `src-tauri/frontend-v2/tools/dom-harness/run-k06b-units.mjs` (1 linia: fixture city2, clickHint) oraz katalog runu (`12-obrona-r1.md`). Port (`src/ui/cityPanel/k06b-garnizon.ts`), `gra/`, `k-odstepstwa.mjs` bez zmian. Plik `11-evaluator-r1.md` nie jest mój i nie został dodany do commita. Brak push, merge, PR.

Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md, ZNALEZISKA pkt 1):

1. PRZYJMUJĘ (clickHint) — zarzut trafny w części dotyczącej tekstu „~8 pól”. Dowód: dla Rwork=1, borderR=1 formuła z pinu daje `1 + 3*1*(1+1) + ringsTiles(1,1)` = 7 + 12 = 19 pól (`9b019a7d8:gra/src/ui/cityPanel.ts:10378` i `:10462`; `ringsTiles` w `9b019a7d8:gra/src/ui/cityPanel.ts:9867-9871`: `6*(R+k)` dla k=1..rings, czyli 6*(1+1)=12). Poprawka: `run-k06b-units.mjs:214` — `clickHint` dla city2 zapisany jako szablon z wyliczeniem formuły: `` `Pełny zasięg (~${1 + 3 * 1 * (1 + 1) + 6 * (1 + 1)} pól) na mapie świata. Klik heks = przypisz/zabierz pracownika.` `` (dawniej `'Pełny zasięg (~8 pól) na mapie świata. Klik heks = przypisz/zabierz pracownika.'`). Wynik po poprawce: 19 pól, zgodnie z formułą. Dowód wykonania: harness z pinem 9b019a7d8 → EXIT 0, `comparisons 28`, `diffs 0`, `units 20`, `"pinFile": "gra/src/ui/cityPanel.ts (9b019a7d8)"`, brak śladu `trim` w logu (`/tmp/claude-0/s/978716030049/scratchpad/okol-k06b.log`).

   Część zarzutu o `tilesInRange 7` — ODRZUCAM (ta część). Dowód: produkcyjny `tilesInRange` to `1 + 3 * Rwork * (Rwork + 1)` (`9b019a7d8:gra/src/ui/cityPanel.ts:10365`), czyli dla Rwork=1 wynosi 1 + 3*1*2 = 7. Wartość `tilesInRange: 7` w fixture jest więc zgodna z produkcją. Pole `tilesInRange` nie zawiera pierścieni kultury (te są w `total`/„Pełny zasięg”), więc nie wymaga zmiany. Zmieniono wyłącznie tekst clickHint.

DOWÓD K2 (mutacja w dalszej części karty, nie przeżywa już):
- Mutant: `k06b-garnizon.ts:273` `clickHint.trim()` → `clickHint.trim() + ' MUTANT-NOTE'`.
- Z poprawionym harnessem: EXIT 1, `diffs 2` (DIFF buildOkolicaDetailCard, pola=log). Log: `/tmp/claude-0/s/978716030049/scratchpad/okol-k06b-mut.log`.
- Port przywrócony kopią (`cmp` z backupem OK), ponowny przebieg: EXIT 0, `diffs 0`.

TESTY:
- K1 (brak TypeError, pełna karta): `node tools/dom-harness/run-k06b-units.mjs --pin-dir /tmp/claude-0/s/978716030049/scratchpad/pin-9b019a7d8` → EXIT 0, comparisons 28, diffs 0, units 20, brak śladu `trim`. Czas: real 0.92 s, user 0.96 s, sys 0.12 s (ten sam stan obciążenia, bez cargo).
- K3: `node --test tools/k-odstepstwa.test.mjs tools/check-dom-harness-ci.test.mjs` → tests 34, pass 34, fail 0, EXIT 0.
- K3: `node --test tools/*.test.mjs` → tests 227, pass 222, fail 0, skipped 5, EXIT 0.
- K3: `node tools/check-dom-harness-ci.mjs` → EXIT 0.
- K3: `npm run check` → EXIT 0 (verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0).
- `git diff --check` → czysto.
- Nie uruchamiano cargo ani natywnej aplikacji Tauri (zakres: harness DOM/node). Brak CARGO_TARGET_DIR do usunięcia. Tymczasowy katalog pinu w scratchpadzie usunięty.

UWAGI (nie blokują):
1. Dispatch wskazuje pin web 07d2fbd72 jako punkt odniesienia. Harness obsługuje tylko 9b019a7d8 (K_REV_WEB3), a CI używa 9b019a7d8. Bramki policzono na 9b019a7d8, zgodnie z Operatorem (10-operator-r1.md). To rozbieżność dispatchu z harnessem, nie wada tej poprawki.
2. Pin edb8fb56 (poza zakresem) daje 3 różnice spoza OKOLICA, opisane w 10-operator-r1.md; nie wynikają z tej poprawki.

BLOKADY: brak dla tematu.
RUNDY: 1/10 (Obrona r1 — poprawka tej rundy; następny etap: Evaluator i Final Control).
NASTĘPNY KROK: Evaluator (ponowna ocena K1–K3 i mutacji K2 po poprawce fixture) → Final Control → integracja przez orkiestratora. Bez deployu i pushu.
DEPLOY/PUSH: NIE WYKONANO
