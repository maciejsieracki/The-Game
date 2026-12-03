# 10-operator-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Wariant B (decyzja Q47=B): na lądach od 57 pól dołożyć krótkie rzeki do morza (poza hierarchią 1:4:16), bez osłabiania limitu 7 pól i bez zmiany drzew głównych.
ZMIANY-COMMIT: kod `41858759e` (na bazie origin/main `4aadd3f01`). Raport: ten commit. Zmienione: `gra/src/map/gen-helpers.ts` (przeniesienie Q40=C + wariant B w `enforceRiverTreeParentRatio` i `coveredCoastalKeysFromMainRivers`), `gra/src/map/riverGenSwitch.ts` (wyłącznik `setRiverCoastStreamsLargeOverride`), `gra/src/map/generator.ts`, nowe/przeniesione `gra/tools/river-*.cjs` z gałęzi Codexa (tylko gra/), `gra/tools/river-tree-proportion-test.cjs` (kontrakt short: 8+ zamiast 8–56, ujście wg reguły generatora), nowe `gra/tools/river-coast-streams-q47b-test.cjs`, `gra/tools/river-q47b-measure.cjs`. Brak zmian w gra/data, WERSJE.md, gra-robocza/, rust-port/.
TESTY:
- `npx tsc --noEmit`: exit 0.
- `river-tree-proportion-test.cjs --quick`: 68 pass / 0 fail (w tym mutacja „tryb drzewa OFF” łamie 1:4:16 — czerwona jak wymagane). Przed zmianą kontraktu short i przed poprawką po przycięciu: 60/8 i 66/2 (patrz niżej).
- `river-coast-streams-q47b-test.cjs` (84x60 kontynenty s42): 8 pass / 0 fail — A: 35 dodatkowych krótkich rzek na lądach 57+; B: długość 2–8, kroki sąsiednie, koniec przy morzu oceanicznym, start na lądzie masy; C: 0 heksów na drzewach głównych i w ich sąsiedztwie; D: 0 wspólnych heksów z innymi rzekami; E: determinizm (dwa generowania identyczne); F: z wyłączonym wariantem B — 0 dodatkowych rzek na lądach 57+ (czerwone dla A bez B).
- `river-mouth-gap-enforce-test.cjs` (168x120, gęstość średnia, jak w teście bazowym): 2 pass / 2 fail — kontynenty s42: 2 lądy przekraczają limit (2005 pól: odstęp 8; 1011 pól: odstęp 13), najgorszy 13 (baza: 11 lądów, najgorszy 112); pangea s7: 1 ląd (7056 pól), odstęp 13 (baza: 22). Asercja „0 main-ów z ogonem wodnym > 5” zielona. Limit 7 NIE został osiągnięty; test NIE został osłabiony.
- Pomiary (tabela poniżej): 168x120 i 84x60, gęstość rzek „wysoka” (najwyższy poziom tieru `rivers: high`), 3 powtórzenia, mediana czasu.
- Nie zmierzono: wygląd i odczucie w grze w przeglądarce; wydajność w przeglądarce; poziom „maksymalny” gęstości w teście bramki (użyto tieru `medium`, jak w teście bazowym).

Definicje użyte w pomiarach (własne, nie z poprzednich raportów):
- pokrycie = udział bloków 6×6 heksów zawierających ląd, w których leży co najmniej jeden heks rzeki;
- lądy bez rzeki = masy lądu ≥8 bez żadnego heksu rzeki;
- luka = najgorszy odstęp ujść main/short wzdłuż brzegu (funkcja `worstMainRiverCoastMouthGapOnMass`, limit 7 dla tych wymiarów).

Tabela pomiarów (baza = bez Q47=B, B = z wariantem B; gęstość „wysoka”):

| mapa | typ, ziarno | rzek base→B | krótkich base→B (na lądach >56 w B) | luka base→B | lądy >7 base→B | pokrycie base→B | lądy bez rzeki base→B | mediana czasu base→B (ms) |
|---|---|---|---|---|---|---|---|---|
| 84x60 | kontynenty s1 | 32→56 | 4→28 (24) | 83→7 | 4→0 | 0,21→0,55 | 3→0 | 6526→7544 |
| 84x60 | kontynenty s7 | 97→135 | 6→44 (38) | 65→10 | 5→3 | 0,50→0,78 | 2→0 | 5436→6673 |
| 84x60 | kontynenty s42 | 79→127 | 6→54 (48) | 51→14 | 4→2 | 0,48→0,83 | 2→0 | 7059→7442 |
| 84x60 | kontynenty s99 | 33→56 | 6→29 (23) | 78→7 | 5→0 | 0,22→0,66 | 5→1 | 7259→7413 |
| 84x60 | kontynenty s2026 | 33→64 | 9→40 (31) | 73→8 | 5→1 | 0,31→0,64 | 4→0 | 6227→7355 |
| 84x60 | pangea s7 | 162→170 | 0→8 (8) | 27→15 | 1→1 | 0,75→0,84 | 0→0 | 8131→9489 |
| 168x120 | kontynenty s42 | 324→425 | 12→113 (101) | 112→16 | 11→1 | 0,50→0,80 | 7→0 | 52428→68191 |
| 168x120 | ziemia s7 | 67→148 | 8→89 (81) | 122→16 | 3→2 | 0,29→0,85 | 1→0 | 52993→47139 |
| 168x120 | pangea s7 | 530→565 | 0→35 (35) | 35→15 | 1→1 | 0,74→0,85 | 0→0 | 51627→37705 |

Uwagi do czasu: base i B mierzone sekwencyjnie na tej samej maszynie, 3 powtórzenia; rozrzut między powtórzeniami bywa duży (np. pangea 168x120 base 50–57 s). Różnice mieszają się co do znaku (168 kontynenty +30%, ziemia −11%, pangea −27%): NIE_ZMIERZONO stabilnie; nie uznaję tego za dowód ani kosztu, ani zysku czasu.

BLOKADY:
1. Limit odstępu ujść 7 pól NIE jest spełniony na wszystkich lądach. Pozostają: mapa 168x120 kontynenty s42 — 1 ląd (gęstość średnia, test: 2 lądy; 2005 i 1011 pól), pangea s7 — 1 ląd (7056 pól), ziemia s7 — 2 lądy (w pomiarze, nie w teście). Na mapach 84x60 pozostaje 0–3 lądów powyżej limitu. Przyczyna nie jest zbadana. Prawdopodobne: ograniczenie halo drzew głównych i długości 8 heksów, a nie brak miejsca (NIE_ZMIERZONO, nie sprawdzono wariantu bez halo).
2. `river-mouth-gap-enforce-test` pozostaje CZERWONY (to zgodne z dispatchem: „może zostać czerwony na lądach od 57 pól — zgłoś dokładne odstępy”). Nie zielony.
3. Poprawa po odrzuceniu tylko halo nie była mierzona (poza budżetem tej rundy).

RUNDY: 1/5 (operator). Historia wewnątrz rundy: pierwsza wersja testu proporcji 60/8 (kontrakt short 8–56 złamany — zmiana zamierzona, zaktualizowano asercje; plus ujście liczone przed przycięciem — poprawiono: po `trimRiverPathRings` ujście sprawdzane ponownie, co usunęło 2 naruszenia). Po tym: 68/68.

NASTĘPNY KROK: Evaluator (SONNET) i Final Control (SONNET) na kodzie `41858759e` + ten raport. Decyzja właściciela (poza tą rundą): czy przyjąć residualne odstępy 13 (i 16 w pomiarze) jak w opcji A z FAKTY, czy prowadzić wariant C / test bez halo. Integracja i deploy: dopiero po Final Control, nie w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Pierwszy `git commit` z tą samą gałęzią i `-F /tmp/...` został odrzucony przez strażnika worktree; commit wykonano prostą formą z `-m`. Commit `41858759e` nie zawiera treści opisowej poza tytułem i trailerami (opis jest w tym raporcie).
- Zmiana w `coveredCoastalKeysFromMainRivers` (usunięty górny limit 56 dla krótkich cieków) i w `enforceRiverTreeParentRatio` (przycięte ujście) działa dla WSZYSTKICH mas 8+, nie tylko 57+. Wpływ na lądy 8–56 jest widoczny w tabeli (krótkie 8–56 też rosną); hierarchia 1:4:16 jest zielona.
- Nie wykonano pomiaru „poziom maksymalny” gęstości rzek w teście bramki: test bazowy używa `medium`; pomiary tabeli używają `high` (najwyższy tier).
- Pliki tymczasowe `.river-*-bundle.cjs` i `.river-*-entry.ts` w gra/tools są ignorowane przez `.gitignore`. `node_modules` w worktree zainstalowane (npm ci --ignore-scripts); usunąć przy sprzątaniu worktree.
- Dysk: po zakończeniu ok. 7,9 GB wolnego przed startem (sprawdzone).
