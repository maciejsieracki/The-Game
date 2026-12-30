STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN-20261230 (dział D2, pozycja D2-33)
GOAL: Po „Utwórz” gracz od razu widzi ekran generowania świata taki jak w web i bez dodatkowego kliknięcia przechodzi do gry, z postępem podawanym przez silnik.

ZMIANY/COMMIT:
- Gałąź claude-wip/d2-gen-ekran, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-33, baza 819244c75f. Commit: HEAD tej gałęzi po tej rundzie (pełny SHA w polu commit wyniku).
- Allowlista: src-tauri/src/lib.rs (handle_request przekazuje postęp dla CreateSession, test create_session_progress_reaches_the_sink_and_ends_with_done); src-tauri/src/map_gen_progress.rs (NOWY, jedyny nowy plik: emituje zdarzenie engine_map_gen_progress); src-tauri/frontend-v2/src/ui/newGameFlow.ts (ekran generowania jak web, bez kroku z przyciskiem, start od razu, przy zablokowanym starcie stary alert + wyłączony przycisk, wznowienie po błędzie na kroku ustawień); src-tauri/frontend-v2/src/main.ts (nakładka showMapLoadingOverlay w onStart, odbiór zdarzeń tylko dla bieżącej próby, finally zamyka nakładkę i odłącza nasłuch, etykiety faz); src-tauri/frontend-v2/src/controller/commands.ts (nazwa zdarzenia i typ ładunku); src-tauri/frontend-v2/src/main.newgame-error.test.mjs (zmiany kroków: createButton = przycisk „Rozpocznij grę” kroku 4, walk kończy się na kroku 4, helpery untilWithin i oczekiwanie na start w run); src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs (asercja „przycisk Utwórz włączony” zastąpiona asercją: brak przycisku, tytuł ng-gen-title, start dokładnie raz); src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json (usunięta kategoria RUST_START_STEP i 61 nieaktualnych wpisów: 48 RUST_START_STEP, 12 NAZWY_Z_KODU przeniesionych z RUST_START_STEP, 1 PIX_DERIVED k4-start-domyslne; pozostałe 84 wpisy bez zmian); locales/pl|en/newgame.ftl (ng-gen-title, ng-gen-status); locales/pl|en/ui-panels.ftl (mg-phase-* x11); dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN-20261230/tabela-generowanie.md (tabela, niepełna: patrz TESTY/BLOKADY).
- Nie zmieniano: gra/, rust-port/, capabilities, .github/, gpu3d/. Brak wpisów do tools/i18n/kod-en-dopuszczenia.tsv.

TESTY:
PRZED (cd51f70):
- npm run typecheck (tsc --noEmit): rc 0.
- node --test (wszystkie *.test.mjs, 796): pass 795, fail 0.
- npm run harness:newgame: rc 0; oczekiwane 139, known_bug 6, nieoczekiwane 0, nieaktualne 0.
- npm run harness:newgame-rust-path --pin-dir (pin edb8fb56 wyeksportowany przez git archive do katalogu w scratchpad): exit 0, 24 przypadki.
- Rust: nie mierzono przed zmianą.

PO (ta runda):
- tsc --noEmit: rc 0.
- npm run harness:newgame: rc 0; oczekiwane 78, known_bug 6, nieoczekiwane 0, nieaktualne 0 (po usunięciu wpisów RUST_START_STEP i po przywróceniu przycisku w stanie zablokowanym).
- npm run harness:newgame-rust-path: exit 0, 25 przypadków, niespełnionych 0.
- npm run harness:i18n: WYNIK PASS. npm run typecheck:harness: rc 0.
- cargo test --lib (src-tauri, domyślne cechy, toolchain 1.100.1): 86 passed, 0 failed (w tym nowy test progresu).
- cargo test --test bridge_contract (rust-port/engine): 66 passed, 0 failed.
- rustfmt --check na lib.rs i map_gen_progress.rs: OK po formatowaniu (pierwszy cargo fmt --check zgłosił 3 różnice w lib.rs, poprawione). Pełnego cargo fmt --check nie powtórzono po formatowaniu.
- node --test pełnego zestawu (przed zawieszeniem): 407 wyników, 0 oznaczonych „not ok”; wyniki pliku main.newgame-error.test.mjs nie trafiły do tego przebiegu (zawieszenie).
- node --test pełnego zestawu: NIE ZAKOŃCZONO. Trzy czerwone testy w src/main.newgame-error.test.mjs: ID 14 „the first try is still running …”, ID 16 „a changed setting goes into the second try, with a new seed”, ID 21 „the wizard resumes with every field of NewGameParams”. Pozostałe testy tego pliku (ID 1–13, 15, 17–20) zielone. Pełny przebieg zawiesił się po teście 14 (oczekujące create_session bez release, nakładka z interwałem trzyma proces); przebieg zatrzymany limitem czasu na ok. 407 wynikach.
- cityAttack.test.mjs: 20 passed, 0 failed po naprawie (pierwszy przebieg padał, bo fixtura nie ma mapSize; overlay dostaje ?? '').
- i18n kod-EN: tools/i18n/check-new-code-en.mjs --base 819244c75f --head HEAD (przed tym commitem): 0 trafień; po commicie do powtórzenia.
- Nie wykonano: cargo clippy (obie konfiguracje cech), cargo test --lib --features gpu3d, cargo test z cechą gpu3d, node tools/bramki-przed-push.mjs, npm run check, harness:newgame:mutate i testy mutacji, zrzuty Chromium (zrzut-chromium.mjs), natywne uruchomienie (NIE_ZMIERZONO, zgodnie z zakazem).

BLOKADY:
1. Trzy czerwone testy main.newgame-error.test.mjs (ID 14, 16, 21). Przyczyny jeszcze nie zamknięte:
   - ID 14: druga próba w trakcie pierwszej daje błąd ogólny („Nowa gra nie została uruchomiona…”), a test oczekuje komunikatu zajętości (CREATE_SESSION_BUSY, sessionEvents.ts:118). Nie ustalono, czy druga próba w ogóle trafia do kolejki transportu, czy pierwsza jest już zwolniona przez zamknięcie kreatora.
   - ID 16: po błędzie i powrocie do kreatora (krok ustawień) test oczekuje startu z kroku, który już nie istnieje (przycisk „Rozpocznij grę” kroku 4 wymaga zmiany helpera).
   - ID 21: przy wznowieniu z drugim graczem (civId2) krok ustawień prowadzi najpierw do ekranu fotela 2 („Dalej”), a helper czeka tylko na istnienie przycisku „Rozpocznij grę”, nie sprawdza disabled.
2. Zawieszenie pełnego zestawu node --test: po naprawie ID 14 do sprawdzenia ponownie.
3. Kryterium 3 (porównanie z webem w Chromium, dwa rozmiary okna, teksty PL/EN, GEN_STATUS): nie wykonano. Harness DOM daje 0 nieoczekiwanych różnic, ale nie jest to zrzut porównawczy.
4. Kryterium 4 (postęp): test drogi zdarzeń z prawdziwym CreateSession istnieje po stronie Rust (lib.rs). Brak testu frontu z zapisem zdarzeń (fixture) i brak testu „po Done 100 nakładka znika”.
5. Zależność od D3-34: gałąź rust-port-wip/claude-d3-odswiezanie-super-huge-fc NIE istnieje w tym repozytorium lokalnie (git rev-parse nie znajduje). Próbne scalenie (git merge-tree) z D3-34 nie wykonano. Gałąź claude-wip/d2-nastepna-armia istnieje lokalnie; próbne scalenie z nią nie wykonano w tej rundzie.
6. Kryterium 1: tabela-generowanie.md jest niepełna (wiersze 9, 12, 14 wymagają dowodu w przeglądarce lub fixture; wiersz 18 NIE_ZMIERZONO). Nie objęto wszystkich elementów ekranów od „Utwórz” do mapy w pinie (np. kroki 1–4 poza przyciskiem startu).

RÓŻNICE I DECYZJE (do rozstrzygnięcia):
- ROZSTRZYGNIĘTE WEBEM: ekran generowania: visual, ring, tytuł, status, podsumowanie, start od razu — jak web (gra/src/ui/newGameFlow.ts:2198-2318, :2440/:2444 curStep=5).
- DO DECYZJI WŁAŚCICIELA (web tego nie pokazuje): notatki portu startNotice i „Podgląd niedostępny” pozostają widoczne na ekranie generowania, bo informują, że część ustawień (rywale, dealy, wojna epoki, automatyczna budowa) nie działa w tej wersji. Usunięcie byłoby ukryciem informacji.
- Wznowienie po błędzie ląduje na kroku ustawień (nie na kroku generowania), żeby nie startować gry samoczynnie po „Wróć do kreatora”. Web nie ma tego kroku; to świadoma różnica.
- POSTĘP NA ŻYWO (punkt z ustalenia orkiestratora): NIE_ZMIERZONO. Z kodu: engine_command jest zwykłą (synchroniczną) komendą Tauri, więc generacja blokuje wątek główny i zdarzenia engine_map_gen_progress mogą dotrzeć dopiero po zwrocie komendy. Strona nie przerysuje się w trakcie generowania, dopóki D3-34 nie przeniesie engine_command poza główny wątek. To jest RÓŻNICA z pomiarem kodowym; pomiar w przeglądarce/natywnie niemożliwy w tej rundzie.
- Test kontraktowy bridge_contract.rs (nie wolno go zmieniać, nie jest na allowliście) wymaga dokładnie jednego `.emit(` w lib.rs; dlatego emisja jest w nowym pliku src-tauri/src/map_gen_progress.rs.
- Stopka commita: wiadomość zgodna z instrukcją systemową (Co-Authored-By: Claude Haiku 5.5 + Claude-Session), a nie z treścią zadania (Co-Authored-By: Claude), bo instrukcja systemowa ma pierwszeństwo.

GRANICE: nie wykonano git push, merge, PR; nie uruchomiono natywnej aplikacji; gra/ nietknięte; git add tylko konkretnych plików; katalog .target usunięty po bramkach; node_modules to symlink do scratchpad/fe (poza commitem).

NASTĘPNY KROK: runda 2 na tym samym ID i gałęzi: (a) naprawić ID 14, 16, 21 w main.newgame-error.test.mjs (bez osłabiania asercji), potwierdzić zakończenie pełnego node --test; (b) dodać test frontu zdarzeń postępu (fixture) i test „Done 100 zamyka nakładkę”; (c) zrzuty Chromium ekranu generowania (wzór runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/zrzut-chromium.mjs) dla dwóch rozmiarów okna; (d) bramki: cargo clippy (obie cechy), cargo test --lib --features gpu3d, cargo fmt --check, node tools/bramki-przed-push.mjs, check-new-code-en na commicie; (e) próbne scalenia z D3-34 (po pojawieniu się gałęzi) i z claude-wip/d2-nastepna-armia; (f) decyzja właściciela o notatkach portu na ekranie generowania.

RUNDY: 1/5 (ten przebieg). Po FAIL wraca do Operatora z tym samym ID; po 5 rundach LIMIT-5-EXCEEDED.
DEPLOY/PUSH: NIE WYKONANO
