# DISPATCH RUNDA 1/10 — R-CLAUDE-R3D-D3-DTO-BENCH-20261231 (D3-19)
WYZWALACZ: pozycja 19 z ZADANIA-DZIALOW.md (sekcja D3): „benchmark serializacji render_session 168x120 (czas, rozmiar) z progiem regresji”.
BAZA: da89388ab7 (wspólna gałąź D3 z D3-34; zawiera D3-24). Temat wejdzie po wspólnej gałęzi.

## GOAL
Powtarzalny pomiar serializacji odpowiedzi render_session na mapie 168x120 (rozmiar w bajtach i czas), z progiem regresji, który czerwienieje po realnym pogorszeniu i jest uruchamiany w CI.

## ZADANIE
1. Najpierw sprawdź, co już istnieje: src-tauri `payload_limit` (limit 500 000 B), testy pomiarowe D3-34 (`odswiezanie_pomiar_tests.rs`), kroki w .github/workflows i tools/bramki-przed-push.map.json. Nie dubluj. Jeśli pozycja jest już w całości pokryta, zapisz to z dowodem (plik:linia) i nie zmieniaj kodu.
2. Brakujące: dopisz. Rozmiar: próg w bajtach (deterministyczny). Czas: próg odporny na wolny runner CI (np. duży zapas albo stosunek do pomiaru odniesienia w tym samym przebiegu), bez testu migającego. Uzasadnij próg liczbami z pomiaru (release, co najmniej 3 powtórzenia).
3. Podłącz do CI tak, by krok realnie się uruchamiał; dopisz do tools/bramki-przed-push.map.json, jeśli to nowa ścieżka.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Pomiar 168x120 rozmiaru i czasu uruchamia się jedną komendą (w raporcie).
2. Próg rozmiaru czerwienieje po mutacji powiększającej odpowiedź; próg czasu czerwienieje po mutacji spowalniającej serializację (np. podwójne kodowanie wielokrotne). Obie mutacje pokazane i cofnięte z kopii pliku.
3. 5 kolejnych uruchomień na niezmienionym kodzie jest zielonych.
4. Krok jest w CI (albo dowód, że już był).
5. Bramki zielone: src-tauri `cargo test --lib`, fmt --check i clippy --all-targets -D warnings (cargo +1.100.1), node tools/bramki-przed-push.mjs, git diff --check.

## ALLOWLISTA
src-tauri/src/render_payload.rs (tylko testy), nowy plik testowy w src-tauri/src lub src-tauri/tests, src-tauri/src/lib.rs (tylko deklaracja modułu testów), .github/workflows/ (tylko ten krok), tools/bramki-przed-push.map.json, runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json, kod produkcyjny.

## REGUŁY
Komentarze i nazwy testów po angielsku; raporty po polsku. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usunięty po bramkach. Zakaz pkill/killall po wzorcu, zakaz push, zakaz uruchamiania natywnej aplikacji, zakaz git add -A. Obok biegną inne kompilacje: pomiar czasu opisz z obciążeniem maszyny. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
