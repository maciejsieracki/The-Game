STATUS: BLOCK
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Każdy wpis NIEROZSTRZYGNIĘTY z SPIS.md (979) dostaje werdykt WIDOCZNY / NIEWIDOCZNY / NIE DA SIĘ USTALIĆ z dowodem plik:linia; widoczne trafiają do CZESC-D1, -D2, -D3, -D4, -D6.md; liczby sumują się do 979 (K4).
ZMIANY/COMMIT: allowlista = katalog runu. Pliki: `graf-osiagalnosci-r2.py` (nowy, generator), `WERDYKTY-R2.md` (nowy, 979 wierszy), `CZESC-D1.md` (87), `CZESC-D2.md` (0, nowy), `CZESC-D3.md` (40), `CZESC-D4.md` (29), `CZESC-D6.md` (683), ten raport `14-operator-r2.md`. Zmian kodu, `gra/`, `WERSJE.md`, `SPIS.md` i cudzych sekcji rejestru: brak. Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-widocznosc`, gałąź `claude-wip/d5-widocznosc`, `git add` konkretnych plików (bez `-A`); SHA w polu `commit`.

KROK 1 (ujścia), stan na tę rundę:
- Komendy `#[tauri::command]`: src-tauri/src/lib.rs: `engine_command`, `render_session`, `get_map_view`, `set_map_view`, `focus_map3d`, `gpu3d_input`; src-tauri/src/settings.rs: `get_language_setting`, `set_language_setting`; src-tauri/src/save_slots.rs: `list_saves`, `write_save`, `read_save`, `delete_save`, `allocate_save_slot`, `set_last_played`.
- Wywołania z frontend-v2/src (bez testów): te same nazwy (`engine_command` przez `controller/commands.ts:17`, pozostałe przez literały w `controller/*.ts` i `ui/*.ts`).
- NIE ZROBIONE w tej rundzie: lista pól odpowiedzi czytanych przez kod UI i wstawianych do DOM (krok 1, druga połowa) oraz nakładki renderera z gpu3d jako osobne ujście dla trybu gpu3d.

KROK 2 (graf osiągalności), wykonany:
- Skrypt `graf-osiagalnosci-r2.py` (uruchomienie: `python3 -I graf-osiagalnosci-r2.py --repo <worktree> --zapisz`, ok. 10 s, bez cargo i bez kompilacji).
- Universum: rust-port/{engine,client,renderer,view-model,i18n}/src oraz src-tauri/src, bez plików testowych i bez elementów `#[cfg(test)]`; 683 pliki, 24496 węzłów (fn/const/static/struct/enum/type/macro_rules + pseudo-węzeł pliku).
- Bramki cech: `client` zależy od `civ-renderer` z domyślnymi cechami (gpu OFF), więc renderer (poza `gpu/`) JEST w buildzie domyślnym; `gpu` i `gpu3d` (OFF domyślnie) wykluczone w trybie D, włączone w trybie G.
- Korzenie: wszystkie aktywne węzły src-tauri/src. Domknięcie po nazwach: węzeł osiągalny -> każdy aktywny element o nazwie równej identyfikatorowi z jego linii (także z łańcuchów i z wyjątkiem komentarzy) jest osiągalny.
- Wynik: w trybie D osiągalne 16309 elementów z 19155 aktywnych (bez bramek gpu/gpu3d i testów); w trybie G 17726 (zgodnie z 1119 elementami bramkowanymi gpu/gpu3d w universum).
- Kierunek wniosku: nadzbiór (bezpieczny dla „osiągalne”). Każde „nieosiągalne” ma wskazanie: element, linie, po których nazwa występuje (tylko w kodzie nieosiągalnym lub brak odwołania w produkcji).
- Spot-check ręczny: `IMPROVEMENTS` (renderer/src/models/improvements/registry.rs:158) — grep po repo: odwołania tylko w komentarzach, w `mod.rs:50` (re-eksport) i w testach; `stone_civ_label` (renderer/src/models/cities/stone_civ.rs:17) — tylko re-eksport `cities/mod.rs:61` i `renderer/tests/cities_web_parity.rs` (test). Zgodne z werdyktem NIEWIDOCZNY.
- Poprawka błędu wykrytego przy spot-checku: etykieta „gpu” bez bramki (stat_chip.rs:443) — teraz łańcuch wskazuje faktyczne odwołania w kodzie nieosiągalnym.

KROK 3 (pole DTO -> wyświetlenie w frontend-v2, z uwzględnieniem podmiany na klucz), NIEWYKONANY: nie prześledzono żadnego osiągalnego wpisu do pola DTO i do DOM. Zgodnie z DOPISKIEM „nie da się ustalić” zostaje tylko z powodem per grupa — powód dla wszystkich osiągalnych: łańcuch od komendy do pola DTO nie jest jeszcze prześledzony.

WYNIKI (979 = 0 + 839 + 140, K4 spełnione formalnie):
- WIDOCZNE: 0 (brak dowodu łańcucha do ekranu EN dla żadnego wpisu, więc nie wpisano werdyktu „widoczne”).
- NIE DA SIĘ USTALIĆ: 839 (tabela A 87, tabela B 752): D1 87, D3 40, D4 29, D6 683. Powód: osiągalne z komend Tauri w grafie nazw, pole DTO i wyświetlenie nieprześledzone.
- NIEWIDOCZNY: 140 (tabela A 37, tabela B 103): D1 37, D4 2, D6 101. Łańcuch kończy się w wykazanym miejscu: 4 wpisy osiągalne tylko w trybie gpu/gpu3d (domyślnie OFF); reszta nieosiągalna z komend w buildzie domyślnym (brak odwołania po nazwie w osiągalnym kodzie). Żaden wpis nie jest w całości `#[cfg(test)]`.
- Pliki: `WERDYKTY-R2.md` (wszystkie 979 z łańcuchem), `CZESC-D1/D2/D3/D4/D6.md` (tylko NIE DA SIĘ USTALIĆ, zgodnie z K3; D2 = 0).

TESTY:
- Generator: uruchomiony dwukrotnie (suchy przebieg i `--zapisz`), liczby identyczne; suma 0 + 839 + 140 = 979 (tabela A 124, tabela B 855 — zgodne z SPIS).
- `git diff --check`: czysto (sprawdzone po zapisie plików).
- Cargo, npm i testy NIE uruchamiane (zmiana wyłącznie dokumentacyjna i generator w katalogu runu). Katalog `CARGO_TARGET_DIR` nie powstał, nic do usunięcia.
- Ograniczenie metody (K2 nie spełnione): nadzbiór po nazwach jest szeroki (16309 z 19155 aktywnych elementów osiągalne w D), bo wspólne nazwy (`new`, `value`, `fmt` itd.) łączą elementy. To nie błąd pomiaru, tylko powód, dla którego krok 3 musi zawęzić łańcuch (np. ścieżka wywołań od konkretnej komendy), a nie tylko nazwę.

BLOKADY:
- Krok 3 DOPISKU (pole DTO -> wyświetlenie w frontend-v2, podmiana na klucz) nie wykonany dla 839 wpisów osiągalnych; bez niego nie wolno wystawić żadnego WIDOCZNEGO ani zamknąć grup.
- Krok 1 (druga połowa: pola odpowiedzi wstawiane do DOM przez UI) nie wykonany.
- Otwarta decyzja z SPIS (klient → D2 „do potwierdzenia”) bez zmian; D2 w tej rundzie puste.
- Konflikt formalny: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`; atrybucja z reguł sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. W commicie użyto atrybucji z reguł sesji (zgodnie z zasadą, że reguły sesji mają pierwszeństwo nad tekstem zadania); wiersz `Claude-Session` jest identyczny.

RUNDY: 2/10
NASTĘPNY KROK: Runda 3 (wg dispatchu: rundy 1–5 haiku medium, od 6 sonnet medium): (a) dla 839 osiągalnych ustalić łańcuch od konkretnej komendy Tauri (`engine_command` i pozostałe z listy kroku 1) do pola DTO w `bridge.rs`/`view-model`, potem do wyświetlenia w `src-tauri/frontend-v2/src` (czy tekst jest wstawiany, czy zastępowany kluczem); (b) zawęzić graf (ścieżki od komend, nie samą nazwę), żeby łańcuchy były jednoznaczne; (c) dla każdego WIDOCZNEGO podać plik:linia do ekranu EN i tłumaczenie frontendu; (d) przeliczyć CZESC-*.md i liczby. Bramka: 0 + 839 + 140 = 979 po każdej rundzie.
DEPLOY/PUSH: NIE WYKONANO
