# DISPATCH R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (dział D3 SILNIK-DTO, pozycje 36 RAMKA-LUKI-AKTUALIZACJA i 37 MIASTA-PANSTWA-DTO)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: rejestr D3 poz. 36 i 37; zwolnił się slot po poz. 12-14. Razem, bo to ten sam plik render_frame.rs, a poz. 37 jest po poz. 12-14 w większości zrobiona.
BAZA: 0162c77f6003ae392fcb8998c2bb99c38a94446e = wip 32e6086de + -fc poz. 12-14 (jeszcze niescalona).

## KONTEKST (do potwierdzenia)
- render_frame.rs: RENDER_FRAME_GAPS i RENDER_FRAME_STATE_DEFAULTS opisują, czego ramka nie bierze ze stanu. Część powodów jest nieaktualna, np. „stan nie ma kolejki produkcji”, a PlayableState ma city_prod_by_city.
- Poz. 12-14 podłączyły miasta-państwa z start_plan (city_state_facts). Zostały trzy zgłoszone rozbieżności z webem (pin 07d2fbd72): (a) stacks.vitalsByRepId.fieldPowerM liczy miastom-państwom bonus trudności, web daje mnożnik 1 (main.ts:9523-9527); (b) podświetlenie zakładania miasta trzyma 5 zamiast 3 heksów od miasta-państwa (cities.ts:1303-1305), bo econ_cities_of zostawia startCityState puste; (c) miasto zdobyte przez pełną cywilizację liczy się do limitu zakładania, w webie nie (main.ts:17721).
- Podobna reguła trudności jest w bridge.rs:1104-1120 i siege_battle_apply.rs:837: to D6, tylko zgłoś.

## NAJPIERW
Tabela: każda pozycja obu list → pole stanu lub „brak” (wynik przeszukania) → wartość weba i linia → werdykt: AKTUALNA LUKA / STAN JUŻ NIESIE (podłączyć) / NIEAKTUALNY OPIS / D6. Osobno, dla (a)-(c): co naprawić w ramce, a co wymaga stanu.

## GOAL
Każda wartość ramki, którą stan silnika już zna, pochodzi ze stanu i zgadza się z webem; listy luk opisują tylko to, czego stan naprawdę nie niesie, a test wykrywa ich zestarzenie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” w raporcie, wszystkie pozycje obu list.
2. Pozycje STAN JUŻ NIESIE podłączone do istniejących reguł (bez drugiej kopii) i sprawdzone wartościami z weba; opis usunięty z listy albo zawężony. Plakietka produkcji (kolejka): jeśli stan i reguła wystarczają, podłącz; jeśli brakuje D6-29, zostaw nazwane i napisz dokładnie, czego brakuje (to poz. 31).
3. Rozbieżności (a), (b), (c) naprawione w ramce albo z dowodem, dlaczego wymagają stanu (D6). Test dla każdej naprawionej z wartością z weba.
4. Straż: test czerwienieje, gdy stan zacznie nieść dane, a pozycja listy nadal mówi, że ich nie ma (np. przez dokładną listę pól stanu, na których opierają się powody). Nie może to być sama lista zdań.
5. Mutacje: każda naprawiona pozycja cofnięta do stałej czerwieni test; straż czerwienieje po sztucznym dodaniu pola (opisz pomiar, zmianę cofnij).
6. Schemat DTO i render_payload bez zmian; wspólne wzorce render-session-*.json bez zmian. Jeśli zmiana wartości je ruszy, opisz i zgłoś, bo trwa D3-24.
7. Czas GetRenderFrame przy 168x120 nie rośnie o więcej niż 5 % (ten sam test pomiaru co w D3-33, przed i po).

## ALLOWLISTA
rust-port/engine/src/domain/render_frame.rs; city_view.rs i overlays_view.rs (tylko przekazanie danych, bez zmiany reguł); rust-port/engine/tests/ (nowe pliki ramka_luki_*; istniejące testy ramki tylko przez dopisanie albo gdy asertują nieaktualną stałą, z opisem); rust-port/engine/tests/suites/* i Cargo.toml wyłącznie jako wynik generatora; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224/.
NIE: bridge.rs, diplo_list*, view-model/src/** (D3-28); src-tauri/** (D3-24); map_view.rs, siege_battle_apply.rs, playable.rs, save_load.rs, start_*.rs (D6); rust-port/renderer/** i rust-port/client/tests/decor_hidden_improvements.rs (D1); gra/, WERSJE.md, playbook.json.

## BRAMKI
Po dodaniu pliku testu: w rust-port/engine `python3 tests/suites/generate.py`, wynik do commita, potem suite_guard. autotests są wyłączone, więc testy uruchamiaj w ich grupie (`cargo test --test gNN <nazwa>`; grupę podaje tests/suites/README.md).
engine: nowe testy, --lib, p4_364_render_frame, p4_364_dto_bridge, wejscia_modeli_dto, r3d_podswietlenie_budowy, view_city_pin_vectors, r3d_sejw_stan_3d, bridge_contract, suite_guard; clippy --all-targets -D warnings i cargo fmt --check w engine; client cargo check --all-targets; git diff --check. Wynik obok stanu PRZED. Przed Final Control git fetch i git merge-tree z origin/rust-port-wip/civ3-claude-20261220.
PLIKI POMOCNICZE: tylko nazwy `luki-*` w scratchDir; mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach. Zakaz pkill/killall po wzorcu nazwy: zatrzymuj tylko własne procesy po PID.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „stan tego nie ma” bez wyniku przeszukania i zakaz przepisania starego powodu z listy bez sprawdzenia. Zakaz twierdzenia o webie bez linii z pinu. Raport etapu zapisz do pliku w runDir.
Stopka commitów dokładnie: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. To rozstrzygnięte, nie zgłaszaj tego jako decyzji.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
