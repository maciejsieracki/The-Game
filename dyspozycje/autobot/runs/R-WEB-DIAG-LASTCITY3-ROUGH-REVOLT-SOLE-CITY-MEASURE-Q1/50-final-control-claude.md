STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; gra/src, gra/data, gra/tools bez zmian)
TEMAT: R-WEB-DIAG-LASTCITY3-ROUGH-REVOLT-SOLE-CITY-MEASURE-Q1
GOAL: rozstrzygnąć A/B/C dla buntu jedynego miasta gracza.
ZMIANY/COMMIT: kandydat 2e14d6bbb5745d197a309e30122601bdad03eeef; baza d1c243e4210543be3ff462c4dcdac989c8dc87d2 jest jego przodkiem (`git merge-base --is-ancestor` = OK). `git diff --stat` baza..kandydat: 45 plików, 619 dodanych linii, WSZYSTKIE pod dyspozycje/autobot/runs/R-WEB-DIAG-LASTCITY3-ROUGH-REVOLT-SOLE-CITY-MEASURE-Q1/** (allowlista zachowana); `git diff d1c243e42 HEAD -- gra` puste. Ten raport: jedyny plik tego commita.
TESTY (własne, z surowego wyjścia, na kandydacie 2e14d6bbb, `npm ci` w gra/):
- `npx tsc --noEmit`: 0 błędów
- logic-test 213/213; tech-tree-test 20/20; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass 0 fail
- Test tematu (przeliczenie): `node pomiary/narzedzia/an-lc3.js pomiary/surowe` na 28 plikach .json.gz daje tabelę zgodną z raportami: P5G0 hard bunt T10 4/4, P5G0L hard T24 4/4, P5G2 0/4 (min Porządek 26,5–31,4), P5G1 0/4 (17,1–22,0), P5G0T 0/4 (14,6–20,2), K0bH 0/4 (39,9–44,5, maxPop 2–4), K0bN normal 1/4 (123, T39, Porządek 9,4).
- Surowe prawLines/szLines: garnizon 1 jedn. hard = 15, 2 jedn. hard = 30, 2 jedn. normal = 40; „Wysokie podatki” = -7,78, „Niskie podatki” = +1,11 (zgodne z odpowiedzią na zarzut nr 1 i P5G0T).
- Ustawienia pomiarów: hard / koszt wysoki / barbarzyńcy trudny / Praca 100% (maksimum); normal tylko w K0bN jako seria odniesienia (dispatch).
BLOKADY: brak.
RUNDY: 2/5 (FC po rundzie 2).

OCENA ZARZUTÓW EVALUATORA I ODPOWIEDZI OBRONY
- nr 1 (15 vs 20 Prawa na jednostkę): ODDAL. Zweryfikowane w surowych danych; poprawka podana w 30-obrona §1. Wniosek A nie zależy od tej liczby. Uwaga: r1 (10-operator) zachowuje błędne „+20”, ale raport obrony je koryguje; wiążąca jest wartość hard 15 / normal 20.
- nr 2 (brak K0bH): ODDAL. K0bH zmierzone na hard (4 ziarna): 0/4 do T40, Porządek min 39,9–44,5 % wobec progu 14 %. Zastrzeżenie przyjęte: ziarna 123 i 42 dają identyczne trajektorie miasta, więc niezależnych prób jest efektywnie 3 (w K0bH, P5G1, P5G0T, P5G0, P5G2); przyczyna niezbadana. Nie podważa wniosku „0/4 naturalnie na hard”, ale 4 próby nie dowodzą rzadkości statystycznie.
- nr 3 (przyczyna utraty garnizonu): ODDAL. Wniosek o przyczynie wycofany; przyczyna nieustalona (unitFlow bez przyczyn). Nie wchodzi do werdyktu.
- nr 4 (widoczność tylko jako DOM): ODDAL jako luka zadeklarowana. Blokada „Zakończ turę” i wygląd ostrzeżenia NIE ZMIERZONO. Kryterium C rozstrzygnięte częściowo (brak buntu przy Porządku >= próg; ostrzeżenie w DOM w każdej turze z revoltWarning).
- nr 5 (garnizon 1, podatki): ODDAL, zmierzone: P5G1 0/4 (garnizon 1 jedn. przy pop 5-6 trzyma Porządek 17,1–22,0 %), P5G0T 0/4 (podatek skarbowy 0 % bez garnizonu: min 14,6 %, tylko 0,6 pkt nad progiem). Zastrzeżenie: w P5G1 jednostka jest dodawana na nowo co turę (nie trwały garnizon); tylko dwa warianty podatku (domyślny wysoki i 0 %).
Żaden zarzut nie wymaga NAPRAW; wszystkie to ODDAL (uwagi).

WERDYKT MERYTORYCZNY
- A (zamierzona reguła): POTWIERDZONY dla zmierzonych warunków. Bunt jedynego miasta przy pop >= 5 wystąpił wyłącznie przy Porządku poniżej progu (14 % hard / 12 % normal), przy garnizonie 0 i domyślnych wysokich podatkach (P5G0, P5G0L 8/8), oraz naturalnie 1/4 na normal (ziarno 123 po utracie garnizonu, przyczyna nieznana). Garnizon 1 lub 2 jednostki albo podatek 0 % usuwają bunt w 4/4. Naturalnie na hard bez wymuszeń 0/4 do T40.
- B (artefakt harnessu): CZĘŚCIOWO. Wymuszenie pop 5 jest sztuczne; pasywny gracz nie uzupełnia garnizonu. Częstość w realnej grze z aktywnym graczem: NIE ZMIERZONO.
- C (błąd gry): NIE STWIERDZONO. Zero buntów przy Porządku >= próg; zero buntów bez ostrzeżenia w DOM.
- Margines jest cienki (P5G0T 0,6 pkt, K0bN 4242 1,6 pkt nad progiem hard), więc nie zapisywać „rzadkie” jako pewnik dla poziomu maksymalnego.

NIE ZMIERZONO (do zapisu w rejestrze): aktywny gracz; blokada „Zakończ turę” i zrzut ostrzeżenia; trwały garnizon 1 jedn.; inne ustawienia podatków niż domyślny i 0 %; easy; P5G2L; przyczyna zniknięcia garnizonu w K0bN-123 T23; przyczyna identycznych przebiegów ziaren 123 i 42.

UWAGI-DLA-ORKIESTRATORA
- DECISION_REQUIRED nie wystawiam. Opcjonalny kandydat pytania o grę (pytanie do właściciela dopiero przez turniej C-018, język skutków dla gracza): gracz traci garnizon i nie dostaje komunikatu o spadku Porządku; pierwsze ostrzeżenie przychodzi dopiero po spadku poniżej progu, z łaską 2 tury (hard) / 3 (normal). To sygnał, nie rekomendacja.
- Raporty r1 zawierają błędną liczbę „+20 na jednostkę” dla hard; wiążąca wartość: hard 15, normal 20.
- Kopia robocza operatora/obrony (~1,4 GB w scratchpadzie) do usunięcia po przyjęciu. Surowe dane w repo: 28 plików .json.gz (~5,5 MB).
- Integracja: tylko dokumentacja (pliki pod runs/<ID>/), brak zmian gry, bez deployu.

NASTĘPNY KROK: integracja orkiestratora (dokumentacja, rejestr); READY_FOR_DEPLOY nie dotyczy (brak zmian gra/).
DEPLOY/PUSH: NIE WYKONANO
