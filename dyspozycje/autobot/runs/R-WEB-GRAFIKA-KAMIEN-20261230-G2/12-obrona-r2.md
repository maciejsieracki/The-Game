# Obrona, runda 2 — R-WEB-GRAFIKA-KAMIEN-20261230-G2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G2
GOAL: Chaska, Estólica, Oszczepnik Zulu i Taran mają w grze webowej grafikę na poziomie wzorcowego wojownika.

## ZMIANY/COMMIT

Commit `82a69f8dc9c69310d0fbe959d28c02fd308fdf6b` (gałąź lokalna `wip-gk-G2`, na bazie `ebdcba9b0`, worktree `/tmp/claude-0/s/652261097068/gk-G2`). Tylko allowlista: `kamien-inka-opus5.ts`, `kamien-zulu-taran-opus5.ts`, `kamien-avatar-g2.ts`. Commit ma na końcu tylko linię `Claude-Session` (wg zlecenia).

- **U1 (obowiązkowe), naprawione.** Kołczan z dwoma pociskami: `qBase` (-0,052; 0,200; -0,100) -> (0,012; 0,200; -0,104), `qDir.x` 0,42 -> 0,50. Wylot jest teraz za lewym barkiem, obok kucyka. Kucyk bez zmian.
- **N1.** Wargi przy grymasie (Chaska) w kolorze cienia skóry (istniejący materiał, bez nowego draw calla), górna węższa (nowe opcjonalne `FaceStyle.lipHalf`; Zulu bez zmian).
- **N2.** Rzemień płaszcza Zulu poprowadzony przy torsie, pod kołnierzem koralików; góra w futrze naramiennika, oba końce w pasie. Luźnej pętli z profilu nie ma.
- **N3.** Miotacz z oszczepem odchylony bardziej na zewnątrz (`aDir` (-0,13; 0,09; 1) -> (-0,28; 0,14; 1)); od przodu widać drzewce z grotem.

## TESTY

Harness poza repo (esbuild + three-mesh-bvh + Playwright/Chromium, `scratchpad/obr-g2`), te same znaczniki sekcji co u Evaluatora; „przed” = `ebdcba9b0`, „po” = treść commita. Bez `npm run build/dev`.

Przecięcia trójkątów (liczba par meshy):

| Para | przed | po |
|---|---|---|
| Estólica: kucyk × kołczan | 9 | 0 |
| Estólica: kucyk × pociski kołczanu | 4 | 0 |
| Estólica: kołczan/pociski × głowa, ręce, naramiennik, pozostałe sekcje | 0 | 0 |
| Zulu: rzemień × kołnierz koralików | 5 | 0 |
| Zulu: rzemień × głowa | 1 | 0 |
| Zulu: rzemień × nagi tors | 10 | 12 (zamierzone: rzemień leży na ciele) |
| Zulu: rzemień × nogi | 0 | 1 (koniec rzemienia w obrębie pasa; na zrzutach niewidoczne) |

Pozostałe liczby par u wszystkich czterech jednostek bez zmian (przed/po), nowych przecięć broni nie ma.

- Kucyk ↔ kołczan: min. odstęp 0,0102; kucyk ↔ pociski: 0,0273; wierzchołków kucyka wewnątrz walca kołczanu: 0.
- Czubek Estóliki 0,737 (< 0,772); Chaska 0,747, Zulu 0,727, Taran 0,638. NaN: 0, błędne normalne: 0.
- Trójkąty: Chaska 31296, Estólica 29260, Taran 28906 bez zmian; Zulu 31854 -> 31998. Meshe po scaleniu bez zmian (19/17/13/13).
- Promień Estóliki 0,291 -> 0,309 (odchylony miotacz), mniej niż Taran (0,328).
- `tsc --noEmit -p .` na kopii `gra` po `npm ci`: rc=0.
- `memory-static-geometry-pool-test --gra` 18/0, `material-pool-pixel` 7/0, `model-pool-pixel` 6/0, `memory-unit-static-merge-test` 9/0, `small-part-lod-test` 24/0.
- `unit-card-3d-preview-coverage-test`: rc=1 (brak loadera `.webp` w esbuild, pliki spoza tematu; błąd zastany).
- `git diff --check`: czysto.
- Zrzuty: `zrzuty/obrona-r2-estolica-tyl-zbl.png` (te same widoki co `eval-r1-…`), `-tyl.png` (kąt 40-52°), `-przod.png`, `obrona-r2-zulu.png`, `obrona-r2-chaska-twarz.png`.

## Uwagi

- Koszt klatki nie był mierzony ponownie (zmiana to +144 trójkąty u Zulu). Koszt na GPU: NIE_ZMIERZONO.
- Zrzuty pochodzą z harnessu, nie z uruchomionej gry.
- Starsze zrzuty `*-po.png` Operatora pokazują stan sprzed tej rundy.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator / Final Control
DEPLOY/PUSH: NIE WYKONANO
