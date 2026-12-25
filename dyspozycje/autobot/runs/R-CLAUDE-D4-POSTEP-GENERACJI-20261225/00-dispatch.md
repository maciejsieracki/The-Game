TEMAT: R-CLAUDE-D4-POSTEP-GENERACJI-20261225
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: haiku/high dla Operatora, Evaluatora, Obrony i Final Control (nie-3D: raport postępu, bez zmiany mapy)

## WYZWALACZ
Pozycja 33 sekcji D4 w ZADANIA-DZIALOW.md: tylko silnik: fazy i procent generacji mapy jak web, wystawione w kontrakcie mostu. Ekran i src-tauri robi D2-33 GEN-STATUS-EKRAN po -fc tej pozycji.

## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/mapGenProgress.ts (MAP_GEN_PHASE_TOTAL = 10, MAP_GEN_PHASE_LABELS, reportMapGenPhase), gra/src/map/generator.ts:213-744 i 842-849 (miejsca zgłoszeń, w tym „Gotowe” 100), gra/src/map/genWorker.ts (wiadomość progress: faza, pct, phaseNum, phaseTotal), gra/src/map/mapGenAsync.ts, gra/src/main.ts:44956-44965 (odbiorca).
Port: rust-port/engine/src/domain/mapgen/generate.rs (generate_until_coast, generate_with_switch, generate_inner, pass_*), rust-port/engine/src/bridge.rs (EngineBridge::handle jest synchroniczne; CreateSession generuje mapę wewnątrz jednego wywołania), src-tauri/src/lib.rs:199 handle_request (tylko do odczytu: tu D2-33 podepnie odbiorcę).

## ROZWIĄZANIE (ramy)
- Nowy moduł mapgen/progress.rs: typ zgłoszenia (klucz fazy, procent, numer fazy, liczba faz) i funkcja przeliczania jak reportMapGenPhase.
- Odbiorca jest ustawiany na czas wywołania w bieżącym wątku (np. thread_local z funkcją with_progress_sink, przywracany także przy panice), żeby nie przeciągać parametru przez pliki sesji, które zmienia pozycja 7. Bez odbiorcy generator nic nie zgłasza i nie ponosi kosztu.
- Most: publiczne wejście, którym powłoka rejestruje odbiorcę na czas handle (np. handle_with_progress(request, sink)); handle działa jak dotąd. Zgłoszenie ma stabilną postać serde (camelCase): phaseKey, pct, phaseNum, phaseTotal. Tekst fazy dla gracza dostarcza ekran przez Fluent, więc silnik podaje klucz (prep, terrain, landSea, relief, coast, riversMain, riversFill, forest, deposits, starts, done), nie polski napis.

## GOAL
Podczas tworzenia nowej gry silnik zgłasza odbiorcy te same fazy i procenty, w tej samej kolejności, co web na tej samej mapie, a mapa i odpowiedzi mostu się nie zmieniają.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela wszystkich miejsc zgłoszeń webu (plik:linia) i odpowiadających im miejsc w porcie; zgłoszenia zależne od przebiegu (wiersze terenu, pętle rzek: onProgress w generator.ts:507 i 542, gałąź :552) też są przeniesione.
2. Wektory: pełny ciąg zgłoszeń (faza, pct, phaseNum, phaseTotal) z uruchomionego kodu pinu dla co najmniej 6 map: 4 typy świata na Malenkim i 2 mapy na Małym, udział lądu do 50%, co najmniej 2 seedy. Port daje identyczny ciąg na każdej.
3. Mapa z odbiorcą i bez odbiorcy jest identyczna (skrót), a liczba wywołań losowania ta sama.
4. Test mostu: CreateSession z odbiorcą dostaje ciąg zakończony „done” 100, odpowiedź mostu jest identyczna jak bez odbiorcy; po zakończeniu i po panice odbiorcy kolejne wywołanie bez odbiorcy nic nie zgłasza; dwa mosty w dwóch wątkach nie mieszają zgłoszeń.
5. Istniejące żądania i odpowiedzi mostu bez zmian (bridge_contract zielony bez zmiany asercji).
6. Nietautologiczność: co najmniej 3 mutacje (przesunięty numer fazy, pominięte zgłoszenia z pętli rzek, zaokrąglenie w dół zamiast jak w webie) czerwienią testy; cofnięte przez kopię pliku.
7. Raport zawiera krótką instrukcję dla D2-33: jak podpiąć odbiorcę w handle_request i nazwy pól. Raport mówi też, czego nie zmierzono.

## ALLOWLISTA
rust-port/engine/src/domain/mapgen/progress.rs (nowy), mapgen/mod.rs (wpis), mapgen/{generate.rs,rivers_a.rs,rivers_b.rs,rivers_c.rs,rivers_d.rs,rivers_e1.rs,rivers_e2.rs} oraz pliki w podkatalogach rivers_* (tylko miejsca zgłoszeń); rust-port/engine/src/bridge.rs (tylko addytywne wejście z odbiorcą); rust-port/engine/tests/p6_d4_gen_progress.rs i rust-port/engine/tests/p6_d4_gen_progress_vectors/**; rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; dyspozycje/autobot/runs/R-CLAUDE-D4-POSTEP-GENERACJI-20261225/**
NIE zmieniasz playable*.rs, playable/** (pozycja 7), src-tauri/** i locales (D2-33). Potrzebny inny plik: zakończ BLOCK z nazwą i powodem.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory wyłącznie z uruchomionego kodu pinu. Najpierw identyczność wejścia i mapy, potem ciąg zgłoszeń. Mapy niezmierzonej nie wolno opisać jako zgodnej.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-postep-generacji, gałąź claude-wip/d4-postep-generacji, baza d04d36141f5b0a6fd0b424562e0e88235a15c8cc (wip). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu. Przed zakończeniem etapu nie zostawiaj działających procesów w tle.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1 (wersja z CI, zainstalowana; nie zmieniaj rustup default), CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz; niezależne mapy webu licz równolegle w tym limicie. Nowy test, p6_d4_golden_maps (76x52 i 108x74), p6_d4_genopts_session, p6_d4_relief_seeds, bridge_contract, suite_guard; python3 tests/suites/generate.py i zatwierdzenie wyniku; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. Nowy test do 90 s w profilu CI, bez #[ignore]. esbuild instaluj we własnym katalogu roboczym. W gra/ nie uruchamiaj npm run build ani dev. Pełnego --pelne nie uruchamiaj: robi to kierownik przed -fc.
KOD-EN (blokuje CI): komentarze i nazwy testów po angielsku, bez polskich znaków w kodzie; dane gry z dopiskiem `i18n-allow: <powód>`. Kontrola z katalogu worktree, ma dać 0 trafień: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
Najpierw web: jeśli kod pinu rozstrzyga sprawę, robisz jak web, bez pytania, i podajesz plik:linia; DECISION_REQUIRED tylko wtedy, gdy web nie rozstrzyga albo jest konflikt.
Minimalna wersja Rust to 1.88: nie używaj nowszych API.
R-PROC-AUTOBOT.md §9. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji zakazane.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## RUNDA 2 (2026-12-25, kierownik działu)
Rundę 1 przerwał kierownik po raporcie Operatora, przed Evaluatorem: dispatch wskazał złe miejsce na nowy plik. Dołączono wip db5ed1e49; zakres sprawdzaj wobec niego. Praca rundy 1 zostaje, zmieniasz tylko:
1. Katalog src/domain/mapgen/ jest zarezerwowany dla modułów z planu P6-25 i pilnuje tego test p6_m00_skeleton (mapgen_mod_declares_exactly_doc_modules). Przenieś mapgen/progress.rs do rust-port/engine/src/domain/map_gen_progress.rs, wpis pub mod w src/domain/mod.rs, usuń wpis z mapgen/mod.rs, popraw importy. Bez zmian p6_m00_skeleton.rs i plików planu.
2. Trafienie w pamięć podręczną map (playable_map_gen.rs FAITHFUL_MAP_CACHE; tego pliku nie zmieniasz): udane CreateSession z odbiorcą, w którym generator nic nie zgłosił, ma dać z mostu (handle_with_progress) jedno zgłoszenie done 100. Test: drugie CreateSession z tymi samymi ustawieniami.
3. Test dwóch wątków ma używać dwóch mostów (kryterium 4), nie samego generatora.
4. Opis przy handle_with_progress: odbiorca nie może wywołać mostu ani generatora; ma tylko przekazać zdarzenie dalej.
Allowlista rozszerzona o: rust-port/engine/src/domain/map_gen_progress.rs i rust-port/engine/src/domain/mod.rs (jeden wpis).
Bramki z dispatchu oraz PEŁNE suite z p6_m00_skeleton i suite z nowym testem (nie filtry). Trailer commitów z modelem wykonującym pracę jest poprawny.
