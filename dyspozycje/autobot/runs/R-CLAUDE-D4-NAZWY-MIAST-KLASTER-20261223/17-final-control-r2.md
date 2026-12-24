STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-NAZWY-MIAST-KLASTER-20261223
GOAL: nazwy miast startowych w sesji portu takie same jak w nowej grze webu (pin 07d2fbd72) dla tych samych map i ustawień, dowiedzione testem na seedach.

ZMIANY/COMMIT: oceniony stan dbc3cc4ac8a73bdab9006c2294f1f61c0965f7fb; Final Control nie zmienił kodu i nie commitował. Merge-base z bazą = 9731ca97e019c2e51dcb422299144c88702207e6. Zmienione pliki: cluster_compute.rs, nowy test z katalogiem wektorów, p6_m12_vectors/web-vectors.json, katalog runu. Wszystkie są na allowliście (z rozszerzeniem rundy 2). playable_map_gen.rs i gra/ bez zmian.

## Zarzuty
Brak zarzutów, więc nie ma numerów do orzeczenia (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: żaden).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Pomiar PRZED: co najmniej 6 seedów, 3 typy świata, nakładające się pule | `cluster_compute.rs` z bazy 9731ca97e + `cargo test --test p6_d4_start_city_names`. 10 przypadków, 9 seedów, 4 typy świata, 4 przypadki z nakładaniem pul. Plan: 13 różnych nazw w 4 przypadkach (Malenki/pangea/987654: sloty 6-9; Mały/pangea/2024: 13-17; Mały/ziemia/4242: 21-23; Standardowy/kontynenty/1234: 34). Sesja: 0 różnic | spełnione |
| 2. Nowy test na wektorach z uruchomionego webu, warstwy (a) i (b), najpierw mapa i sloty | Własne `git archive 07d2fbd72` + esbuild + generator tematu; `cmp` z plikiem w repo: identyczne bajtowo. Test sprawdza hash mapy (w sesji także równość kafli), start, właścicieli, pozycje i typy przed zebraniem różnic nazw. Wynik: 3 passed | spełnione |
| 3. Różnica w (a) naprawiona; bez różnicy w (b) ścieżka sesji bez zmian | Plan po zmianie zgodny w 10/10 przypadkach. `git diff 9731ca97e HEAD -- rust-port/engine/src`: tylko `cluster_compute.rs`; jeden zbiór zasiany nazwą stolicy gracza, jak `cluster-spawn.ts` (`usedNamesGlobal`) | spełnione |
| 4. Nietautologiczność | Ta sama mutacja (zbiór per cywilizacja, plik z bazy): `cluster_plan_names_match_web` FAILED wyłącznie na 4 przypadkach z nakładaniem; `p6_m12_spawn` 4 testy FAILED. Plik przywrócony z kopii, `git status` czysty | spełnione |
| 5. Zmiany nazw po planie, przed pierwszą turą | `git show 07d2fbd72:gra/src/main.ts`: web nadaje nazwy ponownie przy zakładaniu: gracz 16430-16439, miasta-państwa 11124-11129, obce klastry 11334-11338, miasta bonusowe 11279 i dalej; za każdym razem z nazw istniejących miast. Port robi to samo w `playable/first_city.rs` (`used_city_names` + `pick_next_city_name`, ta sama kolejność). Test sesji porównuje wszystkie założone miasta, także bonusowe: 10/10. Rozjazdu poza allowlistą nie znaleziono | spełnione |
| 6. Wymagane testy zielone | `cargo test --locked --no-fail-fast`: p6_d4_start_city_names 3, p6_m12_compute 12, p6_m12_integration 4, p6_m12_spawn 8, p6_m12_tables 5, p6_1c_start_cluster 8, p6_d4_start_hex 3, p6_sesja_ai_a 12, p6_sesja_ai_b 18, playable_map_generation 10 (1 ignored; plik nie był zmieniany), p6_1d_city_names 13, p6_1e_civ_names 11; 0 failed | spełnione |
| 7. Nowe nazwy w p6_m12 z pinu, reszta pliku identyczna | Skrypt regeneracji uruchomiony na pliku z bazy i własnym drzewie pinu: wynik identyczny bajtowo z plikiem w repo. Własne rekurencyjne porównanie JSON stary/nowy (Python): 211 różnic w 56 z 385 przypadków, wszystkie w `cases.spawn[].result.slots[].nazwa`, poza nimi 0 | spełnione (pomiar danych) |
| 8. `meta.pin` edb8fb56 a 23dd158e9; meta bez zmian | Porównanie jak w 7: meta bez zmian. `meta.spawnLines` = 518 odpowiada wersji 23dd158e9 pliku `cluster-spawn.ts` (edb8fb56 ma 517 w tej samej mierze), więc spawn pochodzi z 23dd158e9, a pole pin jest starsze. Obie wersje mają zbiór nazw per cywilizacja | spełnione (pomiar danych) |
| 9. p6_m12_* zielone bez zmiany kodu testów | Wyniki w 6; `git diff --name-only` w tests/: żaden plik `p6_m12_*.rs` ani `common.rs` | spełnione |
| Bramki | `cargo fmt --check`: 0; `cargo clippy --locked --all-targets -- -D warnings`: 0; `git diff --check`: 0; diff wobec bazy = allowlista | spełnione |

### Niezmierzone
Wymogi dotyczące samej treści raportu Operatora (kryterium 1 „raport podaje", 3 „raport mówi wprost", 7 „raport zawiera dowód", 8 „wyjaśnij w raporcie"): zlecenie zabrania czytania katalogu raportów. Fakty, których te zapisy dotyczą, zmierzono niezależnie powyżej.

TESTY: jak w tabeli; wszystkie bramki zielone, mutacja czerwona.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push gałęzi -fc przez kierownika działu, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree kontrolny, CARGO_TARGET_DIR i pliki robocze usunięte.
