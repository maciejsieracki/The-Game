STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-GENOPTS-GENERATE-20261223
GOAL: Sesja portu przekazuje do generatora dokładnie te same genOpts co doStartGame w webie, więc dla tych samych ustawień kreatora i seeda mapa wygenerowana dla sesji jest identyczna z mapą webu.

ZMIANY/COMMIT: 189e19544fa0aad7a8d1d1b5dd1a3f54cab35fe8 (kod i testy; raport w następnym commicie)
1. Naprawa: `DepositMeta::sync_deleted` w `deposits.rs` ma treść identyczną z e42cc4a57. Oba wywołania w `generate.rs` są w tych samych miejscach, ale objęte warunkiem przełącznika.
2. Przełącznik: `generate` działa z naprawą. Dawne zachowanie daje osobna funkcja `generate_keeping_deleted_deposits`, wywoływana tylko dla znacznika 1 (`playable_map_gen.rs`). `WorldGenOptions` i ścieżka znacznika 0 bez zmian.
3. Klucz pamięci podręcznej map zawiera teraz znacznik.
4. Nowy test `marker_1_save_affected_by_deposit_deletion_keeps_its_map`: zapis ze znacznikiem 1 (kontynenty, seed 12345, ląd 45, gęstości wysokie). Sprawdza, że te same opcje z naprawą dają inną mapę, a wczytany zapis zachowuje skrót zmierzony na bazie i pozwala założyć miasto.
5. Żadna istniejąca asercja nie została zmieniona ani osłabiona w tej rundzie. Tabela 7 pól genOpts: raport r1, bez zmian.

TESTY
- `p6_d4_genopts_session`: 11/11 (przed: 9 zielonych, 1 czerwony). `world_density_map_matches_web` zielony, 14/14 map zgodnych z webem. Czas 72 i 105 s w dwóch przebiegach na obciążonej maszynie.
- Mutacja: po usunięciu przełącznika czerwienią się nowy test i `old_markers_regenerate...`, oba na zapisie kontynenty 12345. Plik przywrócony z kopii i porównany.
- Znaczniki 0 i 1: 6 map każdy, zgodne ze skrótami z bazy. Round-trip 0/1/2 zielony.
- Kryterium 5 i `p6_m00_skeleton`: wszystkie zielone (`playable_map_generation` ma 1 test ignorowany; w tej rundzie pliku nie zmieniano).
- Regresja: `--lib` i 49 dalszych zestawów tworzących sesję lub mapę: 830 testów, 0 porażek.
- `cargo fmt --check`, clippy `-D warnings`, `git diff --check`: czyste.
- Mutacje pól L1–L3: wykonane w r1, nie powtarzane.
- Pozostałe zestawy silnika i testy klienta: NIE_ZMIERZONO.

BLOKADY: brak

UWAGI
- Próbne scalenie z `claude-wip/d4-mapa-zlota-seedy` (git merge-tree) daje konflikt tylko w `generate.rs`, przy wywołaniach `sync_deleted`. Rozwiązanie: wersja z tego tematu (z warunkiem). `deposits.rs` scala się czysto.
- Czas testu przekracza „około 1 minuty” z kryterium 2; pomiar na maszynie współdzielonej z innymi tematami.
- Z r1 aktualne: L3 czerwieni asercje opcji, nie mapę; „off” miast-państw należy do pozycji 10; `unsupported_features` nadal wymienia `villageRewardsEnabled`.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
