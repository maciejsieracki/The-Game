STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (D3 poz. 36 i 37)
GOAL: Każda wartość ramki, którą stan silnika już zna, pochodzi ze stanu i zgadza się z webem; listy luk opisują tylko to, czego stan naprawdę nie niesie, a test wykrywa ich zestarzenie.

## Wynik

Praca Operatora jest poprawna w tym, co obejmuje: (a), (b), (c), dopisek na plakietce, pola robotników i straż działają, co zmierzyłem sam. FAIL wynika z jednej wady w tym samym polu, które obejmuje poz. 37: ramka oznacza gracza jako miasto-państwo, a żadna lista tego nie wymienia. Wada była już na bazie, Operator jej nie wprowadził i nie zgłosił.

## Ustalenia

1. `rust-port/engine/src/domain/city_view.rs:371-393` (`is_city_state_owner`), skutek także w `:454-457` (`ring_hex`). Własny fotel gracza ma w ramce `isCityState = true` i `ringHex = null`.
   - Pomiar: prawdziwa sesja (seed 11, ustawienia domyślne, `found_first_city`), `owners[]` dla `ownerId` 1: `"isCityState":true, "ringHex":null, "relationToViewer":"self"`. Identyfikatora 1 nie ma w zbiorach miast-państw planu startu.
   - Web: `shouldForceCultureIconForOwner` zaczyna się od `if (ownerId <= 0) return false` (`display-names.ts:110` i dalej), a gracz ma tam id 0. Dlatego `isCityState` jest `false`, a `ringHex` to kolor cywilizacji (`main.ts:10379-10383`, `:10442`).
   - Przyczyna: w porcie gracz ma id 1, więc warunek nie działa i wygrywa reguła „ta sama cywilizacja co gracz”.
   - Oczekiwana poprawka: przy przekazaniu danych do reguły w `city_view.rs` uznać fotel główny (web 0 = `HUMAN_OWNER_ID`) za nie-miasto-państwo, bez zmiany reguły w `state.rs`. Warunek ma dotyczyć fotela głównego, nie widza, bo web porównuje id z 0.
   - Oczekiwany test: `build_render_frame` na sesji z graczem i miastem-państwem jego cywilizacji. Gracz: `isCityState = false`, `ringHex` = kolor cywilizacji; miasto-państwo: `true` i `null`. Mutacja cofająca poprawkę ma czerwienić ten test.
   - Przy okazji sprawdzić pozostałe wywołania tych reguł z id portu (`playable_owner_labels.rs:74`, `:117`, `:124`; `ai_turn_profile.rs:136`). Są poza allowlistą, więc ewentualną wadę tylko zgłosić.
2. `10-operator-r1.md`, „Wynik” pkt 2: zdanie „Pola robotników będą teraz widoczne w grze” nie ma potwierdzenia w kodzie. Okno 3D (`src-tauri/src/gpu3d/`) nigdzie nie używa `workerFields` ani `worker_icon_sprites`; ramka niesie dane, ale okno ich jeszcze nie rysuje. Oczekiwana poprawka: sprostować w raporcie następnej rundy.

## Do zgłoszenia, poza zakresem (D1)

- Kolor ikony robotnika: `rust-port/renderer/src/cities/overlay/worker_field.rs` wybiera barwę przez `ownerId % 8`. Web daje graczowi (id 0) złoto. Port przekaże id 1, czyli czerwień. Trzeba to przeliczyć, gdy D1 podłączy ikony do okna.

## Kryteria końca

| Kryterium | Wynik | Podstawa |
|---|---|---|
| 1. Tabela pozycji obu list | PRAWDA | wszystkie pozycje sprzed zmiany są w raporcie; sprawdziłem wybrane linie weba |
| 2. Pozycje „stan już niesie” podłączone | FAŁSZ w części `owners[]` | ustalenie 1; reszta podłączona, plakietka produkcji nazwana z powodem (D6-29, D3-31) |
| 3. Rozbieżności (a), (b), (c) | PRAWDA | testy z wartościami weba; generator `--check` zgodny z pinem; przypadek ponownego odbicia nazwany i przypięty |
| 4. Straż | PRAWDA | czyta pola struktur ze źródła i porównuje z dokładną listą |
| 5. Mutacje | PRAWDA | 6 z 13 powtórzyłem, wszystkie czerwone (niżej) |
| 6. DTO, `render_payload`, wzorce bez zmian | PRAWDA | brak tych plików w diffie |
| 7. Czas nie rośnie o więcej niż 5 % | PRAWDA | pomiar niżej |

Zakres diffu wobec 099047e5f: 11 plików, wszystkie z allowlisty. `git diff --check` czyste. Stopka commitów zgodna z dispatchem; dochodzi linia `Claude-Session`, jak we wcześniejszych commitach gałęzi.

## Własne pomiary

**Mutacje** (cofane z kopii pliku):

| Mutacja | Czerwony test |
|---|---|
| premia trudności także dla miast-państw | `city_state_army_strength_has_no_difficulty_bonus` |
| zakładanie bez `startCityState` | `founding_highlight_keeps_the_web_distance_and_city_limit` |
| zakładanie bez `foundedByOwner` | `founding_highlight_keeps_the_web_distance_and_city_limit` |
| `workerFields` puste | `worked_fields_are_the_web_ones_in_the_web_order` |
| plakietka bez `startCityState` | `city_plate_name_has_the_web_city_state_suffix` |
| nowe pole `PlayableUnit.embarked_units` | obie kontrole straży, wskazany wpis `units[].embarked` |

Pole w ostatniej mutacji dopisałem w komentarzu blokowym wewnątrz struktury: straż czyta tekst źródła, więc je widzi, a kod dalej się kompiluje.

**Porównanie całych ramek** (437 zrzutów testem z D3-33):
- PRZED i PO: w sprawdzonej próbce (wszystkie zrzuty bez trybu budowy i 4 inne) różni się tylko `overlays.workerFields`.
- Pola robotników liczone z heksów w zasięgu miast i z zasięgu większego o 12: wszystkie zrzuty identyczne, więc zawężenie mapy nie zmienia wyniku.

**Czas ramki 168x120**: po 6 przebiegów każdej wersji, na przemian, obciążenie maszyny ok. 11 przy 4 rdzeniach. Najniższa mediana w ms:

| Przypadek | PRZED | PO |
|---|---|---|
| start, bez trybu | 33,25 | 33,14 |
| start, irygacja | 36,13 | 35,74 |
| start, kopalnia miedzi | 36,05 | 35,83 |
| start, droga | 36,59 | 35,92 |
| późna gra, bez trybu | 74,96 | 66,57 |
| późna gra, irygacja | 85,42 | 79,45 |
| późna gra, kopalnia miedzi | 85,52 | 79,27 |
| późna gra, droga | 85,24 | 79,69 |

Żaden przypadek nie zwolnił. Odstającej wartości 104,8 ms z raportu Operatora nie zobaczyłem w wersji PO; podobne skoki (116-146 ms) trafiły się w wersji PRZED, co pasuje do szumu maszyny.

TESTY (własny worktree, commit 6ddf9ad7e):

| Bramka | Wynik |
|---|---|
| ramka_luki_wartosci, ramka_luki_straz | 4 i 5 zielonych |
| engine --lib | 265 zielonych |
| p4_364_render_frame | 71 zielonych |
| p4_364_dto_bridge | 5 zielonych |
| wejscia_modeli_dto | 6 zielonych |
| r3d_podswietlenie_budowy | 35 zielonych, 2 pomijane z założenia |
| view_city_pin_vectors | zielone (filtr `view_city_pin`) |
| r3d_sejw_stan_3d | 36 zielonych |
| suite_guard | 7 zielonych |
| bridge_contract | 59 zielonych, 1 czerwony |
| clippy --all-targets -D warnings, fmt --check | czyste |
| client cargo check --all-targets | zielone |

Czerwony `tauri_shell_wires_the_same_command_and_event_contract` nie pochodzi z tego tematu: test i `src-tauri` są identyczne z bazą. Samej bazy nie uruchamiałem.

**Scalenie**: `git merge-tree` z wip 4b47c471d daje jeden konflikt, w generowanym `rust-port/engine/tests/suites/README.md`. Po scaleniu uruchomić `generate.py` i `suite_guard`.

ZMIANY/COMMIT: brak zmian w kodzie; oceniany commit 6ddf9ad7e06c59b6440b49e27aff156e90dd29fd. Ten raport nie jest zacommitowany. Worktree i katalog budowania usunięte.
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Obrona naprawia ustalenie 1 i prostuje ustalenie 2, potem ponowna ocena.
DEPLOY/PUSH: NIE WYKONANO
