# 25 — Final Control r4

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (D5 poz. 88), etap 1, BEZ zmian kodu, z którego da się rozpisać zmiany na działy.
ZMIANY/COMMIT: Wytwór oceniany: commit 8431c67db6e602cc2c358275c6776e6b4b8d7e39 (gałąź claude-wip/d5-teksty-3d), baza dbfaf6865a01321d0d68dd3917aaf23a618ec077 (merge-base zgodny). Zakres diff względem bazy: 14 plików, wszystkie w katalogu runu; poza katalogiem 0 plików (allowlista zachowana). `git diff --check` czysty. Brak zmian kodu. Nic nie commitowano.
RUNDY: 4/10
DEPLOY/PUSH: NIE WYKONANO
NASTĘPNY KROK: Operator r5 wprowadza dwie poprawki tekstowe w SPIS.md (pkt 1–2 poniżej) i ewentualnie rozstrzyga pkt 3. Potem ponowna ocena FC. Etap 1 po tym może być zamknięty; etap 2 (łańcuchy do ekranu) poza zakresem.

## Zarzuty (ocena per numer)

Zarzut 1 (ważny, K1, przydział działu): NAPRAW.
- Przydział 44 wierszy (render_frame.rs 20, dto_bridge.rs 4, city_view.rs 8, map_view.rs 7, overlays_view.rs 3, tile_yield_view.rs 2) na D3: sprawdzone w tabeli B, wszystkie 44 mają D3, żaden wiersz z tych plików nie ma D6. Razem z engine/src/bridge.rs (5) D3 = 49.
- Teza o przydziale potwierdzona: `dyspozycje/autobot/workflow/DZIALY.md:7` (D3 = rust-port/engine/src/** DTO/most dla 3D) i `:11` (D6 = poza DTO/render (D3)); nagłówki `//!` tych sześciu plików deklarują producentów DTO/widoku dla renderera/webview.
- `siege_surrender.rs` (wiersze 130, 788–790) rozstrzygnięte jako D6 z uzasadnieniem: nagłówek `//!` (linie 1–3) „kapitulacja oblezenia - czesc decyzyjna i skutki stanu miasta”, czyli zasady gry, nie DTO. Przyjmuję.
- Mapowanie w `buduj-wiersze-r4.py` (`DTO_D3`, `dzial()`) zaktualizowane; przeliczenie zgodne z tekstem §Liczby (patrz tabela).
- Usterka dowodu (do poprawy, pkt 1 poniżej): §Zakres (SPIS.md linia 15) i §Korekty względem obrony r4 (linia 61) powołują pozycję 60 jako potwierdzenie „render_frame.rs”. `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:246` to pozycja 60 FORTYFIKACJA-TABLICZKA, która nie wspomina render_frame.rs. Pozostałe pozycje D3 o ramce (23, 31, 32, 36, 37, 48, 49, 50 oraz 53, 57, 58 o „ramce”, ZADANIA linie 239, 243, 244) potwierdzają tezę, więc decyzja działu się nie zmienia; cytat jest jednak fałszywy.

Zarzut 2 (nit, K1, dowód odwołań): NAPRAW.
- Wiersz 1025: odwołanie `engine/src/domain/diplomacy_truce_flow.rs:167` (wywołanie `evaluate_proposal_with_params(`), `:24` oznaczone jako import. Potwierdzone sed-em na faktycznym pliku.
- Wiersz 1026: odwołanie `engine/src/domain/siege_battle_session.rs:975` (wywołanie `install_body_inputs(...)?`), `:52` oznaczone jako import. Potwierdzone.
- Status NIEROZSTRZYGNIĘTE pozostaje poprawny.

## Pomiary K1–K4 i dopisku dispatchu (stan 8431c67db6)

Polecenia uruchomione w świeżym worktree `/tmp/claude-0/s/978716030049/scratchpad/fc-TY-3D-RUST-SPIS-20261230-r4`. Skrypt weryfikujący: `/tmp/claude-0/s/978716030049/scratchpad/fc-verify.py`. Wyniki skanu: `/tmp/claude-0/s/978716030049/scratchpad/fc-skan-*.tsv`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 a) plik:linia i treść dla każdego tekstu | `fc-verify.py`: 1225 wierszy tabeli, 11 komórek każdy, 0 pustych; plik istnieje dla 1225/1225; fragment literału występuje w tej linii dla 1225/1225 | spełnione |
| K1 b) widoczność (łańcuch lub 1 skok, NIEROZSTRZYGNIĘTE) | Tabela: NIEWIDOCZNE OBECNIE 140, NIEROZSTRZYGNIĘTE 979, NIE TEKST GRY 106 (razem 1225); potwierdzone widoczne = 0 (`buduj-wiersze-r4.py`: VIS 0). Spot-check: `RENDER_FRAME_STATE_DEFAULTS` ma tylko komentarze `///` i testy w `engine/tests/p4_364_render_frame.rs`; `BATTLE_EXCLUDED_TYPES` ma odwołania w `render_frame.rs:768` i `siege_battle_adapter_unit.rs:892`; wiersze 1025/1026 zgodne z kodem (pkt zarzutu 2) | spełnione (zgodnie z dopiskiem: 1 skok, bez wpisu widocznego) |
| K1 c) jak powstaje | FMT 248 + STALY 871 + NIE TEKST GRY 106 = 1225 | spełnione |
| K1 d) klucz locales (istniejący / proponowany) | LOC_TAK 250 + LOC_POD 36 + LOC_NIE 585 + placeholdery 248 = 1119 tekstów; NTG 106 z `-`. Spot-check: `ng-level-easy` istnieje (`locales/pl/newgame.ftl:125`); „Traktat handlowy zawarty” brak w `locales/pl` i w testach | spełnione |
| K1 e) dział właściciela | Suma działów po wierszach: D1 198, D2 1 (wstępnie), D3 49, D4 34, D6 943 = 1225; tekst: A D1 136 / D2 1, B D3 49 / D4 34 / D6 899 | spełnione (D2 dla client do potwierdzenia przez orkiestratora, jak zaznaczono w spisie) |
| K2 metoda powtarzalna | `skan-teksty.py` na `renderer/src`, `client/src`, `engine/src`: 179 / 1 / 1024 linii, zgodnie z §Metoda i §Liczby; scan-not-in-table = 0; table-not-in-scan = 21 = lista ręczna `RECZNE_R4` (wiersze 1025, 1026 i 19 wpisów `UNIT_MODEL_TABLE`), opisana w spisie | spełnione |
| K2 wykluczenia z uzasadnieniem | Wiersze w tabeli zaczynające się od `//` lub `#[`: 0; wiersze ze ścieżką `tests/`: 0; logi wykluczone i wymienione (2, `playable.rs`) | spełnione |
| K2 teksty bez polskich znaków | Lexicon/FW/VOC zaimplementowane w skrypcie; przykłady z dispatchu („Sektor”, „Oblezenie”) nie występują w kodzie (0 trafień); „oblezenie” występuje (2 trafienia, w komentarzach i kodzie) | spełnione co do metody; kompletność NIE jest dowiedziona (przyznane w §Metoda OGRANICZENIE) |
| K3 parytet web / fixtures oznaczony | Kolumna web: tak 477 / nie 270 / nieustalony 372 (A 61/5/71, B 416/265/301). Kolumna testy: tak 456 / nie 291 / nieustalony 372. Wyniki z `buduj-wiersze-r4.py` zgodne z §Liczby. Spot-check: wiersz 1025 → `gra/src/game/diplomacy-proposals.ts` istnieje | spełnione |
| K4 liczby (widoczne / niewidoczne / nierozstrzygnięte) | `buduj-wiersze-r4.py` (bez `--zapisz`): A 199, B 1026, razem 1225; NTG 106; TEKST 1119; NIEW 140; NIER 979; VIS 0; FMT 248; STALY 871; LOC 250/36/585/248; WEB i TST zgodnie z K3. Zgodność z tekstem §Liczby: pełna. Niezależny recount tabeli: NIEWIDOCZNE 140, NIEROZSTRZYGNIĘTE 979, NTG 106 | spełnione |
| Dopisek r1: NIEROZSTRZYGNIĘTE zamiast liczenia jako widoczne | Liczba widocznych potwierdzonych = 0; wszystkie 979 wpisów z 1 skokiem oznaczone NIEROZSTRZYGNIĘTE | spełnione |
| Allowlista i granice | `git diff --name-only dbfaf686… HEAD` poza katalogiem runu: 0 plików; `gra/` nietknięte; brak commitów i pushów przez FC | spełnione |

Nie da się zmierzyć w tym etapie (osobno, z powodem):
1. Pełny łańcuch wywołań do ekranu dla wpisów NIEROZSTRZYGNIĘTE: zgodnie z dopiskiem r1 to etap 2, przy zmianie danego tekstu.
2. Kompletność polskich słów bez diakrytyków spoza zbiorów FW/VOC/lexicon: skan nie jest słownikiem; spis to przyznaje (§Metoda OGRANICZENIE). Brak trafienia grep nie jest dowodem braku tekstu (reguła z dispatchu).
3. Potwierdzenie przydziału client → D2 przez orkiestratora: decyzja poza FC.

## Ustalenia do naprawy (Operator r5)

1. (ważny w sensie dowodu, nie zmienia wyniku działu) §Zakres (SPIS.md linia 15) i §Korekty względem obrony r4 (linia 61): usunąć cytat „pozycja 60 (`render_frame.rs`)” (ZADANIA-DZIALOW.md:246 to FORTYFIKACJA-TABLICZKA). Zastąpić pozycjami rzeczywiście dotyczącymi ramki: 53 (ZADANIA-DZIALOW.md:239), 57 (:243), 58 (:244), albo zostawić listę bez pozycji 60.
2. (nit) §Korekty względem obrony r4, linie 66–67: „SPIS.md:1353” i „SPIS.md:1354” są nieaktualne. Wiersze 1025 i 1026 są w linii 1368 i 1369.
3. (nit, nie blokuje) Klasyfikacja: literały w dopasowaniu `"Łatwy" | "easy" =>` (np. `siege_surrender.rs:380`, `render_frame.rs:680`; wiersze 130, 131, 711, 712, 788, 789) oraz identyfikatory typów `"Zwiadowca"`/`"Osadnik"` w stałych porównań (wiersze 413, 414, 713, 714, 762, 763) są kluczami porównań, nie tekstem wyświetlanym. Są liczone jako TEKST NIEROZSTRZYGNIĘTE. To kierunek bezpieczny, ale powinno być jawnie uzasadnione albo przeklasyfikowane zgodnie z regułą 2 (klucz danych), z przeliczeniem §Liczby.

## Werdykt

PASS-WITH-NOTES. Zarzut 1 i zarzut 2 naprawione co do przydziału działów, dowodów odwołań i przeliczenia liczb. Kryteria K1–K4 i dopisek r1 zmierzone na stanie 8431c67db6 i spełnione dla etapu 1. Defense wymaga korekty dwóch błędnych odniesień (pkt 1–2), dlatego defenseNeeded=true; pkt 3 jest uwagą bez wpływu na integrację.
