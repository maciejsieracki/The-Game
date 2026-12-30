# OPERATOR r1: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224
GOAL: Jedno odświeżenie widoku na największej mapie jest wielokrotnie szybsze i nie zatrzymuje wątku głównego powłoki, a front dostaje dokładnie te same dane co dziś.
ZMIANY/COMMIT: 4a9abcb897f325a7fcc812e1dce72bf4b9f5feed (kod i testy); ten raport w następnym commicie. Baza: af2b2fdca.
TESTY: nowe testy zielone, 11 mutacji czerwonych; 6 testów czerwonych tak samo na bazie (niżej); pełny zestaw silnika NIE URUCHOMIONY.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
```

## Wynik

Mapa 672x476, release, mediany, PRZED i PO na zmianę:

| Stan | render_session PRZED | PO | get_state PRZED | PO |
|---|---:|---:|---:|---:|
| start | 1786 ms | 82 ms (22x) | 370 ms | 4,8 ms |
| gra, 20 tur | 1793 ms | 74 ms (24x) | 376 ms | 6,1 ms |
| późna syntetyczna, mgła | 50 584 ms | 133 ms | 800 ms | 192 ms |
| późna syntetyczna, bez mgły | 47 455 ms | 130 ms | 604 ms | 183 ms |

- Pierwsza odpowiedź w sesji składa też mapę: 233 / 220 / 265 / 267 ms, czyli też ponad 3 razy szybciej niż PRZED.
- Wszystkie 60 zapisanych odpowiedzi PRZED i PO jest równych bajt w bajt (`cmp`).
- Znaleziony dodatkowy koszt kwadratowy: mgła szukała ulepszeń liniowo dla każdego kafla. Na zabudowanej mapie jedna ramka trwała 47 s. Dziś żadna komenda silnika na tej bazie nie buduje ulepszeń, więc gracz tego jeszcze nie widzi.

## Czego nie sprawdziłem

1. **Działanie w uruchomionej aplikacji.** Zakaz natywnej aplikacji, a atrapa Tauri nie jest włączona (`src-tauri/Cargo.toml` poza allowlistą). Kolejka, kolejność i wolny wątek wysyłający są przetestowane na prawdziwym silniku. Podpięcie kolejki do Tauri i kolejność „zdarzenie przed odpowiedzią” na drodze do strony potwierdza tylko test czytający źródło oraz odczyt kodu tauri, tauri-runtime-wry i wry.
2. **Pełny zestaw testów silnika**, `bridge_contract.cjs`, clippy klienta i części „tylko CI”.
3. **Rozkaz z okna 3D na zabudowanej mapie** (zob. „Poza allowlistą”).

## NAJPIERW 1: profil PRZED

672x476, stan „gra”, render_session 1727 ms (osobny przebieg z pomiarem kroków, n=5):

| Krok | ms | udział |
|---|---:|---:|
| scena renderera (`MapScene`), od razu wyrzucana | 798 | 46 % |
| mapa: `build_map_view` | 261 | 15 % |
| ramka: `build_hex_dyn` | 135 | 8 % |
| ramka: mgła i nieużywane warstwy terytorium | 125 | 7 % |
| ramka: terytorium | 105 | 6 % |
| mapa: `snapshot_map_of` | 71 | 4 % |
| ramka: drugi `snapshot_map_of` ze zwolnieniem | 85 | 5 % |
| klient: `FrameInputs`, `MapStatic` | 39 | 2 % |
| koder | 11 | 1 % |
| miasta i właściciele | 10 | 1 % |
| nakładki | 5 | poniżej 1 % |
| klon mapy / klon ramki (każdy raz; było ich kilka) | 2,7 / 7,1 | poniżej 1 % |
| JSON odpowiedzi | 1,8 | poniżej 1 % |

W tym przebiegu get_state trwał 346 ms: silnik (klon stanu) 4 ms, JSON 342 ms. JSON serializował 320 tys. kafli i rzeki tylko po to, żeby je usunąć (`serialize_state_wire`).

W stanie późnym (syntetycznym) krok mgły trwał 48 500 ms, `build_hex_dyn` 233 ms, terytorium 173 ms, scena 881 ms.

168x120, render_session i get_state PRZED i PO, mediana z 3 par po 5 powtórzeń:

| Stan | render PRZED | PO | get_state PRZED | PO |
|---|---:|---:|---:|---:|
| kontynenty start / gra / późna | 86,6 / 99,8 / 163,7 | 3,4 / 10,7 / 38,1 | 30,2 / 30,7 / 38,7 | 0,9 / 3,4 / 15,2 |
| wyspy start / gra / późna | 87,3 / 98,1 / 202,8 | 4,2 / 8,2 / 37,1 | 30,0 / 34,4 / 51,3 | 1,5 / 3,2 / 22,1 |
| pangea start / gra / późna | 77,2 / 128,1 / 204,0 | 3,9 / 7,9 / 40,7 | 22,1 / 30,6 / 44,2 | 0,8 / 2,4 / 21,9 |
| ziemia start / gra / późna | 74,3 / 84,2 / 134,0 | 3,3 / 6,8 / 25,6 | 19,0 / 21,3 / 26,6 | 0,5 / 2,1 / 6,2 |

672x476, stan „gra”, części odpowiedzi PRZED i PO: mapa 365 → 134 ms, ramka 494 → 67 ms, koder 9,7 → 10,0 ms, JSON 1,9 → 1,8 ms.

Warunki: 4 rdzenie, na maszynie pracowały inne agenty. Obciążenie 1 min: 168x120 6,7-8,1; 672x476 5,5-11,7. Stan „późna” na 672x476 mierzony na zmianę w 2 parach po 1 powtórzeniu (jedna ramka PRZED trwa ok. 50 s). Wartości PO dla niego (133/130 ms i get_state) pochodzą z osobnego przebiegu n=7, przy obciążeniu ok. 5; w przebiegach na zmianę pojedyncza odpowiedź PO była zawsze pierwszą w sesji: 268 / 285 ms.

Stany: „gra” to `found_first_city` i 60 tur (672x476: 20 tur). „Późna” jest syntetyczna: ulepszenia na całym lądzie, drogi na ok. 3/4 heksów lądu, miasta o ludności 30.

## NAJPIERW 2: ile razy na odświeżenie

| | PRZED | PO |
|---|---|---|
| mapa DTO | 1 | 0 (1 przy pierwszej odpowiedzi sesji) |
| ramka DTO | 1 | 1 |
| kopia całej mapy z kluczami tekstowymi | 2 | 0 |
| terytorium | 2 | 1 |
| scena renderera | 1 | 0 |

Mapa ani ramka nie były więc składane podwójnie, jak zakładał dispatch. Podwójne były kopia mapy i terytorium, a scena była zbędna.

## NAJPIERW 3: web (pin 07d2fbd72)

- Scena mapy powstaje raz na grę: `buildScene`, `gra/src/main.ts:2173` i `:44769`.
- Po zmianie stanu web woła `refreshFog` (`main.ts:13475-13522`): widoczność, eksploracja, `setFog`, żetony, miasta, terytorium. Mapy nie buduje ponownie. Port robi teraz tak samo.
- `collectRoadKeys` (`gra/src/map/improvement-build.ts:1745`) zwraca `Set`, więc jest liniowe.

## Zmiany

**`roads.rs`**: `collect_road_keys` z tablicą mieszającą. Koszt liniowy plus sortowanie kluczy-indeksów JS.

**`render_frame.rs`** (te same wyniki):
- mapa, `hexState`, mgła i terytorium liczone po indeksie heksa, bez kluczy tekstowych. Reguła heksa działa raz na każdy różny wygląd heksa;
- mgła nie kopiuje ulepszeń i nie liczy warstw terytorium, których ramka nie brała;
- terytorium sprawdza tylko heksy w zasięgu węzłów;
- mapa, która nie jest pełną siatką w kolejności kontraktu, idzie przez dotychczasowe funkcje.

**`src-tauri/src/lib.rs`**:
- `render_session` pyta silnik bezpośrednio, bez `RenderClient` i jego sceny;
- zakodowana mapa zostaje w pamięci. Jest używana tylko przy tej samej generacji sesji i identycznych danych źródłowych (kafle, rzeki, ziarno, wymiary), więc przyszła zmiana terenu jej nie zestarzeje;
- `engine_command` usuwa kafle i `features` przed serializacją; JSON się nie zmienia;
- `engine_command` i `render_session` działają na jednym wątku silnika.

`render_payload.rs` i `rust-port/client` bez zmian. `Cargo.toml` silnika bez zmian. Pliki `tests/suites/*` to wynik generatora: dwa nowe pliki przesunęły podział grup.

## Kolejność i blokady

- Wątek główny tylko dopisuje żądanie do kolejki. Jeden wątek silnika wykonuje je po kolei, razem z odczytem argumentów i serializacją odpowiedzi.
- Kolejność w `engine_command`: silnik, `siege_answer` (pod blokadą silnika, jak dotąd), zdarzenia, oczekiwanie na wątek główny, `notify_state_changed`, odpowiedź.
- Oczekiwanie jest potrzebne, bo zdarzenie z innego wątku trafia do pętli głównej, a odpowiedź idzie osobną drogą (IPC) i mogłaby je wyprzedzić.
- Blokady: pamięć mapy, potem silnik; nikt nie bierze ich odwrotnie. W czasie oczekiwania wątek silnika nie trzyma żadnej blokady, więc wątek główny i okno 3D mogą wziąć silnik. Przy zamykaniu aplikacji porzucone zadanie kończy oczekiwanie.
- Panika jednego rozkazu daje błąd tego rozkazu i nie zatrzymuje następnych.

## Kryteria końca

| # | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | tabele wyżej; „późna” na 672x476 z zastrzeżeniem o liczbie powtórzeń |
| 2 | PRAWDA | 22-24 razy szybciej, pierwsza odpowiedź ok. 8 razy |
| 3 | PRAWDA dla kroków odpowiedzi, z uwagą | get_state i render_session szybsze w każdym z 16 stanów. Kroki o niezmienionym kodzie, poniżej ok. 4 ms (klon stanu, klony DTO, koder, JSON), wahają się w obie strony ponad 5 %. W powtórce kontynenty/gra (5 par, n=15) wolniejsze były tylko klony mapy i ramki (0,25 → 0,30 i 0,43 → 0,58 ms); produkcja już ich nie wykonuje |
| 4 | PRAWDA | 60 z 60 plików równych: 4 typy świata na 168x120 i kontynenty na 672x476; get_state i oba formaty render_session; start, gra, późna; z mgłą i bez |
| 5 | PRAWDA | `odswiezanie_drogi.rs`: 400 losowych wejść z powtórzeniami i kluczami-indeksami JS równych starej wersji; koszt mierzony względem starej wersji w tym samym teście |
| 6 | PRAWDA w teście, bez próby natywnej | 40 rozkazów wysłanych przy zajętym silniku, z trzecim wątkiem czytającym silnik |
| 7 | PRAWDA | test liczy składania: (1 mapa, 1 ramka) przy pierwszej odpowiedzi, (0, 1) przy odświeżeniu |
| 8 | PRAWDA | tabela mutacji |

## Mutacje (cofane z kopii pliku; wszystkie czerwone)

| Mutacja | Czerwony test |
|---|---|
| podwójne składanie ramki | `a_refresh_composes_one_frame_and_no_map` |
| mapa składana przy każdym odświeżeniu | ten sam |
| rozkazy we własnych wątkach (zła kolejność) | `orders_keep_their_order_off_the_sending_thread` |
| mapa w pamięci bez sprawdzenia terenu | `the_kept_map_is_used_only_for_its_own_terrain` |
| kafle usuwane też z niepełnej mapy | `dropping_the_unsent_state_does_not_change_the_json` |
| brak oczekiwania po zdarzeniach | `the_commands_are_wired_to_the_engine_thread_and_events_go_first` (czyta źródło) |
| zgubiona droga w `collect_road_keys` | `wynik_i_kolejnosc_...`, `koszt_nie_jest_kwadratowy` |
| powtórzony klucz z pierwszą wartością | `wynik_i_kolejnosc_...` |
| zgubiona droga w masce ramki | `mapa_i_ramka_rowne_regulom_ogolnym_...` |
| mgła szuka ulepszeń liniowo | `koszt_ramki_nie_jest_iloczynem_kafli_i_ulepszen` |
| cudze terytorium bez filtra mgły | `mapa_i_ramka_rowne_regulom_ogolnym_...` |

Pierwsza wersja testu kosztu dróg (stosunek czasów dla dwóch rozmiarów) raz zawiodła na obciążonej maszynie: 26,3 przy progu 24. Nie podniosłem progu, tylko zmieniłem miernik: stara i nowa wersja są mierzone na zmianę na tych samych danych.

## Bramki

| Bramka | PO | PRZED (baza) |
|---|---|---|
| src-tauri `cargo test --lib` | 65 zielonych, 15 pominiętych | nie uruchamiano w całości |
| src-tauri `payload_limit -- --ignored` | 12 zielonych, **1 czerwony** | ten sam test czerwony, ta sama wartość |
| src-tauri `--lib --features gpu3d` | 277 zielonych, **5 czerwonych**, 22 pominięte | te same 5 czerwonych |
| src-tauri clippy (bez i z gpu3d), fmt, `check --features gpu3d`, `+1.88.0 check --locked` | zielone | - |
| silnik `--lib` | 266 zielonych | - |
| silnik `suite_guard`, `bridge_contract`, `p4_364_render_frame`, `r3d_podswietlenie_budowy`, cała `suite_g01`, drogi, mapa, mgła, warstwy, `r3d_*`, `r3d_sejw_stan_3d` | zielone | - |
| silnik clippy, fmt, `+1.88.0 check --locked`, `generate.py --check` | zielone | - |
| klient `cargo test` | zielone | - |
| `git diff --check`, szybkie `bramki-przed-push.mjs` | zielone (kod wyjścia 0) | - |

Czerwone na bazie, niezależne od tej zmiany (bazę sprawdzałem tylko dla tych testów):
- `payload_limit_continents_dense_wizard_seed_99`: 518 220 B przy limicie 500 000 B;
- `a_march_under_the_city_panel_is_told_at_its_end`, `own_city_opens_its_panel_and_the_panel_gets_the_clicks`, `hover_textures_are_kept_until_the_next_sync_frees_them`, `window_draws_each_map_overlay_of_the_frame`, `window_labels_plates_and_city_badges_follow_fog_and_camera`. W ostatnim nadmiarowy jest znacznik `worker:126,62`; prawdopodobne źródło to pola robotników z D3-36, przyczyny nie badałem.

## Zmiana zachowania przy błędzie

`render_session` nie sprawdza już ramki przez budowę sceny 3D. Zostały: pełna walidacja mapy, wersja kontraktu oraz długości `hexState` i mgły. Ramka błędna w inny sposób (np. sprzeczne `reveal` albo brak modelu jednostki w rendererze) dawała wcześniej błąd komendy, teraz trafi do frontu. Dla ramek z pomiarów odpowiedzi są identyczne. Treść i kod błędu starej sesji bez zmian.

## Poza allowlistą, do osobnych tematów

1. **`playable_movement.rs:77-100`** (`ruch_hex_of`, `ruch_mapa_from_state`): to samo liniowe szukanie ulepszeń zostaje w ruchu jednostek, zasięgu i trasie w oknie 3D oraz w turze AI (`ai_turn_core.rs:455`). Na zabudowanej mapie 672x476 grozi tam podobny koszt, ok. 47 s. Warto zrobić przed komendami budowy ulepszeń.
2. **`bridge.rs` `serialize_state_wire`**: get_state w stanie późnym to nadal ok. 190 ms, bo lista ulepszeń idzie w stanie przez pośrednie `serde_json::Value`.

## Integracja

`merge-tree` z `origin/rust-port-wip/civ3-claude-20261220`: konflikty w `render_frame.rs` i `tests/suites/README.md` ma już sama baza; ta zmiana dokłada `g11.rs` i `g12.rs`. Pliki `tests/suites/*` trzeba po scaleniu wygenerować ponownie przez `generate.py`. Konfliktu nie rozwiązywałem.
