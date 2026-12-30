STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN-20261230 (dział D2, pozycja D2-33)
GOAL: Po „Utwórz” gracz od razu widzi ekran generowania świata taki jak w web i bez dodatkowego kliknięcia przechodzi do gry, z postępem podawanym przez silnik.

ZMIANY/COMMIT:
- Oceniany commit 935f59d5a57da7cb9a08bd4f65535a948cbd7dcc (gałąź claude-wip/d2-gen-ekran), baza 819244c75f98cf21f465d7bdd2132f236f5cfbec. Zakres: 15 plików, 399+ / 787-.
- Zakres zgodny z allowlistą: src-tauri/src/lib.rs, src-tauri/src/map_gen_progress.rs (nowy, jeden plik), src-tauri/frontend-v2/src/ui/newGameFlow.ts, src/main.ts, src/controller/commands.ts, src/main.newgame-error.test.mjs, tools/dom-harness/run-newgame-rust-path.mjs, tools/dom-harness/expected-newgame-diffs.json, locales/{pl,en}/newgame.ftl i ui-panels.ftl, runs/.../tabela-generowanie.md, runs/.../00-dispatch.md i 10-operator-r1.md. Brak zmian w gra/, rust-port/, capabilities, .github/, gpu3d/.
- Uwaga do zakresu: locales/*/ui-panels.ftl (klucze mg-phase-*) to plik poza nazwą „newgame”; mieści się w „tylko teksty tego ekranu” tylko, jeśli te etykiety są używane wyłącznie tu (zweryfikować przy rundzie 2).
- Sprawdzenie diffu: git diff --check 819244c..935f59d: OK.

TESTY (wykonane przeze mnie w świeżym worktree na 935f59d5a5, worktree usunięty po badaniu):
- tsc --noEmit: rc 0.
- npm run harness:newgame: rc 0; oczekiwane 78, known_bug 6, nieoczekiwane 0, nieaktualne 0 (zgodne z raportem operatora).
- npm run harness:newgame-rust-path z pinem edb8fb56 (git archive gra/src gra/data, jak w CI): rc 0; 25 przypadków, niespełnionych 0.
- node tools/i18n/check-new-code-en.mjs --base 819244c --head HEAD: rc 0; 0 trafień, 186 dodanych linii w zakresie.
- node --test src/main.newgame-error.test.mjs: CZERWONE. Testy 14, 16, 21 nie przechodzą (wcześniej wszystkie zielone na bazie: pre-run operatora 795/0). Dodatkowo plik NIE KOŃCZY SIĘ: po teście 21 proces wisi, limit 600 s, rc 124.
  - not ok 14 „the first try is still running …” (log: linia 333): druga próba daje błąd ogólny zamiast komunikatu zajętości (operator: CREATE_SESSION_BUSY, sessionEvents.ts:118).
  - not ok 16 „a changed setting goes into the second try …” (linia 399): timeout „step 4 start button”.
  - not ok 21 „the wizard resumes with every field of NewGameParams” (linia 458): timeout „step 4 start button”; helper untilWithin w linii 28 nie obsługuje kroku pośredniego (seat 2 → Dalej).
- cargo test --lib create_session_progress_reaches_the_sink_and_ends_with_done: NIE ZWERYFIKOWANO. Mój flock czekał na blokadę cargo.lock, trzymaną przez inny temat (pid 28811, KAMERA-NASTEPNA-ARMIA, gpu3d). Przerwałem własne oczekiwanie (pid 2939), żeby nie zostawić osieroconego procesu. Log operatora cargo-lib-r1.log (86 passed, w tym nowy test) pochodzi z 10:10, a formatowanie lib.rs jest w fmt-r1.log z 10:27, więc log nie dowodzi stanu tego commita.
- git merge-tree --write-tree 935f59d5a5 claude-wip/d2-nastepna-armia: rc 0, bez konfliktów.
- Gałąź rust-port-wip/claude-d3-odswiezanie-super-huge-fc (D3-34) NIE istnieje lokalnie: próbnego scalenia z D3-34 nie da się wykonać.
- Nie wykonano (przez operatora lub mnie): npm run check, npm run harness:i18n (operator: PASS), harness:newgame:mutate, cargo clippy (obie cechy), cargo test --lib --features gpu3d, cargo fmt --check (pełny), node tools/bramki-przed-push.mjs, zrzut Chromium ekranu generowania (dwa rozmiary okna, PL/EN). Natywnej aplikacji nie uruchamiano (zgodnie z zakazem).

BLOKADY:
- Czerwone testy 14, 16, 21 w main.newgame-error.test.mjs (patrz TESTY). Kryterium 7 („istniejące testy zielone”) niespełnione.
- Plik testowy nie kończy się (wiszący proces). Nakładka ładowania ma setInterval (src/ui/mapLoadingOverlay.ts:227), czyszczony dopiero w hide() (:254). Test 14 zostawia oczekujące create_session bez zwolnienia, więc nakładka nigdy się nie zamyka i interwał trzyma proces. Pełny node --test nie może się zakończyć (ta sama przyczyna, zgłoszona przez operatora).
- Kryterium 4 (postęp) po stronie frontu nie ma testu: brak fixture zdarzenia engine_map_gen_progress i brak testu „Done 100 zamyka nakładkę”. Odbiór w main.ts (listenMapGenProgress, ok. linii 722–731) i mapowanie faz (mapGenPhaseText, ok. linii 88–104) są bez testu.
- Kryterium 1: tabela-generowanie.md niepełna (wiersz 18 NIE_ZMIERZONO; wiersze 9, 12, 14 PART; kroki 1–4 ustawień nie objęte, wg raportu operatora).
- Kryterium 3: brak porównania z webem w Chromium (zrzut-chromium.mjs, dwa rozmiary okna, teksty PL/EN, GEN_STATUS). NIE_ZMIERZONO.
- Zależność od D3-34: nie da się wykonać próbnego scalenia (gałąź nie istnieje lokalnie); dispatch wymaga merge --no-ff z D3-34 przed zgłoszeniem -fc.

RÓŻNICE I DECYZJE (ocena):
- Postęp na żywo: engine_command jest synchroniczną komendą Tauri (src-tauri/src/lib.rs, engine_command), więc generacja blokuje wątek główny i zdarzenia engine_map_gen_progress mogą dotrzeć dopiero po odpowiedzi. Operator oznaczył to jako RÓŻNICA z pomiarem kodowym (NIE_ZMIERZONO). To jest uczciwe opisanie, ale kryterium 4 wymaga testu drogi zdarzeń po stronie frontu, którego brak.
- Notatki portu (startNotice, „Podgląd niedostępny”) zostają na ekranie generowania i są oznaczone jako DO DECYZJI WŁAŚCICIELA. Stała dyspozycja (2026-12-24) mówi, że gdy web rozstrzyga sprawę, robimy jak web, a świadomych różnic „bo lepiej” nie wprowadzamy. Web nie ma tych notatek, bo nie ma niedziałających ustawień. Trzeba jednoznacznie rozstrzygnąć, czy to różnica konieczna (wtedy opisać jako wyjątek z powodem), czy usunąć zgodnie z web.
- Wznowienie po błędzie ląduje na kroku ustawień (newGameFlow.ts:2760, curStep = STEP_LABELS.length - 1 = 4). Sprawdzone: STEP_LABELS ma 5 pozycji, curStep 4 to ustawienia (linie 2661–2669), 5 to generowanie. Zmiana jest spójna i opisana w komentarzu. Web nie ma tego kroku, więc to świadoma różnica poza webem; wymaga wpisu w tabeli (wiersz 16 ma go).
- expected-newgame-diffs.json: semantycznie porównałem bazę i commit. Usunięto 61 wpisów (48 RUST_START_STEP, 12 NAZWY_Z_KODU_WARIANT_B, 1 PIX_DERIVED), dodano 0. Pozostało 84. Harness przechodzi z 0 nieoczekiwanych i 0 nieaktualnych, więc usunięcia są zgodne z zachowaniem kodu. Raport operatora pisze „przeniesionych” dla 12 NAZWY_Z_KODU; w danych są usunięte, nie przeniesione. To nieścisłość raportu.
- Test 21 i helper untilWithin: czy błąd leży w helperze testu, czy w przepływie produktu (wznowienie z drugim graczem: seat 2 → ustawienia → Rozpocznij), nie jest rozstrzygnięte. Nie wolno naprawiać przez osłabienie asercji.

FINDINGS (do naprawy w rundzie 2, plik:linia, poprawka):
1. src-tauri/frontend-v2/src/main.newgame-error.test.mjs:333, :399, :458: testy 14, 16, 21 czerwone. Naprawić przyczynę (test 14: oczekiwać komunikatu zgodnego z zachowaniem kolejki transportu, nie dopasowywać go do błędu; testy 16 i 21: helper musi czekać na krok ustawień z przyciskiem ng-start-game i obsłużyć seat 2), bez osłabiania asercji. Pełny przebieg pliku musi się zakończyć rc 0.
2. src-tauri/frontend-v2/src/main.newgame-error.test.mjs (test 14, zwolnienie oczekującego create_session) i src/ui/mapLoadingOverlay.ts:227/:254: plik testowy wisi po teście 21. Zwolnić oczekującą obietnicę w teście albo zamknąć nakładkę w teardown; sprawdzić, że `node --test <plik>` kończy się przed limitem.
3. src-tauri/frontend-v2/src/main.ts (listenMapGenProgress, ok. :722–731; mapGenPhaseText, ok. :88–104): brak testu frontu z zapisem zdarzeń engine_map_gen_progress (fixture) i testu „Done 100 zamyka nakładkę” oraz mapowania faz. Dodać test przez prawdziwy main.ts, który czerwieni po cofnięciu.
4. src-tauri/src/lib.rs (test create_session_progress_reaches_the_sink_and_ends_with_done, ok. :547): nie zweryfikowano na tym commicie. Uruchomić `cargo test --lib` (z RUSTUP_TOOLCHAIN=1.100.1, pod flock, z limitem czasu) i zapisać wynik z numerem commita.
5. src-tauri/frontend-v2/README.md:118: nadal opisuje RUST_START_STEP („step 'Utwórz sesję w Rust' … harness klika”) jako aktualną kategorię. Zaktualizować do nowego przepływu (kreator startuje gre z kroku generowania; kategorii RUST_START_STEP już nie ma).
6. src-tauri/frontend-v2/tools/dom-harness/expected-repin-ui3b-diffs.json: 22 wpisy RUST_START_STEP nadal odnoszą się do przycisku „Utwórz grę”, którego już nie ma. Nie ma go w .github/workflows (sprawdzone grep), ale dispatch wymaga spójności harness/manifest/README. Zaktualizować albo jawnie uzasadnić. Commit nie zmienia żadnego manifestu z dispatchu (repin-ui3-manifest.json); wyjaśnić.
7. dyspozycje/autobot/runs/.../tabela-generowanie.md: uzupełnić kryterium 1 (kroki 1–4 ustawień, wiersze 9, 12, 14, 18 z dowodem albo NIE_ZMIERZONO z powodem).
8. Kryterium 3: wykonać zrzut Chromium ekranu generowania według wzoru runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/zrzut-chromium.mjs, dla dwóch rozmiarów okna, PL i EN; porównać z webem pin 07d2fbd72 (gra/src/ui/newGameFlow.ts:2198–2318).
9. Kryterium 8 (bramki): wykonać i zapisać wyniki: npm run check, cargo clippy (obie cechy), cargo test --lib --features gpu3d, cargo fmt --check, node tools/bramki-przed-push.mjs, npm run harness:newgame:mutate, check-new-code-en na commicie (ok.). Przed zgłoszeniem -fc: merge --no-ff z D3-34 (gdy gałąź się pojawi) i powtórzenie bramek.
10. Stała dyspozycja: rozstrzygnąć notatki portu na ekranie generowania (patrz RÓŻNICE). Jeśli zostają jako wyjątek, wpisać go do tabeli z powodem i opisem, że web tego nie ma.
11. Nit: src/main.ts komentarz przy mapGenPhaseText (web label 'Gotowe') i src-tauri/frontend-v2/src/ui/newGameFlow.ts komentarz „(web „Start gry”)” zawierają polskie słowa w nowych komentarzach. Checker kod-EN przeszedł (0 trafień), ale reguła mówi o komentarzach wyłącznie po angielsku; oznaczyć jako dane (i18n-allow) albo przepisać.
12. Nit: raport operatora pisze „12 NAZWY_Z_KODU przeniesionych z RUST_START_STEP”; w danych są to usunięcia (0 dodanych). Poprawić opis.
13. Nit: brak testu, że ponowny render ekranu generowania nie startuje drugi raz (startSubmitted w newGameFlow.ts, ok. :2490–2494). Harness sprawdza tylko jedno wejście do renderu (evilStarts === 1).

RUNDY: 1/5 (ten przebieg). Po FAIL wraca do Operatora z tym samym ID i gałęzią; po 5 rundach LIMIT-5-EXCEEDED.
NASTĘPNY KROK: runda 2 Operatora na tym samym ID i gałęzi (findings 1–13), potem Evaluator i Final Control. Bez merge do main, bez push.
DEPLOY/PUSH: NIE WYKONANO
