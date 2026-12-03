# 30-obrona-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 — OBRONA RUNDA 2

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Odpowiedź na 6 zarzutów Evaluatora (raport 23c7ca8b) wobec kandydata 8d0dd329b. Kod gry NIE zmieniany w tej rundzie (brak poprawki, która nie łamałaby reguł); zebrano pomiary wymagane przez zarzuty i wskazano decyzje dla właściciela.
ZMIANY-COMMIT: tylko ten raport (`dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1/30-obrona-claude.md`). Brak zmian w `gra/`, `gra/data`, WERSJE.md, gra-robocza/, rust-port/. Kod kandydata = 8d0dd329b (czysty checkout, `git status` bez zmian w gra/).
SHA: czubek commita tej obrony (podany w odpowiedzi Operatora).
TESTY (surowe wyniki, ten sam kandydat 8d0dd329b):
- `npx tsc --noEmit`: exit 0.
- `river-tree-proportion-test.cjs --quick`: 68 PASS / 0 FAIL, rc=0.
- `river-coast-streams-q47b-test.cjs` (czysty kandydat): 8 PASS / 0 FAIL, rc=0.
- Mutacje testu Q47B (kopie robocze, źródło kandydata nietknięte): M-D (usunięty warunek `occupied` przy akceptacji ścieżki) → FAIL D „wspólnych 29”, 7 PASS; M-C (usunięty warunek halo drzew głównych) → FAIL C „złe 3”, 7 PASS; M-B (usunięty limit długości 2–8 i sprawdzenie `RIVER_TREE_SHORT_STREAM_MAX_LEN`, zostawiony warunek „koniec na morzu”) → 8 PASS, 0 FAIL = mutacja PRZEŻYWA na tym ziarnie (42, 84×60).
- `map-gen-regression-test.cjs`: NIE ZAKOŃCZONO na żadnej stronie w limicie 30 min (rc=124 kandydat i baza 4aadd3f01). Wyjście częściowe w sekcji 3.
- `river-q47b-measure` / pomiary czasu: 5 powtórzeń w osobnych procesach, sekwencyjnie (sekcja 1).

## Odpowiedzi na zarzuty

1. Czas generowania (zarzut „+20%”) — PRZYJMUJĘ (dane potwierdzają przekroczenie), ale PRZYCZYNA to Q40=C, NIE B. ZMIERZONO.
   Metoda: baza 4aadd3f01 vs kandydat 8d0dd329b (tryb B) vs kandydat z wyłączonym B (`setRiverCoastStreamsLargeOverride(false)`, czyli stan Q40=C). Każda mapa: 5 generowań w jednym procesie Node, mediana (min w nawiasie). Maszyna 4 rdzenie, loadavg na starcie każdego pomiaru 1,4–4,1 (inne procesy na maszynie, nie kontrolowane). Rozrzut bazy bardzo duży (odch. std. 0,5–25 s), dlatego podaję też min.
   Tabela (ms; mediana; min w nawiasie):

   | mapa (ziarno) | baza | kandydat B | kandydat bez B (Q40=C) | B vs bez B (mediana / min) | B vs baza (mediana / min) |
   |---|---|---|---|---|---|
   | 84×60 kontynenty s7 | 3882 (3617) | 5882 (5226) | 5369 (5123) | +10% / +2% | +52% / +44% |
   | 84×60 kontynenty s42 | 3442 (3139) | 7451 (6488) | 7344 (6247) | +1% / +4% | +116% / +107% |
   | 84×60 kontynenty s1 | 3708 (3345) | 6374 (5813) | 7365 (6027) | −13% / −4% | +72% / +74% |
   | 84×60 pangea s7 | 2326 (1744) | 9000 (8305) | 9443 (8686) | −5% / −4% | +287% / +376% |
   | 168×120 kontynenty s42 | 56470 (52814) | 69717 (65592) | 53583 (46263) | +30% / +42% | +23% / +24% |
   | 168×120 ziemia s7 | 33915 (32978) | 52088 (50165) | 50578 (47759) | +3% / +5% | +54% / +52% |
   | 168×120 pangea s7 | 14446 (13971) | 31145 (30404) | 33318 (32471) | −7% / −6% | +116% / +118% |

   Wnioski: (a) narzut czasu w 6 z 7 map (+52…+376% mediana) pochodzi z Q40=C (kolumna „bez B” ma ten sam rząd wielkości co „B”); (b) wariant B sam w sobie dokłada czas tylko na 168×120 kontynenty s42 (113 krótkich rzek, +30% mediana / +42% min); na pozostałych mapach różnica mieści się w szumie (−13…+10%). Zarzut „B dokłada 0–5%” — ODRZUCAM dla mapy 168×120 kontynenty s42 (dowód: wiersz tabeli), PRZYJMUJĘ dla pozostałych.
   Nie ustalono fazy generatora, w której Q40=C traci czas (w jednym powtórzeniu bazy `riversMain` wynosił 2,5–6,4 s, więc podział faz jest zbyt zaszumiony na wniosek). NIE_ZMIERZONO: faza.
   Werdykt czasu: > +20% (Q40=C). Cel „≤ +20%” NIE jest spełniony przez kandydata. Decyzja o akceptacji kosztu Q40=C należy do właściciela (poza zakresem B).

2. Limit odstępu ujść 7 pól niespełniony — PRZYJMUJĘ, z PRZYCZYNĄ ZMIERZONĄ (nowy dowód).
   Diagnostyka (kopia kandydata z usuniętym warunkiem halo drzew głównych w kroku B, M-C; reszta bez zmian):
   - 168×120 kontynenty s42: worstGap 16 → 7, lądy ponad limitem 1 → 0.
   - 168×120 pangea s7: worstGap 15 → 7, lądy ponad limitem 1 → 0.
   - 168×120 ziemia s7: worstGap 16 → 7, lądy ponad limitem 2 → 0.
   - 84×60 kontynenty s42: worstGap 14 → 7, lądy ponad limitem 2 → 0.
   Wniosek: przyczyną pozostałych odstępów jest reguła halo (krótki ciek B nie może wejść na drzewo główne ani na jego sąsiedztwo), a NIE brak miejsca na brzegu. Usunięcie halo spełnia limit 7 na wszystkich czterech mapach, ale łamie asercję C (i zapis dispatchu: „nie nachodzą na drzewa główne ani ich halo”). Limitu nie osłabiano. Kandydat 8d0dd329b NIE zmienia reguły halo. Trade-off (halo ↔ limit 7) wymaga decyzji właściciela — patrz sekcja 7.
   Zastrzeżenie: diagnostyka na jednym wariancie kodu (M-C), jedno ziarno na mapę; nie zbadano wariantu pośredniego (np. mniejsze halo).

3. map-gen-regression-test nie zakończony — PRZYJMUJĘ. Dwa przebiegi w pierwszym planie/tle, każdy limit 1800 s.
   - Kandydat 8d0dd329b: rc=124 po 30 min. Zakończone sekcje: czasy generacji (mała 108×74: 15,36 s; standardowa 168×120: 68,24 s; duża 240×168: 208,23 s); „Rzeki bez ujścia”: Trasy OK 7688/7688; Główne rzeki OK 144/144 (0 fail). Sekcja „Sieć rzek + dopływy” zaczęta: 7 linii FAIL (seed 42: kontynenty orphans=599, pangea 514, wyspy 1192, ziemia 538; seed 123: kontynenty 783, pangea 490, wyspy 1035; tribJunction=0 we wszystkich). Wynik nie jest zakończony: NIE_ZMIERZONO, ile linii FAIL będzie łącznie.
   - Baza 4aadd3f01: rc=124 po 30 min. Zakończone: czasy generacji (mała 21,11 s; standardowa 69,77 s; duża 161,38 s); „Rzeki bez ujścia”: Trasy OK 4159/4160 (FAIL seed 777 wyspy high: 1 ścieżka bez ujścia); Główne rzeki OK 2376/2376 (1 przypadek fail). Sekcja „Sieć rzek” NIE została osiągnięta w limicie: NIE_ZMIERZONO na bazie.
   Porównanie sekcji „Sieć rzek” baza vs kandydat: NIE_ZMIERZONO. Wniosek dla właściciela: test pełny wymaga osobnego przebiegu dłuższego niż 30 min albo podziału; nie wolno uznać go za zielony.
   Uwaga: kandydat w sekcji „Rzeki bez ujścia” nie ma wpisu FAIL (baza ma 1 FAIL). Liczniki (7688 vs 4160) różnią się, bo kandydat generuje więcej rzek; nie porównywano ich jako dowodu jakości.

4. Mutacja M-B (asercje B/D/E) — PRZYJMUJĘ część dowodu i ZMIERZONO wynik:
   - M-D (usunięty warunek `occupied`): zabite przez D (29 wspólnych heksów).
   - M-C (usunięty warunek halo): zabite przez C (3 złe heksy).
   - M-B (usunięty limit długości 2–8): PRZEŻYWA (8 PASS). Na ziarnie 42 / 84×60 test nie zarejestrował żadnej ścieżki dłuższej niż 8 heksów po usunięciu limitu, więc asercja B nie wykryła tej mutacji. Kod ma strażnika, którego test nie pokrywa. NIE NAPRAWIONO w tej rundzie (wymaga ziarna/mapy z długimi ścieżkami, nie zmieniam progów).
   - E (determinizm) — NIE wykonano mutacji. Test E pozostaje zielony na czystym kandydacie.
   Dispatch pkt 5 (nowy test mutacyjny): wykonany jako uruchomienie mutantów na kopiach, nie jako nowy plik testu w repo (NIE_ZMIERZONO jako trwały test).

5. Zgodność zapisów (baza → kandydat) — PRZYJMUJĘ jako ryzyko, ZMIERZONO z kodem i testem.
   Kod: `main.ts:43223` zapisuje `mapSnapshot: serializeMapForSave(map)` (pełna siatka, w tym rzeki) przy każdym zapisie. `regenerateWorldForLoad` (main.ts ~51241) buduje mapę WPROST z `mapSnapshot`, gdy jest poprawny, i NIE wywołuje generatora. Zapisy bez `mapSnapshot` (sprzed tej funkcji) wracają do regeneracji z ziarna.
   Test (`savecompat.cjs`, baza generuje mapę → serializacja → JSON → `buildGameMapFromSnapshot` na kandydacie):
   - 84×60 kontynenty s7: snapshot poprawny; rzeki identyczne (tak); zbiór heksów identyczny (tak).
   - 84×60 pangea s7: snapshot poprawny; rzeki identyczne (tak); zbiór heksów identyczny (tak).
   - Regeneracja z ziarna (zapis bez snapshotu) na kandydacie vs baza: NIE identyczna. Kontynenty s7: rzek 72 (baza) → 135 (kandydat); pangea s7: 16 → 170.
   Skutek dla gracza: nowe zapisy z obecnej wersji wczytują się dokładnie tak jak zapisane. Stare zapisy bez `mapSnapshot` dostają INNĄ sieć rzek (decyzja Q47=B zmienia generator). Ryzyko dotyczy tylko zapisów sprzed mapSnapshotu. Nie zmierzono ręcznie wczytania w przeglądarce (NIE_ZMIERZONO na żywo).

6. Obciążenie maszyny — PRZYJMUJĘ. Pomiary w sekcji 1 wykonano sekwencyjnie, bez równoległych pomiarów mojego autorstwa (dispatch r2). Loadavg na starcie: 1,4–4,1 (przy 4 rdzeniach). Inne procesy na maszynie (poza moim tematem) mogły działać; NIE kontrolowano. Rozrzut jest duży (patrz sekcja 1), więc wyniki procentowe mają niepewność rzędu kilkudziesięciu procent dla pangea/168.

## Decyzje dla właściciela (przekazać orkiestratorowi; NIE rozstrzygam sam)

A. Halo drzew głównych dla krótkich rzeki na lądach 57+ (reguła C) vs limit odstępu ujść 7 pól. Dowód: sekcja 2 (bez halo limit 7 spełniony na 4/4 mapach; z halo 1–2 lądy ponad limitem na 3/4). Warianty: (1) zostawić halo — limit 7 nie spełniony na 1–2 lądach 168×120; (2) osłabić halo do samego pnia drzewa (bez sąsiedztwa) — test C trzeba przepisać; (3) przyjąć odstęp 13–16 jako wynik. To ma wpływ na wygląd map, więc pytanie idzie do właściciela.
B. Koszt czasu generowania Q40=C (+38…+131% na 6 z 7 map, mediana). Decyzja: akceptacja kosztu albo prace nad wydajnością Q40=C (poza zakresem B). Wariant B dokłada dodatkowo do +30% tylko na 168×120 kontynenty s42.
C. map-gen-regression-test wymaga dłuższego przebiegu niż 30 min (kandydat i baza) — zlecić osobno.

## Pliki i ścieżki
- Pomiary surowe: `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/matrix-results.jsonl` (każda linia = JSON z medianą, min, cpuMs, load).
- Test zgodności zapisu: `.../scratchpad/savecompat.cjs`.
- Mutacje: `.../scratchpad/mb-out.txt`, `md-out.txt`, `mc-out.txt`; czysty test: `.../scratchpad/clean-q47b.txt`.
- Regresja: `.../scratchpad/regr-cand.txt`, `.../scratchpad/regr-base.txt`.

## UWAGI-DLA-ORKIESTRATORA
- W trakcie pracy zniknął katalog `scratchpad/base` (baza wyekstrahowana z 4aadd3f01) i katalogi `mut-*`; ponownie utworzono bazę w `scratchpad/civ-base-q47b`. Pliki wynikowe (`matrix-results.jsonl`, `*-out.txt`, `regr-*.txt`) zostały. Przyczyna NIE_USTALONA (prawdopodobnie sprzątanie równoległe); zgłaszam zgodnie z regułą INFRAFORK.
- Maszyna była obciążona innymi procesami (loadavg do 7,0 podczas regresji).
- Brak zmian w kodzie kandydata; nie integrowano, nie wdrażano, nie pushowano na main.

NASTĘPNY KROK: decyzje A–C dla właściciela (wg zasad ABC); po decyzji A — nowa runda Operatora z wybranym wariantem. Bez decyzji A tematu nie domykać jako PASS.
DEPLOY/PUSH: NIE WYKONANO


---

# RUNDA 1 (poprzednie wpisy, bez zmian)

# 30-obrona-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (obrona, runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Wariant B (decyzja Q47=B): krótkie rzeki do morza na lądach (wg ECHO właściciela: wszystkie lądy od 8 pól) poza hierarchią 1:4:16; limit odstępu ujść 7 pól nie osłabiany.
ZMIANY-COMMIT: poprawka regresji logic-test (złoże gliny bez rzeki). Pliki: `gra/src/map/gen-helpers.ts` (nowa funkcja `clearOrphanGlinaDeposits`), `gra/src/map/generator.ts` (wywołanie po przebiegu drzew rzek, poza blokiem `isRiverTreeMode`), ten raport. Baza obrony: kandydat `00a04e200`; kod operatora `41858759e` bez zmian.
SHA: czubek commita obrony (podany w odpowiedzi Operatora).

## Odpowiedzi na zarzuty Evaluatora

1. Regresja logic-test (glina na polarnym bez rzeki, seed 42, heksy 8,3 / 9,3 / 11,3) — PRZYJMUJĘ, NAPRAWIONO.
   Przyczyna (zmierzona): `placeDeposits` w `generator.ts` (ok. l.651) wołane jest PRZED `enforceRiverTreeParentRatio` (ok. l.749). Ten przebieg wywołuje `clearRiverMarks` i ponownie stawia tylko przycięte ścieżki, więc część heksów ze złożem gliny traci `rzeka.obecna`. Reguła `glina.allowedOn` wymaga `rzeka.obecna === true`, więc złoże łamie regułę. Poprawka: `clearOrphanGlinaDeposits(hexes)` zdejmuje złoże gliny (nakladka → Brak) z heksów bez rzeki; wołane po wszystkich przebiegach rzek, poza blokiem drzewa.
   Dowód: `node tools/logic-test.cjs` przed poprawką: `LOGIC FAIL (212/213)`. Po poprawce: `LOGIC OK (213/213)`.
   Uwaga: zmienia to liczbę złóż gliny (tylko tych, które łamały regułę). Wpływu na rozkład złóż w pomiarach tabeli operatora nie zmierzono.

2. Limit odstępu ujść 7 pól nie osiągnięty — PRZYJMUJĘ, NIE NAPRAWIONO w tej rundzie.
   Ponowny pomiar `river-mouth-gap-enforce-test.cjs` (168x120): `2 pass, 2 fail`; kontynenty s42: masy 2005/199/128/4/8 (odstęp 8) i 1011/183/94/2/13 (odstęp 13); pangea s7: 7056/313/172/12/13 (odstęp 13). Zgodne z raportem operatora. Test NIE został osłabiony.
   Przyczyna: NIE_ZMIERZONO. Wariantu bez halo nie zbadano. Przyczyny nie podaję jako ustalonej.

3. Zakres szerszy niż wariant B (limit 56 zdjęty dla wszystkich mas 8+) — ODRZUCAM z dowodem; konflikt zaznaczony w dispatchu.
   Dowód: w `00-dispatch.md` (ECHO właściciela, 2026-12-03) jest zdanie: „Lądy 57–59 pól: wyjątek rozszerzony na dodatkowe krótkie rzeki dla WSZYSTKICH lądów od 8 pól.” Zakres 8+ wynika więc z ECHO. Treść ZADANIA w tym samym dispatchu mówi natomiast „na lądach od 57 pól”. To sprzeczność w dispatchu, nie w kodzie. Rozstrzygnięcie należy do orkiestratora/FC.
   Jeśli FC uzna zakres 57+: zmiana jest wąska (w `coveredCoastalKeysFromMainRivers` przywrócić górną granicę 56 dla krótkich cieków poza wariantem B; w `enforceRiverTreeParentRatio` ograniczyć dodawanie do mas ≥57). Nie wprowadzono jej, bo wymagałaby zmiany kontraktu testu proporcji i ponownych pomiarów.

4. Dowód mutacyjny częściowy — PRZYJMUJĘ w części, z pomiarem.
   Wykonane mutacje (plik przywrócony z kopii, `cmp` potwierdzone):
   - M-D (usunięcie warunku `occupied.has(k)` w akceptacji ścieżki): `FAIL: D: ... (wspólnych 29)`, `7 pass, 1 fail`. D jest zabijane.
   - M-B (usunięcie ponownego sprawdzenia „koniec na morzu” po `trimRiverPathRings`): `8 pass, 0 fail`. Mutacja PRZEŻYWA. Test nie zawiera przypadku, w którym przycięcie zrywa dojście do morza. Ten strażnik w kodzie jest nieprzetestowany. Nie dopisano testu (wymagałby osobnego fixtura; czy taki przypadek występuje w realnych mapach: NIE_ZMIERZONO).
   - Mutacja F (przełącznik `setRiverCoastStreamsLargeOverride`) — potwierdzona przez test F.
   - Mutacji dla E (determinizm) i C (halo) nie wykonano w tej rundzie; C zmierzył Evaluator (3 złe, 7 pass / 1 fail).

5. Commit `41858759e` bez opisu — PRZYJMUJĘ, NIE NAPRAWIONO.
   Zmiana historii zmieniłaby SHA kodu operatora. Opis zawiera raport `10-operator-claude.md`.

6. Pomiar czasu niejednoznaczny — PRZYJMUJĘ jako NIE_ZMIERZONO.
   Nie ponawiano pomiaru base vs B. Świeże dane z tej rundy to pojedyncze przebiegi: `total=8052` ms i `total=7302` ms (84x60, tier `medium`, test Q47B) oraz `total=64832` ms i `total=38875` ms (168x120, test mouth-gap). To nie są porównania base/B i nie są dowodem kosztu ani zysku.

## Pozostałe bramki (surowe wyniki w tej rundzie)

- `npx tsc --noEmit`: exit 0.
- `node tools/logic-test.cjs`: `LOGIC OK (213/213)`.
- `node tools/river-tree-proportion-test.cjs --quick`: `68 pass / 0 fail` (exit 0).
- `node tools/river-coast-streams-q47b-test.cjs`: `river-coast-streams-q47b-test: 8 pass, 0 fail` (exit 0). E (determinizm): PASS. F (wariant B wyłączony): 0 dodatkowych rzek na lądach 57+.
- `node tools/river-mouth-gap-enforce-test.cjs`: `2 pass, 2 fail` (CZERWONY, zgodnie z dispatchem).
- Pozostałe bramki referencyjne z dispatchu nie były ponawiane w obronie: NIE_ZMIERZONO.

## BLOKADY

1. Limit 7 pól nie spełniony na 168x120 (kontynenty s42: odstęp 13; pangea s7: odstęp 13). Temat NIE przechodzi bramki ujść. Przyczyna nieustalona.
2. Sprzeczność w dispatchu co do zakresu mas (57+ vs 8+). Wymaga decyzji orkiestratora/FC.
3. Test mutacyjny nie zabija usunięcia strażnika „koniec na morzu” po przycięciu (M-B).
4. Opis commita `41858759e` pusty (tylko tytuł).

## RUNDY

Runda obrony 1/5 (po Evaluatorze, w ramach tematu R1). Ostatni werdykt Evaluatora: zarzuty 1–6; ten raport odpowiada na wszystkie.

## NASTĘPNY KROK

Evaluator (SONNET) i Final Control (SONNET) na commicie obrony (czubek) oraz `41858759e`. Orkiestrator rozstrzyga sprzeczność zakresu (zarzut 3) i decyduje o residualnych odstępach ujść (zarzut 2) przed integracją.

## DEPLOY/PUSH

NIE WYKONANO
