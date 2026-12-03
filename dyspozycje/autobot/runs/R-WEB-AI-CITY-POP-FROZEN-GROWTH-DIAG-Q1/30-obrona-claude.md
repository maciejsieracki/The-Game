# 30-obrona-claude — R-WEB-AI-CITY-POP-FROZEN-GROWTH-DIAG-Q1, obrona rundy 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-CITY-POP-FROZEN-GROWTH-DIAG-Q1 (diagnostyka, bez zmian gra/src i gra/data)
BAZA/KANDYDAT: origin/main 554a62e45; kandydat operatora d14e510ff (checkout detached)
GOAL: ustalić, czy „zamrożony” ułamek wzrostu przy pop 10 (Xi'an, Pekin) jest zamierzonym limitem, i skąd biorą się spadki populacji; odtworzyć seed 4242 turn po turze do T30 przy ustawieniach maksymalnych.

## Odpowiedzi na zarzuty Evaluatora

Dane źródłowe: `evidence/run-4242-trace.trim.json.gz` (ślad instrumentacji) oraz pełny zrzut przebiegu z tej samej rundy (scratch, poza repo). Tabela poniżej jest generowana przez `evidence/table-from-trace.cjs` z tego śladu (nie z pamięci).

1. **Brakujące kolumny — PRZYJMUJĘ, częściowo uzupełnione.** Dodano do tabeli wszystko, co ślad i zrzut faktycznie zapisują: pop, ułamek, rację, limit (`cap`), flagę Spichlerza (`maSp`, limit 6→10 od T20 u Xi'an i od T24 u Pekinu), %/turę, wzrost (przed→po), założenia miast, flagę `fed` (karmienie: true we wszystkich turach obu miast) i `debt`/`hungerUb` (dopłata głodowa: 0 we wszystkich turach). Czego NIE zapisuje instrumentacja z tej rundy (NIE_ZMIERZONO, nie dopisywano bez odtworzenia przebiegu): produkcja i zużycie żywności, nadwyżka, Szczęście, Porządek, status oblężenia, okupacji i rebelii, wiek miasta (pole `foundedTurn` jest `null` we wszystkich zrzutach, więc nie nadaje się do wieku). Te kolumny wymagają rozszerzenia instrumentacji i ponownego przebiegu — patrz NASTĘPNY KROK.
2. **Pekin, właściciel — PRZYJMUJĘ.** Pekin (city5) ma właściciela 3 w T1–T7, a od T8 właściciela 1 (zrzut `ownerNow`). Poprzednie zdanie „owner 1 przez cały przebieg” było błędne. Przyczyna zmiany właściciela w T8 NIE_ZMIERZONO: w śladzie nie ma zdarzenia przejęcia ani buntu (jedyne zapisane zdarzenia `bunt` dotyczą wyłącznie miast tego samego właściciela).
3. **Xi'an T18 i T30 — PRZYJMUJĘ.** Ślad: T18 `popPrzed 5, popPo 5, wzrost false`; następnie założenie 5→4. T30 `popPrzed 10, popPo 10, wzrost false`; następnie założenie 10→9. Opisy „wzrost (5)” i „wzrost (→10)” były błędne i są usunięte. Tabela poniżej ma to poprawnie.
4. **Liczba opłat za założenie miasta — PRZYJMUJĘ.** Xi'an płacił 6 razy (T9, T14, T18, T21, T24, T30), a Pekin 2 razy (T12, T27). Zdanie „Xi'an zapłacił 2 razy” z UWAG jest wycofane. Każda z 8 wpłat ma w zrzucie nowe miasto właściciela 1 pojawiające się w tej samej turze: Nankin (T9), Suzhou (T14), Chengdu (T18), Chongqing (T21), Wuhan (T24), Shanghai (T30); Pekin: Kaifeng (T12), Guangzhou (T27). Ślad nie zapisuje `aff.sourceCityId`, więc **źródło** (które miasto płaci) jest WNIOSKOWANE z różnicy populacji po tiku i z reguły „największe miasto właściciela” (`pickSourceCityForFounding`, `city-founding.ts:60`), a nie zapisane. Zarzut o słowie „dowód” przyjmuję: w raporcie to jest wnioskowanie.
5. **Remis przy założeniu T30 — PRZYJMUJĘ.** Snapshot T29: Xi'an 10, Pekin 10, Luoyang 10. Snapshot T30 (po tiku): Xi'an 9 (po założeniu Shanghai), Pekin 10, Luoyang 10; przed założeniem Xi'an miał 10. Remis jest trójstronny (Xi'an, Pekin, Luoyang), a nie dwustronny. Wybór źródła przy remisie jest losowy (`pickSourceCityForFounding`), co zgadza się z wnioskiem w pkt 4.
6. **Kontrola gracza przy limicie i wskaźnik UI — CZĘŚCIOWO.**
   - Kontrola gracza (owner 0): NIE_ZMIERZONO. W tym przebiegu Rzym ma pop 4 (T30), nie osiągnął limitu; wymagany jest osobny przebieg z graczem na limicie.
   - Wskaźnik „tury do +1” przy limicie — **ODRZUCONA hipoteza „+1 za 0 tur”** na podstawie kodu: w `cityPanel.ts:5826` i w bloku ETA `cityPanel.ts:1818` warunek `view.atPopCap` jest sprawdzany PRZED `turnsUntilNextCitizen`, więc przy limicie UI pokazuje „limit ludności — brak kolejnego obywatela”, a nie „w tej turze”. Potwierdzenie na ekranie (zrzut UI): NIE_ZMIERZONO.
   - Zaobserwowana rozbieżność kodu (do decyzji, nie błąd rachunku): wiersz „Postęp do +1 obywatela” (`cityPanel.ts:5820`, `:6016`) pokazuje `fmtDecPl(wzrostUlamkowy) / 1` bez sprawdzenia limitu, więc przy limicie widać „1,44 / 1”. Jest to ta sama nadwyżka, która się nie zeruje.
   - Wiki: przeszukanie `gra/src` i `gra/data` (`limit ludno`, `bufor`) nie znalazło treści opisującej zachowanie bufora przy limicie. Pełny przegląd treści wiki NIE_ZMIERZONO.
7. **Cztery spadki przypisane do buntu — PRZYJMUJĘ, wyjaśnione z śladu.** Zdarzenia `bunt` w śladzie: T27 city7 (Machu Picchu, o4) → city6 (Cusco, o4); T27 city10 (Sparta, o7) → city9 (Ateny, o7); T29 city17 (Sacsayhuamán, o4) → city6 (Cusco, o4); T29 city20 (Argos, o7) → city9 (Ateny, o7). Mechanizm: `main.ts:45609–45623` — gdy miasto nie jest chronione (`!osiedleImmune`, `!postCaptureLawActive`, `!graceUpd.revoltWarning`, `!city.rebelState`), `orderEff.revoltRisk > 0` i `rng() < effectiveRevoltRisk`, jeden obywatel jest przenoszony do `pickRevoltMigrationTarget` tego samego właściciela (−1 źródło, +1 cel; suma ludności bez zmiany). Dlaczego `revoltRisk > 0` w tych czterech miastach: wartość Porządku NIE_ZMIERZONO (nie była w śladzie).
8. **Brak harnessu `gra/tools/ai-city-pop-diag-*.cjs` — PRZYJMUJĘ jako minimum.** Harness audytu `ai-growth-audit-run.cjs` użyto bez zmian (ta sama wersja co w audycie, wynik zgodny). Dodano do runu skrypt generujący tabelę z śladu: `evidence/table-from-trace.cjs`. Nowego harnessu w `gra/tools` nie tworzę w tej rundzie (nie blokuje zgodnie z pkt 8 Evaluatora).

## Wynik (po poprawkach)

- Zamrożenie ułamka przy pop 10: blokada przyrostu przy limicie (`population-growth-v85.ts:354–358`, pętla `while (frac >= 1 && pop < popCap)`); nadwyżka ≥1 NIE jest kasowana. Zamierzone w kodzie (komentarz `empire-food.ts:530`). Czy nadwyżka ma się zerować — pytanie projektowe, nie błąd rachunku.
- Spadki 10→9 i 5→4 u Xi'an oraz 9→8 itd.: koszt założenia miasta AI (1 ludności z WNIOSKOWANEGO źródła, po wzroście tury). Nie głód (`fed` true, `debt` 0 wszędzie), nie rebelia dla tych miast.
- Cztery spadki T27/T29 (Machu Picchu, Sparta, Sacsayhuamán, Argos): migracja buntu z Porządku (przenoszone do tego samego właściciela).
- Dla Pekinu: 2 opłaty za założenie (T12, T27); zmiana właściciela w T8 bez zapisanej przyczyny.

## Tabela tura po turze: Xi'an (city3) i Pekin (city5), seed 4242, maks. ustawienia

Źródło: `evidence/run-4242-trace.trim.json.gz` przez `evidence/table-from-trace.cjs`. Pop/frac/racja/cap/Spichlerz z tiku. „bez wzrostu (N)” = tik bez przyrostu, N po tiku. Założenia: nowe miasto właściciela 1 pojawia się w zrzucie w tej samej turze (źródło wnioskowane, patrz pkt 4).

| T | Xi'an pop | Xi'an frac | Xi'an racja | Xi'an cap | Xi'an Spichlerz | Xi'an %/tura | Xi'an zdarzenia | Pekin owner | Pekin pop | Pekin frac | Pekin racja | Pekin cap | Pekin Spichlerz | Pekin %/tura | Pekin zdarzenia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 0.0000 | 6 | - | - | - | - | 3 | 1 | 0.0000 | 6 | - | - | - | - |
| 2 | 1 | 0.2100 | 2.5 | 6 | false | 21.00 | bez wzrostu (1) | 3 | 1 | 0.1365 | 2.5 | 6 | false | 13.65 | bez wzrostu (1) |
| 3 | 1 | 0.4275 | 3 | 6 | false | 21.75 | bez wzrostu (1) | 3 | 1 | 0.2730 | 2.5 | 6 | false | 13.65 | bez wzrostu (1) |
| 4 | 1 | 0.6375 | 2.5 | 6 | false | 21.00 | bez wzrostu (1) | 3 | 1 | 0.4095 | 2.5 | 6 | false | 13.65 | bez wzrostu (1) |
| 5 | 1 | 0.8550 | 3 | 6 | false | 21.75 | bez wzrostu (1) | 3 | 1 | 0.5460 | 2.5 | 6 | false | 13.65 | bez wzrostu (1) |
| 6 | 2 | 0.0650 | 2.5 | 6 | false | 21.00 | wzrost 1→2 | 3 | 1 | 0.6825 | 2.5 | 6 | false | 13.65 | bez wzrostu (1) |
| 7 | 2 | 0.4550 | 2.5 | 6 | false | 19.50 | bez wzrostu (2) | 3 | 1 | 0.8925 | 2.5 | 6 | false | 21.00 | bez wzrostu (1) |
| 8 | 2 | 0.8000 | 2 | 6 | false | 17.25 | bez wzrostu (2) | 1 | 2 | 0.1025 | 6 | 6 | false | 21.00 | wzrost 1→2 |
| 9 | 2 | 0.1900 | 2.5 | 6 | false | 19.50 | wzrost 2→3; założenie miasta (3→2, nowe miasto: Nankin(o1)) | 1 | 2 | 0.3560 | 2.5 | 6 | false | 12.68 | bez wzrostu (2) |
| 10 | 2 | 0.5350 | 2 | 6 | false | 17.25 | bez wzrostu (2) | 1 | 2 | 0.5802 | 2 | 6 | false | 11.21 | bez wzrostu (2) |
| 11 | 2 | 0.9250 | 2.5 | 6 | false | 19.50 | bez wzrostu (2) | 1 | 2 | 0.8337 | 2.5 | 6 | false | 12.68 | bez wzrostu (2) |
| 12 | 3 | 0.3150 | 2.5 | 6 | false | 19.50 | wzrost 2→3 | 1 | 2 | 0.0872 | 2.5 | 6 | false | 12.68 | wzrost 2→3; założenie miasta (3→2, nowe miasto: Kaifeng(o1)) |
| 13 | 3 | 0.8550 | 2.5 | 6 | false | 18.00 | bez wzrostu (3) | 1 | 2 | 0.4772 | 2.5 | 6 | false | 19.50 | bez wzrostu (2) |
| 14 | 3 | 0.3950 | 2.5 | 6 | false | 18.00 | wzrost 3→4; założenie miasta (4→3, nowe miasto: Suzhou(o1)/Vilcabamba(o4)/Argos(o7)) | 1 | 2 | 0.8672 | 2.5 | 6 | false | 19.50 | bez wzrostu (2) |
| 15 | 3 | 0.9350 | 2.5 | 6 | false | 18.00 | bez wzrostu (3) | 1 | 3 | 0.2572 | 2.5 | 6 | false | 19.50 | wzrost 2→3 |
| 16 | 4 | 0.4750 | 2.5 | 6 | false | 18.00 | wzrost 3→4 | 1 | 3 | 0.7973 | 2.5 | 6 | false | 18.00 | bez wzrostu (3) |
| 17 | 5 | 0.0750 | 2.5 | 6 | false | 15.00 | wzrost 4→5 | 1 | 4 | 0.3373 | 2.5 | 6 | false | 18.00 | wzrost 3→4 |
| 18 | 4 | 0.7125 | 2 | 6 | false | 12.75 | bez wzrostu (5); założenie miasta (5→4, nowe miasto: Chengdu(o1)/Tumbes(o4)/Syrakuzy(o7)) | 1 | 4 | 0.9673 | 2 | 6 | false | 15.75 | bez wzrostu (4) |
| 19 | 5 | 0.3125 | 2.5 | 6 | false | 15.00 | wzrost 4→5 | 1 | 5 | 0.5673 | 2.5 | 6 | false | 15.00 | wzrost 4→5 |
| 20 | 6 | 0.0625 | 2.5 | 10 | true | 15.00 | wzrost 5→6 | 1 | 6 | 0.3173 | 2.5 | 6 | false | 15.00 | wzrost 5→6 |
| 21 | 6 | 0.0525 | 2.5 | 10 | true | 16.50 | wzrost 6→7; założenie miasta (7→6, nowe miasto: Chongqing(o1)/Tiwanaku(o4)/Efez(o7)) | 1 | 6 | 0.3173 | 1.5 | 6 | false | 9.00 | bez wzrostu (6) |
| 22 | 7 | 0.0425 | 2.5 | 10 | true | 16.50 | wzrost 6→7 | 1 | 6 | 0.3173 | 1.5 | 6 | false | 9.00 | bez wzrostu (6) |
| 23 | 8 | 0.1975 | 2.5 | 10 | true | 16.50 | wzrost 7→8 | 1 | 6 | 0.3173 | 1.5 | 6 | false | 9.00 | bez wzrostu (6) |
| 24 | 8 | 0.5775 | 3 | 10 | true | 17.25 | wzrost 8→9; założenie miasta (9→8, nowe miasto: Wuhan(o1)/Knossos(o7)) | 1 | 6 | 0.8573 | 1.5 | 10 | true | 9.00 | bez wzrostu (6) |
| 25 | 9 | 0.9575 | 3 | 10 | true | 17.25 | wzrost 8→9 | 1 | 7 | 0.8922 | 3 | 10 | true | 17.25 | wzrost 6→7 |
| 26 | 10 | 1.4425 | 2.5 | 10 | true | 16.50 | wzrost 9→10 | 1 | 9 | 0.0473 | 2.5 | 10 | true | 16.50 | wzrost 7→9 |
| 27 | 10 | 1.4425 | 1.5 | 10 | true | 12.00 | bez wzrostu (10) | 1 | 9 | 0.6673 | 3.5 | 10 | true | 18.00 | wzrost 9→10; założenie miasta (10→9, nowe miasto: Guangzhou(o1)) |
| 28 | 10 | 1.4425 | 1.5 | 10 | true | 12.00 | bez wzrostu (10) | 1 | 10 | 1.2198 | 3 | 10 | true | 17.25 | wzrost 9→10 |
| 29 | 10 | 1.4425 | 1.5 | 10 | true | 12.00 | bez wzrostu (10) | 1 | 10 | 1.2198 | 1.5 | 10 | true | 7.80 | bez wzrostu (10) |
| 30 | 9 | 1.4425 | 1.5 | 10 | true | 12.00 | bez wzrostu (10); założenie miasta (10→9, nowe miasto: Shanghai(o1)) | 1 | 10 | 1.2198 | 1.5 | 10 | true | 12.00 | bez wzrostu (10) |

Uwagi do tabeli:
- Xi'an T18: pop 5 przed tikiem bez wzrostu, po tiku 4 (założenie). Xi'an T30: pop 10 bez wzrostu, po tiku 9 (założenie). Remis T30: Xi'an, Pekin, Luoyang na 10 (Luoyang w T29 i T30 ma pop 10, frac 0,5206).
- Xi'an i Pekin od T26/T28 mają ułamek ≥1 przy pop 10 (1,4425 i 1,2198); tik przy limicie nie dodaje przyrostu (`wzrost false`), ułamek się nie zmienia.
- Kolumny produkcja/zużycie/Szczęście/Porządek/oblężenie/okupacja/wiek miasta: NIE_ZMIERZONO (patrz pkt 1 powyżej).

## Spadki populacji (cała mapa)

Spadki widoczne w zrzucie tura po turze (pop po tiku mniejszy niż przed tikiem): 7 spadków netto nie-buntowych oraz 4 bunty. Dodatkowo spadki „zjedzone” przez przyrost w tym samym tiku (np. Xi'an T9, T14, T21, T24; Pekin T12) widać dopiero w porównaniu `popPo` ze śladu i `pop` z zrzutu (tabela powyżej).

- Spadki netto (założenie miasta, bez zdarzenia w śladzie): T16 Cusco (o4, nowe miasto Tambo Colorado o4), T17 Ollantaytambo (o4, Quito o4), T18 Xi'an (o1, Chengdu o1), T20 Korynt (o7, Olimpia o7), T21 Cusco (o4, Tiwanaku o4), T23 Cusco (o4, Nazca o4), T30 Xi'an (o1, Shanghai o1). Każdy spadek ma w tej samej turze nowe miasto tego samego właściciela; źródło kosztu NIE_ZMIERZONO per miasto poza Xi'an i Pekinem (dla pozostałych AI tylko zgodność czasowa).
- Bunt (zdarzenia `bunt` w śladzie): T27 Machu Picchu, T27 Sparta, T29 Sacsayhuamán, T29 Argos.
- Głód: brak (`fed` true, `debt` 0 w tabeli Xi'an i Pekin).

## TESTY / BRAMKI

- Przebieg: harness audytu (bez zmian), headless Chromium, seed 4242, 30 tur, Trudny, Standardowy, racja 6, pula Pracy 100%. Zrzut `run-4242.json` w scratch (poza repo), ślad w `evidence/run-4242-trace.trim.json.gz`.
- Generator tabeli uruchomiony na śladzie z tej rundy: 30 wierszy (zob. `evidence/table-from-trace.cjs`).
- Nie uruchomiono `npm run build`/`npm run dev` w repo; zmian w `gra/` nie ma (`git diff --name-only d14e510ff^..` obejmuje tylko pliki runu).
- Brak nowych testów jednostkowych (diagnostyka).

## BLOKADY

- Produkcja/zużycie żywności, Szczęście, Porządek, status oblężenia/okupacji/rebelii, wiek miasta: NIE_ZMIERZONO (instrumentacja tej rundy ich nie zapisuje).
- Przyczyna zmiany właściciela Pekinu w T8: NIE_ZMIERZONO.
- Wartość Porządku w miastach z buntem T27/T29: NIE_ZMIERZONO.
- Kontrola gracza przy limicie: NIE_ZMIERZONO.
- Zrzut ekranu wskaźnika UI przy limicie: NIE_ZMIERZONO (ustalenie z kodu, nie z ekranu).

## RUNDY

2/5 (obrona po rundzie 1/5, werdykt FAIL/zarzuty Evaluatora przyjęte; Operator HAIKU).

## NASTĘPNY KROK

Orkiestrator: Evaluator ponownie ocenia tę obronę. Dla pełnej zgodności z kryterium kolumn (produkcja, zużycie, Szczęście, Porządek, oblężenie, wiek miasta) potrzebny jest osobny przebieg z rozszerzoną instrumentacją (poza repo) — proponowany jako kolejna runda, jeśli Evaluator uzna brak za blokujący. Pytania ABC (gra) do właściciela bez zmian: zerować czy zostawiać nadwyżkę ułamka przy limicie; źródło kosztu założenia (największe vs inne).

## UWAGI-DLA-ORKIESTRATORA

1. Kandydat BŁĄD-GRY z audytu nadal ZAMKNIĘTY jako niebłąd rachunku populacji (bez zmian wniosku).
2. Poprawiony wniosek o źródle kosztu założenia: 6 opłat Xi'an (nie 2) i 2 Pekinu; źródło wnioskowane.
3. Zmiana właściciela Pekinu w T8 (3→1) nie była w poprzednim raporcie: warto sprawdzić osobno, czy to zamierzone przejęcie (poza zakresem tego tematu).
4. Wiersz UI „Postęp do +1 obywatela 1,44 / 1” przy limicie (`cityPanel.ts:5820`, `:6016`) — kandydat do pytania ABC o ekran, nie błąd rachunku.
5. Scratch (poza repo): trimowany zrzut, skrypty `drops.cjs`, `founded.cjs`, `table.cjs` — nieużyte do tej obrony; źródło tabeli to `evidence/table-from-trace.cjs`.

## DEPLOY/PUSH

NIE WYKONANO (commit tylko pliku raportu i skryptu w katalogu runu; bez push na main, bez deployu).
