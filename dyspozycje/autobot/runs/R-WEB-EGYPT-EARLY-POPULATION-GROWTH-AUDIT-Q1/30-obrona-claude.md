# R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 — Obrona Operatora (Claude), po raporcie Evaluatora

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w gra/src i gra/data)
TEMAT: R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1
GOAL: odpowiedzieć na 5 zarzutów Evaluatora (commit f6c9026): poprawić to, co wadliwe, i odrzucić z dowodem to, co nieprawdziwe; dopełnić pomiar przy ustawieniach MAKSYMALNYCH.
KANDYDAT BAZOWY: 8e447ab5acef6a028a5a161324263e30358649ff (runda 1 Operatora). Baza: origin/main 108246343613a9e4519b89226d21f4dd3304b286.

## Odpowiedzi na zarzuty

### Zarzut 1 — miasta-państwa ownerId 9, 10, 11 rosną mocniej w wariancie Egipt — PRZYJMUJĘ
- Mój poprzedni raport błędnie uznał wiek za nieznany. Miasta-państwa 9, 10, 11 są zakładane w T0 (są w pierwszej migawce obu wariantów), więc wiek = tura.
- Dane z bazowego pomiaru (niskie koszty jednostek, `evidence/run-*-*.json`), porównanie po ownerId, tura 30 (seed 4242): Egipt 6/6/10 = 22, Grecy 5/5/6 = 16; seed 1337 (T30): Egipt 6/10/6 = 22, Grecy 5/5/5 = 15. Zgodne z zarzutem.
- Ważne ograniczenie, którego poprzednio nie podałem: identyfikator właściciela NIE wskazuje tej samej cywilizacji w obu wariantach. Nazwy miast tego samego ownerId różnią się: seed 4242, owner 9 = Teby (Egipt) / Sparta (Grecy), owner 11 = Abydos / Teby; seed 1337 w wariancie max owner 9 = uMgungundlovu (Zulu) w wariancie Egipt, a Memfis (Egipt) w wariancie Grecy. Czyli przypisanie cywilizacji miast-państw zależy od cywilizacji gracza. Porównanie po ownerId nie jest więc porównaniem tej samej cywilizacji.
- Przy ustawieniach maksymalnych kierunek różnicy zmienia się zależnie od seeda: seed 4242, T20 — suma 16 vs 16 (identycznie, pop i kultura); seed 1337, T14 — Egipt 14 vs Grecy 21 (wariant Grecy zatrzymany, patrz niżej).
- Wniosek: asymetria miast-państw w danych JEST, ale jej przyczyna NIE JEST rozstrzygnięta. Hipoteza (niesprawdzona w kodzie): inna cywilizacja AI przy owner 9–11 w każdym wariancie. Nie twierdzę, że to reguła wzrostu.

### Zarzut 2 — brak wymaganych kolumn bez deklaracji NIE_ZMIERZONO — PRZYJMUJĘ
- Dump miasta (34 klucze w JSON, sprawdzone w `evidence/run-egipt-4242.json`) NIE zawiera pól Spichlerz, Szczęście, Porządek ani źródłowej tabeli premii cywilizacja–epoka 45/45. Szukano w kluczach: spich/szczes/porz/kultur/relig/magaz/zapas/racj — znaleziono tylko poziomRacji, poziomRacjiOverride, magazynZywnosci, kultura.
- Deklaracja: Spichlerz, Szczęście, Porządek i tabela 45/45 = NIE ZMIERZONO (brak pól w dumpie; dodanie wymagałoby kolejnego haka w kopii).

### Zarzut 3 — fałszywa blokada ustawień maksymalnych — PRZYJMUJĘ (zarzut zasadny)
- Sprawdzenie w kodzie: hak `__cityStateStartUnitsTestDebug.startNewGame` (gra/src/main.ts ok. l. 32832) rzeczywiście miał na sztywno `kosztJednostekPace: 'niski'`, `barbariansLevel: 'normalny'`, `civTypesCount: 3` i brak kultury. Hak `__nnsMeasureDebug.startGame` (ok. l. 35147) przyjmuje `kosztJednostekPace`, `difficulty`, `kulturaReligiaLevel`, `kulturaReligiaLevelAI` — czyli maksimum da się ustawić. Mój zapis „nie da się” był błędny.
- Poprawka w tej rundzie: `gra/tools/egypt-growth-audit-patch.cjs` (sekcja c) podnosi w KOPII poza repo: koszt jednostek = Wysoki, barbarzyńcy = Trudny, kultura i religia = Trudny (gracz i AI), civTypesCount = 14; trudność gry i miast-państw = hard (najwyższy poziom nazwany w grze: latwy/normalny/trudny). Każde przebiegi zapisują to w polu `settings` (runner poprawiony).
- Co NIE zmierzono przy maksimum: rivers = 9 (brak parametru w żadnym haku, NIE ZMIERZONO); dyplomacja „Trudna” (brak parametru w haku, NIE ZMIERZONO).

### Zarzut 4 — nieścisłości w raporcie — PRZYJMUJĘ
- (a) Racja: w bazie (niskie koszty) spada 6 → 2 już w T2 (obie strony), 1,5 od T7, 1 od T20. Poprzednie „od T10” było błędne. Dowód: `compare-output-r2-niskie-koszty.txt`, wiersze T1–T10.
- (b) Sekcja WIEK w poprzednim `compare-output.txt` była błędna (etykieta, puste sekcje, wiek liczony od pierwszego widzenia). Usunięta; zastąpiona sekcją (B,C) po ownerId w `egypt-growth-audit-compare.cjs` (przepisany).
- (c) Tabela była co 5. turę. Teraz pełna, tura po turze, wszystkie tury 1..30 (baza) i 1..20 (maksimum) w plikach `compare-output-r2-niskie-koszty.txt` i `max/compare-output.txt`.
- (d) Czynnik 1,5: `gra/src/game/population-growth-tempo.ts` l. 10: `wysoki: 1.5` — mnożnik dodatniego przyrostu ludności, stosowany przed buforem ułamkowym. Różnica wzrostu 21 vs 19,5 (T1, seed 4242) = 1 p.p. × 1,5. Źródło samego 1 p.p. (przewaga cywilizacji Egiptu) NIE ZMIERZONO w tej rundzie — wyprowadzone wstecz z różnicy, nie z tabeli 45/45.

### Zarzut 5 — ustawienia kultury nie zapisane — PRZYJMUJĘ (z dowodem)
- Pole `kultura` JEST w dumpie miasta (poprzedni raport błędnie napisał, że brak pól kultury). Miasto gracza: kultura = 0 od T2 do T30 w obu wariantach i w obu seedach (`run-*-*.json`, pole perTurn[].dump.cities[ownerId 0].kultura; T1 = undefined). Symetria zachowana.
- W bazie (niskie koszty) ustawienia kultury/religii nie były podnoszone (domyślne). W maksimum: kulturaReligiaLevel = Trudny i kulturaReligiaLevelAI = Trudny (patrz zarzut 3). Pole `kulturaNaTure` / `religionDominujaca` nie występuje w dumpie (NIE ZMIERZONO).

## Pomiar przy MAKSYMALNYCH ustawieniach (zasada testowania 2026-11-26)

Ustawienia (kopia, `evidence/max/`): trudność gry = hard, miast-państw = hard, racja = 6 (WYZYWIENIE_MAX) dla każdego właściciela, pula Pracy na ulepszenia = 100%, tempo wzrostu = wysoki, koszt jednostek = Wysoki, barbarzyńcy = Trudny, kultura + religia = Trudny (gracz i AI), civTypesCount = 14.

| Przebieg | Tury | Status |
|---|---|---|
| egipt, seed 4242 | 1–20 | DONE (20 migawek), błędy strony: brak |
| grecy, seed 4242 | 1–20 | DONE (20 migawek) |
| egipt, seed 1337 | 1–20 | DONE (20 migawek) |
| grecy, seed 1337 | 1–14 | ZATRZYMANY: „tura nie przechodzi” w T14 (patrz niżej) |

Blokady zaobserwowane przy maksimum (JSON, pole `actions` i `stalls`):
- T19 (seed 4242, WARIANT EGIPT ONLY): blokada skarbca („Nie można zakończyć tury”, zasób skarbiec). Harness kliknął to, co gracz dostaje w grze: „Zwiększ podatek do 90%” (wpis w `actions` tylko w `egipt-4242`). W T20 blokada wraca, a podatek jest już na maksimum — dalsza gra wymaga decyzji gracza, której harness nie podejmuje. Stąd 20 tur, nie 30. Wariant Grecy seed 4242 przeszedł T19–T20 BEZ blokady skarbca (brak wpisu w `actions`), a egipt 1337 też bez blokady. To jest asymetria ekonomii gracza przy maksimum między wariantami; przyczyna NIE ZBADANA.
- T14 (seed 1337, grecy): blokada „WYKONAJ 2 / Dyplomacja 1” — oczekujące zdarzenie, którego harness nie obsługuje. Nie rozwiązane; NIE ZMIERZONO T15–T30.

Dane przy maksimum (player city, seed 4242, T1–T6): wzrost egipt 18 %, grecy 16,5 % — różnica +1,5 p.p. (ta sama mechanika co w bazie). Pop T20: 3 vs 3 (seed 4242, oba). Racja gracza spada do 0 w T17 (wzrost ujemny) w obu wariantach — głód w grze przy maksymalnych kosztach jednostek; NIE badano przyczyny.

Odpowiedź na pytanie z dispatchu, po poprawkach:
- Czy Egipt ma realną przewagę wzrostu ponad +1 p.p. przy symetrii: W MIERZONYM ZAKRESIE NIE. Gracz Egipt: +1,5 p.p. w panelu (1 p.p. × tempo 1,5), co odpowiada jednemu punktowi bazowemu, nie więcej. Przy maksimum ta sama różnica +1,5 p.p. Miasta-państwa: asymetria, której przyczyny nie rozstrzygnięto (zarzut 1).
- Czy wcześniejsza obserwacja (miasta Egiptu ~10 mieszkańców) wynikała z asymetrii kultury/religii: NIE ROZSTRZYGNIĘTE. Kultura gracza = 0 w obu wariantach (symetria potwierdzona). Kultura/religia AI przy maksimum jest ustawiona na Trudny, ale nie porównywano kultury miast-państw między wariantami przy maksimum poza seedem 4242 (tam identyczna).
- Pierwszy odtwarzalny rozjazd: NIE ODTWORZONO rozjazdu „10 vs 1–3” dla miasta gracza. Dla miast-państw: rozjazd POTWIERDZONY w bazie (seed 4242 i 1337, T30), przyczyna nieznana.

## Kandydaci poprawek (UWAGI-DLA-ORKIESTRATORA; NIE naprawiane)

1. Haki startu: `__cityStateStartUnitsTestDebug.startNewGame` ma sztywne opcje (koszt niski, barbarzyńcy normalni, civTypesCount 3, bez kultury). Kandydat: przyjmować parametry jak `__nnsMeasureDebug.startGame` (tylko przy `?civTest=1`).
2. Przypisanie cywilizacji miast-państw zależy od cywilizacji gracza (nazwy miast tego samego ownerId różnią się między wariantami). Kandydat do osobnego tematu: sprawdzić, czy to zamierzone (losowanie z wyłączeniem cywilizacji gracza) i czy wpływa na premie wzrostu AI.
3. Blokada skarbca przy maksymalnym koszcie jednostek kończy turę na 19–20 (nie zamierzone przez gracza, czy zamierzone przez balans?) — decyzja orkiestratora/właściciela, nie inżynierska.
4. Zdarzenie „WYKONAJ” blokujące endTurn w T14 (seed 1337, grecy): harness nie umie go obsłużyć; kandydat: hak zamykający oczekujące zdarzenia w `__civTest` (tylko w harnessie).
5. Wzrost ujemny gracza (racja 0, wzr -4 do -5 %) od T17 przy maksimum — kandydat do pomiaru balansu głodu, NIE badany tutaj.

## Pliki zmienione w tej obronie (allowlista: gra/tools/egypt-growth-audit-*.cjs oraz runs/…/**)

- gra/tools/egypt-growth-audit-patch.cjs — dodana sekcja (c): ustawienia maksymalne w kopii.
- gra/tools/egypt-growth-audit-run.cjs — settings zapisują maksimum; diagnostyka `stalls` (widoczne przyciski przy blokadzie); `actions` (podniesienie podatku); obsługa „Zmienię sam” i „ZAMKNIJ”.
- gra/tools/egypt-growth-audit-compare.cjs — przepisany: pełna tabela tura po turze, sekcja po ownerId, bez błędnej sekcji WIEK.
- dyspozycje/autobot/runs/R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1/evidence/compare-summary.json — zaktualizowany (nowy schemat).
- evidence/compare-output-r2-niskie-koszty.txt — nowa pełna tabela bazowa (seed 4242 i 1337, wszystkie tury).
- evidence/max/run-egipt-4242.json, run-grecy-4242.json, run-egipt-1337.json (20 tur), run-grecy-1337.json (do T14, z `error`), compare-output.txt, compare-summary (wspólny).
- Pliki bazowe z rundy 1 (`evidence/run-*-*.json`) NIE zmienione. Plik `evidence/compare-output.txt` z rundy 1 jest NIEAKTUALNY (zawiera błędną sekcję WIEK) — zastąpiony przez `compare-output-r2-niskie-koszty.txt`; zostawiony wyłącznie jako ślad.

## TESTY / BRAMKI

- `npm ci --ignore-scripts` w gra/ (worktree): OK, exit 0.
- Build kopii z poprawkami maksimum (vite, poza repo w /tmp/egypt-audit-obrona/dist): `✓ built in 20.39s`. Brak `npm run build/dev` w gra/.
- Przebiegi Chromium (headless, realny doStartGame, realne endTurn): 3 pełne do T20 (DONE 20), 1 zatrzymany w T14 (error w JSON). Log wykonania: `[egipt 4242] DONE 20`, `[grecy 4242] DONE 20`, `[egipt 1337] DONE 20`, `[grecy 1337] ERROR tura nie przechodzi, T14`.
- Nie uruchamiano testów jednostkowych (nie zmieniano gra/src).
- Nie uruchamiano Chromium jako osobnego procesu ręcznie poza runnerem; po przebiegach nie zostały procesy (runner zamyka przeglądarkę w finally). Katalog kopii i dist do usunięcia przez orkiestratora po przeglądzie (poza repo, w /tmp/egypt-audit-obrona).

## BLOKADY

- Spichlerz, Szczęście, Porządek, tabela 45/45: NIE ZMIERZONO (brak w dumpie).
- Rivers = 9, dyplomacja Trudna: NIE ZMIERZONO (brak parametru w haku).
- Przyczyna asymetrii miast-państw (zarzut 1): NIE ROZSTRZYGNIĘTE.
- Przy maksimum: 30 tur nieosiągalne (blokada skarbca T20, seed 1337 grecy T14 — WYKONAJ). Dane do T20 (3 przebiegi) i do T14 (1).
- Wiek/rozbieżność miast-państw przy maksimum: tylko seed 4242 w pełni porównywalny do T20.

## RUNDY

1/5 (obrona w tej samej rundzie; poprawki po FAIL nie wymagają zmiany rundy). Ostatni werdykt Evaluatora: FAIL (zarzuty 1–5). Decyzja wymagana od właściciela: NIE (kwestie balansowe: blokada skarbca przy maksimum i rozstrzygnięcie przypisania cywilizacji miast-państw — kandydaci dla orkiestratora).

## NASTĘPNY KROK

Evaluator (Sonnet): ponowna weryfikacja JSON w `evidence/max/` i `evidence/run-*-*.json` oraz nowego `compare-output`; sprawdzić zarzuty 1–5 w odniesieniu do powyższych odpowiedzi.

## DEPLOY/PUSH: NIE WYKONANO
