# 20-evaluator-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 3/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Halo wokół drzew głównych zawężone do samych pól drzew (Q53=A); limit 7 nie osłabiony; czas nie jest bramką (Q54=A).
ZMIANY-COMMIT: oceniany kandydat fe933e554 (baza 8063aa973). Allowlista OK: `git diff --name-only` = gra/src/map/gen-helpers.ts, gra/tools/river-coast-streams-q47b-test.cjs, runs/.../10-operator-claude.md. Zmiana kodu = 1 pętla (usunięcie dodawania 6 sąsiadów do treeHalo); brak zmian logiki poza zakresem, brak osłabionych progów.
TESTY (własne, surowe wyjście, worktree na fe933e554, npm ci --ignore-scripts):
- tsc --noEmit: exit 0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- river-tree-proportion --quick: 68 pass / 0 fail (w tym mutacja „tryb drzewa OFF” czerwona)
- river-coast-streams-q47b: 9 pass / 0 fail (A,B×3,C,C2,D,E,F)
- river-mouth-gap-enforce: 4 pass / 0 fail (kontynenty s42 i pangea s7, worst 7)
- Powtórzony pomiar: 168x120 Ziemia s7 (landFraction 0,30, B): rivers=101, worstGap=7, gapOver=[], pokrycie 0,673 — zgodne z tabelą operatora. 84x60 s42 przy landFraction 0,35: rivers=85, pokrycie 0,677 (operator podał 100 / 0,771; operator nie podał landFraction dla 84x60, więc nie odtworzono — rozbieżność wynika prawdopodobnie z innego parametru, NIE ZMIERZONO przy właściwym).
- Własne mutacje: (M-L) RIVER_TREE_SHORT_STREAM_MAX_LEN 8→14: test q47b nadal 9/0 (14 dodatkowych rzek na 84x60 s42) — asercja B (długość 2–8) nie zabija tej mutacji; (M-C) usunięcie linii `if (isLargeMass && path.some(treeHalo...)) continue;`: test nadal 9/0 — asercja C nie jest rozdzielająca (pola drzew i tak są w `occupied`). Kod przywrócony, git status czysty.
BLOKADY: brak (INFRA ok, /tmp/code-sign obecny).
RUNDY: 3/5

## Zarzuty
1. (dispatch r3 pkt 2, KRYTERIUM) Brak renderu Chromium i obejrzanych zrzutów 84x60 s42 oraz 168x120 Ziemia s7 w runs/.../evidence/ — operator zapisał NIE ZMIERZONO. Kryterium binarne r3 wymienia „obejrzane zrzuty”; czytelność krótkich rzek tuż obok dużych (odnogi?) nie oceniona. Dowód: 10-operator-claude.md „Nie wykonano”.
2. (pkt 4) map-gen-regression-test nie uruchomiony; nie ustalono, czy FAIL „Sieć rzek + dopływy” (orphans/tribJunction) jest regresją względem bazy. Dowód: 10-operator-claude.md. Powód operatora (zakaz run_in_background) nie zwalnia z dispatchu — dispatch r3 wprost wymaga nohup.
3. (pkt 5) Mutacja M-B (limit 2–8) nadal nieubita — operator „NIE ZMIERZONO”, nie przeszukał 20 ziaren ani nie dodał testu jednostkowego. Mój dowód: zmiana stałej 8→14 nie czerwieni testu q47b (9/0).
4. (kryterium r3) Asercja C jest nierozdzielająca (usunięcie reguły treeHalo nie czerwieni testu) — kryterium żądało „czerwony przy cofniętej regule i przy usuniętym B”; cofnięcie do starej reguły (sąsiedztwo) jest wykrywane tylko przez C2 (operator pokazał M-S; nie powtórzono, ale C2 jest sensowne: 3 rzeki obok drzew). Usunięcie B wykrywa A/F. Zarzut częściowy.
5. Raport operatora nie zawiera pozostałych testów bramkowych zmierzonych przez niego (logic, tech-tree itd. = NIE ZMIERZONO); ja je zmierzyłem — wszystkie zielone, więc to tylko uwaga proceduralna.
6. Luka dispatchu: brak parametru landFraction dla 84x60 w tabeli operatora — tabela 84x60 nieodtwarzalna 1:1.

## Ocena
Zmiana kodu minimalna, poprawna, deterministyczna; wszystkie bramki i testy rzek zielone, limit 7 spełniony (gapOver=[] w moim pomiarze Ziemi, 4/4 testu gap). Główne luki to niewykonane elementy dispatchu (zrzuty, regresja generatora, mutacja M-B) oraz koszt: pokrycie siatki Ziemi s7 spada 0,846→0,673 (decyzja właściciela/FC).

UWAGI-DLA-ORKIESTRATORA: interpretacja „pole rzeki głównej” = wszystkie drzewa (main/medium/tributary) — założenie operatora, do potwierdzenia; stare zapisy bez mapSnapshot dostają inną sieć rzek (z r2); zrzuty i map-gen-regression-test warto zlecić jako osobną rundę/FC przed deployem.
NASTĘPNY KROK: Obrona (HAIKU) na zarzuty 1–4, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
