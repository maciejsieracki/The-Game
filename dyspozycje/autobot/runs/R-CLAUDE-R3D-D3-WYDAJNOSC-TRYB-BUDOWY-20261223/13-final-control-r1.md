# FINAL CONTROL r1: R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223
GOAL: GetRenderFrame w trybie budowy przy 168x120 trwa blisko czasu ramki bez trybu (cel ok. 25 ms), wynik identyczny.
ZMIANY/COMMIT: oceniany stan 2c8727b03ff09a28e8c0abf1ac7fa21976b08890; Final Control nie zmienia kodu i nie commituje.

## Zakres
- merge-base z dispatchem = 9a5bf58fb949663df0009fdec9c251612d296d4d.
- Zmienione pliki: improvement_build.rs, render_frame.rs (tylko droga trybu budowy), tests/r3d_podswietlenie_budowy.rs, 10-operator-r1.md w katalogu runu. Wszystkie na allowliście. gra/ bez zmian.

## Zarzuty
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: brak pozycji).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Profil; zmiana wskazuje skracany krok | Treść 10-operator-r1.md nieczytana (zakaz w zleceniu). Tezę o profilu z opisu commita 6f833b621 (164 z 172 ms to collect_road_keys) zmierzyłem mutacją: pełna lista kafli z powrotem w `road_entries`, potem `cargo test --test r3d_podswietlenie_budowy -- --ignored --nocapture pomiar`: irygacja 189,1 ms wobec 27,8 ms po zmianie, czyli ok. 161 ms w tym jednym kroku. Pozostałe zmiany razem (współrzędne zamiast tekstu, mapa wpisów ulepszeń): ok. 8-9 ms na starcie, ok. 20 ms w późnej grze (różnica baza - mutacja) | spełnione co do istoty (zapis w raporcie: patrz niżej) |
| 2. Czasy PRZED i PO, ten sam test, oba profile | Ten sam plik testu na bazie i na stanie końcowym, przebiegi naprzemienne, 2 serie po 41 ramek; tabela niżej. Cel osiągnięty: 27,8 ms (testowy) i 22,1 ms (release) | spełnione |
| 3. RenderFrame identyczny | `TRYB_ZRZUT=... --ignored zrzut` na bazie i na stanie końcowym: 437 i 437 plików (19 stanów x (22 klucze + bez trybu)), `diff -rq` bez różnic. Stan późnej gry 168x120: miasta, złoża, rzeki, niepuste podświetlenie dla 20 z 22 kluczy; lama i tarasy niepuste w dwóch stanach z wektorów | spełnione |
| 4. Bez drugiej kopii reguł i bez pamięci między ramkami | Przegląd diffu: brak nowych pól stanu i statycznych; mapa ulepszeń i `placed_seen` lokalne w `improvement_build_state`; `road_entries` używa istniejącego `hex_has_road`. `ulepszenie: None` zamiast "brak": wszystkie odczyty (improvement_keys_for_hex, hex_layers, hex_has_road_layer, qualifies) traktują oba tak samo | spełnione |
| 5. Auto-ulepszenia bez zmian | p6_k5_auto_vectors 11, p6_k5loop_auto_v1v5v6 16, p6_k5loop_auto_v2v7 3, p6_repin_autoimpr_terrain 8, p6_repin_ai_drogi_qualifier 2: zielone; single_pass.rs bez zmian | spełnione |
| 6. Deterministyczny strażnik, mutacja czerwieni | `tryb_budowy_nie_przydziela_pamieci_na_kazdy_kafel`: po zmianie 3588-11739 przydziałów ponad ramkę bez trybu przy progu 20160 kafli; mutacja: farma 30054, FAILED; kod bazy: farma 93305, FAILED | spełnione |
| 7. Wektory, asercje i reguły bez zmian | `git diff --name-only`: web.json nieobecny; usunięte linie testu to wyłącznie import i stary pomiar (rozszerzony); `known_rule_gap` nietknięty; r3d_podswietlenie_budowy 21 zielonych, 2 ignorowane | spełnione |

Kryterium niemierzone w całości: 1, w części „profil jest zapisany w raporcie” (raportów nie wolno mi czytać). Sam profil potwierdziłem pomiarem.

### Czasy, mediana z 41 ramek (seria 1 / seria 2, ms)

| Stan i tryb | testowy PRZED | testowy PO | release PRZED | release PO |
|---|---|---|---|---|
| start, bez trybu | 25,7 / 25,2 | 24,6 / b.d. | 20,5 / b.d. | 19,9 / 19,9 |
| start, irygacja | 198,3 / 197,2 | 27,8 / b.d. | 208,0 / 210,2 | 22,1 / 22,2 |
| start, kopalnia miedzi | 198,7 / 199,0 | 27,8 / b.d. | 204,8 / 206,2 | 22,0 / 22,1 |
| start, droga (sąsiedztwo) | 198,4 / 198,5 | 28,2 / b.d. | 204,4 / 204,9 | 22,2 / 22,2 |
| późna gra, bez trybu | 60,8 / 61,4 | 60,3 / b.d. | 54,0 / 53,6 | 54,2 / 54,5 |
| późna gra, irygacja | 251,2 / 252,0 | 68,5 / b.d. | 258,3 / 256,3 | 61,4 / 62,1 |
| późna gra, kopalnia miedzi | 250,9 / 252,9 | 68,3 / b.d. | 257,1 / 256,7 | 61,8 / 62,0 |
| późna gra, droga (sąsiedztwo) | 253,1 / 253,6 | 68,4 / b.d. | 256,1 / 257,1 | 62,0 / 62,6 |

„b.d.”: wartość z serii 2 nieodczytana z logu przed jego usunięciem. Warunki: bez innych moich procesów cargo; na maszynie działały procesy innych tematów (obciążenie 3-8 przy 4 rdzeniach).

TESTY:
- --lib 243; r3d_podswietlenie_budowy 21 (+2 ignorowane); p4_364_render_frame 57; p4_364_dto_bridge 5; bridge_contract 44; r3d_sejw_stan_3d 22.
- Budowa ulepszeń: improvements 13, p6_23_improvements 10, p6_8a_pending_improvements 7, p6_m16_{rules 15, tables 5, gallery 2, divergence 1, qualifier 4}, p6_8g_{okolica 19, hook 4, web_vectors 10, web_vectors_r4 4}, p6_8h2_active_access 11, p6_8i_pick 5, p6_power_improvements 6, p6_stan_ulepszenia 10, _border 2, _territory 2, tile_yield_view 7, view_overlays_trade_workers 7. Zero błędów.
- Na bazie zmierzyłem tylko r3d_podswietlenie_budowy (z nowym plikiem testu): 20 zielonych, czerwony wyłącznie nowy strażnik.
- cargo fmt --check: czysto. cargo clippy --lib --test r3d_podswietlenie_budowy: 0 ostrzeżeń. git diff --check: czysto.
- git merge-tree bez konfliktów: wip 7f1d495c7, origin/rust-port-wip/claude-d3-zloza-era-dto-fc 44ef1afbc, lokalna claude-wip/d3-zloza-era d29a1a8d3. To sprawdzenie tekstowe; scalonych drzew nie kompilowałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora, z bramkami po scaleniu.
DEPLOY/PUSH: NIE WYKONANO

Worktree kontrolne i katalog .target usunięte.
