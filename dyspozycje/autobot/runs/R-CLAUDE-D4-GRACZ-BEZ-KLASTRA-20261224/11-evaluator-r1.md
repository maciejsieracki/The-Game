STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224
GOAL: Dla wysp z małym udziałem lądu i 0 miast-państw port daje graczowi dokładnie ten sam klaster albo jego brak i ten sam start co web, a strzeże tego test z wektorami z uruchomionego pinu (po dopisku: dotyczy generatora klastrów i planu startu, nie sesji).

## WERDYKT

Generator klastrów i plan startu portu są zgodne z webem w zmierzonych konfiguracjach. Zarzutów do Obrony nie ma.

RÓŻNICA PRZEKAZANA DO D4-27 (to nie jest zgodność): bez klastra gracza web przyjmuje start (0,0) na morzu, a sesja portu daje start z punktacji, np. (102,40) dla 20% lądu i seeda 1. Powód leży w `playable_map_gen.rs:485-492`. Decyzję właściciela, na którą powołuje się dopisek, sprawdziłem w `REJESTR-RUST.md` na `claude/rust-sivvrn` („2026-12-23 — decyzje właściciela (ABC)”, pkt 2): jest tam i wskazuje START-GRACZ-PIERWSZY. Raport Operatora powstał przed dopiskiem i odsyła jeszcze do pozycji 7; obowiązuje dopisek.

## KRYTERIA

| Nr | Wynik | Dowód własny |
| --- | --- | --- |
| 1 | PRAWDA, z jawnym NIE_ZMIERZONO | Web uruchomiony ponownie dla 7 z 20 wektorów, szczegóły niżej. `genOpts` obu stron porównuje sam test. |
| 2 | PRAWDA | Test porównuje mapę (5 skrótów), typ, środek i miasta klastrów, indeks gracza, start, sloty i liczbę rywali. Port zgodny ze wszystkimi 20 wektorami. |
| 3 | PRAWDA | Odczyt pinu: `clusters.ts:752`, `:3788-3800`, `:3938`, `cluster-spawn.ts:229-243`, `main.ts:10875`, `:16425`, `:37972`. Opis Operatora się zgadza: bez wyboru zastępczego i bez komunikatu. |
| 4 | PRAWDA po dopisku | Generator i plan bez różnicy, więc kod gry słusznie bez zmian. Różnica sesji nazwana wyżej. |
| 5 | PRAWDA | 4 konfiguracje w każdym biegu (2 bez klastra gracza, 2 z klastrem), bez `#[ignore]`. Czas: patrz uwaga 1. |
| 6 | PRAWDA | Dwie własne mutacje czerwone, cofnięte z kopii pliku, `git status` czysty. |
| 7 | PRAWDA | Wyniki w sekcji TESTY. |

## POMIAR WEBU

Źródła webu wypakowane z pinu; `diff -rq` z drugim wypakowaniem bez różnic. Generator Operatora użyty z jedną dopisaną linią (dodatkowe seedy).

| Konfiguracja | Wynik wobec wektora | Czas |
| --- | --- | --- |
| Std wyspy 20%, seed 1, 0 miast-państw | identyczny | 336 s |
| Std wyspy 20%, seed 2, 0 | identyczny | 212 s |
| Std wyspy 20%, seed 1, domyślne 6 | identyczny | 315 s |
| Mały wyspy 20%, seed 1, 0 | identyczny | 80 s |
| Std kontynenty 20%, seed 1, 0 | identyczny | 268 s |
| Std wyspy 30%, seed 2, 0 | identyczny | 1. próba przerwana po 600 s, 2. próba 481 s |
| Std wyspy 40%, seed 1, 0 | identyczny | NIE_ZMIERZONO w limicie; do końca 830 s |
| Std wyspy 20%, seed 4, 0 (nie ma go u Operatora) | brak klastra gracza, start (0,0); port taki sam | 286 s |

- Dwie inne próby przerwał limit 600 s i ich nie powtórzyłem: 30% seed 1 przy 0 oraz 40% seed 1 domyślnie.
- Pozostałych 13 wektorów webu nie odtworzyłem. Port jest z nimi zgodny, ale to, że pochodzą z pinu, przyjmuję z raportu Operatora.
- NIE_ZMIERZONO w limicie według Operatora: 40% przy 0 (seedy 1-3), 30% seed 1 domyślnie, 40% seed 2 domyślnie. Dispatch dopuszcza taki wynik, a raport nie nazywa go zgodnością.

ZMIANY/COMMIT: oceniony 1ac33175b6ac46e1c7dd5e5a07b8c6b22162f192, baza 90bf5b6ed. Diff przeczytany: nowy test, generator, wektory, `tests/suites/**` i pliki runu. Wszystko w allowliście; `rust-port/engine/src`, `playable*` i `gra/` bez zmian. `generate.py` po ponownym uruchomieniu zapisuje 0 plików. Evaluator niczego nie commitował.

TESTY:
- Nowy test: 4 konfiguracje zielone.
- Pozostałe 16 wektorów i seed 4: zielone (jeden bieg, 1282 s).
- Mutacja A, `cluster_mass.rs`, `pick_player_cluster_center` bez bramki odległości od morza: 3 z 4 konfiguracji czerwone.
- Mutacja B, `cluster_compute.rs`, pusty klaster gracza wypełniony swoim środkiem: obie konfiguracje bez klastra czerwone.
- `suite_g04 p6_d4_`: 45 z 45, w tym `p6_d4_start_hex`, `p6_d4_genopts_session` i `p6_d4_golden_maps`. `suite_guard`: 7 z 7.
- `cargo fmt --check`, `cargo clippy --locked --all-targets -- -D warnings`, `git diff --check`: czyste.
- Sonda tymczasowa: `build_cluster_start_plan` portu wywołany wprost dla map bez klastra gracza (20% seedy 1 i 4, 30% seed 2) daje (0,0), nazwę „Rzym” i puste listy, jak web.
- Nie uruchamiano pełnego zestawu testów silnika ani interfejsu webu.

UWAGI (bez wymaganej poprawki):
1. Czas nowego testu: u mnie 200 s w jednym wątku przy obciążeniu maszyny ok. 8 na 4 rdzeniach, czyli ponad 3 min; w biegach równoległych z mutacjami 127 i 131 s. Operator zmierzył 108 s po kolei. Na CI nie zmierzono. Jeśli będzie za wolno, najdroższy jest przypadek 30% (92 s).
2. Zatwierdzony test nie wywołuje `build_cluster_start_plan` dla mapy bez klastra, bo sesja kończy wcześniej (`None`). Porównuje wtedy start z planu rozmieszczenia. Zgodność tej funkcji potwierdza tylko moja sonda. Sesja dziś tej ścieżki nie używa; D4-27 powinno dodać asercję, jeśli zacznie.
3. `cases_named_in_the_environment` bez zmiennej jest zielony i niczego nie sprawdza. Operator napisał to w kodzie i w raporcie.
4. Katalog `wf-gracz` był wspólny z Operatorem. Moje biegi mogły nadpisać tam do 7 jego plików roboczych w `parts/`; treść jest identyczna z zatwierdzonymi wektorami.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
