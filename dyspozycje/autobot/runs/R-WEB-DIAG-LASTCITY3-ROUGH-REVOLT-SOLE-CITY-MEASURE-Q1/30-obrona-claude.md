STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; kod gry gra/src, gra/data, gra/tools nietknięty)
TEMAT: R-WEB-DIAG-LASTCITY3-ROUGH-REVOLT-SOLE-CITY-MEASURE-Q1
GOAL: rozstrzygnąć A (zamierzona reguła, w realnej partii z aktywnym graczem rzadka) / B (artefakt pasywnego harnessu) / C (błąd gry) dla buntu jedynego miasta gracza.
ZMIANY/COMMIT: tylko dyspozycje/autobot/runs/R-WEB-DIAG-LASTCITY3-ROUGH-REVOLT-SOLE-CITY-MEASURE-Q1/** (raport 30-obrona-claude.md, pomiary/surowe/ (+8 plików K0bH/P5G1/P5G0T), pomiary/tabela-obrona-r2.md, pomiary/narzedzia/ (runner z opcją REGARR, job skrypty, an-lc3.js)). Baza kodu: 7db350e5b (kandydat r1), gra/ identyczne z d1c243e42 / 567814d09.
TESTY: pomiary w kopii poza repo (scratchpad/lc3r2, instrumentacja PATCH-kopia-vs-main-d1c243e42.diff zaaplikowana bez zmian, `npx vite build` exit 0). Wszystkie serie: exit=0, 40 tur, bez błędów (res.error puste). Ustawienia: trudność gry = hard, miasta-państwa = hard, racja 6, Praca na ulepszenia 100%, koszt jednostek wysoki (domyślny dla runnera), BYPASS=1 (obejście bramki skarbca jak w K0bT). Surowe dane: pomiary/surowe/run-*.json.gz.
BLOKADY: brak. Nie wykonano: aktywny gracz; wygląd ostrzeżenia na ekranie (zrzut); easy; P5G2L (pominięte w r1 jako nieinformacyjne, bez zmiany decyzji).
RUNDY: 2/5 (runda 1 = 10-operator-claude.md, werdykt Evaluatora: 5 zarzutów).
NASTĘPNY KROK: Evaluator (weryfikacja r2 i odpowiedzi na zarzuty).
DEPLOY/PUSH: NIE WYKONANO

## 1. Odpowiedzi na zarzuty Evaluatora

Nr 1 (garnizon +20 na jednostkę): PRZYJMUJĘ. Błąd w opisie reguły. Zmierzone w surowych danych (prawLines, pole value):
- hard, 2 jednostki: "Garnizon (2 jedn.)" = 30 (P5G2 123, T8); hard, 1 jednostka: "Garnizon (1 jedn.)" = 15 (P5G1, T8, wszystkie 4 ziarna);
- normal, 2 jednostki: "Garnizon (2 jedn.)" = 40 (K0bN 123, T21).
Czyli: hard = 15 Prawa na jednostkę, normal = 20 na jednostkę. Wniosek A dla hard nie zmienia się, poprawiona jest tylko liczba w opisie.

Nr 2 (seria naturalna tylko na normal; brak K0bH): PRZYJMUJĘ, zmierzone. Zasada testowania (2026-11-26) wymaga maksimum (hard). Wykonano K0bH: hard, bez wymuszeń, z tą samą instrumentacją, 4 ziarna (123, 42, 7, 4242), do T40.
Wynik: buntu 0/4. maxPop 2 / 2 / 3 / 4. Najniższy Porządek w całej serii 39,9–44,5 % (próg buntu na hard = 14 %), garnizon żywy do T40 we wszystkich czterech (2 jednostki). Odpowiada to zarzutowi o próg: na hard naturalne spadki Porządku nie zbliżają się do progu w tych przebiegach. Zastrzeżenie: ziarna 123 i 42 dają identyczne trajektorie miasta (pop i Porządek co turę), jak wcześniej P5G0 i P5G2. Przyczyny nie badano; 4 ziarna nie są w tej serii 4 niezależnymi próbkami.

Nr 3 (przyczyna utraty garnizonu w T23 nie jest wykazana): PRZYJMUJĘ. Zapis w §3 r1 był wnioskiem z sąsiedztwa. Unit flow nie zapisuje przyczyny zniknięcia (zniknietePrzyczyny = {}, zniknieteBezPrzyczyny = 2 w T23, ziarno 123 normal). Przyczyna jest nieustalona. Barbarzyńca "Wojownik szekelesz" stał obok miasta w T22–T23, ale nie jest to dowiedzione. W §3 r2 usunięto stwierdzenie o przyczynie.

Nr 4 (widoczność ostrzeżenia tylko jako tekst w DOM): PRZYJMUJĘ w zakresie werdyktu. Kryterium C rozstrzygnięte częściowo: w każdej turze z revoltWarning=true tekst ostrzeżenia jest w treści strony (r1, 28 tur-miast, bez wyjątku), brak ostrzeżenia dla buntu w danych. NIE ZMIERZONO: czy "Zakończ turę" jest blokowane przez ostrzeżenie, wygląd ostrzeżenia na ekranie (zrzut), położenie. Nie wykonano zrzutu w tej rundzie: wymaga trybu nie-headless i nie zmienia wniosku o buncie.

Nr 5 (niezmierzone luki: garnizon 1 jednostka przy pop 5; warianty podatków): PRZYJMUJĘ, obie luki zmierzone w tej rundzie (szczegóły §2).

## 2. Nowe serie (hard, 4 ziarna: 123, 42, 7, 4242; 40 tur; BYPASS=1)

Tabela: pomiary/tabela-obrona-r2.md (kolumny jak w tabela-serie.md).

| seria | opis | bunt | min Porządek % (tura) | maxPop | garnizon |
|---|---|---|---|---|---|
| K0bH | naturalna gra, bez wymuszeń, hard | 0/4 do T40 | 39,9–44,5 (T13–T17) | 2–4 | 2 jedn. przez cały czas |
| P5G1 | pop 5 wymuszony od T6, garnizon 1 jednostka (usuwany i dodawany jako 1 Wojownik każdą turę) | 0/4 do T40 | 17,1–22,0 (T7–T17) | 5–6 | 15 Prawa (1 jedn.) |
| P5G0T | pop 5 wymuszony od T6, garnizon 0, podatek skarbowy (procentPieniadz) = 0 % zamiast domyślnego wysokiego | 0/4 do T40 | 14,6–20,2 (T8–T10) | 6 | 0 od T7 |

Porównanie z wcześniejszymi seriami (r1, tabela-serie.md): P5G0 (pop 5, garnizon 0, podatek domyślny wysoki) = bunt 4/4 (T10); P5G2 (pop 5, garnizon 2) = 0/4; K0bN (normal, naturalnie) = 1/4.

Uwaga do P5G1: jednostka garnizonu jest dodawana na nowo po każdym czyszczeniu (CLEARG + REGARR w każdej turze od T6), więc to nie jest ta sama jednostka przez 40 tur. Wynik mówi o Prawie z jednej jednostki, nie o trwałym garnizonie z walkami.

Uwaga do P5G0T: zmieniony jest tylko podatek. Pozostałe linie Porządku (kultura, religia) bez zmian. Linia "Wysokie podatki" znika, Porządek rośnie o około 7,8 pkt. Minimum Porządku 14,6 % (ziarno 123, 42) jest tylko 0,6 pkt nad progiem hard 14 %. Próg nie został przekroczony w żadnym przebiegu, ale margines jest bardzo mały.

## 3. Wniosek (werdykt)

Werdykt A pozostaje, uściślony:
- Bunt jedynego miasta przy pop >= 5 zachodzi w zmierzonych warunkach wyłącznie, gdy jednocześnie: brak garnizonu (0 jednostek) ORAZ wysokie podatki (domyślne). Zmierzone 4/4 (P5G0 hard) i 4/4 (P5G0L hard, pop wymuszony od T20). Przy garnizonie 1 jednostka (P5G1) albo przy podatku 0 % (P5G0T) buntu nie ma w 4/4 (minimum Porządku 14,6–22,0 %, powyżej progu 14 %).
- Przy garnizonie 2 jednostki (P5G2) buntu nie ma w 4/4 (Porządek 26,5–31,4 %).
- Bez wymuszeń na hard (K0bH) buntu nie ma w 4/4 do T40 (Porządek minimum 39,9 %). Na normal naturalnie 1/4 (K0bN ziarno 123, T39, po utracie garnizonu).
- C (błąd gry): NIE STWIERDZONO. Każdy zmierzony bunt zachodzi przy Porządku poniżej progu. Nie znaleziono buntu przy Porządku powyżej progu.
- B (artefakt harnessu): CZĘŚCIOWO. Wymuszenie pop 5 (hak testowy) jest sztuczne. Sama utrata garnizonu w K0bN nie jest wymuszona, ale jej przyczyna jest nieznana (§1 nr 3).
- Częstość w realnej partii z aktywnym graczem: NIE ZMIERZONO. Na hard bez wymuszeń w pasywnym harnessie: 0/4.
- Dla decyzji o grze (DECISION_REQUIRED nie wystawiam): kandydat pytania pozostaje taki jak w r1 (widoczność utraty garnizonu i spadku Porządku dla gracza). Nowy wniosek: ustawienie podatku ma bezpośredni wpływ na bunt przy pop 5 bez garnizonu (zmiana Porządku o około 7,8 pkt), więc pytanie o tym, czy wysokie podatki powinny być traktowane jako czynnik buntu, jest zasadne. Nie rekomenduję żadnego wariantu.

## 4. NIE ZMIERZONO (po r2)
Aktywny gracz (uzupełnianie garnizonu, rozkazy, podatki w trakcie gry); pozostałe ustawienia podatków (tylko procentPieniadz = 0 i domyślne); P5G2L; garnizon 1 jednostka przy pop 5 z trwałą jednostką (nie kopia jednostki dodawanej co turę); zrzut ekranu i blokowanie "Zakończ turę" przez ostrzeżenie; easy; ziarna 123 i 42 dają identyczne przebiegi miasta (przyczyna nieznana, w tej rundzie nie badana).

## 5. Pliki
- pomiary/tabela-obrona-r2.md (tabela r2)
- pomiary/surowe/run-K0bH-egipt-*-hard.json.gz, run-P5G1-egipt-*-hard.json.gz, run-P5G0T-egipt-*-hard.json.gz
- pomiary/narzedzia/runner.cjs (z opcją REGARR), job-r2.sh (K0bH), jobg1.sh (P5G1), jobt.sh (P5G0T), sum1.js, an-lc3.js; job.sh z r1 bez zmian

## 6. UWAGI-DLA-ORKIESTRATORA
- Kopia robocza (scratchpad lc3r2: kopia/ z node_modules, dist/) zajmuje około 1,4 GB. Do usunięcia po przyjęciu wyników.
- Runner: przy wymuszeniu pop 5 podatek nie został podniesiony przez gracza testowego (tax-raise: 0 akcji we wszystkich seriach), więc wpływ podatku jest czysty.
