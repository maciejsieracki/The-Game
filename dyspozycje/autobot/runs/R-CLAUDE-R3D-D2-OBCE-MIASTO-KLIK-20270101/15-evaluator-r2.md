STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (D2-72)
GOAL: Klik widocznego obcego miasta bez zaznaczonej jednostki otwiera w main okno wyboru „informacja czy dyplomacja” jak w web; przyciski działają jak w web (Informacja = panel heksu miasta, Dyplomacja = BRAK D6-98).
ZMIANY/COMMIT: Oceniany commit c1c2daab1ce5426f4a9c81803ae4948b0fb0ee52 (baza 92c0d6b7c6, zakres 12 plików). Allowlista zachowana: src-tauri/src/gpu3d/** (foreign_city_pick.rs nowy, map_click.rs, mod.rs, runtime.rs, state_event.rs, testdata/map-press.json), src-tauri/frontend-v2/src/** (controller/foreignCityPick.ts nowy, main.ts, main.mapState.test.mjs). Brak zmian w gra/, rust-port/, .github/, lib.rs, scene.rs, package.json, locales. Wszystkie pliki poza dispatchem i runs/ są w allowliście. Sprawdzono cały diff.
TESTY (wykonane w świeżym worktree tego commita, usunięty po badaniu):
- tsc --noEmit (frontend-v2): 0
- node --test src/main.mapState.test.mjs: 25 testów, 24 pass, 0 fail, 1 skip (measurement, SKIP on demand, istniejący)
- Mutacja: usunięcie wywołania deps.showHex w controller/foreignCityPick.ts -> test „information at a foreign city…” CZERWIENIEJE (fail 1); plik przywrócony, porównany bajt po bajcie
- npm run check: 0 (w tym verify-port-completeness, verify-repin-*)
- npm run harness:i18n: 0
- node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6 --head HEAD: kod 0, 0 blokad, 3 ostrzeżenia (patrz ustalenie 1)
- git diff --check: 0
- cargo fmt --check: czysto (pusty wynik)
- cargo test --features gpu3d --lib -- foreign_city click_on_a_visible_foreign payload_names: 5 passed, 0 failed (w tym click_on_a_foreign_city_marches_next_to_it, zachowanie z zaznaczoną jednostką)
NIEZBADANE przez Evaluatora (powód: lock cargo zajęty przez inny temat; zasoby): pełne cargo test --features gpu3d --lib, clippy z cechą i bez, node --test całego zestawu, harness:i18n:mutate, typecheck:harness, node tools/bramki-przed-push.mjs. bridge_contract nieobowiązkowy (lib.rs nietknięty). Natywna aplikacja Tauri NIE uruchamiana (zgodnie z dispatchem). Mutacja po stronie Rust nie wykonana.
BLOKADY: brak blokad technicznych. BRAK (zgodnie z tabelą, uczciwie oznaczony): Dyplomacja -> audiencja, D6-98; panel heksu nie ma pól: magazyn, miasto-państwo, stadnina, danina, playerCivType (RÓŻNICA, opisana w tabela.md).
RUNDY: 2/10
NASTĘPNY KROK: Operator poprawia ustalenie 1 (jedno słowo w komentarzu, bez zmiany zachowania) i zgłasza na tym samym ID; Final Control po poprawce. Zamknięcie rundy po pełnych bramkach cargo (test + clippy) na ostatecznym commicie.
DEPLOY/PUSH: NIE WYKONANO

ZAKRES OCENY (ustalenia weryfikacji zgodności z dispatchem):
- Kryterium 1 (tabela.md): wiersze 1-12 z plik:linia web i port przed/po; wiersz 6 ZROBIONE z RÓŻNICAMI. Sprawdzono: main.ts web 13284-13286 (showForeignCityHexContext), 13289-13305 (offerForeignCityInteraction), 32613-32623 (offerForeignCityInteraction w kliku). Zgodne.
- Kryterium 2: test przez prawdziwą trasę klik -> zdarzenie -> main -> przycisk (main.mapState.test.mjs „information…”, klik [data-act="info"]); mgła: ClickOrder::Hint przed ForeignCity (map_click.rs:378), test „city in the fog” bez zmian; zaznaczona jednostka: test marszu bez zmian.
- Kryterium 3: locales nietknięte, brak nowych tekstów (tabela wiersz 12).
- Kryterium 4: istniejące testy nie usunięte. Zmiana expectation w map-press.json („a foreign city”: events [press] -> [press, openForeignCity]) to zmiana zamierzonego zachowania, nie osłabienie. Dodano asserty, nic nie usunięto.
- Dopisek rundy 2, pkt 1: onInfo -> showHex -> showForeignCityHex -> hexOutline.select + pickHex (main.ts). Działa, potwierdzone testem i mutacją.
- Dopisek rundy 2, pkt 2 (Dyplomacja = BRAK, D6-98): oznaczone w kodzie i tabeli. Zgodne z dispatchem.
- Dopisek rundy 2, pkt 3 (miasto we mgle): bez zmian, okno się nie otwiera. Zgodne.
- Wspólny bramkownik CityPickGate: runtime.rs cancel_city_pick wysyła Close do właściwego okna (city_pick_foreign). Sprawdzono logikę; zamknięcie przez cityPickClosed z frontu nie zostawia wiszącej flagi w sposób, który psuje następny wybór (flaga resetowana przy każdym otwarciu city_pick i przy cancel).

USTALENIA:
1. main.mapState.test.mjs:703 — komentarz testu „// R-CLAUDE-... (DOPISEK rundy 2, point 1): ...” zawiera polskie słowo „DOPISEK”. Dispatch wymaga komentarzy i nazw testów w nowych liniach wyłącznie po angielsku (bez polskich słów). Poprawka: zamienić „DOPISEK rundy 2, point 1” na np. „round 2 addendum, point 1”. Kod-EN zwraca to jako ostrzeżenie niebloczące (nie blokuje, ale reguła dispatchu jest jasna). Uwaga: trafienia „MIAST” w foreignCityPick.ts:3, main.mapState.test.mjs:703 i foreign_city_pick.rs:2 pochodzą z samego ID tematu (R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK), nie są błędem; przy tym ID mogą pozostać.
2. src-tauri/frontend-v2/src/main.mapState.test.mjs (test „information…”, ok. linia 705-715): tabela.md (wiersz 6) twierdzi, że panel pokazuje wiersz miasta (hex-city: nazwa, właściciel, ludność), ale test sprawdza tylko obrys heksu i obecność [data-role="hex-info"]. Oczekiwana poprawka: dodać asercję na wiersz miasta w panelu (nazwa „Ostia”), albo zawęzić tabela.md do tego, co test rzeczywiście sprawdza. Nie blokuje zamknięcia tematu.
3. Bramki niezbadane przez Evaluatora (patrz TESTY): pełny cargo test i clippy muszą być wykonane przez Operatora/Final Control na ostatecznym commicie przed READY, bo dispatch tego wymaga.

DECYZJA WŁAŚCICIELA: nie wymagana.
