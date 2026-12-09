# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — obrona Operatora (runda 2/5, zlecenie „Zaktualizuj test”)

STATUS: BLOCK
DOMAIN: GAME (generator rzek, wersja webowa)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (tag RIVBEST)
GOAL: test dowodowy niezmiennika ujścia (rzeka kończy się przy morzu lub na innej rzece; nie na pustyni; nie w środku lądu) zaktualizowany i uruchomiony na kandydacie ef4ec844f oraz na bazie r1 025be28ce.
BAZA: r1 = `025be28ce` (= kod r1, bez zmian w generatorze). KANDYDAT: `ef4ec844f` (r1 + test + raport r1). Generator `gra/src/map/*` w tej obronie NIE zmieniony.

## Zakres tej obrony

Zlecenie: „Zaktualizuj test”. Zmieniono wyłącznie `gra/tools/river-best-effort-no-all-or-nothing-test.cjs` oraz ten raport. Kod generatora nie był zmieniany, bo punkty 2–6 dispatchu R2 (schemat „najbliżej celu, ≤3 próby”, usunięcie progów 3/6/2, skracanie krótkich cieków od źródła, stała RIVER_MAX_ATTEMPTS) wymagają osobnej, większej zmiany w `gen-helpers.ts`, która nie była częścią tego zlecenia.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — NIE NAPRAWIONE w tej rundzie. Zarzut prawdziwy: na bazie r1 i na kandydacie asercja „żadna rzeka nie ma obu końców na pustyni” daje 16 naruszeń. Dowód (ten sam zaktualizowany test uruchomiony na 025be28ce i na ef4ec844f, wynik surowy):
   - r1 025be28ce: `ujście: żadna rzeka nie ma obu końców na pustyni (naruszeń=16)` — FAIL; 10 pass / 1 fail.
   - kandydat ef4ec844f: `naruszeń=16` — FAIL; 10 pass / 1 fail.
   Identyczny wynik potwierdza, że generator nie był zmieniony. Asercja zostaje czerwona do czasu zmiany generatora (R2 pkt 2–5). To jest oczekiwany stan czerwony, nie błąd testu.
2. PRZYJMUJĘ i NAPRAWIONE. Stary `endingInvariant` sprawdzał „którykolwiek koniec” i był słaby. Zmierzona orientacja ścieżek (mapa pustynna 24×24, ziarno 42, DUŻO, instrumentacja 26 dopływów i 9 głównych, poza repo):
   - `main`: ostatni hex = ujście przy morzu (`notShared(last)=9/9`, początek bez złącza);
   - `medium` 8/8 i `tributary` 26/26: index 0 = złącze z rodzicem (współdzielone pole), ostatni = źródło w głębi lądu.
   Nowy test ustala koniec dolny per rodzaj: `main` → ostatni hex przy morzu; `medium`/`tributary` → pierwszy hex na innej rzece; `short` bez zmierzonej orientacji → akceptowany, gdy którykolwiek koniec jest przy morzu lub na rzece (licznik `krótkie (orientacja nieznana)`, dziś 0).
   Wynik na kandydacie: `koniec dolny poza morzem/rzeką=0 z 147` — PASS (wcześniej „środek lądu=0” sprawdzał słabszy warunek).
3. PRZYJMUJĘ — NIE ZREALIZOWANE. Test nadal używa dwóch syntetycznych fixture (wyspa 14×14, kontynent+pustynia 24×24 z kwadratem pustyni), bez Pangei i bez realnego generatora mapy (Kontynenty/Wyspy/Pangea w `generator.ts`). Dodanie wymaga podłączenia pełnego pipeline'u mapy (harness `rv-measure2.cjs` z gałęzi dispatchu). Nie zrobiono w tej rundzie. Zob. BLOKADY.
4. PRZYJMUJĘ — CZĘŚCIOWO NAPRAWIONE. Dodano test determinizmu na obu fixture i trzech ziarnach (ta sama mapa + ziarno → identyczny `paths`/`kinds`): `determinizm ... (różnic=0)` — PASS na kandydacie i na r1. Test limitu prób ≤ RIVER_MAX_ATTEMPTS NIE dodany: stała `RIVER_MAX_ATTEMPTS` nie istnieje w kodzie (`grep` = 0 trafień), więc nie ma czego testować. Zostaje po zmianie generatora.
5. PRZYJMUJĘ i UDOKUMENTOWANE. Porównanie r1 vs kandydat wykonane (patrz pkt 1: 16 naruszeń na obu). Test na bazie r1 pokazuje wymagany „czerwony na bazie” dla asercji ujścia, z liczbą 16.
6. PRZYJMUJĘ — NIE ZREALIZOWANE. Końcowe sprawdzenie po całym potoku generacji (dodatek R2 pkt 4) wymaga zmiany w `generator.ts`/`gen-helpers.ts`. Nie zrobiono. Punkty 2–6 R2 pozostają niewykonane.

## Zmiany w tej rundzie (allowlista zachowana)

- `gra/tools/river-best-effort-no-all-or-nothing-test.cjs`:
  - `endingInvariant(hexes, paths, kinds)` — koniec dolny per rodzaj (pkt 2), licznik krótkich bez orientacji;
  - sekcja 9: przekazuje `res.kinds`, dodaje asercję determinizmu (pkt 4), wypisuje licznik krótkich;
  - sekcje 1–8 bez zmian asercji.
- `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1/30-obrona-claude.md` (ten raport).
- Nie zmieniono: `gen-helpers.ts`, `generator.ts`, `riverGenSwitch.ts`, `newGameMapDefaults.ts`, `data/*.json`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.

## TESTY (surowe wyniki)

Test zaktualizowany, uruchomiony w `gra/` (`node tools/river-best-effort-no-all-or-nothing-test.cjs`):

- KANDYDAT ef4ec844f + nowy test: **10 pass / 1 fail**
  - sekcje 1–8: 8× PASS (w tym determinizm przebiegu skróconego);
  - `ujście: koniec dolny każdej rzeki przy morzu lub na innej rzece (naruszeń=0 z 147)` — PASS;
  - `ujście: żadna rzeka nie ma obu końców na pustyni (naruszeń=16)` — FAIL (oczekiwany, pkt 1);
  - `determinizm: ... (różnic=0)` — PASS.
  - Szczegóły na mapach: wyspa 14×14 ziarna 42/7/123: rzek 4/5/3, oba końce na pustyni 0/0/0; kontynent+pustynia 24×24 ziarna 42/7/123: rzek 43/47/45, oba końce na pustyni 5/5/6.
- BAZA r1 025be28ce + ten sam nowy test: **10 pass / 1 fail**; naruszeń ujścia (pustynia) = 16, identycznie jak kandydat (generator nietknięty).
- Mutacja i test-only: nie wykonywano ponownie w tej rundzie.

Bramki referencyjne (tsc, 5 bramek z R-PROC-AUTOBOT §Bramki): NIE_ZMIERZONO w tej rundzie — zmiana dotyczy wyłącznie pliku testu, kod gry bez zmian; wynik r1 dla tych bramek pozostaje w raporcie 10-operator-claude.md.

## NIE_ZMIERZONO (jawnie)

- Pomiary przed/po (punkt 7 R2) — nie wykonano, bo kandydat nie zmienia generatora.
- Pokrycie Pangea i realny generator mapy (pkt 3) — nie wykonano.
- Limit prób RIVER_MAX_ATTEMPTS (pkt 4) — stała nie istnieje.

## BLOKADY

- Test czerwony na asercji pustyni jest POPRAWNY wskaźnikiem: jedyna droga do zielonego to zmiana generatora (R2 pkt 2–5: schemat „najbliżej celu” w ≤3 próbach, skracanie krótkich cieków wyłącznie od źródła, koniec dolny nigdy nie ucinany, końcowe sprawdzenie ujścia). To wykracza poza zlecenie „Zaktualizuj test”.
- Decyzja orkiestratora: czy kolejna runda ma wykonać zmianę generatora (punkty 2–6 R2) i pomiary, czy zatwierdzić test w obecnym stanie jako dowód czerwony do czasu zmiany generatora.

## RUNDY

2/5 (obrona, Operator HAIKU). Zarzuty 2, 4 (częściowo), 5 zrealizowane z dowodem; 1, 3, 6 przyjęte, niezrealizowane (wymagają zmiany generatora / pipeline'u mapy).

## NASTĘPNY KROK

Evaluator (SONNET): zweryfikować nowy `endingInvariant` (koniec dolny per rodzaj) i wynik 10/1 na r1 i kandydacie. Orkiestrator: decyzja o rundzie z zmianą generatora (R2 pkt 2–6) z pomiarami.

DEPLOY/PUSH: NIE WYKONANO
