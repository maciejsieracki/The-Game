# R-WEB-GRAFIKA-BRAZ-20261230-G1 — raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G1
GOAL: modele Miecznika, Włócznika i Procarza epoki brązu o jakości co najmniej 5–6/10, w klockowym stylu Roblox jak jednostki kamienia z F1041.

Oba zarzuty Evaluatora są trafne i naprawione. Ocena 5–6/10 nadal należy do właściciela.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — usunąłem oba urwane rzemienie od klapek czapki (dawna `braz-miecznik-opus5.ts:176`, `s.tube(... B.strap ...)` w pętli klapek). Klapki (`:175`) zostały. Na renderach z boków i z 3/4 (przed: 5ee318a62, po: ta poprawka) dawny rzemień kończył się przy żuchwie i przecinał pas brody, a po poprawce nic już pasa brody nie przecina. Widać to w `zrzuty/miecznik-przed-po.png` („bok lewy” i „bok prawy”). Przy klapce nadal widać ciemny pas brody i kosmyki włosów, ale się nie krzyżują.
2. PRZYJMUJĘ — korpus pochwy ma 0,75 zamiast 0,62 (`:92`, `rbox(0.07, 0.75, ...)`, `y: 0.395`), a okucie z kości przeszło na nowy koniec (`:94`, `y: 0.78`). Zwężenie końca zachowuje dawną proporcję (`0.9` zmienione na `0.74`). Pomiar z geometrii modułu, przed → po:
   - korpus: 0,620 (y 0,020–0,640) → 0,750 (y 0,020–0,770), klinga ma 0,72;
   - koniec okucia: 0,695 → 0,825;
   - najniższy punkt pochwy nad ziemią (stopy na y = 0): 0,176 → 0,061 j. modelu.

   Zapas jest mniejszy niż szacowane w zarzucie ok. 0,09, bo liczę też naroża okucia. Pochwa nie dotyka ziemi.

## ZMIANY/COMMIT

Commit: `fe139ae18bbdd923d709005ce4e299dd7e42adfe` (gałąź `claude-wip/braz-G1`, baza rundy `5ee318a622ce02024ae5a8d353096727b5294920`). Ten raport jest w kolejnym commicie.

- `gra/src/render/braz-miecznik-opus5.ts`: tylko dwa punkty powyżej (3 linie dodane, 4 usunięte). Innych plików w `gra/` nie zmieniłem.
- Katalog runu: odświeżone `zrzuty/miecznik-przed-po.png`, `kolory-gracza.png`, `zestawienie-z-kamieniem.png`, `zestawienie-z-kamieniem-kamera-gry.png`, `pomiary/stats.json`, `pomiary/crowd.json`. Dołączony do commita `11-evaluator-r1.md` (był nieśledzony).

## TESTY

Zależności: `npm ci` z `gra/package-lock.json` w scratchpadzie, tymczasowy link `gra/node_modules` usunięty po bramkach.

- `tsc --noEmit -p tsconfig.json` w `gra/`: EXIT 0.
- Po poprawce, wszystkie EXIT 0: `small-part-lod` 24/0, `unit-renderer-overlay-sync` 17/0, `commander-star-emblem` 12/0, `unit-info-card-contract` 23/0, `memory-static-geometry-pool` (z `--gra`) 18/0, `memory-unit-static-merge` 9/0, `unit-owner-emblem-ring-civ-color` 15/0, `memory-static-model-pool-pixel` 6/0, `memory-static-material-pool-pixel` 7/0, `merge-decor-no-regress` 49/0, `unit-context-card` 29/0, `render-unit-sharpness-guard` PASS, `unit-deferred-reveal-dim-real-render` 19/0.
- `git diff --check`: czysto.
- Harness (Chromium, swiftshader; kopia w scratchpadzie z poprawionymi ścieżkami, „przed” = 3d8a1cb4a):
  - Miecznik z bliska: 24738 → 24626 trójkątów (różnica to usunięte rzemienie), z daleka bez zmian 9221, 3 draw calle;
  - Włócznik i Procarz: liczby bez zmian;
  - scena 200 żetonów: odległość 9 — 416 draw calli, 1 263 968 trójkątów; odległość 20 — 534 i 1 612 808.
- Nie powtarzałem: `map-models-scale-2x` i `unit-card-3d-preview-coverage` (według Evaluatora czerwone tak samo na bazie).
- Gra uruchomiona, aplikacja natywna, GPU: NIE_ZMIERZONO.
- Nie uruchamiałem `npm run build` ani `npm run dev`. Cargo nie było potrzebne.

## Uwagi

- Uwagi Evaluatora „nie wymagają naprawy w tej rundzie” (czas pierwszego zbudowania, hełm Włócznika, cienki miecz, ścieżki w harnessie) zostawiłem bez zmian.
- `render-unit-sharpness-guard` zostawia w `gra/` pliki `guard-entry.ts` i `guard-bundle.cjs`; usunąłem je po przebiegu.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control, potem ocena zrzutów przez właściciela.
DEPLOY/PUSH: NIE WYKONANO.
