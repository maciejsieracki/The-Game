STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: pokazać liczbami, jak fala bitewna zmienia bitwę dla gracza (rundy, wynik, straty), baza 1a571aee1 vs kandydat ed46bfefe, scenariusze S1–S7, poziom maksymalny. Runda obrony odpowiada na 6 zarzutów Evaluatora.
ZMIANY/COMMIT: brak zmian w gra/. Pliki w dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1/: 30-obrona-claude.md (ten raport), K1-harness.md, pomiary/{base-battles.json, cand-battles.json, k4-summary.json, drv.cjs, gen.cjs, k4.cjs, qs.json, base-probe-shim.diff, load-start.txt}. Commit: patrz SHA w polu sha.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJĘTE (częściowo naprawione): zmierzono S1, S2, S3, S4a (konnica zwarciowa), S4b (rydwany), każdy na 8 ziarnach (1–8), baza i kandydat. S5 (zasadzka), S6 (oblężenie z murami/machinami) i S7 (bitwa ręczna) NIE ZMIERZONO: sonda `mode=battle` nie ma rozstawienia zasadzki, murów ani trybu ręcznego. Dostępne źródła: hybrydy i konnica użyte jako składy; `ambush-deploy` nie użyte (wymaga fazy rozstawienia, której sonda nie wystawia).
2. PRZYJĘTE: dodano K1-harness.md (harness, ziarna, składy, poziom, kopie), tabelę K4 (poniżej) i wniosek K5 (poniżej).
3. PRZYJĘTE i opisane: poziom maksymalny = indeks prędkości 9 (speedMul 8 w sondzie) oraz trudność ×1,05 (najwyższy poziom AI: bonusWalka +0,05, `ai.ts:692`). Mnożnik stosowany symetrycznie do obu stron — to przybliżenie; wariant gracz ×1,00 vs AI ×1,05 NIE ZMIERZONO. Rozbieżność 512 vs 8: stary pomiar `bitwa-duza` używał innej ścieżki (speedMul 512); nowy pomiar używa 8. Wynik logiczny nie zależy od prędkości (zegar klatek), ale stare i nowe liczby nie są bezpośrednio porównywalne.
4. PRZYJĘTE: identyfikacja kodu = hash drzewa git `gra`: kandydat `0b1d4f512937b094cc63d3ec0a2fcb8eb5969d60` (8fdaef870:gra; treść identyczna z ed46bfefe, bo 8fdaef870 zmienia tylko katalog dyspozycji), baza `a55b159da3ac9c1480d24b81cb81e9e522ba2307` (1a571aee1:gra). Nie ma MD5 dist, bo nic nie zbudowano do pliku (Vite dev server na drzewie). Load average: plik `pomiary/load-start.txt` (start) i uptime ok. 4,7–5,6 na 4 rdzeniach w trakcie (maszyna współdzielona).
5. PRZYJĘTE: nowy zestaw jest powtarzalny: `drv.cjs` + `qs.json` + `gen.cjs` + `k4.cjs` w pomiary/, ścieżki kopii podane jako argument. Stary `measure-auto.cjs` (twarda ścieżka do nieistniejącej kopii) pozostaje jako zapis i NIE jest używany w K4. Wynik `bitwa-duza` (16,5 vs 26,5 rundy) NIE został odtworzony i nie jest użyty w wnioskach.
6. PRZYJĘTE: usunięto przyczynowe wiązanie „pościg i zwarcie”. Nie zmierzono mechanizmu. Wyniki bitwy-duża nie są w tej rundzie powtórzone. Przy n=8 różnic w liczbie zwycięstw nie traktuję jako istotnych.

TESTY (surowe liczby z pomiary/*.json; agregacja k4.cjs; bramki: `violations` z sondy):
Probe: 80 bitew (5 scenariuszy × 8 ziaren × 2 drzewa). Błędy strony (pageerror): 0. Błędy sondy: 0 (po dodaniu shimów bazy, `ERRORS {}`).

Tabela K4 (mediana rund [min–max]; zwycięstwa atakującego / obrońcy z 8; średnia liczba zabitych zwycięzcy; średnia część ocalałych przegranego; czas ścienny mediana — NIE miara wydajności):

| Scenariusz | Baza: rundy | Baza: atk/obr | Baza: straty zwycięzcy | Kandydat: rundy | Kandydat: atk/obr | Kandydat: straty zwycięzcy |
|---|---|---|---|---|---|---|
| S1 lustro piechoty 14 vs 14 | 18,5 [14–20] | 3 / 5 | 5,75 | 15 [11–17] | 3 / 4 (1 nierozstrzygnięte) | 2,57 |
| S2 hybrydy 7+7 vs piechota 14 | 14 [13–16] | 8 / 0 | 2,25 | 12,5 [9–16] | 8 / 0 | 1,00 |
| S3 łucznicy 14 vs piechota 14 | 6,5 [4–8] | 0 / 8 | 0,00 | 6,5 [5–7] | 0 / 8 | 0,00 |
| S4a konnica 7 vs piechota 14 | 5 [4–6] | 8 / 0 | 0,00 | 4,5 [4–7] | 8 / 0 | 0,00 |
| S4b rydwany 4 vs piechota 14 | 20,5 [17–22] | 8 / 0 | 0,00 | 16 [15–19] | 8 / 0 | 0,00 |

Ocalali przegranego: 0 w każdej bitwie, w której przegrany był rozstrzygnięty (oba drzewa). Nierozstrzygnięte: 1 bitwa (S1, kandydat, ziarno wskazane w k4-summary.json), zabrakło rozstrzygnięcia przed limitem rund.

Naruszenia niezmienników (tylko kandydat; baza bez wiarygodnych liczników, patrz K1): S4b (rydwany), ziarna 2, 4, 8 — 3 przypadki „cel nie jest pierwszym wiążącym” (np. seed 4: def9→atk2 przy pierwszym wiążącym atk1). Nie diagnozowano; zanotowane jako zarzut do osobnej analizy.

Obserwacja do sprawdzenia (nie interpretowana): w S3 łucznicy wykonali po 28 strzałów (ziarno 1) i nie zabili żadnego obrońcy w obu drzewach (straty zwycięzcy 0,00). Może to być artefakt harnessu (zapas pocisków lub pancerz obrońcy); NIE ZBADANO.

K5 — WNIOSEK W JĘZYKU GRY:
- Co gracz zauważy w tych pięciu ustawieniach: bitwy z udziałem piechoty z oszczepami (S2) i rydwanów (S4b) są w kandydacie krótsze (w S4b mediana 16 zamiast 20,5 rundy). Lustrzana piechota (S1) też kończy się szybciej (15 zamiast 18,5). Konnica i łucznicy trwają tyle samo lub o pół rundy krócej.
- Kto wygrywa: w zmierzonych składach wynik ogólny nie zmienił się — w S2, S4a i S4b atakujący wygrywa 8 z 8 w obu wersjach; w S3 obrońca wygrywa 8 z 8 w obu. Zmiana dotyczy długości, nie zwycięzcy.
- Straty zwycięzcy: w S2 hybrydy tracą średnio 1,0 jednostki zamiast 2,25; w S1 zwycięzca traci mniej (2,57 zamiast 5,75). Konnica i rydwany nie tracą jednostek w obu wersjach.
- Co się pogorszyło lub wymaga uwagi: niczego jednoznacznie gorszego nie stwierdzono. Zapisane: 3 naruszenia niezmiennika celu w S4b (kandydat); łucznicy bez zabójstw w obu wersjach (do sprawdzenia).
- Co jest zgodne z regułami (USTALENIA): nie oceniano zgodności z USTALENIA Z1–Z10 w tej rundzie (poza odnotowanym zachowaniem konnicy i rydwanów: bez strat własnych).
- NIE ZMIERZONO: zasadzka (S5), oblężenie z murami i machinami (S6), bitwa ręczna (S7), wariant asymetrycznego poziomu trudności (gracz ×1,00), poziomy inne niż maksymalne, pełne bitwy z wieloma różnymi składami, oraz zwyczajne czasy sesji (wall time jest zawyżony przez obciążenie maszyny).
- Uwagi na decyzję o fali: (a) skrócenie bitew w kandydacie nie jest dowiedzione przy 8 ziarnach — przy zakresach 13–16 vs 9–16 (S2) różnica mieści się w rozrzucie; wyraźne rozdzielenie widać tylko w S4b (17–22 vs 15–19); (b) zmiana kierunku w stosunku do poprzedniego pomiaru `bitwa-duza` (krótsze zamiast dłuższych) pokazuje, że wynik silnie zależy od składu — przed decyzją potrzebne S5–S7 i większy zestaw składów; (c) łucznicy bez zabójstw wymagają sprawdzenia, zanim wniosek o ich skuteczności pójdzie do właściciela.

NASTĘPNY KROK: osobna runda (lub osobny temat) na S5–S7 wymaga rozszerzenia sondy o rozstawienie zasadzki, mury/machiny i tryb ręczny; oraz zbadanie obserwacji S3 (zero zabójstw łuczników). Do tego wariant gracz ×1,00 vs AI ×1,05.
BLOKADY: (a) S5, S6, S7 NIE ZMIERZONO (sonda); (b) wariant trudności asymetrycznej NIE ZMIERZONO; (c) stary pomiar bitwa-duza nieodtwarzalny (kopie usunięte) — jego liczby nie są używane; (d) 8 ziaren: rozrzuty nakładają się w S1 i S2.
RUNDY: 2/5 (runda 1: 1 scenariusz; runda 2: 5 scenariuszy, nowe pomiary, dokumenty, odpowiedzi na 6 zarzutów).
DEPLOY/PUSH: NIE WYKONANO
