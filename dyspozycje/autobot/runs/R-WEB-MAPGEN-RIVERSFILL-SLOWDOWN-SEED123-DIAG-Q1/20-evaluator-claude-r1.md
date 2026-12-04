# R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: niezależna ocena kandydata c25753f19 (raport diagnostyczny Operatora; baza 86932f8fd) — czy A/B rozstrzygnięte z dowodem.
ZMIANY-COMMIT: kandydat c25753f19 zmienia WYŁĄCZNIE dyspozycje/autobot/runs/R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1/ (10-operator-claude.md + 13 plików evidence/). `git diff --name-only 86932f8fd..c25753f19`: zero plików w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/. Allowlista OK; brak osłabionych testów (testów nie dotknięto); brak zmian logiki gry.
TESTY: Bramki (tsc, logic, tech-tree, ...) nie dotyczą — brak zmiany kodu; NIE URUCHOMIONO (uzasadnione). Zweryfikowane niezależnie:
- Surowy skan (evidence/scan-*.jsonl, 40+40 wierszy, 20 ziaren × ziemia/kontynenty, Standardowy, rivers medium): mediany riversFill ziemia baza 13 590 / kand. 17 451 ms; kontynenty baza 30 503 / kand. 29 496 ms — zgodne z raportem. Baza >3× mediany: tylko ziemia@9 = 177 754 ms (13,1×). Kandydat >3× mediany bazy: ziemia@123 271 228 (20,0×), kontynenty@123 525 167 (17,2×), ziemia@6 3,7×, @9 3,3×, @15 3,8×. Zgodne z §5 raportu. Hash baza vs kandydat różny dla wszystkich 40 par (zmiana świata — zgodnie z oczekiwaniem).
- Ślad trace-cand-ziemia-123: pierwsze wywołanie enforce 5 rund z postępem (61→50), od wywołania 2 ta sama łata 50 heksów, anySuccess=false — zgodne z §4.
- Kod gen-helpers.ts 10978–11112: enforceMaxDryLowlandPatches przy każdym wywołaniu ponawia tryForceCellRiverConnection/tryForceRiverThroughDryPatch/trySubdivideDryPatch na nadal nadmiernej łacie (do 40 kandydatów, 12 przy largeMapPerf) bez pamięci nieudanej próby — mechanizm opisany przez Operatora jest wiarygodny.
- Powtórzenie pomiaru czasu (ziemia@123, ~5 min na wariant) i profil NIE WYKONANE przeze mnie (NIE_ZMIERZONO); polegam na surowych jsonl + śladzie.

ZARZUTY (nie są werdyktem końcowym):
1. Kryterium binarne „wykres/tabela czasu riversFill (ziarno × baza × kandydat)”: w raporcie brak tabeli ziarno×baza×kandydat; są tylko mediany i lista odstających, tabela istnieje jedynie jako surowy jsonl (evidence/scan-*.jsonl). Braki formalne, dane są.
2. Dispatch pkt (4) każe zaimplementować minimalną poprawkę, jeśli przyczyna jednoznaczna i lokalna; raport §6 uznaje mechanizm za jednoznaczny, a mimo to kodu nie zmienia, uzasadniając tym, że poprawka wymaga zmiany strumienia rand. Teza „wymaga zmiany strumienia rand” jest nieudowodniona (nie wykonano prototypu ani pomiaru; tryForceRiverThroughDryPatch używa ctx.rand do tie-breaku, więc pominięcie ponowień rzeczywiście zmienia strumień — ale to założenie, nie pomiar). Skutek: kryteria zmiany kodu (≤3× mediany, A=B, ±10% rzek) NIE ZMIERZONE; temat zamknięty samą diagnozą.
3. Rozstrzygnięcie B opiera się na jednym wolnym ziarnie bazy (ziemia@9) w 20 ziarnach; kontynenty na bazie nie mają żadnego odstającego. Wystarczy do kryterium „baza ma własne wolne ziarno >5×”, ale częstość patologii na bazie (1/20 ziemia, 0/20 kontynenty) vs kandydat (1/20 ziemia, 1/20 kontynenty) jest zbyt mała, by orzekać o różnicy w częstości; wniosek „A tylko wyzwalacz” jest OK jakościowo, nie ilościowo. Ponadto trzy ziarna kandydata ziemia@6/9/15 są 3,3–3,8× mediany bazy i mediana kandydata na ziemi jest o ~28% wyższa (17 451 vs 13 590) — nieanalizowane, mogą wskazywać łagodniejszą wersję tej samej patologii.
4. Brak powtórzeń per para ziarno/typ w skanie (po 1 przebiegu); Operator sam podaje rozrzut ±10% — dla odstających nieistotne, dla progu 3–4× ziaren 6/9/15 istotne.
5. Reguła testowania „poziom maksymalny”: mierzono rivers=medium (zgodnie z dispatchem), poziom high i inne typy map (pangea, małe) NIE ZMIERZONE; Operator to jawnie zapisał (§8). Uwaga formalna.
6. Dispatch wskazywał narzędzie map-gen-regression-sections.cjs (kopia w salvage-wip / commit 5692ef970); Operator nie odtworzył repro tym narzędziem, użył własnego drivera drv-timing.cjs (uczciwie opisane w §2). W tym worktree narzędzia faktycznie brak (ls gra/tools: tylko map-gen-phase-profile, map-gen-profile, map-gen-regression-test). Odchylenie od polecenia, bez skutku na wniosek.
7. Sformułowanie „ponawia tę samą nieudaną próbę” (§1) jest nieścisłe: kolejne próby różnią się losowym tie-breakiem i losowaniem w trasowaniu (rand), więc nie są literalnie identyczne; zapis w §7 (sygnatura łaty) jest trafniejszy. Drobna nieścisłość opisowa.

Brak zarzutów dotyczących: allowlisty, zmian gry, osłabienia testów, zgodności liczb raportu z surowymi danymi.

BLOKADY: brak (żadna z uwag nie wymaga zmiany wniosku diagnostycznego; wymagany jest tylko osobny temat naprawczy po decyzji Q59).
RUNDY: Evaluator 1/5
NASTĘPNY KROK: Obrona (Haiku) odpowiada na zarzuty 1–7 (zwłaszcza 1: tabela ziarno×baza×kandydat w raporcie; 2: czy można podać pomiar), potem Final Control. Rekomendacja Evaluatora: zamknąć diagnozę, otworzyć temat naprawczy (pominięcie ponowień nieudanej łaty) po Q59.
DEPLOY/PUSH: NIE WYKONANO
