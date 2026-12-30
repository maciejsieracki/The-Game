STATUS: BLOCK
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Każdy wpis NIEROZSTRZYGNIĘTY z SPIS.md (979) dostaje werdykt WIDOCZNY / NIEWIDOCZNY / NIE DA SIĘ USTALIĆ z dowodem plik:linia; widoczne trafiają do CZESC-D1, -D2, -D3, -D4, -D6.md; liczby sumują się do 979 (K4).
ZMIANY/COMMIT: allowlista = katalog runu. Dodane pliki: `CZESC-D1.md` (124), `CZESC-D3.md` (40), `CZESC-D4.md` (31), `CZESC-D6.md` (784), generator `buduj-czesci-r1.py`, ten raport `10-operator-r1.md`. Zmian kodu, `gra/`, `WERSJE.md` i cudzych sekcji rejestru: brak. Commit: w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-widocznosc`, gałąź `claude-wip/d5-widocznosc`, SHA w polu `commit` odpowiedzi strukturalnej. Bez `git add -A`.
TESTY:
- PRZED (SPIS.md, generator bez `--zapisz`): tabela A: NIE TEKST GRY 62, NIEROZSTRZYGNIĘTE 124, NIEWIDOCZNE 13; tabela B: NIE TEKST GRY 44, NIEROZSTRZYGNIĘTE 855, NIEWIDOCZNE 127. Razem NIEROZSTRZYGNIĘTE 979 (D1 124, D3 40, D4 31, D6 784).
- PO (ten sam generator, `--zapisz`): te same liczby. Liczba werdyktów WIDOCZNY: 0. NIE DA SIĘ USTALIĆ: 979 (zapisane w CZESC-D1/D3/D4/D6). Suma 0 + 979 = 979, czyli K4 spełnione formalnie.
- Dla WSZYSTKICH 979 wpisów werdykt jest „nie da się ustalić”, bo łańcucha do ekranu nie prześledzono. Nie wpisywałem werdyktu „niewidoczne” ani „widoczne” bez dowodu.
- Sprawdzenia zebrane przy rozpoznaniu (1 skok, do uwzględnienia w kolejnej rundzie):
  - `renderer/src/models/improvements/registry.rs:158` `IMPROVEMENTS` — konsumenci istnieją (`renderer/src/improvements/sync/*.rs`, `renderer/src/gpu/objects.rs`, `renderer/src/view/frame.rs`); do ekranu nie prześledzono, który z nich trafia do etykiety.
  - `renderer/src/models/cities/stone_civ.rs:17` `stone_civ_label` — jedyne odwołanie w `rust-port` to re-eksport `renderer/src/models/cities/mod.rs:61`; brak konsumenta w `renderer/src` i `src-tauri/src` (wg grep po nazwie, bez testów). Kandydat na NIEWIDOCZNE OBECNIE, wymaga potwierdzenia w kolejnej rundzie (sprawdzić też `rust-port/**/tests` i inne crate’y).
  - `renderer/src/battle/playback.rs:360` `MUR WYBURZONY!` i `renderer/src/battle/siege_towers.rs:490` — ścieżka runtime bitwy, nie prześledzono do ekranu.
- Cargo, npm i testy nie były uruchamiane (zmiana wyłącznie dokumentacyjna). Nie utworzono katalogu `CARGO_TARGET_DIR`, nic do usunięcia.
- `git diff --check`: wykonane po zapisie plików (patrz wynik w odpowiedzi).

BLOKADY:
- Zakres: 979 wpisów wymaga prześledzenia łańcuchu DTO/renderer/Tauri → ekran dla każdej grupy. Jedna runda nie wystarcza na to rzetelnie; wpisy klasy D6 (784, tabela B, `engine/src`) przechodzą przez DTO mostu, co wymaga osobnego przejścia per pole DTO.
- Brak kompletnej metody łańcuchów: skrypt `skan-teksty.py` i `buduj-wiersze-r4.py` dają odwołania (1 skok), nie łańcuch do ekranu. Dispatch wymaga metody powtarzalnej w skrypcie; tego jeszcze nie ma.
- Otwarta decyzja z SPIS (client → D2 „do potwierdzenia”) pozostaje otwarta; w tabeli A D2 ma 1 wpis, który jest NIEWIDOCZNY OBECNIE, więc nie wchodzi do CZESC-D2.

RUNDY: 1/10
NASTĘPNY KROK: Runda 2 (sonnet od rundy 6 wg dispatchu; rundy 1–5 haiku medium): (a) przejść grupy DTO/funkcji od ujść wstecz (najpierw `IMPROVEMENTS`, `stone_civ_label`, `MUR WYBURZONY!`/siege_towers, potem tabela B per DTO z `bridge.rs`); (b) dla każdego werdyktu WIDOCZNY podać łańcuch plik:linia do ekranu EN i odnotować tłumaczenie frontendu; (c) przeliczyć CZESC-*.md i liczby. Bramka: sumy 0+979 nadal równe 979 po każdej rundzie.
DEPLOY/PUSH: NIE WYKONANO
