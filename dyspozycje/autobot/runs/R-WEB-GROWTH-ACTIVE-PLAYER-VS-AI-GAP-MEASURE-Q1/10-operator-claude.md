STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/src, gra/data, gra/tools)
TEMAT: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1
GOAL: zmierzyć lukę wzrostu miast gracz–AI dla gracza AKTYWNEGO (realistyczny styl gry) przy tej samej wielkości miasta i powiedzieć, ile luki zostaje po odjęciu zamierzonych przewag AI i pasywności.
ZMIANY/COMMIT: tylko katalog `dyspozycje/autobot/runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/`: ten raport + `pomiary-r3/` (setup, narzędzia, patch, tabele .md, surowe .json.gz). Wszystkie patche i buildy w KOPII poza repo. Baza: 3c9f209c8 (kod gry = main 567814d09). Poprzedni raport r2 (wnioski „67 %” i „luka realna zanika”) USUNIĘTY: był artefaktem haka testowego (pula Pracy 1 000 000 i ludność >= 10 dla miast gracza).
TESTY: pomiary w przeglądarce (headless Chrome, realny `doStartGame` i `endTurn`), 40 tur, Egipt, szczegóły i polecenia w `pomiary-r3/00-setup-r3.md`. Liczby z surowych JSON (gunzip) przez `pomiary-r3/narzedzia/analyze3.py`; tabele w `pomiary-r3/analiza-glowna-B-C-N.md`.
BLOKADY: patrz sekcja „NIE ZMIERZONO”.
RUNDY: 3/5 (Operator Sonnet po 2 nieudanych rundach Haiku).
NASTĘPNY KROK: Evaluator → Final Control; pytania P1–P3 buduje orkiestrator (poniżej tylko fakty).
DEPLOY/PUSH: NIE WYKONANO

## Co zmierzono i jak (czysty gracz aktywny)

Seria C (gracz aktywny, trudność gry `hard` = poziom maksymalny; Racja 6, Praca na ulepszenia 100%, tempo wzrostu `wysoki` x1,5, barbarzyńcy i kultura+religia `trudny`; koszt jednostek `normalny` — ODSTĘPSTWO od maksimum, jak w B/diag, bo przy `wysoki` gracz w części ziaren nie kończy tury od ok. T17):
- hak testowy OCZYSZCZONY: bez puli Pracy 1 000 000, bez ludności >= 10, bez `giveBuildings`, bez dopisywania skarbca, bez wyłączania klampu Racji (bez `patch-build ctrl`);
- 2. i 3. miasto zakładane REALNĄ ścieżką (koszt 20 Pracy + 1 ludność z miasta-źródła): ziarno 7 w T8 i T12, 123 w T9 i T16, 42 w T9 i T15, 4242 w T9 i T16;
- „Korzystaj z zapasów” włączone od startu; podatki domyślne; kolejka budowy zwykłym kosztem (spichlerz, studnia, garncarnia, stela, stolarnia, warsztat kamieniarski, targowisko, cegielnia, biblioteka, akwedukt; przy pustej kolejce dopisywane kolejne);
- garnizon: 1 jednostka wojskowa na miasto (ODSTĘPSTWO: powstaje bez kosztu werbunku, utrzymanie płatne normalnie);
- decyzje jak gracz przez UI: pusta kolejka → dopisanie budynków, bunt → „Zignoruj”, karta dyplomatyczna → ✕, oferta handlowa AI blokująca turę → odrzucenie (realny handler), blokada skarbca → „Zwiększ podatek”, a gdy gra pisze „nawet maksymalny podatek nie wystarczy” → rozwiązanie jednostek (realne `disbandPlayerUnit`; najpierw jednostki startowe, garnizony scenariusza dopiero w ostateczności).

ODSTĘPSTWO ZIARNA 4242: z pełną listą budynków gracz bankrutuje w T16–T17 (po rozwiązaniu wszystkich jednostek prognoza skarbca dalej ujemna, gra nie pozwala zakończyć tury) — wynik zapisany w `pomiary-r3/surowe-przerwane/`. Ziarno 4242 w serii C jest więc zmierzone na liście „lean” (spichlerz, studnia, stela, akwedukt; przy pustej kolejce także garncarnia, stolarnia, kamieniarski, targowisko, spichlerz II). Ziarna 7, 123, 42: pełna lista. Wrażliwość listy: seria L (lean) osobno, patrz niżej. Seria C NIE JEST jednorodna: ziarno 4242 jest na liście lean, pozostałe na pełnej liście; różnica lean vs pełna (ok. 1,4–1,6 pp) jest tego samego rzędu co rozstęp ziaren, więc nagłówek 8,25 czytać z tym zastrzeżeniem.
ODSTĘPSTWO ZIARNA 42: pierwszy przebieg zawiesił się w T38 (proces Chrome, brak wyniku T39–T40; zachowany w `surowe-przerwane/`); seria C używa POWTÓRZONEGO przebiegu ziarna 42 (T40 ukończone, ta sama konfiguracja).

## Wynik główny: luka AI−gracz przy tym samym rozmiarze miasta (pp/turę, miara „total” silnika, już po tempie x1,5), T5–T40

Źródło: `pomiary-r3/analiza-glowna-B-C-N.md` (waga = rozkład rozmiarów miast gracza; n par = obserwacje miasto-tura gracza w dopasowanych rozmiarach; n AI = obserwacje AI).

| Seria | Ziarna | n par gracz / n AI | luka (średnia ważona) | średnia z par | mediana z par | luka per ziarno (n) | rozstęp ziaren | luka realna (pop/turę) |
|---|---|---|---|---|---|---|---|---|
| B pasywny (z r2, bez zmian) | 42, 7, 123, 4242 | 144 / 16053 | **+12,93** | +12,93 | +13,99 | 123 +13,28 · 42 +13,90 · 4242 +14,18 · 7 +10,73 (po 36) | +10,73 … +14,18 | +0,294 |
| C aktywny, hard | 42, 7, 123, 4242 | **358 / 15907** | **+8,25** | +8,25 | +8,14 | 123 +7,31 (89) · 42 +9,11 (90) · 4242 +9,57 (89) · 7 +7,13 (90) | **+7,13 … +9,57** | +0,169 |
| N aktywny, normal (kontrola) | 7, 123 | 186 / 3897 | +5,74 | +5,74 | +4,92 | 123 +6,25 (91) · 7 +5,07 (95) | +5,07 … +6,25 | +0,085 |
| L aktywny, hard, lean (wrażliwość) | 7, 123, 4242 | 271 / 12059 | +8,99 | +8,99 | +9,45 | 123 +8,92 · 4242 +9,57 · 7 +8,48 | +8,48 … +9,57 | +0,170 |

(Rozbicie pop ≤4 / 5+ w plikach tabel; w serii C 322 z 358 par to miasta pop ≤4, 36 par pop 5+, więc wynik dotyczy głównie małych miast; luka w pop 5+ w serii C: +9,05, ziarna 7: +10,73, 123: +6,35, n 36.)

### Ile luki zostaje u gracza aktywnego
- **Zostaje ok. 64 % luki pasywnego gracza (8,25 z 12,93 pp/turę), zamknięte ok. 36 %.** Dla ziarna po ziarnie (C/B): 7: 66 %, 123: 55 %, 42: 66 %, 4242: 67 %. Rozstęp ziaren C: 7,13–9,57 pp/turę; mediana z par 8,14.
- W mierze realnego przyrostu ludności (pop/turę): 0,294 (B) → 0,169 (C), czyli zostaje ok. 57 %.
- Bez premii trudności AI (seria N, trudność normal): +5,74 pp/turę (2 ziarna, rozstęp 5,07–6,25). Różnica hard − normal = 2,51 pp (premia trudności AI = +2,00 pp przed tempem = +3,0 pp po tempie; zgodne z MEAS970).
- Gdy gracz buduje więcej (pełna lista budynków) niż „lean”: luka niższa o ok. 1,4–1,6 pp/turę na tych samych ziarnach (ziarno 7: 7,13 vs 8,48; ziarno 123: 7,31 vs 8,92).
- Podział na fazy (luka total, pp/turę po tempie; `pomiary-r3/okresy-T16-T17.md`, `pomiary/`-B przez `pomiary-r3/narzedzia/phase.py`): C: T5–16 +4,37 (n 76), T17–40 +9,36 (n 282); B: +8,00 (n 48), +15,36 (n 96); N: −2,93 (n 42), +7,25 (n 143). C/B = 55 % w T5–16 i 61 % w T17–40, więc wniosek „ok. 64 %” nie wynika z mieszania faz, ale luka silnie zależy od fazy. Pary z jednej gry nie są niezależne: efektywne n jest mniejsze niż 358, a niepewność to co najmniej rozstęp ziaren 7,13–9,57.
- Nic nie wskazuje, że luka „zanika” u gracza aktywnego (wcześniejszy wniosek z r2 wycofany).

## Rozbicie luki serii C na składniki (średnia ważona AI−gracz, pp/turę)

Składniki „przed tempem” z silnika; tempo x1,5 mnoży WSZYSTKIE składniki (paceDelta = 0,497 × suma składników), więc kolumna „po tempie” = składnik × 1,5. Źródło: `pomiary-r3/analiza-glowna-B-C-N.md`.

| Składnik | B (pasywny) przed tempem | C (aktywny) przed tempem | C po tempie | Uwaga |
|---|---|---|---|---|
| premia trudności AI | +2,00 | +2,00 | **+3,00** | zamierzona (hard); w serii N = 0 |
| racja (żywność) | +3,76 | +1,13 | +1,70 | „Korzystaj z zapasów” zamyka ok. 2,6 z 3,8; reszta narasta po T16 (niżej) |
| szczęście | +2,27 | +1,31 | +1,97 | m.in. linie Kultura i Religia (niżej) |
| zaopatrzenie obywateli (surowce) | +1,54 | +1,35 | +2,03 | to NIE jest armia: surowce obywateli |
| cywilizacja | −0,82 | −0,81 | −1,22 | przewaga gracza (Egipt), nie AI |
| spichlerz | +0,34 | −0,25 | −0,38 | gracz aktywny ma Spichlerz |
| inne (reszta rozbicia) | −0,47 | +0,80 | +1,20 | nienazwana reszta w danych |
| małe miasto / zdrowie | 0,00 / 0,00 | −0,02 / 0,00 | −0,03 | |
| suma przed tempem | +8,62 | +5,51 | | |
| tempo (paceDelta) | +4,31 | +2,74 | (już wliczone w kolumnie „po tempie”) | wzmacnia, nie jest osobną przyczyną |
| **luka total** | **+12,93** | **+8,25** | **+8,25** | |

Wnioski o zamierzonych przewagach (w pp/turę po tempie, seria C, 8,25 łącznie):
- (i) tempo/premia trudności/cywilizacji: premia trudności AI +3,0; cywilizacja −1,2 (na korzyść gracza); samo tempo nie jest przyczyną (mnożnik) — **netto ok. +1,8 pp**;
- (ii) kultura +10 AI: w liniach szczęścia miasta „Kultura (udział własnej 100%)” AI ma +16, gracz +6 w KAŻDYM z 4 ziaren (różnica +10 pkt szczęścia); to samo dla „Religia (udział własnej 100%)” (+16 vs +6). Składnik szczęścia rośnie ok. 1 pp przed tempem na 10 pkt szczęścia (zmierzone: skokowo = szczęście/10, nachylenie 0,097 pp/pkt), czyli **+10 pkt ≈ 1,0 pp przed tempem ≈ 1,5 pp po tempie na linię (ok. 18 % luki 8,25)**; obie linie razem ok. 3,0 pp po tempie. UWAGA (obrona r3): to oszacowanie GÓRNE i nieuzgodnione z rozbiciem: obie linie łącznie (2,0 pp przed tempem) przekraczają cały składnik szczęścia serii C (+1,31 przed tempem), więc przypisanie per linia nie jest zgodne z danymi. NIE ZMIERZONO, czy ta różnica linii wynika wprost z „+10 kultury” na starcie AI, czy z ogólnie wyższej kultury AI (średnia kultura miasta: AI 27,0 vs gracz 7,1);
- (iii) darmowe utrzymanie wojska AI do T40: osobnego składnika nie ma (składnik „zaopatrzenie” to surowce obywateli, nie armia). Efekt pośredni widać w składniku racji: w serii C luka składnika racji przechodzi z −0,46 (T5–T16, gracz w oknie darmowego utrzymania) na +1,78 (T17–T40, gracz płaci utrzymanie) przed tempem (w serii N: −1,17 → +1,43), a łączna luka z +4,37 (T5–T16) na +9,36 (T17–T40) (N: −2,93 → +7,25). To ZGODNE z hipotezą P3, ale to GÓRNE OGRANICZENIE, nie izolowany efekt (w tym samym czasie rosną miasta i zmienia się mix składników); osobnej serii z płaceniem przez AI NIE ZMIERZONO. Plik: `pomiary-r3/okresy-T16-T17.md`; w T16–T19 wszystkie przebiegi musiały rozwiązać 4–5 jednostek, bo skarbiec nie udźwignął utrzymania;
- (iv) pasywność: B → C zamyka 4,68 pp/turę (racja −2,63, szczęście −0,96, spichlerz −0,59, zaopatrzenie −0,19, inne +1,27, tempo −1,57 przed/po jak w tabeli).

Pozostała luka po odjęciu zamierzonych przewag (seria C, po tempie): 8,25 − 3,00 (premia trudności) = 5,25 pp/turę (to poziom serii N: 5,74); z czego ok. 1,5 (kultura) lub ok. 3,0 (kultura+religia, górna granica) to różnica kultury/religii, a składnik racji w T5–T40 wynosi +1,70 po tempie (1,13 × 1,5); sam okres T17–T40 to +1,78 przed tempem (ok. +2,7 po tempie) (P3/P1).

## Wniosek jednozdaniowy per pytanie (bez rekomendacji)
- **P1 (racja z zapasów domyślnie):** składnik racji zamyka się w B→C o 2,63 pp przed tempem (3,95 po tempie = ok. 84 % zamknięcia B→C o 4,68 pp i ok. 31 % luki B). B→C zmienia jednak naraz zapas, budynki, 2–3 miasta, garnizon i klamp; serii izolującej sam zapas nie ma, więc udział zapasu NIE ZMIERZONO. Po T16 racja gracza odstaje od AI o +1,78 pp przed tempem w T17–T40.
- **P2 (+10 kultury AI):** linia szczęścia „Kultura” daje AI +10 pkt szczęścia ponad gracza w każdym ziarnie; przy nachyleniu 0,097 pp/pkt to oszacowanie górne ok. 1,5 pp/turę po tempie (ok. 18 % CAŁEJ luki 8,25, nie pozostałej). Z linią „Religia” razem ok. 3,0 pp, ale to przekracza cały składnik szczęścia serii C (+1,31 przed tempem): przypisanie liczbowe NIE jest zgodne z rozbiciem.
- **P3 (darmowe utrzymanie wojska AI do T40):** skok składnika racji po T16 występuje w każdej serii przed tempem: C −0,46 → +1,78; N −1,17 → +1,43; B +0,28 → +5,59. W oknie T17–T18 gracz rozwiązuje 4–5 jednostek, a zapas gracza spada (C: 4,7 przy AI 347,2; tabela w `pomiary-r3/analiza-glowna-B-C-N.md`). Płacenie utrzymania przez gracza jest wyjaśnieniem konkurencyjnym, nierozdzielonym; nie wolno go przypisywać wyłącznie darmowemu wojsku AI. Sam składnik „zaopatrzenie” nie dotyczy armii.

## Obserwacje rozgrywki (fakty z przebiegów, nie rekomendacje)
- Gracz aktywny z 3 miastami i kolejką budowy w trudności `hard` przy koszcie jednostek `normalny` trafia na blokadę końca tury przez skarbiec w T16–T19 w KAŻDYM przebiegu (4 z 4 hard, 2 z 2 normal); wyjście = podatek + rozwiązanie 4–5 jednostek startowych; ziarno 4242 z pełną listą budynków nie ma wyjścia (bankructwo T16–T17).
- Utrata miasta: ziarno 7 traci 1 z 3 miast w T37 (seria C) i w T40 (seria L); pozostałe ziarna i seria N bez utraty. Przyczyna NIE ROZSTRZYGNIĘTA (kontekst DIAG-LASTCITY2).
- Przy 3 miastach gracza rozmiary są małe: 162 z 358 par to miasta pop 1, 80 pop 2 (wzrost od 1 ludności, a miasto-źródło zakładania płaci 1 ludność).

## NIE ZMIERZONO
1. Izolowany efekt „+10 kultury AI”, „darmowego wojska AI” i „premii trudności” przez wyłączanie ich pojedynczo w grze (zmiana kodu gry byłaby wymagana, poza zakresem pomiaru).
2. Wpływ odstępstw harnessu (garnizon bez kosztu werbunku; rozwiązywanie jednostek przy blokadzie; odrzucanie ofert handlowych AI; lista budynków dobrana przez harness): oszacowany tylko pośrednio (seria L vs C).
3. Seria N (normal) dla ziaren 42 i 4242 (wymóg: co najmniej 2 ziarna — spełniony: 7, 123).
4. Pełna lista budynków na ziarnie 4242 (bankructwo); ziarno 42 w serii lean (L).
5. Poziom kosztu jednostek `wysoki` (maksimum) — nie mierzono (harness nie kończy tury przy ok. T17–T22 w części ziaren).
6. Przyczyna zawieszenia pierwszego przebiegu ziarna 42 w T38 (zasoby maszyny: ostrzeżenie OOM w tym czasie).

## UWAGI-DLA-ORKIESTRATORA
- Wynik (ok. 64 % luki u gracza aktywnego, rozstęp ziaren 7,1–9,6 pp/turę, hard) jest oparty na 4 ziarnach i 358 parach; kontrola normal 5,7 pp/turę.
- Odstępstwa i ich skutki wypisane wyżej; porównanie B vs C jest względne (to samo ziarno, ta sama baza gry).
- Hak `__dealsLiveDebug` odsłonięty tylko w kopii pomiarowej (`patch-clean.py`); `gra/src` nie zmieniono.
- Surowe dane: `pomiary-r3/surowe-*/` (gzip, razem ok. 3 MB). Kopia gra/ i dist w scratchpadzie poza repo (do usunięcia po przeglądzie; ok. 1,4 GB).
- Znalezisko poza zakresem: blokada skarbca T16–T19 u aktywnego gracza (wniosek do pytania Q109/TREASURYWARN, tylko fakt).
