STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)
GOAL: Weryfikacja rundy 3 (Evaluator) commita 8b36474c354d83d3a8c926a64c516dd90e5078d5 na galezi claude-wip/d6-zakladanie wzgledem K1-K5 z dispatchu i dopisku po rundzie 2 (K3 obejmuje takze dopuszczalnosc canFoundCity vs uruchomiony web, limit miast i granice terytorium).
ZMIANY/COMMIT: Oceniany commit 8b36474c35 (baza wip 5c4de4b83b, 6 commitow tematu). Diff wzgledem bazy: 23 pliki. Allowlista zachowana: rust-port/engine/src/bridge.rs (tylko dodania), rust-port/engine/src/domain/playable.rs, playable/first_city.rs, playable/found_city.rs (nowy), rust-port/engine/tests/** (nowe testy, wektory JSON i generatory .mjs, suites g04/g06/g10, bridge_contract.rs), src-tauri/frontend-v2/src/controller/bridgeTypes.ts oraz bridgeTypes.typetest.ts, katalog runu. Brak zmian w gra/, brak zmian w src-tauri/src, brak zmian w mapgen i render_frame. Pliki w dyspozycje/autobot/runs/ to raporty runu (dozwolone przez allowlisty).
  Wektory K3 odtworzone niezaleznie: found_city_can_web_vectors.json (generator found_city_can_gen_web_vectors.mjs, git archive 07d2fbd72 gra/src gra/data, esbuild z src-tauri/frontend-v2) oraz found_city_web_vectors.json (generator found_city_gen_web_vectors.mjs, git show pinu) daja pliki BAJT-W-BAJT identyczne z commitowanymi.
TESTY:
  - Swiezy worktree na 8b36474c35 (usuniety po pomiarze).
  - cargo test --test bridge_contract: 70 passed, 0 failed.
  - cargo test --test suite_g10 d6_zaklad_found_city: 47 passed, 0 failed (w tym found_city_*, found_first_city_keeps_exploration, save/load przez most, wire shape, odmowy: za blisko, bez pracy, bez miasta-zrodla, przed pierwszym miastem, morze/gory, limit miast, poza terytorium).
  - cargo test --test suite_g04 found_city: 3 passed, 0 failed.
  - cargo test --test suite_g06 found_city_can: 1 passed, 0 failed (can_found_city_matches_web_at_pin_07d2fbd72).
  - Kontrola stalych powodow: teksty "poza mapa", "morze", "gory", "za blisko innego miasta", "poza terytorium", "limit miast na tej epoce" w rust-port/engine/data/derived/cities-params.json sa identyczne z web (gra/src/game/cities.ts:1184-1327 na 07d2fbd72).
  - Kolejnosc wywolan found_city (odmowa canFoundCity -> evaluateFoundCityAffordance -> nazwa -> mutacje) odpowiada web main.ts:16451-16530 (pin 07d2fbd72), odmowy wykonywane przed jakakolwiek zmiana stanu.
  - npx tsc --noEmit (src-tauri/frontend-v2, swiezy worktree): exit 0.
  - NIE MIERZONO przez Evaluatora: pelny cargo test --locked (bez filtra), cargo clippy, pelne suite_* poza wskazanymi. K5 pelne nie zostalo potwierdzone w tej rundzie (czas; dispatch wymaga pelnych testow silnika i clippy przed zamknieciem).
BLOKADY:
  - Brak blokad technicznych w zakresie tej rundy.
  - Finding 1 (ponizej) dotyczy kompletnosci tabeli K1, nie wykonania testow.
RUNDY: 3/10. Poprzedni werdykt: runda 2 (Final Control rundy 1 zarzuty 1-4; punkt 2 = K3 oczekiwal decyzji wlasciciela, w tej rundzie K3 zrealizowany).
NASTĘPNY KROK: Operator naprawia finding 1 (luka K1 dla validateFirstPlayerCityPlacement) i nit 2; pelna bramka K5 (cargo test --locked i clippy) przed Final Control.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (numerowane):
1. [wada w zakresie, K1] rust-port/engine/src/domain/playable/found_city.rs:95-100 oraz naglowek :10-17. Web `canFoundPlayerCityAt` (gra/src/main.ts:12934-12940, pin 07d2fbd72) przepuszcza wynik przez `validateFirstPlayerCityPlacement` (gra/src/game/first-player-city.ts:36-49): gdy `isAwaitingFirstPlayerCity()` i `!isInStartReveal(q,r)` zwraca `FIRST_CITY_START_REVEAL_DENIED`. Ten krok nie jest w tabeli K1 ani w liście luk naglowka. Port zwraca od razu `first_city_missing` z innym tekstem, takze wtedy, gdy web by przepuscil (awaiting + start reveal). Oczekiwana poprawka: dopisac krok do listy luk/tabeli K1 z plik:linia (main.ts:12934-12940, first-player-city.ts:36-49) i wyjasnic, ze awaiting jest obslugiwany przez found_first_city (albo zmapowac powod na tekst webowy FIRST_CITY_START_REVEAL_DENIED z ta sama kolejnoscia). Brak wplywu na stan przy odmowie; wplyw ograniczony do komendy bezposredniej.
2. [nit, carry-over z rundy 2 punkt 3] rust-port/engine/tests/d6_zaklad_found_city.rs:291-334 (found_city_keeps_exploration, asercja "kotwica = stolica" na :322-325). `anchor_before` jest liczony z tej samej stolicy, wiec asercja przechodzi takze bez `refresh_start_anchor`; test nie dowodzi odswiezenia kotwicy. Oczekiwana poprawka: asercja, ze kotwica po zalozeniu miasta odpowiada stanowi po mutacji (np. porownanie z `start_anchor_of(state)` lub przypadek bez stolicy, gdy kotwica pochodzi z planu startu), albo jawna nota, ze ta asercja jest tylko regresja eksploracji.
3. [nit, niezweryfikowane] rust-port/engine/src/domain/playable/found_city.rs:160-161. Komentarz twierdzi, ze kolejki rywali (`spawnPendingSameTypeRivals`/`spawnPendingForeignClusters`, web main.ts:16501-16502) sa wyczerpane przez found_first_city. Ta teza nie zostala zmierzona w tej rundzie. Oczekiwana poprawka: test albo pomiar potwierdzajacy pusta kolejke po found_first_city, albo wpis w tabeli K1 jako luka.

Uwaga dla orkiestratora: finding 2 i 3 nie blokuja przejscia, finding 1 wymaga obrony przed Final Control.
