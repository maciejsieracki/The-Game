STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72).
ZMIANY/COMMIT: stan oceniany c940a328efa93918a7e2d3f7dc93034b35dcaf7f (gałąź claude-wip/d2-kursor). Baza: e714cfb8359f224474cedc007059c09ccfcc094f (merge-base = baza). Zakres = allowlista: 13 plików (src-tauri/src/gpu3d/{map_click.rs,mod.rs,runtime.rs}, src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs, runs/…/tabela.md i dokumenty rundy). Poza allowlistą: brak. Brak zmian w gra/, rust-port/, .github/, src-tauri/src/lib.rs. Brak usuniętych testów (0 usuniętych linii `#[test]`; liczba testów gpu3d/runtime.rs 27 → 32). Usunięte linie (4) to: przypisanie `var api` (zastąpione przez rozszerzony blok), jeden literał w teście mod.rs (rozszerzony o cursor_to_window), import map_click, i `if let Err(e) = badge` (zastąpione blokiem z obsługą błędu kursora).
TESTY:
- cargo test --features gpu3d --lib (RUSTUP_TOOLCHAIN=1.100.1, flock): 450 passed, 0 failed, 14 ignored.
- Mutacja M1 (usunięcie runtime.rs:969 `world.cursor_at = None;` w kopii): a_press_drops_the_cursor_kept_for_a_hex → FAILED (panic "a press drops the kept cursor", runtime.rs:2810). Log: log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231-fc/mut1-969.log.
- Mutacja M2 (wyłączenie gałęzi build w hover_at, runtime.rs:736: `if false && …places()`): a_placing_build_mode_gives_the_default_cursor → FAILED (panic "a city is placed under the pointer", left: []). Log: mut2-build.log.
- Po mutacjach plik przywrócony z kopii, cmp zgodny (restore.txt: RESTORED-OK).
- cargo clippy --lib --features gpu3d -- -D warnings: EXIT 0. cargo clippy --lib -- -D warnings: EXIT 0.
- cargo fmt --check (src-tauri): EXIT 0.
- git diff --check e714cfb8..HEAD: EXIT 0.
- node --test src/map3d/{map3dCursor,map3dInput,lang}.test.mjs: 21 pass, 0 fail.
- node --test wszystkich 103 plików *.test.mjs (lista: log-…-fc/tests-list.txt): 997 testów, 989 pass, 1 fail, 7 skipped. Jedyny FAIL: „PL: header, pl-PL date and build stamp” (src/i18n/perf-report-pl-en.test.mjs:68). Przyczyna: regex /Data: \d{2}\.\d{2}\.\d{4}/ przy dniu 1 (UTC 2027-01-01 → „1.01.2027”, bez zera wiodącego). Plik i jego producent NIE są w diffie: błąd zależny od daty, istniał przed tą rundą.
- tsc --noEmit (frontend-v2): EXIT 0. npm run check: EXIT 0 (verify-port-completeness: bez_wpisu=0).
- npm run harness:i18n: WYNIK PASS. npm run harness:i18n:mutate: EXIT 0. npx tsc -p tools/dom-harness/tsconfig.json: EXIT 0.
- node tools/bramki-przed-push.mjs: EXIT 0, 7 kroków ZIELONE (git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy).
- node tools/i18n/check-new-code-en.mjs --base e714cfb8 --head HEAD: EXIT 0 (0 trafień; 620 dodanych linii w zakresie).
- Polskie znaki w dodanych liniach kodu (grep diff): 0 trafień.
- Nie uruchamiano: bridge_contract (lib.rs nie zmieniony, warunek nie zachodzi); natywna aplikacja Tauri (zakaz z dispatchu).

ZARZUTY (rozstrzygnięcie):
1. NAPRAW (naprawione w rundzie 3). Test a_press_drops_the_cursor_kept_for_a_hex istnieje i czerwieni się po usunięciu runtime.rs:969 (M1, zmierzone). Odpowiedź obrony potwierdzona.
2. NAPRAW (słowo „budowa” usunięte z wiersza „Domyślny”; wiersze budowy oznaczone ZROBIONE; test a_placing_build_mode_gives_the_default_cursor czerwieni się po wyłączeniu gałęzi, M2, zmierzone). Zastrzeżenie: kolumna „Port przed” w wierszu „Budowa, tryb stawiający” jest błędna, patrz ustalenie 1 poniżej.
3. ODDAL w tej rundzie (informacja, bez poprawki kodu). Potwierdzone: reload (runtime.rs:488) i każde wejście mapy inne niż ruch (runtime.rs:969) czyszczą cursor_at; Escape przechodzi przez map_input. Nie potwierdzone w całości: część engine.handle w produkcji poza reloadem. Sprawdzone przy tej ocenie: siege_lead.rs:444 (AbortSiegeBattle/FinishSiegeBattle przy zamykaniu bitwy oblężniczej) i siege_lead.rs:463-475 (close(): SessionChanged tylko gdy self.led jest Some i nie replaced). Gałąź led None oraz gałąź replaced nie wysyłają SessionChanged; tam zmiana stanu silnika bez reloadu nie jest wykluczona. Skutek ograniczony: cursor_at jest czytany tylko przy ruchu myszy nad heksem poza bitwą, a zamknięcie bitwy zwykle przechodzi przez reload. Ryzyko zostaje zapisane jako otwarte (patrz ustalenie 2), nie blokuje integracji tej rundy.

USTALENIA DLA OBRONY (PASS-WITH-NOTES, defenseNeeded=true):
1. tabela.md, wiersz „Budowa, tryb stawiający”, kolumna „Port przed”: tekst „ZROBIONE w rundzie 2 (gałąź build w hover_at…)” jest fałszywą tezą o stanie przed zmianą. Gałąź build w hover_at istnieje już w e714cfb8359f224474cedc007059c09ccfcc094f:src-tauri/src/gpu3d/runtime.rs:727 (sprawdzone git show). Poprawka: w kolumnie „Port przed” opisać stan przed rundą 2 (kursor okna nie był wysyłany, domyślny kursor z body; gałąź build już istniała w e714cfb8:runtime.rs:727), a słowo „ZROBIONE” i opis rundy 2 zostawić w kolumnie „Port po”.
2. tabela.md, sekcja „Runda 3 (obrona)”, zarzut 3: dopisać wprost, które ścieżki engine.handle w kodzie produkcyjnym nie zostały prześledzone (co najmniej siege_lead.rs:444 i gałąź led None / replaced w siege_lead.rs close()), i że dla nich nie ma dowodu „zmiana przez reload”. Bez zmiany kodu.

NIE SĄ USTALENIAMI TEJ RUNDY (odnotowane w BLOKADACH):
- Test PL perf-report (powyżej) — błąd zależny od daty, poza diffem, pre-existing. Nie naprawiać w tym temacie; przy integracji bramkę „node --test wszystkich” trzeba powtórzyć w innym dniu albo zgłosić osobno.

TABELA KRYTERIÓW KOŃCOWYCH (K1; kryteria z dispatchu i dopisków rund 2-3, pomiar na c940a328ef):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| D1. tabela.md: stan → web plik:linia → port przed i po → ZROBIONE/RÓŻNICA/BRAK W PORCIE | Odczyt tabela.md: 8 wierszy; kolumny obecne; etykiety ZROBIONE (7) i POZA ZAKRESEM (bitwa polowa, zgodnie z dispatchem). Brak etykiet RÓŻNICA/BRAK W PORCIE w wynikach. | spełnione (struktura) |
| D1a. Poprawność kolumny „Port przed” | Sprawdzenie e714cfb8:runtime.rs:727 — gałąź build istnieje przed rundą; wiersz build ma w „Port przed” tekst o rundzie 2 | NIESPEŁNIONE (1 komórka, ustalenie 1) |
| D2. Test przez prawdziwą pętlę okna / input.js, czerwieniejący po cofnięciu | M1 (runtime.rs:969 usunięte) → a_press_drops… FAILED; M2 (gałąź build wyłączona) → a_placing… FAILED; node map3dCursor/map3dInput/lang: 21 pass | spełnione |
| D3a. Istniejące testy nie usunięte ani nie osłabione | git diff e714cfb8..HEAD: 0 usuniętych `#[test]`; jedyna zmiana asercji w istniejącym teście (mod.rs) to rozszerzenie listy | spełnione |
| D3b. Bramki cargo: cargo test --features gpu3d --lib | 450 passed, 0 failed | spełnione |
| D3c. Bramki: clippy z cechą i bez, cargo fmt --check, git diff --check | clippy ok (exit 0, obie wersje); fmt exit 0; diff --check exit 0 | spełnione |
| D3d. node --test na wszystkich *.test.mjs | 997 testów: 989 pass, 1 fail (PL date, pre-existing, dzień 1), 7 skipped | NIESPEŁNIONE (1 błąd poza zakresem, zależny od daty) |
| D3e. tsc, npm run check, harness:i18n(+mutate), typecheck:harness, bramki-przed-push | wszystkie EXIT 0; bramki-przed-push: 7 ZIELONE | spełnione |
| D3f. node tools/i18n/check-new-code-en.mjs (kod EN) | exit 0, 0 trafień | spełnione |
| D3g. bridge_contract (po zmianie lib.rs) | lib.rs nie zmieniony — warunek nie zachodzi | nie dotyczy |
| D4. Wynikiem rundy jest wdrożenie (push/PR) | Poza zakresem FC (push/deploy zakazane); nie zmierzone | NIE ZMIERZONO (nie do zmierzenia w FC) |
| D5. Kursory miecz / domek / spinacz / ruch wpięte z web | Testy istnieją i przechodzą: map_cursor_is_a_sword…, map_cursor_enters_an_own_city…, map_cursor_joins_an_own_army…, map_cursor_is_a_move…; zgodność stałych z web mapUnitCursor.ts (CURSOR_MAP_DEFAULT = 'default', mapUnitCursor.ts:52) przez map3dCursor.test.mjs | spełnione |
| D6. Akcja pod kursorem liczona w src-tauri z danych sesji | map_click.rs (MapCursor, map_cursor_at) + testy powyżej | spełnione |
| D7. Reguła przeciw samooszukiwaniu: funkcja kursora wywoływana dla okna | send_cursor wywoływana z map_input (runtime.rs:1021, 1046, 1049) i z pętli okna; test window_cursor_is_sent_once_per_change | spełnione |
| D8. Kursory bitwy polowej poza zakresem | zgodnie z dispatchem, wiersz oznaczony POZA ZAKRESEM | spełnione (poza zakresem) |
| D9. Natywne okno i Windows | Zakaz natywnego uruchamiania (dispatch) | NIE ZMIERZONO |
| D10. Próbne scalenia z D2-81 i D2-17 (wypisać) | Brak gałęzi D2-81 i D2-17 w repozytorium lokalnym (git branch: tylko claude-wip/d2-kursor z rodziny d2); próbnego scalenia nie da się wykonać | NIE ZMIERZONO (brak gałęzi) |

BLOKADY:
- Otwarte dla Obrony: ustalenia 1 i 2 (poprawki dokumentu, bez zmiany kodu).
- Pre-existing, poza diffem: test „PL: header, pl-PL date and build stamp” (frontend-v2/src/i18n/perf-report-pl-en.test.mjs:68) nie przechodzi 1 dnia miesiąca; do zgłoszenia przy integracji.
- Nie zmierzone: natywne okno/Windows (D9), wdrożenie (D4), próbne scalenia (D10).
- Ścieżki engine.handle bez dowodu „zmiana przez reload” (zarzut 3), patrz wyżej.
- Kursor bitwy polowej: poza zakresem D2-11.

RUNDY: 3/10 (ta ocena to runda 3 tematu; brak zmian kodu przez FC).
NASTĘPNY KROK: Obrona wprowadza ustalenia 1 i 2 (tabela.md) na c940a328ef lub kolejnym commicie tego samego tematu; potem ponowna ocena FC (ta sama gałąź, ten sam ID). Zarzuty 1 i 2 zamknięte.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree /tmp/claude-0/s/463370339795/scratchpad/fc-D2-KURSOR-TRYBY-20261231-r3 usunięty; symlink node_modules usunięty przed usunięciem worktree (node_modules w scratchpad/fe nienaruszony); katalog CARGO_TARGET_DIR /tmp/claude-0/s/463370339795/scratchpad/d2-11/.target usunięty po bramkach. Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231-fc/.
