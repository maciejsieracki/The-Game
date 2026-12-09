STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; kod gry gra/src, gra/data, gra/tools nietknięty)
TEMAT: R-WEB-DIAG-LASTCITY3-ROUGH-REVOLT-SOLE-CITY-MEASURE-Q1
GOAL: rozstrzygnąć A (zamierzona reguła, w realnej partii z aktywnym graczem rzadka) / B (artefakt pasywnego harnessu) / C (błąd gry) dla buntu jedynego miasta gracza.
ZMIANY/COMMIT: tylko dyspozycje/autobot/runs/R-WEB-DIAG-LASTCITY3-ROUGH-REVOLT-SOLE-CITY-MEASURE-Q1/** (ten raport + pomiary/). Baza kodu d1c243e4210543be3ff462c4dcdac989c8dc87d2 (gra/ identyczne z 567814d09, `git diff 567814d09 HEAD -- gra` puste). SHA commita raportu: patrz `git log` tej gałęzi (zwrócony w polu sha).
RUNDY: 1/5

## 1. Metoda (wszystko poza repo gry)
- Kopia gra/ w scratchpadzie = main + instrumentacja `src/main.ts` (patch: pomiary/narzedzia/PATCH-kopia-vs-main-d1c243e42.diff, 80 linii: hak `__growthAudit`, ustawienia testowe, `szLines`/`prawLines`/`prawPct` w `humanCities`, NOWY hak `__lc3`: `forcePop(n)` = ludność miast gracza podniesiona do co najmniej n, `clearGarrison()` = usunięcie jednostek gracza z heksu miasta, `garrison()` = liczba jednostek na heksie miasta). Build `vite build --outDir` poza repo, `tsc --noEmit` czysty. Runner: pomiary/narzedzia/runner.cjs (headless Chromium, realny start gry i realny koniec tury, Egipt, do T40, gracz pasywny, obejście bramki skarbca BYPASS=1 jak w K0bT).
- Dodatkowo na każdą turę: czy w treści strony (document.body.innerText) widać ostrzeżenie o buncie („grozi bunt” / „ostatnia szansa” / „KRYTYCZNE”) = widoczność ostrzeżenia w UI.
- Ustawienia maksymalne (zasada testowania 2026-11-26): trudność gry i miast-państw = hard, koszt jednostek „wysoki”, barbarzyńcy „trudny”, kultura/religia „trudny”, civTypesCount 14, racja 6, Praca na ulepszenia 100%. Wyjątek: seria K0bN jest na „normal” (jawne polecenie dispatchu pkt 2), bo ma odtworzyć wcześniejsze przebiegi r2 na „normal”.
- Parametry buntu zależą od trudności (gra/data/society-params.json): próg „Bunt skrajny” = Porządek < 14 % (hard) / < 12 % (normal) / < 6 % (easy); łaska = 2 tury (hard) / 3 (normal) / 4 (easy). W dispatchu/LASTCITY2 przywoływano tylko 12 i 3 (wartości normal).
- Serie (ziarna 123, 42, 7, 4242):
  - P5G0 (hard): od T6 co turę ludność miasta ≥ 5 (wymuszona), garnizon usuwany (0 jednostek). Pytanie: czy pop ≥ 5 bez garnizonu daje bunt.
  - P5G2 (hard): jak P5G0, ale garnizon zostaje (2 jednostki startowe).
  - P5G0L (hard): jak P5G0, ale wymuszenie pop 5 dopiero od T20 (miasto już rozbudowane; mniej sztuczne niż T6).
  - K0bN (normal): bez żadnego wymuszania, ta sama instrumentacja (pop i garnizon wynikają z gry).
  - Przebiegi z buntem kończone automatycznie 3 tury po buncie (watch.js, pomiary/killed.txt) — dalsze tury bez miasta nie dodają informacji; dlatego „do tury” < 40 przy buncie.
  - Nie wykonano: K0bH (hard bez wymuszania, instrumentowane) — hard bez wymuszania był już zmierzony w LASTCITY2 (K0bT/K1T/K2T 0/12, maxPop 2–4), a P5G2L (pop 5 od T20 z garnizonem) pominięto jako nieinformacyjne wobec P5G2 (wynik P5G2 = 0/4 z Porządkiem 26,5–31,4 %).
- Surowe dane: pomiary/surowe/*.json.gz (16 plików), tabela: pomiary/tabela-serie.md, narzędzia: pomiary/narzedzia/ (runner.cjs, an-lc3.js, watch.js, job.sh, all.sh, all2.sh, patch).

## 2. Wyniki (z surowego wyjścia an-lc3.js; pomiary/tabela-serie.md)
| seria | ziarno | bunt | pop / Porządek % w buncie | min Porządek % | maxPop | pierwsze ostrzeżenie silnik / widoczne w UI | garnizon (min / tura, od której 0) |
|---|---|---|---|---|---|---|---|
| P5G0 hard | 123 | T10 | 5 / 8,0 | 8,0 (T7) | 5 | T7 / T7 | 0 / T7 |
| P5G0 hard | 42 | T10 | 5 / 8,0 | 8,0 (T7) | 5 | T7 / T7 | 0 / T7 |
| P5G0 hard | 7 | T10 | 6 / 10,5 | 10,5 (T8) | 6 | T7 / T7 | 0 / T7 |
| P5G0 hard | 4242 | T10 | 5 / 13,1 | 13,1 (T7) | 5 | T7 / T7 | 0 / T7 |
| P5G0L hard (pop 5 od T20) | 123 | T24 | 5 / 8,0 | 8,0 (T21) | 5 | T21 / T21 | 0 / T21 |
| P5G0L hard | 42 | T24 | 5 / 8,0 | 8,0 (T21) | 5 | T21 / T21 | 0 / T21 |
| P5G0L hard | 7 | T24 | 5 / 13,9 | 13,9 (T21) | 5 | T21 / T21 | 0 / T21 |
| P5G0L hard | 4242 | T24 | 5 / 13,1 | 13,1 (T21) | 5 | T21 / T21 | 0 / T21 |
| P5G2 hard (pop 5, garnizon 2) | 123 | brak do T40 | — | 27,7 (T7) | 5 | brak | 2 / — |
| P5G2 hard | 42 | brak do T40 | — | 27,7 (T7) | 5 | brak | 2 / — |
| P5G2 hard | 7 | brak do T40 | — | 26,5 (T17) | 6 | brak | 2 / — |
| P5G2 hard | 4242 | brak do T40 | — | 31,4 (T14) | 6 | brak | 2 / — |
| K0bN normal (bez wymuszeń) | 123 | T39 | 5 / 9,4 | 9,4 (T35) | 5 | T35 / T35 | 0 / T23 |
| K0bN normal | 42 | brak do T40 | — | 49,3 (T13) | 3 | brak | 2 / — |
| K0bN normal | 4242 | brak do T40 | — | 15,6 (T32) | 6 | brak | 0 / T21 |
| K0bN normal | 7 | brak do T40 | — | 43,1 (T17) | 5 | brak | 2 / — |

Skrót: wymuszony pop >= 5 BEZ garnizonu: bunt 8/8 (hard, obie wersje terminu wymuszenia); wymuszony pop >= 5 Z garnizonem 2 jednostki: bunt 0/4; bez wymuszeń (normal): bunt 1/4 (ziarno 123, T39), w tym 2/4 ziaren z martwym garnizonem (123, 4242), 1 z nich zbuntowane.

## 3. Łańcuch zdarzeń (surowe dane, ziarno 123 normal, K0bN)
- T22–T23: barbarzyńca „Wojownik szekelesz” obok miasta; T23 obie jednostki garnizonu znikają (unitFlow: zniknietePrzyczyny {} , zniknieteBezPrzyczyny 2, zyweNaKoniec 0). Brak jakiegokolwiek ostrzeżenia dla gracza w tej turze.
- T24: Prawo spada z 82,8 % do 23,7 % (linia „Garnizon (2 jedn.)” +40 znika) → Porządek 49,3 → 19,8 %. Bez ostrzeżenia (próg buntu 12 %).
- T28 i dalej: pop 3 → 4, bonus „Osiedle” maleje (osiedle 8 → 5 w szczęściu, 4 → 2 w Prawie), Porządek 14,8–15,7 %.
- T34/T35: pop 5 → „Osiedle” znika całkiem (immunitet buntu Osiedla dla pop 1–4 wygasa), Porządek 9,4 % < 12 % → ostrzeżenie w silniku i w UI od T35, łaska 3 → 2 → 1 → 0, bunt T39 (4 tury ostrzeżenia widocznego w UI).
- Różnica 123 (bunt) vs 4242 (brak buntu przy tej samej utracie garnizonu i pop 5–6): linia „Zaopatrzenie obywateli (surowce)” = −4 w 123 vs +4 w 4242 (zależna od surowców w okolicy miasta, nie od gracza). Szczęście 2,2 % vs 14,7 %, Porządek 9,4 % vs 15,6 % (próg 12 %). Margines od progu buntu bez garnizonu przy pop >= 5 jest więc cienki i zależy od ziarna (mapy).
- Łańcuch wymuszony (P5G0, hard; liczby ziarna 4242, pozostałe analogicznie): T6 pop 1 → 5 (wymuszenie), garnizon 0, Prawo ze 65,3 % do 14,3 % (znika „Garnizon” +30, „Osiedle” +7), Porządek 8,0–13,9 % < 14 %; ostrzeżenie T7; łaska 2 → 1 → 0; bunt T10 (3 tury ostrzeżenia widocznego). Z garnizonem 2 jednostek (P5G2) to samo wymuszenie daje Porządek 26,5–31,4 % i bunt nie występuje.

## 4. Widoczność ostrzeżenia dla gracza (zmierzone, ograniczone)
- W każdej turze z `revoltWarning=true` (28 tur-miast: 4×3 w P5G0, 4×3 w P5G0L, 4 w K0bN; zliczone skryptem po wszystkich 16 plikach) tekst ostrzeżenia JEST obecny w treści strony (document.body.innerText: „KRYTYCZNE … grozi bunt … Masz N tury na reakcję (podatki/Wealth lub garnizon)”); 0 tur z ostrzeżeniem silnika bez tekstu w UI i 0 tur z tekstem bez ostrzeżenia silnika.
- Kod: main.ts:20455–20466 — zdarzenie `revolt-warn-*` z `blocking: true` w panelu zdarzeń. Czy blokuje „Zakończ turę” w grze: NIE ZMIERZONO (harness z obejściem bramek przechodził tury bez zatrzymań, res.stalls puste). Czy zdarzenie jest faktycznie widoczne wizualnie (położenie, zrzut ekranu): NIE ZMIERZONO (tylko obecność tekstu w DOM).
- Zmierzona luka informacyjna: utrata garnizonu i spadek Prawa (T23–T24 w 123) nie daje żadnego ostrzeżenia; pierwsze ostrzeżenie pojawia się dopiero gdy Porządek spadnie poniżej progu (tu 11–12 tur później, po osiągnięciu pop 5).

## 5. Werdykt
- C (błąd gry): NIE STWIERDZONO. Każdy bunt wynika z jawnej reguły (garnizon +20 Prawa/jednostkę, Osiedle tylko pop 1–4, próg 14 % hard / 12 % normal, łaska 2/3 tury), ostrzeżenie pokazuje się w UI w tej samej turze, w której Porządek wchodzi poniżej progu, i trwa do buntu; zero buntów wbrew regule (Porządek >= próg w żadnym przebiegu buntu) i zero braku ostrzeżenia dla buntu.
- B (artefakt harnessu): CZĘŚCIOWO. Przyczyna wejścia w warunki buntu w K0bN (utrata garnizonu T21–T23 od barbarzyńcy) wynika z braku rozkazów gracza; aktywny gracz może uzupełnić/wzmocnić garnizon. Samo wymuszenie pop 5 w P5G0/P5G0L jest sztuczne (hak testowy).
- A (zamierzona reguła): WERDYKT A. Przy pop >= 5 i zerowym garnizonie bunt następuje wg reguły: P5G0 hard 4/4 ziaren (Porządek 8,0–13,9 % wobec progu 14 %), P5G0L hard 4/4, K0bN normal 1/4 (ziarno 123, T39), natomiast przy garnizonie 2 jednostek 0/4 (P5G2, Porządek 26,5–31,4 %). Garnizon 20 Prawa/jednostka jest tym, co utrzymuje miasto powyżej progu; bez niego pop 5 → bunt w 100 % wymuszonych przebiegów, a w naturalnym przebiegu zależy od ziarna (±4 „Zaopatrzenie obywateli” rozstrzyga 9,4 % vs 15,6 %).
- Częstość w realnej partii z aktywnym graczem: NIE ZMIERZONO (harness pasywny; 3 z 4 ziaren normal nie zbuntowało się, bo garnizon żył albo zaopatrzenie +4). Ilość ziaren: 4 na serię.

## 6. NIE ZMIERZONO
Aktywny gracz (uzupełnianie garnizonu, rozkazy, podatki); garnizon 1 jednostka przy pop 5 (z formuły Prawo +20 na jednostkę mogłoby być bliskie progu, nie mierzono); K0bH (hard bez wymuszania z rozbiciem linii); P5G2L; blokowanie „Zakończ turę” przez ostrzeżenie buntu i wygląd ostrzeżenia na ekranie (zrzut); wpływ obniżonych podatków w serii z wymuszonym pop 5 (K2 z LASTCITY2 mierzył tylko sumy); easy.

## 7. BLOKADY
Brak. Uwaga środowiskowa: raz ostrzeżenie OOM w sandboxie podczas czekania (3 przebiegi równolegle), żaden przebieg nie padł (wszystkie 16 pozycji ma exit=0 albo zakończenie przez watch.js po buncie, patrz pomiary/progress.txt, pomiary/killed.txt); trzy pierwsze przebiegi P5G0 zakończyły się błędem „browser has been closed” przy zabijaniu przez watch.js po T33 — dane do T33 poprawne (bunt T10).

## 8. UWAGI-DLA-ORKIESTRATORA
- DECISION_REQUIRED nie wystawiam (werdykt A bez zmiany gry). Kandydat do pytania o grę, jeśli właściciel chce reagować: gracz traci garnizon (np. po ataku barbarzyńców) i nie dostaje żadnej wiadomości o spadku porządku; pierwsze ostrzeżenie o buncie przychodzi dopiero po 11–12 turach (pop 5), a potem daje 2–3 tury. Wariant A (bez zmiany): zostaje jak jest. Wariant B: gracz od razu po utracie garnizonu widzi komunikat, że miasto jest bliżej buntu. To tylko sygnał, nie rekomendacja.
- Różnica „Zaopatrzenie obywateli” ±4 między ziarnami (123 −4, 4242 +4) rozstrzygnęła o buncie przy tej samej utracie garnizonu — warto o tym pamiętać przy interpretacji „2 z 4 ziaren” z LASTCITY2.
- Kopia robocza (kopia, dist, out, node_modules ≈ 1,4 GB) w scratchpadzie sesji; do usunięcia po przyjęciu wyników.
- Kolejne rundy/Evaluator mogą zażądać: garnizon 1 jednostka przy pop 5, K0bH, zrzut ekranu ostrzeżenia (wymaga trybu nie-headless z obejściem harnessu).

NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
