# 21-final-control-r3 — R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis (etap 1, bez zmian kodu) tekstów po polsku w rendererze, kliencie i silniku, widocznych w grze EN w 3D, z dowodem, kluczami locales i działem.
ZMIANY/COMMIT: Badany stan 0c45d143fcfd43ff523a926ca9c6789d5c2ad2c6 (gałąź claude-wip/d5-teksty-3d, merge-base z bazą dbfaf6865a01321d0d68dd3917aaf23a618ec077). Zmienione pliki względem bazy: 14, wszystkie w katalogu runu (poza katalogiem: 0). gra/: 0 zmian. `git diff --check`: czysto. Kod: bez zmian. FC nie commitował.
TESTY: patrz tabela K1 poniżej (polecenia i wyniki).
BLOKADY: (1) K2 niespełnione w części: niezależny skan znalazł literały polskie bez diakrytyków, których nie ma w SPIS (pkt 1–3 poniżej). (2) Sprzeczna liczba w §Korekty (pkt 4). Nic nie zostało poprawione przez FC.
RUNDY: 3/10
NASTĘPNY KROK: Operator r4 uzupełnia SPIS o pkty 1–6 poniżej (bez zmian kodu), przelicza tabele i §Liczby skryptem, po czym Evaluator i Final Control r4 z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Zakres kontroli

Dispatch (00-dispatch.md z gałęzi claude-wip/d5-teksty-3d) i jego jedyny dopisek (DOPISEK 2026-12-30 po obronie r1). Kryteria końca: K1, K2, K3, K4, dopisek o 1-skokowym dowodzie widoczności, allowlista, plan testów, granice. Katalogu raportów poprzednich rund nie czytano (zgodnie z zadaniem); dopiski z tamtych rund są więc poza tą kontrolą i nie zostały zmierzone.

Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-TY-3D-RUST-SPIS-20261230-r3 (detached 0c45d14, usunięty po kontroli).

## Tabela kryteriów (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: każdy tekst ma plik:linia, treść, widoczność, sposób powstania, klucz locales, dział | Parser tabel A i B: 180 + 1024 = 1204 wierszy, 1023+180 po 11 kolumn, 1 wiersz w tabeli B ma 13 kolumn po podzieleniu na ` \| ` (literał zawiera `\|`, nie błąd danych). Numeracja ciągła 1–180 i 1–1024. | spełnione |
| K1b: widoczność z łańcuchem do ekranu sprawdzonym | Wg dopisku dispatchu wystarcza dowód 1-skokowy z oznaczeniem NIEROZSTRZYGNIĘTE. Rozkład widoczności: NIEWIDOCZNE OBECNIE 140 (A 13, B 127), NIEROZSTRZYGNIĘTE 958 (A 105, B 853), NIE TEKST GRY 106 (A 62, B 44), WIDOCZNE potwierdzone 0. Suma 1204. | spełnione wg dopisku (1 skok) |
| K1c: dział właściciela (D1/D2/D6) | Dział z ZADANIA-DZIALOW: tekst A: D1 117, D2 1 (wstępnie); tekst B: D3 5, D4 34, D6 941. Dopisek dispatchu zatwierdza przydział wg ZADANIA-DZIALOW. Potwierdzenie D2 dla client należy do orkiestratora. | spełnione z zastrzeżeniem (D2 do potwierdzenia) |
| K1d: dopisek, NIEROZSTRZYGNIĘTE nie liczone jako widoczne | §Liczby: „widoczne potwierdzone 0”; w tabelach 0 wierszy z klasą WIDOCZNE. | spełnione |

## Tabela kryteriów (K2, K3, K4 i reszta dispatchu)

| kryterium | pomiar | wynik |
|---|---|---|
| K2a: metoda powtarzalna (skrypt albo polecenia) | `python3 -I skan-teksty.py renderer/src` (179 TEKST), `client/src` (1), `engine/src` (999 TEKST + 25 KLUCZ = 1024). Zestaw (plik, linia) z wyniku skanu = zestaw wierszy SPIS (różnica 0 w obu kierunkach). `buduj-wiersze-r3.py` bez `--zapisz`: MISSING_IN_SCAN 0, KLUCZ_RECL 25, UNIT_RECL 0, NEW 0. Wynik zgodny z §Liczby. | spełnione |
| K2b: obejmuje też teksty bez polskich znaków | Niezależny skan (własny, bez słowników skryptu): literały z ≥1 słowem PL (także bez diakrytyków), poza SPIS. Wynik: `engine/src/domain/diplomacy.rs:3786` („Traktat handlowy zawarty”), `engine/src/domain/siege_battle_adapter_body.rs:495` („strona {s}: cialo {} jednostek, adapter {}”), 19 z 73 literałów w `UNIT_MODEL_TABLE` (routing.rs:717, 718, 723, 724, 727, 748, 751, 752, 756, 757, 758, 777, 780, 785, 788, 789, 790, 791, 794). Dodatkowo odrzucone jako nie-tekst gry: `engine/src/data/derived.rs:1801` (komunikat `expect` na pliku danych, panika dev). Zarzut 1 odpowiedzi wymaga więc dalszego uzupełnienia. | niespełnione (częściowo) |
| K2c: testy, komentarze, logi wykluczone z uzasadnieniem | §Metoda: komentarze, `#[serde]`, testy i `#[cfg(test)]`, logi (`eprintln!`, 2 linie: playable.rs:2868, 2892). Sprawdzono: obie linie logów to `eprintln!`, a `[Oblezenie]` w siege_battle_adapter_body.rs jest w `format!` błędu, nie w logu. | spełnione |
| K3: teksty z parytetem web/fixtures oznaczone | Kolumny `web (gra/)` i `testy/fixtures` wypełnione 1204/1204 (tak/nie/nieustalony); builder daje web tak 459 / nie 269 / nieustalony 370, testy tak 439 / nie 289 / nieustalony 370, zgodnie z §Liczby. Brak wiersza dla diplomacy.rs:3786, który ma identyczny literał w `gra/src/game/diplomacy-proposals.ts:2157` (pkt 1). | spełnione formalnie, niespełnione co do kompletności (pkt 1) |
| K4: liczby widoczne / niewidoczne / nierozstrzygnięte | Przeliczone z tabel: NIE TEKST 106; tekst 1098 (A 118, B 980); NIEWIDOCZNE 140; NIEROZSTRZYGNIĘTE 958; WIDOCZNE 0. Format: placeholder 247 (A 6, B 241), stały 851. Locales (kolumna „w locales/pl”): tak 247, podciąg 36 (A 2, B 34), nie 568 (A 78, B 490), `-` 247. Suma 1098. | spełnione, z zastrzeżeniem (pkt 4 i 5: sprzeczna liczba w §Korekty i niespójna kolumna „jak powstaje”) |
| Allowlista: zmiany tylko w katalogu runu | `git diff --name-only dbfaf68 0c45d14` poza katalogiem runu: 0 plików. | spełnione |
| Brak zmian w gra/ | `git diff --name-only dbfaf68 0c45d14 -- gra` : 0. | spełnione |
| Zero zmian kodu | Jak wyżej: tylko pliki dokumentacyjne/skrypty runu. | spełnione |
| git diff --check | `git diff --check dbfaf68 0c45d14`: pusto. | spełnione |
| Commit na gałęzi tematu | `git branch --contains 0c45d14` zwraca claude-wip/d5-teksty-3d. | spełnione |
| Plan testów: git diff względem bazy pokazuje tylko katalog runu | Jw. | spełnione |
| Kryteria z dopisków innych rund (raporty 10/12/14/16/18/20) | Nie czytano (poza zakresem zadania). | nie da się zmierzyć tutaj, powód: zakaz czytania katalogu raportów |
| Zewnętrzna weryfikacja widoczności łańcucha do ekranu | Wymaga etapu 2 wg dopisku. | nie da się zmierzyć na etapie 1 |

## Rozstrzygnięcie zarzutów (per numer)

Zarzut 1 (K2, ważny): NAPRAW.
- Uzasadniony tylko częściowo, a odpowiedź „PRZYJMUJĘ, naprawione” nie jest w pełni prawdziwa. Wszystkie 40+ wskazanych w zarzucie lokalizacji istnieją w SPIS (zweryfikowane grepem po `| plik:linia |` oraz odczytem źródła). Ścieżki zarzutu `render_frame.rs:215` i `map_view.rs:83` to `engine/src/domain/…` (SPIS ma je poprawnie, rows 971, 979). `dto_bridge.rs` to `engine/src/domain/dto_bridge.rs` (poprawnie w SPIS).
- Pozostaje: diplomacy.rs:3786, siege_battle_adapter_body.rs:495 oraz 19 wierszy UNIT_MODEL_TABLE (pkt 1–3 poniżej). Skan v5 ich nie łapie, bo brakuje ich tokenów w zbiorach FW, VOC i lexicon.txt.

Zarzut 2 (nit, liczenie): NAPRAW.
- Poprawka merytoryczna jest zrobiona (`economy_city_terrain.rs:172` to wiersz 579, klasa NIE TEKST GRY, reguła 2, 25 wpisów KLUCZ). Liczby w §Liczby zgadzają się z tabelami.
- Zostały dwie niespójności w tej samej poprawce: pkt 5 (kolumna „jak powstaje” dla NIE TEKST GRY) i pkt 6 (kolumna „klucz locales”).

Zarzut 3 (nit, założenie): NAPRAW.
- Oznaczenie NIEROZSTRZYGNIĘTE i zawężenie reguły 1 są poprawne. Odpowiedź o `token.rs` jest prawdziwa: `renderer/src/map_units/token.rs` nie wywołuje `as_str()`.
- Błąd: SPIS podaje „Wpisy tej tabeli (58)”, a `UNIT_MODEL_TABLE` ma 77 wpisów (routing.rs:707 `[(&str, Base); 77]`). Brakuje 19 wierszy (pkt 3). Część z nich to polskie nazwy bez diakrytyków (np. routing.rs:777 „Piechota induska”, :785 „Tyrski miecznik”, :794 „Miecznik galijski”, :780 „Piechota hetycka”, :757 „Taran okuty”).

## Ustalenia do naprawy (dla operatora r4)

1. [ważne, K2] `engine/src/domain/diplomacy.rs:3786` `"Traktat handlowy zawarty"` (literał w `ProposalEvaluation::accept`) nie ma wiersza w SPIS. Sąsiedni literał z ł (`:3784`) ma wiersz 224. Dodać wiersz (TEKST, widoczność z 1 skokiem, web tak: `gra/src/game/diplomacy-proposals.ts:2157` ma identyczny literał, klucz locales, dział D6).
2. [ważne, K2] `engine/src/domain/siege_battle_adapter_body.rs:495` `format!("strona {s}: cialo {} jednostek, adapter {}")` nie ma wiersza. Dodać wiersz; widoczność: `AdapterError::InvariantViolated` ma `Display` w `engine/src/domain/siege_battle_adapter.rs:60`, a z niego trzeba ustalić, czy tekst dociera do gracza (NIEROZSTRZYGNIĘTE, jeśli nie da się wykluczyć).
3. [ważne, K2 i opis] `renderer/src/models/unit_core/routing.rs` UNIT_MODEL_TABLE: dopisać 19 brakujących wierszy (linie 717, 718, 723, 724, 727, 748, 751, 752, 756, 757, 758, 777, 780, 785, 788, 789, 790, 791, 794) jako NIEROZSTRZYGNIĘTE zgodnie z oznaczeniem z obrony r3, albo jawnie uzasadnić, czemu nie są tekstem (np. identyfikatory ID typów). Poprawić opis „(58)” na 77 i liczby w §Liczby.
4. [ważne, K4] SPIS §„Korekty względem rundy 3”, Ustalenie 2: „Wynik formatów to teraz **218** (A 6, B 212)” jest sprzeczne z §Liczby i tabelami (247; A 6, B 241). Poprawić liczbę albo usunąć zdanie.
5. [nit, K1/K2] Kolumna „jak powstaje” dla NIE TEKST GRY: §Metoda i §Korekty (zarzut 2) mówią „- (nie tekst gry)”, a w tabelach tylko 32 z 106 wierszy tak mają. 73 mają „stały (literał)” (np. wiersz 49 `siege_towers.rs:422`, wiersze 62–64 `registry.rs:73–75`), a wiersz 65 `registry.rs:188` ma placeholder. Ujednolicić do reguły albo zmienić regułę.
6. [nit, K4] Kolumna „klucz locales” dla 13 wierszy tekstowych z „w locales/pl = podciąg (do potwierdzenia)” ma „proponowany” zamiast „podciąg … ; proponowany” (np. wiersz 60 `registry.rs:184`, 149 `routing.rs:759`, 405 `ai_turn.rs:618`, 427 `ai_turn_core.rs:140`). Liczby w §Liczby liczą kolumnę „w locales/pl” (36), więc same liczby są poprawne; wyrównać kolumnę klucza.

Zarzuty 1–3 wymagają tylko uzupełnienia tabel i liczb, bez zmian kodu.

## Co zostało zweryfikowane i jest poprawne

- Liczby skanu: renderer 179, client 1, engine 1024 (999 TEKST + 25 KLUCZ), razem 1204; zgodne z tabelami i §Liczby.
- Wszystkie zarzuty 1 wskazane lokalizacje mają wiersz w SPIS (sprawdzone grepem).
- Kolumny web/testy/locales: sumy w §Liczby zgodne z builderem (web tak 459, nie 269, nieustalony 370; testy 439 / 289 / 370; locales tak 247, podciąg 36, nie 568, placeholder 247).
- Dział: D1 117 + D2 1, D3 5, D4 34, D6 941 (zgodne z §Liczby).
- Zakres allowlisty i brak zmian w gra/ i kodzie: spełnione.

## Ograniczenia tej kontroli

- Nie czytano katalogu raportów poprzednich rund, więc dopiski z tamtych rund (poza dispatchem) nie są w tabeli K1; są nie do zmierzenia tutaj.
- Nie prześledzono łańcuchów do ekranu (zgodnie z dopiskiem na etap 1).
- Niezależny skan jest heurystyczny (słowa PL bez diakrytyków z własnej listy). Nie dowodzi pełności; wskazuje konkretne braki.
- Nie sprawdzono liczby v4 „996” z odpowiedzi na zarzut 1.
