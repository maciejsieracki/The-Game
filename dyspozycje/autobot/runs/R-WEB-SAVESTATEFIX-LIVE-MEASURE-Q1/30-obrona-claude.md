# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — obrona Operatora (runda 3/5, Haiku)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zmiana wyłącznie w narzędziu testowym, zero zmian gra/src i gra/data)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: Odpowiedzieć na zarzuty Evaluatora (kandydat 09f8f3697, raport 2365c3f02) i domknąć pomiar (A2 zmierzone 42/42, B zmierzone 3/3 RÓŻNE — błąd gry, zob. 10-operator-claude.md).

## Odpowiedzi na zarzuty

### Zarzut 1 — nagłówek `war` nie zgadza się z argv (drobne)
PRZYJMUJĘ. Dokumentacja w nagłówku `gra/tools/savestate-live-r3.cjs` podawała `war <seed> <mode> <out>`, a kod czyta: argv[4] = tryb (control|save), argv[5] = T0, argv[6] = ścieżka wyjściowa. Wywołanie zgodne z nagłówkiem zapisywało do argv[5] (wartość liczbowa/ścieżka), a `OUT` było `null`, więc JSON nie powstawał — dokładnie jak wskazał Evaluator.
Poprawka (commit tej rundy):
- nagłówek zmieniony na `war <seed> <control|save> <T0> <out>` (zgodnie z kodem),
- dodany strażnik na początku pliku: dla `war` bez liczbowego T0 lub bez ścieżki `out` program kończy się komunikatem usage i kodem 2 (zamiast cichego pominięcia zapisu).
Dowód: `node --check gra/tools/savestate-live-r3.cjs` → SYNTAX_OK; `node gra/tools/savestate-live-r3.cjs war 4242 control /x/wc.json` → `usage: ... <control|save> <T0> <out.json>`, `exit=2`; `git diff --check` → czysto. Tryb `a2` i jego argumenty bez zmian (nagłówek a2 był zgodny z argv).

### Zarzut 2 — ograniczenia pomiaru (uwaga informacyjna, nie wada)
PRZYJMUJĘ jako informację; kodu nie zmieniam. Ograniczenia są już jawnie wymienione w 10-operator-claude.md, sekcja BLOKADY, pkt 1–7 (HP jednostek, zawartość aiCmdResume, Menu->Zapisz w oknie, licznik cudu po 6 turach, brak naturalnego okna, zakres ataku, modal/panel). Dodatkowo potwierdzam wprost, że różnic po 6 turach w trybie B NIE przypisuję wyłącznie utracie wznowienia (w zapisie bitwa nie została rozegrana, więc historie rozjeżdżają się od pierwszej tury). Wniosek B opiera się na zachowaniu w pierwszej turze po wczytaniu (0 ruchów AI przy 3 ruchach w kontroli, 3/3 seedy), a nie na liczbach po 6 turach.
Wartość `battleAlwaysManual: true` w trybie B: wyjątek od „maksimum” uzasadniony w raporcie (przy `false` okno przedbitewne nie występuje, `playerBattleAutomaticOnly`).

### Zarzut 3 — zrzut `war-control-4242-await-T3.png` nadpisany, nieobejrzany ponownie
ODRZUCAM z dowodem (zrzut jest poprawny i został ponownie obejrzany):
- Plik ma sumę MD5 `5d57a7c46ddaeefcd50225274704cc40`, identyczną jak `war-save-4242-okno-przedbitewne.png`. Nie jest to nadpisanie: oba przebiegi (kontrola `war-control-4242.json` i zapis `war-save-4242.json`) wykonują ten sam zrzut w TYM SAMYM stanie, przed jakimkolwiek kliknięciem — `windows[0].turn = 3` w obu JSON-ach, `preBattleOpen = true`, a gra jest deterministyczna (ten sam seed, ta sam reseed po punkcie T0). Nazwy plików są różne, każdy przebieg zapisał własny zrzut.
- Obejrzany ponownie (Read) w tej rundzie: widać okno „Wróg atakuje: obrona miasta Rzym”, przyciski WYCOFAJ / AUTO / BITWA / ZAPISZ, w prawym dolnym rogu „TURA 4”, po lewej „Kamillus, 2 oddziały”, po prawej „Hetyci — atak 9”. Zgodne z tabelą w 10-operator-claude.md (okno w turze AI, przed kliknięciem AUTO/ZAPISZ).
- Zrzut `war-save-4242-okno-przedbitewne.png` pozostaje w katalogu jako drugi dowód tego samego okna.
- Zrzut `war-save-4242-po-wczytaniu.png` (md5 `5a26a954dbdf21d84186300c97681ec1`) nie jest zmieniany.

## ZMIANY-COMMIT
- `gra/tools/savestate-live-r3.cjs` — poprawiony nagłówek trybu `war` i strażnik usage (zarzut 1).
- `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1/30-obrona-claude.md` — ten raport.
- Pomiary (JSON, zrzuty, `10-operator-claude.md`) NIE zmieniane; zarzuty 2 i 3 nie wymagają zmiany danych.
- Allowlista: zachowana (nowy/zmieniony tylko `gra/tools/savestate-live-*.cjs` i `runs/R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1/**`). `gra/src` i `gra/data` nietknięte.

## TESTY
- `node --check gra/tools/savestate-live-r3.cjs` → SYNTAX_OK.
- Test strażnika: `node gra/tools/savestate-live-r3.cjs war 4242 control /x/wc.json` → usage, exit=2.
- `git diff --check` → bez uwag.
- Ponowny pomiar przebiegów NIE wykonywany: zmiana dotyczy tylko nagłówka i walidacji argumentów, nie logiki pomiaru; wyniki z 10-operator-claude.md są nadal wiarygodne. Gra nie była budowana ponownie (zmiana nie dotyka bundla).
- Pomiary z rundy 3 (A2 42/42, licznik cudu 6/6, B 3/3 RÓŻNE) — bez zmian, zob. 10-operator-claude.md.

## BLOKADY
Brak nowych blokad. Otwarte z poprzedniej rundy (NIE_ZMIERZONO, bez zmian): HP jednostek; zawartość aiCmdResume; Menu->Zapisz w oknie; licznik cudu po 6 turach vs kontrola; atak na jednostkę w polu i barbarzyńcy w trybie B.

## RUNDY
3/5 (obrona w rundzie 3). Poprzedni werdykt Evaluatora: FAIL r1/r2 (brak pomiaru B); runda 3 — zarzuty Evaluatora: 1 przyjęty i poprawiony, 2 przyjęty jako informacja, 3 odrzucony z dowodem.

## UWAGI-DLA-ORKIESTRATORA
- Błąd gry (bez zmian w tej rundzie): zapis z okna przedbitewnego ataku AI gubi resztę tury AI i bitwę. Zakres naprawy to pytanie ABC do właściciela (zablokować zapis w oknie ataku — mała zmiana, albo przywracać okno po wczytaniu — duża), zob. 10-operator-claude.md, sekcja BŁĄD GRY.
- Sprzątanie po rundzie (do zrobienia przez orkiestratora lub FC): `gra/node_modules` (dowiązanie do cudzego worktree) i `/tmp/savestate-live-r3` (~100 MB).

NASTĘPNY KROK: Evaluator (runda 3) ponownie weryfikuje zarzuty i poprawkę nagłówka; po PASS — Final Control.
DEPLOY/PUSH: NIE WYKONANO
