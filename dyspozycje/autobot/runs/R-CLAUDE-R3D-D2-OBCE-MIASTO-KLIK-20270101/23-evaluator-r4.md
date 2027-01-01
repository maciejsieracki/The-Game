STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (pozycja D2-72)
GOAL: Ocenić rundę 4 (Operator 22-operator-r4.md): naprawa ustaleń 1-3 Final Control rundy 3 bez zmiany kodu zachowania, oraz kryteria końca z dispatchu (tabela, test przez prawdziwą trasę, teksty PL/EN, brak osłabienia testów, bramki).

ZMIANY/COMMIT: Oceniany tip gałęzi claude-wip/d2-obce-miasto = 4c1eff851723f78c96d1f1085e423610ca2700cc (parent cccb9d81e3).
UWAGA IDENTYFIKATORA: dispatch i zlecenie podają SHA 4c1eff851700a0d2c0e0e58b1cc6a5d9b2b1fdc0. Taki obiekt nie istnieje w repo (git cat-file: bad object). Zgodny prefiks 4c1eff8517 wskazuje na tip 4c1eff851723f78c96d1f1085e423610ca2700cc, który oceniłem. Operator powinien podać pełny, istniejący SHA.
Delta rundy 4 względem cccb9d81e3 (4 pliki, 5 insertions, 5 deletions): tabela.md (wiersz 6 i akapit „Zgodne”), src-tauri/frontend-v2/src/controller/foreignCityPick.ts:3, src-tauri/frontend-v2/src/main.mapState.test.mjs:703, src-tauri/src/gpu3d/foreign_city_pick.rs:2. Zmiany wyłącznie w dokumentacji i komentarzach, bez zmian wykonawczych.
Zakres cumulative względem wip 9d26067210 (baza scalenia rundy 3, trzy kropki): 19 plików, wszystkie w allowliście (src-tauri/src/gpu3d/**, src-tauri/frontend-v2/src/**, dyspozycje/.../runs/R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/**). Brak zmian w lib.rs, siege_tests.rs, scene.rs, locales/**, rust-port/, .github/, gra/, package.json. Usunięte linie w plikach testowych: jedna zmieniona oczekiwana wartość w src-tauri/src/gpu3d/testdata/map-press.json:8 (`["press"]` -> `["press","openForeignCity"]`, wiersz „a foreign city”). To świadoma zmiana zachowania (klik w obce miasto bez jednostki ma teraz otwierać wybór), a nie osłabienie; pozostałe usunięte linie to przepisane instrukcje i zamienniki.
Zakres względem bazy z dispatchu 92c0d6b7c6 to 221 plików i 12156 insertions. Jest to skutek scalenia wip civ3 z rundy 3 (dispatch zlecał liczyć zakres względem wip, nie względem bazy), więc nie jest naruszeniem allowlisty tematu.

KRYTERIA KOŃCA (zmierzone samodzielnie w świeżym worktree na 4c1eff8517, worktree usunięty):
1. tabela.md: ZROBIONE (wiersz 6 i akapit „Zgodne” przepisane). Łańcuch sprawdzony w kodzie: main.ts:783 `showForeignCityHex = (hex) => hexSlot?.pick(hex)`, controller/hexInfoSlot.ts:78-81 (`pick`). Wpis tabeli o „onPicked niewywołanym” zgodny z kodem. Wada: patrz ustalenie 2.
2. Test przez prawdziwą trasę: test „information at a foreign city opens the hex panel of its hex and closes the choice” (main.mapState.test.mjs:705) klika przycisk [data-act="info"]. Mutacja (w kopii pliku, przywrócona przez cp): usunięcie wywołania deps.showHex w controller/foreignCityPick.ts:96 daje „not ok 22” i fail 1. Test jest czerwony po cofnięciu. Test miasta we mgle (map_click.rs, `city in the fog`) i zachowanie z zaznaczoną jednostką (`click_on_a_foreign_city_marches_next_to_it`) przechodzą.
3. Teksty PL i EN: klucze cfp-* (kicker, info, diplomacy, cancel, audience, no-diplomacy, unavailable, population, prompt, info-desc) istnieją w locales/pl/ui-notices.ftl i locales/en/ui-notices.ftl. Port ich używa (cityForeignPick.ts:182 `t('cfp-info')`). ZROBIONE.
4. Istniejące testy: brak usuniętych testów; nie osłabiono asercji (ustalenie 3 w pliku historycznym nie dotyczy). ZROBIONE.
Przycisk „Dyplomacja”: BRAK, numer D6-98 (zgodnie z dopiskiem rundy 2; zamyka okno, nie otwiera audiencji). Oznaczone w kodzie komentarzem MISSING (controller/foreignCityPick.ts:99).

TESTY (wynik własnego przebiegu):
- node --test src/main.mapState.test.mjs src/ui/hexInfoPanel.test.mjs (src-tauri/frontend-v2): tests 39, pass 38, fail 0, skipped 1 (skip nie dotyczy zmian tej rundy), rc=0.
- Mutacja showHex (opisana w kryterium 2): fail 1 na teście „information at a foreign city”; przywrócono, cmp identyczny.
- tsc --noEmit -p . (frontend-v2): rc=0.
- cargo fmt --check (src-tauri): rc=0.
- node tools/i18n/check-new-code-en.mjs --base 9d26067210 --head HEAD: 0 hit, 0 warning, rc=0 (419 dodanych linii, 10 plików).
- git diff --check 9d26067210 HEAD: rc=0.
- cargo test --features gpu3d --lib gpu3d (RUSTUP_TOOLCHAIN=1.100.1, flock + timeout 900): NIE ZAKOŃCZONO. Proces przerwany limitem czasu (EXIT=124) po 334 testach „ok”, bez żadnego „FAILED” w logu. Pełny wynik niedostępny. Rozróżnienie: test foreign_city_pick, map_click (w tym click_on_a_visible_foreign_city_without_selection_offers_the_choice) przeszły. Log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/cargo-test-r4.log
- NIE uruchomiono: clippy (z cechą i bez), pełnego cargo test --lib, bridge_contract (lib.rs nie zmieniono, więc nie jest wymagany), node --test pełnej listy frontu, npm run check, harness:i18n, harness:i18n:mutate, tools/bramki-przed-push.mjs. Zmiana w rounds 4 dotyczy tylko komentarza w Rust (`//!`), więc ryzyko kompilacji jest pomijalne, ale bramki z rundy 3 nie zostały ponownie potwierdzone przez żadną ze stron.
- Katalog .target tematu usunięty; worktree oceny usunięty (git worktree prune).

BLOKADY:
- Natywne okno Tauri i Windows: NIE_ZMIERZONO (bez zmian).
- Przycisk Dyplomacja: BRAK, D6-98.
- Pełne bramki Rust (clippy, pełny cargo test) nie zakończone w tej ocenie.
- Scalenie z bieżącym wip civ3: patrz ustalenie 1.

RUNDY: 4/10 (ID bez zmian, gałąź claude-wip/d2-obce-miasto). Ostatni werdykt: Final Control rundy 3 (21-final-control-r3.md). Decyzja właściciela nie jest wymagana.

NASTĘPNY KROK: Obrona rundy 4 i Final Control. Przed integracją: (a) scalenie z aktualnym wip civ3 (patrz ustalenie 1), (b) pełne bramki na scalonym drzewie, (c) poprawne SHA w raportach.

DEPLOY/PUSH: NIE WYKONANO

USTALENIA (plik:linia, oczekiwana poprawka):
1. [ważne] Scalenie wip civ3 z rundy 3 nie odpowiada dispatchowi. Dispatch (runda 3) zlecał scalenie origin/rust-port-wip/civ3-claude-20261220. Merge 22ff00ffbe ma drugiego rodzica 9d26067210 („ZADANIA-DZIALOW: poz. 224 rozszerzona”), a nie tip origin (bc6f26f0ee51) ani ee23989aed, który raport Operatora nazywa „wip civ3”. ee23989aed nie jest przodkiem HEAD, a od 9d26067210 do ee23989aed jest 91 commitów. Oczekiwana poprawka: scalić aktualny wip civ3 (origin/rust-port-wip/civ3-claude-20261220 albo wskazany przez właściciela tip) przez merge --no-ff, rozwiązać konflikty tak, by zachować obie strony, uruchomić pełne bramki na scalonym drzewie i poprawić wpisy SHA w raportach.
2. [nit] tabela.md:wiersz 10 (kolumna „Element web”) cytuje „klik `:32631`”. W gra/src/main.ts:32631 jest `onUnit: () => selectPlayerUnit(rep.id),` w showCityUnitPick, a nie klik we mgłę. Właściwe odniesienie to `main.ts:32542-32543` (hint_city_not_visible). Oczekiwana poprawka: zamienić odniesienie na właściwe, albo podać obie pozycje z opisem.
3. [nit] Raport Operatora 22-operator-r4.md podaje „SHA 4c1eff8517…” poprawnie jako prefiks, ale dispatch i zlecenie oceny podają nieistniejący pełny SHA 4c1eff851700a0d2c0e0e58b1cc6a5d9b2b1fdc0. Oczekiwana poprawka: w kolejnych raportach i dispatchu używać pełnego SHA 4c1eff851723f78c96d1f1085e423610ca2700cc.
4. [informacja] Pełne bramki Rust (clippy, cargo test --lib bez filtra, bridge_contract nieobowiązkowy) nie zostały zakończone w tej ocenie (limit czasu). Oczekiwana akcja: Final Control albo Operator podają wynik pełnego cargo test na tipie 4c1eff8517 lub na scalonym drzewie z ustaleniem 1.
