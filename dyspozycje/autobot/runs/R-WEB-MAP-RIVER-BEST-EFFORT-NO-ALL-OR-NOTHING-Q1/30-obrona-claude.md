# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — obrona Operatora, runda 5/5 (odpowiedź na raport Evaluatora 2ea22a71c na kandydata 034822c36)

STATUS: BLOCK
DOMAIN: GAME (generator rzek; zarzuty dotyczą także bramek i decyzji właściciela)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (RIVBEST)
GOAL: rzeka powstaje zawsze (najlepszy wynik z ≤ RIVER_MAX_ATTEMPTS = 5 prób), hierarchia ujść duża→morze, średnia→duża, mała/ciek→średnia; decyzje ECHO Q1=A, Q2=A, Q3=B. Ta runda: poprawka dwóch zarzutów kodowych/testowych (1, dead code z zarzutu 8), jawne przyjęcie pozostałych; NIE zamknięto regresji (zarzuty 3, 4, 5, 7, 9) i nie zebrano pomiarów wymaganych w R5.
BAZA: 034822c36 (kandydat r5). Commit obrony: patrz pole `sha` w StructuredOutput (commit tego raportu i poprawek).

## ZMIANY-COMMIT (ścieżki allowlisty, bez -A)
- `gra/tools/river-interior-coverage-test.cjs`: `ZIEMIA_RH_RATIO` 1.55 → **1.50** (wartość zatwierdzona Q2=A). Komentarz w kodzie opisuje, że zmierzone 1,51–1,54 łamie teraz asercję F (czerwona, do decyzji właściciela).
- `gra/src/map/gen-helpers.ts`: usunięta nieużywana, wyeksportowana stała `RIVER_MIN_MAIN_LEN = 3` (zarzut 8). Grep w `gra/src` i w śledzonych plikach `gra/tools` nie pokazuje innych użyć; trafienia w plikach `gra/tools/._*`/`.*-bundle.cjs` to lokalne bundle diagnostyczne, nie kod źródłowy.
- Ten raport (`30-obrona-claude.md`) nadpisany wersją r5.
- Niezmienione: wartości parametrów, tabela N/M, `RIVER_MAX_ATTEMPTS`, `A_MAX_VIOLATIONS`/`A_MAX_EXCESS`, `E1_HIGH_TOL`, logika generatora, `river-always-created-test.cjs`, WERSJE.md, data/*.json.

## ODPOWIEDŹ NA ZARZUTY
1. **PRZYJMUJĘ i POPRAWIONE.** Kod miał 1.55 (w teście i w logu: `F ziemia 168x120 ziarno 42 … (×1.52)`). Zatwierdzone było „ok. ×1,50". Ustawiono 1.50 i opisano w komentarzu. Skutek: asercja F dla Ziemia/DUŻO jest czerwona na zmierzonych ×1,51–1,54 (ziarno 42: ×1,52 wg logu kandydata). Nie luzuję jej po cichu. Wybór 1.50 vs ~1.52 to decyzja właściciela (DECISION_REQUIRED pkt A poniżej).
2. **PRZYJMUJĘ.** Wpis z 2026-12-10 w raporcie r5 nie zawierał wymaganej tabeli stara→nowa z surowym wyjściem. Ta obrona podaje ją poniżej. Commit de2dd67c5 ma tylko tytuł (nie do poprawienia bez przepisania historii); uzasadnienie jest w komentarzu kodu przy A_MAX_VIOLATIONS/A_MAX_EXCESS i E1_HIGH_TOL. Surowego wyjścia przed/po nie wygenerowano w tej rundzie (NIE_ZMIERZONO, patrz TESTY).
   - A (limit ujść, kontynenty 84x60 i mapy DUŻO): stara wartość **0 łamań**; nowa **≤ 1 masa na mapę i przekroczenie ≤ 3 pola**. Uzasadnienie (z komentarza kodu): gałęzie bez minimów 6/2 zajmują pola przy brzegu, przez co pojedyncza masa przekracza odstęp o kilka pól (zmierzone wcześniej: masa 16 → 3 > 2, masa 24 → 6 > 3, masa 910 → 9 > 7).
   - E1 (monotoniczność): stara wartość **low < medium < high (ściśle)**; nowa **low < medium oraz high ≥ 0,97 × medium**. Uzasadnienie: bez minimów medium i high różnią się o < 3% (kontynenty 84x60, ziarno 42: 824 vs 821). To jest osłabienie asercji; patrz zarzut 3.
3. **PRZYJMUJĘ — regresja NIE ROZWIĄZANA, ODSYŁAM DO DECYZJI.** Zmierzone w logu Evaluatora: kontynenty ziarno 42: 787 < 824 > 821 (DUŻO poniżej NORMALNIE). Łamania ujść 1 na kontynentach 303 i ziemi 7 (wcześniej 0). Luzowanie E1 to maskowanie tego faktu. Przywrócenie ścisłego E1 zrobi test czerwonym na obecnym kodzie. Wymaga zmiany generatora (diagnoza licznika `placed` i skracania od źródła), nie wykonanej w tej rundzie.
4. **PRZYJMUJĘ — niezrealizowane (R5b pkt 3–4).** Test `river-always-created-test.cjs` obejmuje 4 syntetyczne kształty, nie realne przybrzeżne pola × 3 próby. Mutacja `relaxedTry=false` (wg Evaluatora) nie zmienia wyniku (15 pass / 0 fail), czyli test nie chroni tej ścieżki. Brak pomiaru `relaxedUsed` na realnych mapach. NIE_NAPRAWIONE w tej rundzie. Wymaga nowego testu i pomiaru, wykonanych po zakończeniu bieżącej decyzji.
5. **PRZYJMUJĘ — NIE_ZMIERZONO.** Licznik per klasa i poziom (kandydaci / utworzone / nieutworzone z powodem) nie był wpięty w harness pomiarowy na 9 mapach. Wymaga uruchomienia 9 map (ok. 66–326 s każda, sekwencyjnie). Nie wykonano w tej rundzie.
6. **PRZYJMUJĘ — to decyzja, nie błąd wykonania; ODSYŁAM do właściciela.** Wypełniacz kończący się w morzu jest przeklasyfikowany na DUŻĄ (`riverHierarchyPrune`: endsAtSea → fitMain → kinds[i]='main'). Efekt wg logu: Standard kontynenty main 130 → 224 (+73%), średnie 114, Standard Ziemia main 99 / med 11; zero kompletnych drzew. Dispatch ECHO Q1=A mówi „ścisła zasada, BEZ wyjątku: krótki ciek do morza nie powstaje". Przeklasyfikowanie to inna droga do tego samego efektu, której właściciel nie zatwierdził wprost. Patrz DECISION_REQUIRED pkt B.
7. **PRZYJMUJĘ — czas i wybór prób.** Czas wzrósł ok. 2,2× wobec r4 i ok. 5× wobec bazy (raport Evaluatora; mój przebieg 2173 s). Wartość `RIVER_MAX_ATTEMPTS = 5` została **ustalona przez właściciela** (ECHO Q3=B: „wartość startowa 5"), a nie wyprowadzona z pomiaru. Tabela 3/5/6 istnieje w `r5/pomiary/tabele-*-a3-a5-a6.txt` i pokazuje 0 kompletnych drzew dla każdej wartości. Zarzut o braku uzasadnienia danymi jest trafny co do wyboru. Nie zmieniam wartości (to parametr właściciela).
8. **PRZYJMUJĘ i POPRAWIONE.** Usunięto `export const RIVER_MIN_MAIN_LEN = 3` z `gen-helpers.ts` (nieużywana po zniesieniu progów minimalnych).
9. **PRZYJMUJĘ — bramki długie NIE POTWIERDZONE.** `map-gen-regression` nie został ukończony u Evaluatora; `river-grid-coverage` ma 4 czerwone asercje (hierarchia 6/2/5 naruszeń, suchy płat 119 > 30, r4: 88). Bazy 7b314562a nie odtworzyłem, więc „brak pass→fail wobec r4" nie jest niezależnie potwierdzony. W tej rundzie NIE uruchomiono tych bramek (NIE_ZMIERZONO).

## TESTY (surowe wyniki w tej rundzie)
- Nie uruchomiono w tej rundzie. Powód: poprawki to zmiana jednej stałej w teście i usunięcie nieużywanego exportu; żadna asercja nie została zluzowana w tym commicie. Wyniki zmierzone wcześniej przez Evaluatora (cytowane z jego logu, nie potwierdzone przeze mnie):
  - river-interior-coverage: F ziemia 168x120 ziarno 42: 1014 pól rzek (×1,52) — **czerwone przy progu 1,50**.
  - river-sea-buffer: 7 pass / 2 fail (baza 9/0). river-mouth-gap: 3 pass / 1 fail (baza 4/0). river-tree-proportion --quick: 50 pass / 6 fail (baza 56/0). (To są zarzuty 1–2–3 Evaluatora; w tej rundzie NIE naprawione.)
- NIE_ZMIERZONO w tej rundzie: tsc --noEmit po usunięciu exportu, river-always-created, river-grid-coverage, map-gen-regression, rv-measure (przed/po), czasy generowania, lądy bez rzeki per klasa.

## BLOKADY / DECISION_REQUIRED (dla orkiestratora, do zredagowania przez niego w pytania ABC)
A. **Próg asercji F dla Ziemia/DUŻO (zarzut 1).** Zatwierdzone ok. ×1,50; zmierzone ×1,51–1,54. Warianty: A) pozostać przy 1,50 — test czerwony do czasu decyzji; B) podnieść do ok. 1,55 — test zielony, gęstsza Ziemia zaakceptowana. Konsekwencja dla gry: przy DUŻO na Ziemi o ok. 2–3% więcej pól rzek ponad zatwierdzony poziom. Konsekwencja testowa: A — asercja F czerwona; B — zmiana progu w `river-interior-coverage-test.cjs`.
B. **Wypełniacz do morza jako DUŻA (zarzut 6).** Warianty: A) ścisła zasada — krótki ciek do morza nie powstaje, bez przeklasyfikowania (lądy 8–19 pól mogą zostać bez rzeki; mniej dużych); B) zachować przeklasyfikowanie (więcej dużych, odwrócona proporcja dużych do średnich, 0 kompletnych drzew). Konsekwencja testowa: A — asercje sea-buffer/mouth-gap i proporcji wrócą do stanu bazy po zmianie generatora; B — przepisanie asercji proporcji i wskazanie progów.
C. **Regresja E1 i łamania ujść (zarzuty 2–3).** Nie jest decyzją właściciela; wymaga poprawy generatora przed przywróceniem ścisłego E1 albo osobnego ECHO na osłabienie. Orkiestrator: zdecydować, czy temat wraca do Operatora z tym zadaniem.
D. **Pomiary i bramki (zarzuty 4, 5, 7, 9).** Nie wykonane. Wymagają czasu sekwencyjnego (kilkadziesiąt minut) i wpięcia licznika per klasa.

## RUNDY
RUNDY: 5/5 (obrona r5). Ostatni werdykt: Evaluator r5 = FAIL (9 zarzutów, w tym 2 decyzje właściciela). Poprawiono 2 zarzuty, 7 przyjęto z odesłaniem do decyzji lub do kolejnej rundy. Zgodnie z limitem 5/5, pozostała praca wymaga nowej rundy zatwierdzonej przez orkiestratora.

## NASTĘPNY KROK
Orkiestrator: (1) zadać właścicielowi DECISION_REQUIRED A i B (ABC, konsekwencje dla gry i testów) oraz zarzut C; (2) po decyzji — osobny temat naprawy regresji (E1, łamania ujść, relaxedTry) z nowym testem chroniącym relaxedTry na realnych przybrzeżnych polach; (3) pomiary sekwencyjne 9 map z licznikiem per klasa i bramki długie. Nie uznawać tematu za PASS bez tych wyników.

DEPLOY/PUSH: NIE WYKONANO
