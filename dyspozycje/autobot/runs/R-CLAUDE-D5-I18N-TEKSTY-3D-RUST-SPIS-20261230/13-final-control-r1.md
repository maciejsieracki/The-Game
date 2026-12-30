STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Final Control rundy 1 (zarzuty i odpowiedzi Operatora) dla etapu 1 spisu tekstów po polsku w rendererze, kliencie i silniku (D5 poz. 88), bez zmian kodu. Stan oceniany: commit 96159889f2c3d118b95307b1c37e900005641d42 (gałąź claude-wip/d5-teksty-3d).
ZMIANY/COMMIT: brak zmian kodu w tej roli. Zapisany wyłącznie ten raport. Oceniany wytwór: SPIS.md i skan-teksty.py (commit 2a12c1ed7048e62c19e3c70841a15c135a90f4dd, przodek 96159889). git diff --name-only dbfaf6865a01321d0d68dd3917aaf23a618ec077..96159889 = wyłącznie pliki katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, SPIS.md, skan-teksty.py). Allowlista zachowana. git diff --check: czysto.

TESTY:

Zastrzeżenia do zakresu przeglądu:
- Plik 11-evaluator-r1.md NIE ISTNIEJE w commicie 96159889 ani w historii gałęzi (git log --all -- <ścieżka>: pusto). Treść zarzutów jest znana wyłącznie z numeracji i odpowiedzi w 12-obrona-r1.md. Oceniam więc zarzuty wg numeracji obrony i własnej weryfikacji, nie wg literalnego tekstu zarzutu.
- Przypadkowo przeczytałem początek 10-operator-r1.md (1500 bajtów), wbrew zakazowi katalogu raportów. Werdykt na nim nie opiera się.

Pomiar K1-K4 (świeży worktree na 96159889, usunięty po pomiarze):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a plik:linia dla każdego tekstu | awk po tabelach A i B: 44 + 419 = 463 wiersze, każdy z kolumną plik:linia | spełnione |
| K1b treść | kolumna „treść” obecna we wszystkich 463 wierszach | spełnione |
| K1c czy gracz widzi i którą drogą (1 skok, wg dopisku K1) | kolumna „widoczność” we wszystkich 463 wierszach; 0 wpisów oznaczonych jako widoczne potwierdzone (SPIS §Liczby) | spełnione wg dopisku |
| K1d jak powstaje (stały / format z liczbą lub nazwą) | nagłówek tabel: `# / plik:linia / treść / widoczność / łańcuch / web / testy / locales / dział`. Brak kolumny „jak powstaje”. Format widać tylko pośrednio w treści (`{}`, `{wall_row}`) | NIESPEŁNIONE |
| K1e istniejący klucz w locales albo proponowany | kolumna „w locales/pl” zawiera wyłącznie tak / nie / -. Brak nazwy istniejącego klucza i brak proponowanego klucza dla „nie” (grep „klucz” w SPIS: tylko opisy metody) | NIESPEŁNIONE |
| K1f dział właściciela pliku | kolumna „dział” wypełniona we wszystkich 463 wierszach | spełnione |
| K2 metoda powtarzalna, obejmuje bez polskich znaków, wykluczenia z uzasadnieniem | `python3 -I skan-teksty.py renderer/src` = 43; `client/src` = 1; `engine/src` = 419; `engine/src --logi` = 1 (playable.rs:2868, eprintln!). Słowa „Sektor” i „Oblezenie” są na liście pl_words (skan-teksty.py:32). Ograniczenie (nie łapane słowa bez diakrytyki spoza listy) opisane w SPIS | spełnione |
| K3 parytet z webem / fixtures oznaczony | kolumny web (gra/), testy/fixtures, locales/pl. Sumy: web 274 + 31 + 145 = 450; testy 234 + 71 + 145 = 450; locales 157 + 293 = 450 | spełnione |
| K4 liczby: widoczne / niewidoczne / nierozstrzygnięte | NIE TEKST GRY 13 (1 + 12); NIEWIDOCZNE 61 (10 + 51); NIEROZSTRZYGNIĘTE 389 (33 + 356); razem 463. Przeliczenie awk po tabelach: A = 44 (10 / 33 / 1), B = 419 (51 / 356 / 12) | spełnione |

Kryteria niemierzalne w tej rundzie (wymienione osobno):
- Pełny łańcuch wywołań od tekstu do ekranu dla 389 wpisów NIEROZSTRZYGNIĘTE. Nie jest wymagany w etapie 1 wg dopisku 2026-12-30 do dispatchu, więc nie liczę tego jako niespełnienia. Ich klasyfikacja jako „nierozstrzygnięte” jest zgodna z dopiskiem.

Weryfikacja tez obrony (punkt po punkcie):
- Zarzut 1 (widoczność, 5 korekt): potwierdzone. path_badge_label ma tylko definicję (units/overlay/upgrade_badges.rs:58) i test (tests/overlay_web_parity.rs:677). deploy_click (battle/picking.rs:935) wywoływany tylko w renderer/tests/battle3d_picking.rs:1307 i :1811. Korekta wierszy 4–6 i 36–37 zasadna. Dopisek dispatchu rozstrzyga pytanie o 1 skok, ale SPIS nadal ma §Pytanie do decyzji właściciela otwarte.
- Odpowiedź 2 (dział): przydział zgodny z ZADANIA-DZIALOW.md (linie 7 D1, 184 D3, 265 D4, 419 D6), a dopisek dispatchu wprost wskazuje przydział wg ZADANIA-DZIALOW. client → D2 pozostaje do potwierdzenia przez orkiestratora, zgodnie z dispatchem.
- Odpowiedź 3 (parytet): kolumny są. Przykład potwierdzony: „Droga musi łączyć się z miastem…” występuje w gra/ w 2 plikach (gra/src/main.ts i drugi).
- Odpowiedź 4 (logi vs format!): potwierdzone. playable.rs:2868 to eprintln! (log, wykluczony). siege_towers.rs:348–351 zwraca `Some(format!(...))` z `Option<String>`, nie jest makrem logującym. Wywołania: playback.rs:1073 (destroy_tower_at_row) i dynamics.rs:800. Odrzucenie wykluczenia jest uzasadnione, a wpisy słusznie zostają jako NIEROZSTRZYGNIĘTE.
- Odpowiedź 5 (R4_REASON_DROGA): potwierdzone. Stała labels/style.rs:90 ma w rust-port tylko użycia w tests/labels_layout.rs:230 oraz tests/labels_anchors.rs:267 i :429. Runtime nie ma użycia, więc NIEWIDOCZNE OBECNIE jest poprawne.
- Dodatkowe sprawdzenie: client/src/lib.rs:1311 to SIEGE_WITHDRAW_REASON (dispatch podaje 1310, SPIS poprawnie 1311). abort_siege_battle ma użycia tylko w client/tests/siege_battle_client.rs i w silniku po stronie bridge, nie w src-tauri. Wpis NIEWIDOCZNE OBECNIE jest zgodny z danymi.
- Dodatkowe sprawdzenie: stone_civ_label (renderer/src/models/cities/stone_civ.rs:17) ma w rust-port tylko re-eksport w mod.rs:61 i test cities_web_parity.rs:923. Zgodne z opisem.
- Dodatkowe sprawdzenie: przykład 1 skoku engine bridge.rs:1188 leży w fn field_power_for_units (bridge.rs:1121), a jej pierwsze odwołanie to bridge.rs:2187. Zgodne z metodą.
- Dodatkowe sprawdzenie: engine NIEWIDOCZNE OBECNIE (np. format_civ_entry_epoch_label, resolve_diplomacy_action_lock, upgrade_composition_lines) mają 0 użyć poza definicją i testami w src. Zgodne z opisem.

Stan repo: gałąź lokalna i worktree nie zawierają zmian poza katalogiem runu. Nie uruchamiano cargo ani aplikacji. Worktree weryfikacyjny usunięto. .target nie powstał.

BLOKADY:
1. K1d: brak kolumny „jak powstaje” (stały / format z liczbą lub nazwą) dla 463 wpisów.
2. K1e: brak nazwy istniejącego klucza w locales albo proponowanego klucza dla wpisów. Kolumna „w locales/pl” ma tylko tak / nie.
3. Zarzuty źródłowe (11-evaluator-r1.md) nie są w repo. Oceniono je z numeracji obrony.
4. client → D2 nie jest potwierdzony przez orkiestratora (wymóg dispatchu, nie wada wytworu).

RUNDY: 1/10 (ta rola: Final Control r1). Werdykt FAIL, defenseNeeded = true.

NASTĘPNY KROK: Operator r2 z tym samym ID, bez zmiany zakresu. Uzupełnić SPIS.md o:
(a) kolumnę „klucz locales” (istniejący klucz albo proponowany) dla każdego z 463 wpisów, także dla „nie tekst gry” (oznaczyć „-”);
(b) kolumnę lub regułę „jak powstaje” (stały / format {…}) dla każdego z 450 wpisów tekstu;
(c) zamknąć §Pytanie do decyzji właściciela odniesieniem do dopisku 2026-12-30 w 00-dispatch.md;
(d) poprawić numer w BLOKADZIE 5 (dispatch 1310, faktycznie 1311 — już w SPIS, sprawdzić spójność z 12-obrona).
Następnie Evaluator r2 i Final Control r2 na nowym commicie.

DEPLOY/PUSH: NIE WYKONANO

--- ORZECZENIA PER ZARZUT (wg numeracji odpowiedzi Operatora) ---
1. Widoczność 1-skokowa i 5 korekt: NAPRAW (drobne). Korekty zweryfikowane; pytanie o 1 skok rozstrzygnięte dopiskiem dispatchu; SPIS nadal ma je jako otwarte.
2. Dział / przydział plików: NAPRAW. Kolumna dział wypełniona, przydział zgodny z ZADANIA-DZIALOW i dopiskiem; client → D2 do potwierdzenia przez orkiestratora.
3. Parytet (web / testy / locales): NAPRAW. Kolumny obecne i sumują się do 450; przykład potwierdzony.
4. Logi i format! w siege_towers: ODDAL wykluczenia logów dla siege_towers (nie są logami; defense słusznie je odrzuca); wykluczenie playable.rs:2868 jako eprintln! zasadne. Wpisy pozostają NIEROZSTRZYGNIĘTE.
5. R4_REASON_DROGA (test-only): NAPRAW. Zweryfikowane grepem.

Zarzuty 1–5 nie są w pełni domknięte przez Operatora, bo brak K1d i K1e. Ta wada oddzielnie wymaga kolejnej rundy.
