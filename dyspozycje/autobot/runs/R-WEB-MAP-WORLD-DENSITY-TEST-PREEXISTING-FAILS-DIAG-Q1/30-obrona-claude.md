# R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1
GOAL: odpowiedzieć na 4 zarzuty Evaluatora (commit a9b964ec98a2a117d6c4a77536e2b0714e21f1cf) dowodem: odtworzyć rozmiar Standardowy, zweryfikować mechanizm rzek dla tieru „Dużo” izolacją, poprawić błędny opis i jawnie wskazać maksimum poziomów. Zero zmian w gra/src i gra/data.
BAZA/KANDYDAT: 560cfcf1090d8c483ad7f2ce0a3d1a4a5a06b7b3 (origin/main a806667b23b931eae230a6a28a1aa6697ec0bbe7 + commit r1 wyłącznie w runs/ i gra/tools/).

## Werdykt (bez zmiany wobec r1)

- Asercja „rzeki sum” (gra/tools/world-density-test.cjs:141): **BŁĄD GRY** (bez zmian). Mechanizm w r2 PRECYZOWANY (patrz zarzut 3): nie „min. długość 35”, lecz próg akceptacji śladu siatki dla „Dużo” (gra/src/map/newGameMapDefaults.ts:342, `tierCap`, wartość 8).
- Asercja „pustynia sum” (test:142): **BŁĄD GRY** (bez zmian; zarzutu Evaluatora nie było).

## Odpowiedzi na zarzuty

**Zarzut 1 — PRZYJMUJĘ.** Zdanie „heksy rzek Normalnie < Dużo” było błędne. Tabela z r1 jest prawidłowa. Na rozmiarze Standardowy heksy rzek: Mało 15749, Normalnie 16245, Dużo 16195, więc Normalnie > Dużo. Liczba ścieżek: Mało 1242 > Normalnie 1221 > Dużo 1210 (malejąco). Na Mały: heksy Mało 6459 > Normalnie 6279 < Dużo 6595; ścieżki 600 > 570 < 583. Wniosek r1 „brak monotoniczności” pozostaje prawdziwy, ale poprawny opis jest taki, jak powyżej.

**Zarzut 2 — PRZYJMUJĘ i ODTWORZONO.** Rozmiar Standardowy (5 ziaren × 3 tiery, tryb „all”) wygenerowany ponownie na 560cfcf10 skryptem gra/tools/world-density-diag-table.cjs (czasy generowania 30–173 s na mapę). Wynik: 15/15 wierszy zgodnych z pomiar-std-all.csv (ścieżki, heksy rzek, pustynia). Sumy odtworzone: ścieżki 1242 / 1221 / 1210; heksy rzek 15749 / 16245 / 16195; pustynia 1053 / 1050 / 1052. Plik: `pomiar-std-all-r2-odtworzenie.csv` (w tym katalogu). Dodatkowo odtworzono Mały (control w izolacji: 5/5 zgodne z pomiar-maly-all.csv dla Dużo).

**Zarzut 3 — PRZYJMUJĘ (hipoteza była nieprzetestowana) i ZMIERZONO IZOLACJĘ.** Hipoteza r1 („min. długość 35 zmniejsza liczbę ścieżek”) została w tym pomiarze OBALONA co do minLen; winny jest próg `tierCap`. Pomiar: skrypt gra/tools/world-density-diag-isolate.cjs (zmieniony w r2: dodany opcjonalny patch ISO_TRACE_CAP_HIGH; patch działa tylko w kopii źródła budowanej przez esbuild, gra/src bez zmian). Rozmiar Mały, tier Dużo (rzeki = pustynia = zasoby = high), 5 ziaren (1, 7, 42, 99, 2026):

| konfiguracja | minLen | cap śladu „Dużo” | ścieżki (5 ziaren) | heksy rzek (5 ziaren) |
|---|---|---|---|---|
| Dużo jak w bazie (control) | 35 | 8 | 583 | 6595 |
| minLen → 25 (jak Normalnie), cap 8 | 25 | 8 | 565 | 6438 |
| cap → 6 (jak Normalnie), minLen 35 | 35 | 6 | 619 | 6854 |
| Normalnie (25 / cap 6, = control Normalnie) | 25 | 6 | 570 | 6279 |

Kontrole: wiersz „Dużo jak w bazie” zgadza się wartość po wartości z pomiar-maly-all.csv (108/1322, 126/1433, 109/1174, 128/1436, 112/1230); wiersz „25 / cap 6” zgadza się wartość po wartości z wierszami Normalnie (114/1262, 111/1294, 112/1162, 113/1258, 120/1303). To potwierdza, że izolacja jest poprawna.

Wnioski:
- minLen 35 vs 25 przy cap 8: różnica 583 vs 565 ścieżek (3%, 5 ziaren). Kierunek jest PRZECIWNY do hipotezy r1; nie uznaję tego za efekt istotny, ale na pewno minLen NIE jest przyczyną spadku Dużo poniżej Normalnie.
- cap 8 → 6 przy minLen 35: ścieżki 583 → 619 i heksy 6595 → 6854. Po zmianie samego progu Dużo przebija Normalnie (570 / 6279) w obu miarach. Główny mechanizm niemonotoniczności „Dużo vs Normalnie” to próg akceptacji śladu siatki (tierCap), wyższy dla Dużo (8) niż dla Normalnie (6).
- Miejsce w kodzie: `tierCap` (newGameMapDefaults.ts:342) zasila `gridTraceMinLen` → gen-helpers.ts:9933/9935 (`acceptLen`/`traceMinLen`), 11892, 11965, 12240–12241. Linia :299 (`riverGridTraceMinLen`) jest eksportowana, ale w gra/src nie ma jej wywołań, więc żywa ścieżka to :342. W izolacji patchowano obie linie naraz; efekt przypisuję :342 na podstawie grep po gra/src.
- ZASTRZEŻENIE: izolacja objęła tylko Mały, nie Standardowy. Dla Standardowego mechanizm jest zakładany, NIE ZMIERZONO.
- Hipoteza r1 o Mało („rzadsza siatka 10 + minLen 15 → najwięcej ścieżek”) pozostaje NIEZMIERZONA: Mało ma cap 5 i siatkę 10, a inwersja Mało > Normalnie (600 > 570 ścieżek na Mały; 1242 > 1221 na Standardowy) nie została rozdzielona tą samą izolacją. Do wyjaśnienia w r3, jeśli orkiestrator wybierze wariant rzek dotyczący Mało.

**Zarzut 4 — PRZYJMUJĘ.** Jawne maksimum (zasada testowania właściciela):
- Gęstość: maksimum = „Dużo” (ostatni, najwyższy element `DENSITY_MENU_LABELS` = ['Mało','Normalnie','Dużo'], newGameMapDefaults.ts). Wszystkie trzy tiery zmierzone, więc maksimum objęte.
- Rozmiar mapy: NIE jest suwakiem gęstości. Zmierzono Mały i Standardowy. Największy rozmiar (Super Huge, 672×476) NIE ZMIERZONO (czas generowania wielominutowy na mapę, poza zakresem r2). Zapisuję to jako lukę, nie jako zgodę.

## Tabela pomiarów (zbiorcza, dowody w tym katalogu)

- Mały, 5 ziaren × 3 tiery (r1): `pomiar-maly-all.csv`, `pomiar-maly-rivers.csv`, `pomiar-maly-desert.csv`.
- Standardowy, 5 × 3 (r1): `pomiar-std-all.csv`; odtworzenie r2: `pomiar-std-all-r2-odtworzenie.csv` (15/15 zgodne).
- Izolacja rzek „Dużo”, Mały (r2): `izolacja-maly-iso-35-5-cap8.csv` (control), `izolacja-maly-iso-25-5-cap8.csv`, `izolacja-maly-iso-35-5-cap6.csv`, `izolacja-maly-iso-25-5-cap6.csv`.

Pustynia (bez zmian względem r1): efekt suwaka = 0 na Małym (105/105/105 … 81/81/81) i Standardowym (różnice 0–2 heksy na ziarno, bez kierunku; pas klimatyczny nadpisuje heksy, gen-helpers.ts:3380–3399). Mechanizm r1 nie był kwestionowany.

## Propozycje do decyzji (zamiast r2 bez akceptacji)

Każda zmienia wygląd map lub balans, więc wymaga decyzji właściciela (DECISION_REQUIRED):

1. Rzeki — wariant A (jedna stała): `tierCap` dla „Dużo” 8 → 6 (newGameMapDefaults.ts:342; :299 nieużywane). Skutek dla gracza: mapy „Dużo” dostaną więcej rzek i heksów rzek (Mały: +36 ścieżek na 5 map); wybór „Dużo” przestanie być mniej rzeczny niż „Normalnie”. Konsekwencja testowa: asercja world-density-test.cjs:141 powinna przejść; wymagane powtórzenie pomiaru Standardowy.
2. Rzeki — wariant B (przyjęcie obecnego stanu): zostawić kod, a w teście zmienić oczekiwanie na „Dużo ≥ Normalnie” zamiast monotonicznego wzrostu liczby ścieżek. Skutek: mapy bez zmian; test kłamie o intencji UI („Wyższy tier = gęstsza siatka”, newGameFlow.ts:1984). Konsekwencja testowa: zmiana progu w teście — wymaga zgody (zasada: testy progów nie zmieniamy bez decyzji).
3. Pustynia — bez zmian w r2 (pozostaje wariant 1A/1B z r1).
4. Etykieta „Dużo” (DENSITYLABEL, #334): osobny temat, poza tym tematem.

## Testy i bramki

- world-density-test (baza, r1): 29 pass / 2 fail (zgodnie z r1; nie powtarzano w r2, bo zmian w gra/src nie ma).
- Syntaks skryptu izolacji po zmianie: `node --check` OK.
- Pomiary: 4 × izolacja (Mały, 5 ziaren) + Standardowy all (15 map); wszystkie wiersze z surowego wyjścia (CSV tylko linie danych; linie logu [civ] odrzucone).
- Zero zmian w gra/src i gra/data (potwierdzić `git status` przed commitem; zmieniony jest tylko gra/tools/world-density-diag-isolate.cjs).

## BLOKADY

Brak. Ograniczenia: Super Huge/Duży/Ogromny NIE ZMIERZONO; Mało-inwersja NIE ZMIERZONO w izolacji; izolacja rzek tylko na Małym.

## RUNDY

2/5. Poprzedni werdykt FC/Evaluator: zarzuty 1–4 (commit a9b964ec98a2a117d6c4a77536e2b0714e21f1cf).

## UWAGI-DLA-ORKIESTRATORA

- Zakaz nowych sesji i tworzenia zadań przestrzegany; nic nie uruchomiono w tle poza pomiarami (nohup, wynik zapisany w katalogu roboczym sesji; log stdout odrzucony do CSV).
- Dług: funkcja `riverGridTraceMinLen` (newGameMapDefaults.ts:298–300) jest nieużywana w gra/src przy stałej wartości 8 — kandydat do sprzątania w osobnym temacie (nie w tym).
- Do decyzji właściciela w turnieju ABC: rzeki (wariant 1A albo 2B z powyżej) i ewentualnie Mało-inwersja (osobny pomiar r3).

## NASTĘPNY KROK

FC (Final Control): ocena obrony r2 (zarzuty 1–4, w tym izolacja i odtworzenie Standardowego). Po PASS — orkiestrator: turniej ABC dla wariantów rzek (1A/2B). Jeśli FC zażąda pomiaru Mało w izolacji — r3.

DEPLOY/PUSH: NIE WYKONANO
