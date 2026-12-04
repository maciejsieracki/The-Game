# R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS (pomiar generatora map; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1
GOAL: porównać generator map PRZED (baza dc4149b70) i PO (kandydat 86932f8fd) poprawce determinizmu SEED1ND r3, po podziale map-gen-regression-test.cjs na sekcje, i ustalić, czy kalibracje/asercje generatora nadal przechodzą.

ZMIANY/COMMIT:
- Nowe narzędzie: `gra/tools/map-gen-regression-sections.cjs` (oryginał `map-gen-regression-test.cjs` nietknięty; progi i asercje skopiowane 1:1).
- Commit na gałęzi `R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1-wip`: `6e08ba58d` (pierwsza wersja narzędzia + logi bazy). Commit końcowy (narzędzie z podsekcjami per ziarno, raport, logi kandydata i kontroli): SHA w polu `sha` odpowiedzi.
- Logi: `dyspozycje/autobot/runs/R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1/evidence/{base,cand,cand-perseed,cand-rerun,base-control}/` (pliki `*.log` są w `.gitignore`, dodane `git add -f`).
- Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/.

## Podział na sekcje (cel: każda <10 min na tej maszynie)

Sekcje uruchamiane: `node gra/tools/map-gen-regression-sections.cjs <sekcja>`; `--list` wypisuje wszystkie.

| Sekcja | Zawartość | Uwagi |
|---|---|---|
| `kontrakt` | test progów czasu i poprawności (jak w oryginale) | 0 s |
| `czasy` | maly/standardowy/duzy, seed 42 | 2× WARN czasu (informacyjnie) |
| `rzeki-sciezki:<medium|high>:<typ>` (16 sekcji) | 5 seedów, mapa mała; ujścia tras i main→REALNE morze | 1 sekcja ≈ 30–240 s |
| `siec-doplywy:<medium|high>:<typ>` (12 sekcji; wyspy podzielone na `:a/:b/:c`) | 5 seedów, mapa standardowa; sieć rzek (0 sierot) i junction dopływów | pojedynczy typ ≈ 120–520 s |
| `siec-doplywy:<d>:<typ>@<seed>[,...]` | podsekcja per ziarno (ta sama asercja) | użyta do diagnozy czasu |
| `determinizm` | seed 42 standard ×2, hash | ~150–190 s |
| `pangea` | 5 seedów standard, 1 masa + obrys | ~130 s |
| `chat-skarby` | miasta×trudność, chat | ~100–130 s |
| `metryki:<kontynenty|pangea>` | BEZ asercji; JSON rozrzutu metryk | ~135 s (pangea), ~430 s (kontynenty baza) |

Sekcja `siec-doplywy:medium:wyspy` jako całość zmierzona na bazie: 899 s (>10 min) → rozbita na 3 części (a: 42,123; b: 777,7; c: 2026).

## Tabela: sekcja × baza × kandydat

Asercje = liczba linii PASS/FAIL w logu sekcji. Czas = `elapsed_s` z `SECTION_RESULT`.

| Sekcja | Baza (dc4149b70) | Kandydat (86932f8fd) | Werdykt |
|---|---|---|---|
| kontrakt | PASS (3/3), 0 s | PASS (3/3), 0 s | RÓWNE |
| czasy | PASS, WARN 2 (std 61,2 s; duża 146,4 s) | PASS, WARN 2 (std 48,0 s; duża 116,1 s) | ZMIENIA ŚWIAT BEZ REGRESJI |
| rzeki-sciezki medium kontynenty / pangea / ziemia | PASS, 0 złych | PASS, 0 złych | ZMIENIA ŚWIAT BEZ REGRESJI |
| rzeki-sciezki medium wyspy | PASS, 0 złych (1116 tras) | PASS, 0 złych (1102 trasy) | ZMIENIA ŚWIAT BEZ REGRESJI |
| rzeki-sciezki high kontynenty / pangea / ziemia | PASS | PASS | ZMIENIA ŚWIAT BEZ REGRESJI |
| rzeki-sciezki high wyspy | **FAIL** (seed 777: 1/229 tras bez ujścia) | PASS, 0 złych (1066 tras) | PRZEDISTNIEJĄCE na bazie; kandydat bez tego błędu (świat inny, nie dowód naprawy) |
| siec-doplywy medium kontynenty | PASS (0 sierot, junction OK), 367–383 s | PASS (0 sierot, junction OK), **846–857 s** | ZMIENIA ŚWIAT BEZ REGRESJI asercji; **REGRESJA CZASU** (patrz niżej) |
| siec-doplywy medium pangea / ziemia | PASS, 138 s / 142 s | PASS, 126 s / **407 s** | ZMIENIA ŚWIAT BEZ REGRESJI; czas jw. |
| siec-doplywy medium wyspy a/b/c | PASS, 442 / 480 / 277 s | PASS, 450 / 492 / 286 s | ZMIENIA ŚWIAT BEZ REGRESJI |
| siec-doplywy high kontynenty / pangea / ziemia | PASS, 401 / 116 / 202 s | PASS, 377 / 123 / 180 s | ZMIENIA ŚWIAT BEZ REGRESJI |
| siec-doplywy high wyspy a/b/c | PASS, 523 / 576 / 295 s | PASS, 482 / 520 / 297 s | ZMIENIA ŚWIAT BEZ REGRESJI |
| determinizm | PASS, hash 7db77e46 (A=B) | PASS, hash 39d409bc (A=B) | ZMIENIA ŚWIAT (determinizm w obrębie przebiegu zachowany) |
| pangea | **FAIL 4/5 ziaren** (bboxFill 0,874–0,883 ≥ 0,87; coast/√A OK; masa 1, dom 1,0) | **FAIL 4/5** (te same wartości) | PRZEDISTNIEJĄCE (czerwone na bazie; nie zmienione przez kandydata) |
| chat-skarby | PASS, 70/70 (cel 70) | PASS, 70/70 | RÓWNE |
| metryki kontynenty / pangea | bez asercji, 432 s / 136 s | bez asercji, **801 s** / 136 s | patrz metryki i czas |

Uwaga: wartości „FAIL” w `pangea` i `rzeki-sciezki high wyspy` odnotowane tylko na bazie wg zasady dispatchu (sekcja czerwona na bazie = przedistniejąca). Żadna sekcja nie ma werdyktu „REGRESJA (asercja)”: kandydat nie łamie żadnej asercji, której baza nie łamała.

## Metryki rozrzutu (zadanie 4) — 5 ziaren, standard

Kształt i udział lądu są **identyczne** na bazie i kandydacie we wszystkich 10 mapach (kontynenty: 30% lądu, masy/dominanta/bboxFill/coastRatio bez zmian; pangea: 59% lądu, 1 masa, bboxFill 0,866–0,883, coastRatio 4,12–4,49). Zmienia się wyłącznie sieć rzek.

Rzeki (sciezki / główne), baza → kandydat:
- kontynenty: ziarno 42: 229/120 → 227/121; 123: 229/109 → **216/115**; 777: 233/131 → 238/124; 7: 246/137 → 247/134; 2026: 247/130 → 244/130.
- pangea: 42: 82/55 → 81/50; 123: 73/43 → 76/57; 777: 64/45 → 65/41; 7: 80/53 → **59/38**; 2026: 67/38 → 60/38.

Słowami gry: poprawka nie zmienia kształtu ani wielkości kontynentów i Pangei. Liczba rzek na mapie przesuwa się zwykle o kilka procent (±10). Największe przesunięcia: pangea ziarno 7 (o ok. jedną czwartą mniej rzek, 59 zamiast 80) i kontynenty ziarno 123 (216 zamiast 229). Gracz zobaczy inne rzeki na tych samych ziarnach, a nie inną geografię.

## Regresja czasu na kandydacie (ważne dla decyzji Q59)

Kandydat wydłuża generację na ziarnie **123** (standard) przy rzekach medium. Faza `riversFill` (z logu `[civ] mapGen ms`):
- kontynenty, medium, seed 123: kandydat **531 s / 551 s** (dwa niezależne przebiegi; sekcja `@123` = 618 s), baza 61 s / 56 s (kontrola w tym samym stanie maszyny).
- ziemia, medium, seed 123: kandydat 286 697 ms, baza 15 137 ms.
- pozostałe ziarna i gęstość high: bez anomalii (np. high kontynenty seed 123: kandydat 61 s, baza 50 s; seed 42 medium: 18–38 s).
- Kontrola bazy (ta sama sekcja, ponownie): 367 s; kandydat 857 s (rerun) i 846 s (pierwszy przebieg).

Wniosek: regresja wydajności kandydata jest powtarzalna i zlokalizowana (ziarno 123, faza riversFill). Nie jest to szum maszyny. Przyczyny w kodzie NIE ZBADANO (poza zakresem zadania; zero zmian gra/src).

Przekroczenia budżetu <10 min na kandydacie: `siec-doplywy:medium:kontynenty` (846–857 s, a sama podsekcja `@123` 618 s), `metryki:kontynenty` (801 s), `siec-doplywy:medium:ziemia` (407 s — mniejsze, ale rośnie wyłącznie przez ziarno 123). Na bazie wszystkie sekcje są <10 min (najdłuższa 576 s).

## Testy / bramki

- `node gra/tools/map-gen-regression-sections.cjs --list` i `kontrakt`: PASS (oba przebiegi).
- Wszystkie sekcje wybranego zestawu uruchomione na BAZIE (dc4149b70) i KANDYDACIE (86932f8fd), jeden naraz. Wyniki: `evidence/base/*.log`, `evidence/cand/*.log`, `evidence/cand-perseed/*.log` (podsekcje @seed), `evidence/cand-rerun/` i `evidence/base-control/` (powtórki czasu).
- Brak `npm run build/dev`. Zainstalowano zależności `npm ci --ignore-scripts` w `gra/` tylko po to, by mieć esbuild (katalog ignorowany przez git).
- Progi: NIE zmieniano (identyczne z oryginałem).

Zasada testowania (maksimum): sekcje używają tych samych parametrów co oryginał (DENSITY medium/high, mapy: maly/standardowy/duzy, typy kontynenty/pangea/wyspy/ziemia). Maksimum poziomów gęstości rzek: `high` (druga konfiguracja) — mierzone. Maksimum suwaków gry poza generatorem nie dotyczy (zadanie to generator).

## BLOKADY

- Brak blokad w sensie procesu. Kandydat wymaga decyzji właściciela (Q59) przy znanej regresji czasu na ziarnie 123.
- Limit 10 min na sekcję: NIESPEŁNIONY dla podsekcji `siec-doplywy:medium:kontynenty@123` na kandydacie (618 s). Do rozwiązania przez podział na mniejsze części lub optymalizację (decyzja orkiestratora).

## RUNDY

1/5 (jedna runda, bez FAIL Operatora).

## NASTĘPNY KROK

1. Orkiestrator: zdecydować o Q59 (SEED1ND) z wiedzą: (a) kandydat nie łamie żadnej asercji generatora; (b) kandydat wydłuża generację na ziarnie 123 (medium) z ~60 s do ~550 s (faza riversFill) — do zbadania osobnym tematem diagnostycznym przed FALĄ; (c) rzeki przesuwają się o kilka procent, pangea ziarno 7 o ok. jedną czwartą.
2. Ewentualny temat R-WEB-MAPGEN-RIVERFILL-SEED123-PERF-Q1 (diagnoza, nie wdrożenie).
3. Sekcja `siec-doplywy:medium:kontynenty@123` wymaga podziału, jeśli ma zostać w zestawie CI (<10 min).

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Asercje PANGEA (bboxFill < 0,87) i rzeka wyspy-high (seed 777) są czerwone już na bazie; nie są regresją kandydata. Zgłoszenie do długu testowego (#167 / #135 / P-MAPGEN-PANGEA-OBRYS) zostaje u orkiestratora.
- Dla kandydata uruchamianie `git checkout --detach` usuwa nietrackowane pliki narzędzia; narzędzie zostało zacommitowane na gałęzi wip (`R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1-wip`).
- Background: kilka wywołań przeszło w tło (automatycznie po 590 s); wyniki zapisano w logach, żadne nie zostało przerwane przez Operatora.
- `gra/node_modules` (ignorowany) i `gra/tools/.map-gen-sections-*` (tymczasowe, usuwane po sekcji) — sprzątanie worktree po stronie orkiestratora.
