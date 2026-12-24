# DISPATCH R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223 (dział D3 SILNIK-DTO, pozycja 33)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 33) po pomiarze z D3-23; zwolnił się slot po D3-24.
BAZA: 57d65a1f7e7abe1957b10b7ab3564326259468ba (wip z D3-23).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- GetRenderFrame przy 168x120: bez trybu budowy ok. 25 ms, w trybie budowy 210-245 ms (irygacja, kopalnia miedzi). Pomiar: `pomiar_czasu_ramki_168x120` w rust-port/engine/tests/r3d_podswietlenie_budowy.rs (`#[ignore]`). Tak było już przed D3-23.
- Droga: rust-port/engine/src/domain/render_frame.rs `overlays_view` (ok. 1047) → `improvement_build_state` (ok. 1449) → `improvement_qualifying_hexes` (ok. 1570) → rust-port/engine/src/domain/improvement_build.rs `create_improvement_build_api` (ok. 1654), `get_qualifying_hexes` (ok. 1737), `Qualifier` (ok. 1037).
- `Qualifier` jest wspólny z auto-ulepszeniami: rust-port/engine/src/domain/auto_improvements/single_pass.rs:133 tworzy go na nowo przy każdym zapytaniu (komentarz w linii 9: liczy zbiór heksów rzek za każdym razem).

## NAJPIERW
1. Stan PRZED: bramki i czas (profil testowy i release, mediana i minimum z co najmniej 30 ramek, trzy przypadki: bez trybu, irygacja, kopalnia miedzi; dodatkowo jeden klucz z regułą sąsiedztwa).
2. Profil z liczbami: ile z ok. 185 ms narzutu zajmuje każdy krok (budowa stanu, klucze tekstowe heksów, terytorium, konstrukcja Qualifier, sama reguła). Dopiero z profilu wynika, co zmieniać.

## GOAL
GetRenderFrame w trybie budowy przy 168x120 trwa blisko czasu ramki bez trybu budowy (cel ok. 25 ms w tym samym profilu kompilacji), a wynik jest identyczny.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Profil z „NAJPIERW” w raporcie; każda zmiana wskazuje krok profilu, który skraca.
2. Tabela czasów PRZED i PO tym samym testem i w tych samych warunkach (bez innych własnych procesów cargo w trakcie), w obu profilach kompilacji. Jeśli cel ok. 25 ms nie jest osiągnięty: podany osiągnięty czas, co zostało i dlaczego. Częściowa poprawa jest dopuszczalna tylko z takim wyjaśnieniem, nie jako „osiągnięto”.
3. Wynik identyczny: cały RenderFrame przed i po równy co do pola dla każdego klucza ulepszenia, na mapach z wektorów r3d_podswietlenie_budowy i na co najmniej jednej mapie 168x120 z miastami, złożami i rzekami. Opisz sposób porównania ze starą wersją (np. zrzuty z bazy).
4. Bez drugiej kopii reguł i bez pamięci między ramkami, która może się zestarzeć; dane pomocnicze żyją najwyżej tyle, co jedno zbudowanie ramki.
5. Auto-ulepszenia (single_pass) dają ten sam wynik: testy zielone. Zmiana ich wydajności nie jest celem; jeśli wspólna zmiana ją daje, podaj pomiar.
6. Test pilnujący wydajności bez progów czasowych, zależnych od maszyny: np. licznik kosztownych konstrukcji albo inna miara deterministyczna. Mutacja (powrót kosztownego kroku) go czerwieni. Jeśli takiej miary nie da się sensownie zrobić, uzasadnij i zostaw pomiar `#[ignore]`.
7. Wektory web.json i istniejące asercje testów bez zmian; żadna reguła budowy nie zmienia się, w tym znany wyjątek stadniny (`known_rule_gap`, D6-41).

## ALLOWLISTA
rust-port/engine/src/domain/render_frame.rs (tylko droga trybu budowy); rust-port/engine/src/domain/improvement_build.rs; rust-port/engine/src/domain/auto_improvements/single_pass.rs tylko, gdy wymaga tego zmiana sygnatury Qualifier; rust-port/engine/tests/r3d_podswietlenie_budowy.rs (dopisanie testów i pomiaru, bez osłabiania); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223/.
Jeśli profil wskaże inny plik (np. liczenie terytorium), nie zmieniaj go: opisz z liczbami i zgłoś w raporcie.
NIE: engine/src/bridge.rs (D3-26), map_view.rs, src-tauri/** i część render_frame.rs o złożach w hexState (D3-8, D3-24), playable.rs, save_load.rs, mapgen/** (D4), komendy budowy (D6-21, D6-41), renderer, gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: r3d_podswietlenie_budowy, p4_364_render_frame, p4_364_dto_bridge, bridge_contract, r3d_sejw_stan_3d, testy budowy ulepszeń i auto-ulepszeń (nazwij je), --lib; clippy (znany dług: incompatible_msrv w engine/src/bridge.rs), cargo fmt --check, git diff --check. Wynik obok stanu PRZED. Przed Final Control git merge-tree ze świeżym wip oraz z origin/rust-port-wip/claude-d3-zloza-era-dto-fc (D3-8 też zmienia render_frame.rs).
PLIKI POMOCNICZE: tylko nazwy `tryb-*` w scratchDir (równolegle pracują inne tematy); mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz podawania przyspieszenia z porównania różnych profili kompilacji lub różnych stanów. Zakaz twierdzenia „wynik bez zmian” tylko na podstawie liczby heksów. Zakaz optymalizacji bez profilu. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
