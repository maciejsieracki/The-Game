# R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS (pomiar generatora map; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1
GOAL: porównać generator map przed (baza dc4149b70) i po (kandydat 86932f8fd) poprawce determinizmu SEED1ND r3, na sekcjach <10 min, i opisać skutek dla gracza tak, by Q59 czytał czas i świat razem.

Baza obrony: 5692ef970 (raport 10-operator). Commit narzędzia tej rundy: 49048dc2e. Raport Evaluatora: 86f04fee3.

## Odpowiedzi na zarzuty

### Zarzut 1 — „każda sekcja <10 min” niespełnione na kandydacie — PRZYJMUJĘ CZĘŚCIOWO, reszta ODRZUCAM z dowodem
- PRZYJMUJĘ: `metryki:kontynenty` (medium, cały) trwał 801 s na kandydacie. Dodano podział per ziarno: `metryki:<typ>:<medium|high>@<seedy>`. Zmierzone na kandydacie (high): `@42,777,7,2026` = 307 s łącznie, `@123` = 167 s.
- ODRZUCAM twierdzenie, że narzędzie „nie ma podziału per ziarno”: `siec-doplywy:<rivers>:<typ>@<seed>` istnieje od poprzedniej rundy (evidence/cand-perseed/*.log).
- NIE DA SIĘ ROZWIĄZAĆ narzędziem: pojedyncza generacja `@123` na kandydacie (medium, kontynenty) trwa sama: riversFill 531 s (evidence/cand-perseed, sekcja 617,9 s). Jedna mapa nie dzieli się na mniejsze sekcje. Na bazie ta sama generacja to riversFill 61 s (evidence/base, seed 123). Regresja jest w KODZIE gry (faza riversFill ziarna 123 przy rivers=medium), nie w narzędziu. Naprawa wymaga zmiany gra/src, poza zakresem tego tematu (zapisane jako #294 RIVSLOW).
- Stan kryterium: NIESPEŁNIONE dla dwóch podsekcji medium na ziarnie 123: `siec-doplywy:medium:kontynenty@123` (617,9 s) oraz `metryki:kontynenty:medium@123` (szacunek ~600 s, ta sama generacja; NIE ZMIERZONO osobno). Dla rivers=high na ziarnie 123 kryterium jest SPEŁNIONE (patrz tabela high).

### Zarzut 2 — pomiary przy rivers=medium, maksimum = high — PRZYJMUJĘ, zmierzone
Dodano warianty `:high` i zmierzono baza vs kandydat: `czasy:high`, `determinizm:high`, `pangea:high`, `chat-skarby:high`, `metryki:kontynenty:high` (5 ziaren), `metryki:pangea:high` (5 ziaren). Surowe logi: evidence/base-high i evidence/cand-high.
- Nie zmierzono: forest, desert, relief na wartości high (DensityTier w newGameMapDefaults.ts). Zarzut dotyczył rzek; dla tego tematu rzeki są właściwym suwakiem. Oznaczone NIE ZMIERZONO, nie jako dowód maksimum.
- Chat-skarby zmierzony przy trudności `normal`: asercje (22/16, 70) są zdefiniowane dla Normal. Maksimum trudności NIE ZMIERZONO w tym temacie.

### Zarzut 3 — opis skutku „±10%” zaniża rozrzut rzek — PRZYJMUJĘ
„±10%” dotyczy tylko kontynentów przy rivers=high. Nie dotyczy pangei ani rivers=medium. Pełne liczby poniżej, w sekcji „Skutek dla gracza”.

### Zarzut 4 — etykiety werdyktu pomijają czas — PRZYJMUJĘ
Werdykty łączą teraz świat i czas. Tabela medium ma osobną kolumnę czasu. Q59 należy czytać razem: kandydat nie łamie asercji, zmienia świat, i przy rivers=medium wydłuża generację na ziarnie 123.

## ZMIANY/COMMIT
- gra/tools/map-gen-regression-sections.cjs, commit 49048dc2e (tylko to narzędzie). Zmiany: rejestr wariantów `:high` dla czasy/determinizm/pangea/chat-skarby; `metryki:<typ>:<rivers>` i `metryki:<typ>:<rivers>@<seedy>`; sekcje bez parametru = medium (nazwy bez zmian). Progi i asercje NIE zmienione.
- Logi: runs/R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1/evidence/base-high/*.log i evidence/cand-high/*.log (commit obrony, git add -f).
- Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/.

## Tabela high (rivers=high, maksimum): baza dc4149b70 vs kandydat 86932f8fd

| Sekcja | Baza | Kandydat | Werdykt łączny |
|---|---|---|---|
| czasy:high (seed 42; mała/std/duża) | std 52,3 s, duża 178,4 s; WARN (obie) | std 44,7 s, duża 185,2 s; WARN (obie) | ZMIENIA ŚWIAT BEZ REGRESJI CZASU; WARN przedistniejący |
| determinizm:high | PASS, hash 106784aa, A=B | PASS, hash bc6b875c, A=B | ZMIENIA ŚWIAT; determinizm w przebiegu zachowany |
| pangea:high | FAIL 4/5 (bboxFill 0,874–0,883 ≥ 0,87) | FAIL 4/5, te same wartości co baza | PRZEDISTNIEJĄCE, bez zmiany |
| chat-skarby:high | PASS 70/70 | PASS 70/70 | RÓWNE |
| metryki:kontynenty:high (5 ziaren) | łącznie ~446 s | 307 s (4 ziarna) + 167 s (@123) | ZMIENIA ŚWIAT (rzeki), kształt RÓWNY, czas OK |
| metryki:pangea:high (5 ziaren) | 5 wierszy | 133,6 s | ZMIENIA ŚWIAT (rzeki), kształt RÓWNY |

RiverFill @123 przy high: baza 41,4 s, kandydat 69,7 s (1,7×). Przy medium: baza 61,2 s, kandydat 551,2 s (~9×). Regresja czasu występuje przy rivers=medium, nie przy high.

## Tabela medium (z poprzedniej rundy, z dopiskiem czasu)

| Sekcja | Asercje baza → kandydat | Czas | Werdykt łączny |
|---|---|---|---|
| kontrakt, chat-skarby, rzeki-sciezki medium (wszystkie typy) | PASS → PASS | OK | ZMIENIA ŚWIAT BEZ REGRESJI |
| siec-doplywy medium kontynenty (sekcja) | PASS → PASS | 367 → 846–857 s | ZMIENIA ŚWIAT + REGRESJA CZASU (@123: riversFill 531 s); sekcja >10 min |
| siec-doplywy medium ziemia | PASS → PASS | 142 → 407 s | ZMIENIA ŚWIAT + REGRESJA CZASU (@123 riversFill 15,1 s → 286,7 s) |
| siec-doplywy medium pangea / wyspy a-b-c | PASS → PASS | OK | ZMIENIA ŚWIAT BEZ REGRESJI CZASU |
| pangea (medium) | FAIL 4/5 → FAIL 4/5 | OK | PRZEDISTNIEJĄCE |
| determinizm (medium) | PASS → PASS (A=B) | OK | ZMIENIA ŚWIAT; determinizm zachowany |
| czasy (medium) | WARN 2 → WARN 2 (std 61 → 48 s, duża 146 → 116 s) | OK | ZMIENIA ŚWIAT; WARN przedistniejący |
| metryki:kontynenty (medium, cały) | bez asercji | 801 s (kand.) | ZMIENIA ŚWIAT (rzeki) + REGRESJA CZASU; sekcja >10 min, dopóki nie użyje się podziału @ |

## Skutek dla gracza (słowami gry, poprawione)
- Kształt i wielkość lądu: IDENTYCZNE na bazie i kandydacie. Pangea (high): dominant 1,000, bboxFill 0,874–0,883 i coastRatio 4,12–4,49 jak na bazie. Kontynenty (high): dominant, bboxFill, coastRatio i pokrycie lądu 30% takie same na wszystkich 5 ziarnach.
- Rzeki zmieniają się mocniej, niż napisano wcześniej:
  - kontynenty high, ścieżki rzek: 252→229 (−9%), 210→228 (+9%), 230→225, 223→216, 253→246; główne rzeki 104→109, 140→127.
  - pangea high, ścieżki rzek: seed 7: 85→67 (−21%), główne 50→38 (−24%); seed 777: 79→69 (−13%).
  - pangea medium (poprzednia runda): seed 123 główne 43→57 (+33%), seed 7 główne 53→38 (−28%), ścieżki 80→59 (−26%).
- Słowami gry: poprawka nie zmienia kształtu kontynentów ani Pangei, ale na tych samych ziarnach gracz zobaczy inną sieć rzek. Na Pangei liczba rzek może spaść o jedną czwartą lub wzrosnąć o jedną trzecią, zależnie od ziarna. Na kontynentach zmiana to zwykle kilka do dziesięciu procent.

## BLOKADY
1. Kryterium „każda sekcja <10 min” NIESPEŁNIONE na kandydacie dla rivers=medium, ziarno 123 (sekcja `siec-doplywy:medium:kontynenty@123` 617,9 s; sama generacja 531 s). Narzędzie nie może tego rozbić (jedna mapa). Wymaga zmiany gry (riversFill, #294 RIVSLOW). Odpowiedzialność orkiestratora, poza zakresem tej rundy (zero zmian gra/src).
2. Medium `metryki:kontynenty@123` NIE ZMIERZONO osobno (szacunek jak wyżej).
3. Forest/desert/relief na high NIE ZMIERZONO.

## TESTY / BRAMKI
- `node gra/tools/map-gen-regression-sections.cjs --list`: zawiera nowe nazwy (exit 0).
- czasy:high, determinizm:high, pangea:high, chat-skarby:high, metryki:pangea:high, metryki:kontynenty:high@... na bazie i kandydacie. Surowe liczby z SECTION_RESULT i METRYKA w evidence/base-high i evidence/cand-high.
- Brak npm run build/dev. gra/node_modules zainstalowane tylko przez `npm ci --ignore-scripts` (katalog ignorowany przez git).

## RUNDY
2/5 (obrona po zarzutach Evaluatora).

## NASTĘPNY KROK
1. Orkiestrator: Q59 podejmować z tabelą high i medium razem. Regresja czasu jest przy rivers=medium (ziarno 123); przy rivers=high nie ma regresji czasu (1,7×).
2. Temat #294 RIVSLOW (riversFill ziarno 123, medium): diagnoza przed FALĄ SEED1ND.
3. Sekcja `siec-doplywy:medium:kontynenty@123` pozostaje >10 min do czasu zmiany gry.

DEPLOY/PUSH: NIE WYKONANO
