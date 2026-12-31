# FINAL CONTROL r4 · R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70)
GOAL: Po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## Stan oceniany

- Gałąź claude-wip/d2-podpowiedzi-r3, HEAD = f82f84776fd1cf4a702988e3f3c5c4156962844a (worktree świeży, detached, usunięty po ocenie).
- Uwaga do zlecenia: stan końcowy podany jako `f82f84776f0000000000000000000000000000000000` nie istnieje w repo (`git rev-parse` zwraca błąd). Prefiks `f82f84776f` zgadza się z pełnym SHA `f82f84776fd1cf4a702988e3f3c5c4156962844a`, który oceniono.
- Hash z zlecenia `79bd5f84185a3a92a37d1f8e0fe30a2a1b5e86cf` też nie istnieje; `79bd5f8418514f55e0beb6f2fbbb15e8f5dccd27` jest przodkiem HEAD (commit operatora r4).
- Baza izolacji 84bef02256986285d7963ea759a5a1bac8b1e146 jest przodkiem cff160a02de5ea6450b571f2832d9d75fceab182 (baza przeglądu). Zakres własny tematu liczony względem cff160a.

## ZMIANY/COMMIT

- Zakres własny (cff160a..HEAD): 34 pliki, +2688/-64. Wszystkie w allowlistcie: runs/<ID>/** (w tym zrzuty/), locales/{pl,en}/map-hint.ftl, src-tauri/src/gpu3d/{hint.rs (nowy), map_click.rs, mod.rs, runtime.rs, testdata/gen-map-hint.cjs, testdata/map-hint.json}, src-tauri/frontend-v2/** (battlePanels/{mapHint.ts (nowy), page.ts, battleLayer.ts, page.hint.test.mjs (nowy)}, tools/i18n-visible-text.allow.json, tools/testdata-gen.registry.json).
- Poza zakresem nie zmieniono: gra/, scene.rs, renderer, rust-port/engine, .github/, lib.rs, capabilities.
- Diff względem 84bef02 (695 plików) zawiera zmiany z zintegrowanego wip (merge 90485118ac r2, 0292cbe6b9 r3); nie są one zmianą tego tematu.
- `git diff --check cff160a..HEAD`: czysto.

## Zarzuty (numer = numer zarzutu)

1. ODDAL. Teza „brak wad w zakresie tematu” potwierdzona: zob. tabelę K1 i pomiary. Nie wymaga poprawki przed integracją.
2. ODDAL. Teza o hashu zgodna z faktami (79bd5f84185… nie istnieje; 79bd5f8418514f… jest przodkiem HEAD). Dodatkowo: stan końcowy z zlecenia też jest nieistniejącym SHA (zob. wyżej). Do korekty w zleceniu, nie w kodzie.
3. ODDAL. Zakres liczony względem cff160a jest poprawny: 84bef jest przodkiem cff160a, a wszystkie własne commity tematu w cff..HEAD mieszczą się w allowlistcie. Różnica do 84bef to scalenia wip, nie wada tematu.
4. ODDAL (nieblokujące). `check-new-code-en.mjs` daje exit 0 i 0 trafień przeciw cff160a oraz 84bef02 (mode=error). Ostrzeżenia (10) dotyczą identyfikatorów w kodzie, a nie komentarzy ani nazw testów: `texts.brak_trasy`, `texts.brak_ruchu`, `texts.obce_miasto`, `stopped(...)`, `RuchJednostka` (hint.rs:311-313, map_click.rs:695, 2853-2854). Brak polskich znaków diakrytycznych. Zmiana nazw to decyzja orkiestratora; nie blokuje integracji.
5. ODDAL dla wytworu; lista niezmierzonego ponizej. Zarzut wymienia rzeczy, których nie zmierzono; większość zmierzono w tej rundzie (npm run check, harness:i18n:mutate, bramki-przed-push szybkie). Pozostałe pozycje są opisane w sekcji „Niezmierzone”.

## Tabela K1 (kryteria końca dispatchu i dopisków rund, pomiar na f82f84776fd1cf4a702988e3f3c5c4156962844a)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 tabela-podpowiedzi.md: przypadek → web → port przed/po → ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA | Plik istnieje (7623 B, runs/.../tabela-podpowiedzi.md), 22 wiersze z etykietami ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA. Treści wierszy nie oceniałem co do zgodności (nie czytałem katalogu raportów). | spełnione (istnienie i format) |
| K1.2 Teksty PL identyczne z web; EN przez locales | `git grep -F` w 07d2fbd72 gra/src dla każdego tekstu z locales/pl/map-hint.ftl: „Kliknij w heks lądu (podświetlony obszar startu)” main.ts:32387; „Nie można założyć: ”+reason main.ts:32501; reasons „poza mapa”, „morze”, „gory”, „za blisko innego miasta” game/cities.ts:1283-1307; „poza oświetlonym obszarem startu” first-player-city.ts:7; „Armia nie może mieć więcej niż … (limit bitwy).” army-stack-limit.ts:222; „Marsz przerwany: brak trasy do celu” main.ts:31268; „Obce miasto — stój…” main.ts:31273; „Marsz przerwany: obce miasto na trasie” planned-march.ts:523; „własna jednostka … brak wolnego heksu w zasięgu” planned-march.ts:399; „Brak ruchu — zakończ turę…” main.ts:32691; „Cel niewidoczny (mgła).” main.ts:32693; „Brak trasy do wroga — cel zablokowany.” main.ts:32697; „brak trasy do miasta” main.ts:32575. Test `every key of the cases has a text in both languages` (page.hint.test.mjs:210) zielony. | spełnione |
| K1.3 Czas z weba: 2500 / 3500 ms | Port: hint.rs:54,68 = 2500; hint.rs:90,124,140-164 = 3500; web: main.ts:32387 2500, 31268/32575/32603/32691/32693/32697 3500. Jedyny rozjazd: main.ts:31491 („Marsz przerwany: brak punktów ruchu”) = 3000 ms, ale ta ścieżka (executeMarchSegmentForUnit przy stackRuch<=0) nie jest osiągalna z kliknięcia: planMarchTo (main.ts:31213-31295) wykonuje segment tylko przy planningStackRuchLeft(stack) > 0. Port używa 3500 dla kliknięcia, zgodnie z web. | spełnione |
| K1.4 Komunikat nad oknem 3D, bez przechwytywania kliku i klawiszy, bez fokusu; znika po czasie; nowy zastępuje stary | mapHint.ts:20-35: pointer-events:none, z-index:320, div (bez fokusu); page.ts:89 rect z input=false, `hint.shown()` w report(); update() chowa poprzedni i ustawia nowy, timer z hint.ms. Testy page.hint.test.mjs: 8/8 pass (w tym „takes no mouse”, „replaces … time of the first one”, „battle takes the message away”). | spełnione |
| K1.5 Zrzuty Chromium: port i web obok siebie w dwóch rozmiarach | zrzuty/: web-port-1280x800-{long,short}.png, web-port-640x480-{long,short}.png, pomiar.json (142 linie). Istnienie i rozmiary zmierzone; zawartość różnic w pomiar.json nie oceniana. Ponowne wygenerowanie: nie wykonane (zob. Niezmierzone). | spełnione (istnienie) |
| K1.6 Test przez prawdziwą pętlę okna i silnik (odrzucony klik → komunikat); czerwienieje po cofnięciu | Rust: nowe testy w map_click.rs (a_refused_click_reaches_the_window_over_the_map, a_refused_first_city_says_why, a_refused_march_says_why, a_refused_attack_says_why, a_march_that_cannot_move_says_why, the_last_message_wins_and_a_silent_click_keeps_it, a_message_and_the_panels_reach_the_window_over_the_map, the_render_thread_gets_the_ways_to_both_windows, every_message_of_the_engine_and_the_window_is_a_case_of_the_web). `cargo test --features gpu3d --lib`: 421 passed, 0 failed, 14 ignored. Czerwienienie po cofnięciu (JS, mutacje w kopii pliku, przywrócone cmp-em): (a) pointer-events:none → auto: 3 fail; (b) usunięcie `if (hint.id === current?.id) return` (ponowne wysłanie stanu): 1 fail. Mutacji po stronie Rust nie zmierzono osobno. | spełnione (JS: czerwone po cofnięciu; Rust: zielone, mutacja niezmierzona) |
| K1.7 Istniejące testy nie usunięte ani nie osłabione | Liczba #[test]: map_click.rs 34 → 41, mod.rs 17 → 19, runtime.rs 26 → 26. Nazwy funkcji z cff160a: żadna nie zniknęła (comm). Test JS: tylko dodany plik (page.hint.test.mjs, +222). Zmiany w map_click.rs usuwają treść funkcji (found_city, open_hex, march, foreign_unit) — refaktor sygnatur, testy zielone. | spełnione |
| K1.8 Dopisek r3: scalenie wip cff160a bez rebase (merge --no-ff), konflikt mod.rs zachowuje oba moduły | Merge 0292cbe6b9 (r3) ma przodka cff160a (`git merge-base --is-ancestor`). mod.rs: 19 testów (zachowane oba). Ponowna weryfikacja podpowiedzi przy otwartym oknie modalnym (poz. 78/69) — nie zmierzono w tej ocenie. | częściowo (scalenie spełnione; interakcja z oknami niezmierzona) |
| K1.9 Bramki: cargo test --lib, fmt --check, git diff --check, tsc, node --test, npm run check, harness:i18n, harness:i18n:mutate, check-new-code-en, bramki-przed-push | Zob. sekcję TESTY. | spełnione (poza pozycjami z „Niezmierzone”) |

## TESTY (wyniki dokładne)

- `node --test src/battlePanels/page.hint.test.mjs` (frontend-v2): 8 pass, 0 fail.
- `npm run typecheck` (tsc --noEmit): exit 0. `npm run typecheck:harness`: exit 0.
- `npm run harness:i18n`: WYNIK: PASS (exit 0).
- `npm run harness:i18n:mutate`: exit 0; wszystkie zarejestrowane mutanty CZERWONY (oczekiwane).
- `npm run check`: exit 0 (verify-port-completeness: src=302, bez_wpisu=0; verify-repin-r4-exclusions: niezgodnych=0).
- `cargo test --features gpu3d --lib gpu3d::hint` (RUSTUP_TOOLCHAIN=1.100.1, flock, timeout): 2 passed.
- `cargo test --features gpu3d --lib` (pełny): 421 passed, 0 failed, 14 ignored, exit 0.
- `cargo fmt --check`: exit 0.
- `git diff --check cff160a..HEAD`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base cff160a02de5ea6450b571f2832d9d75fceab182 --head HEAD`: exit 0; 0 trafień, 10 ostrzeżeń (nieblokujące). Również względem 84bef02: exit 0, 0 trafień.
- `node tools/bramki-przed-push.mjs` (z katalogu worktree): exit 0. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie (158.8 s), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy. Nie uruchomiono (długie / tylko CI): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, i18n-testy, src-tauri-clippy, frontend-v2.yml, harness mapa-duza.
- bridge_contract: nie wymagany (lib.rs nie zmieniony w zakresie tematu).

## Niezmierzone (z powodem)

- Zachowanie natywnego okna Tauri/Windows: NIE_ZMIERZONO (zakaz natywnego uruchamiania w zleceniu; zgodnie z regułą).
- Ponowne wygenerowanie zrzutów: nie wykonane. zrzuty.mjs ma zaszyty katalog d2-70 i import Playwrighta z /usr/lib/node_modules/x.js; nie jest przenośny (nieblokujące, zob. uwagi).
- cargo clippy (z cechą i bez): nie uruchomiono w tej ocenie; bramka oznaczona w bramki-przed-push jako tylko-CI.
- Czerwienienie po cofnięciu po stronie Rust: nie mutowano.
- Interakcja podpowiedzi z oknami modalnymi po scaleniu z poz. 78/69: nie sprawdzano ręcznie.

## Uwagi dla orkiestratora (nieblokujące)

1. Poprawić stan końcowy w zleceniu: f82f84776f0000… nie istnieje; właściwe pełne SHA to f82f84776fd1cf4a702988e3f3c5c4156962844a.
2. zrzuty/zrzuty.mjs: ścieżka d2-70 i import Playwrighta z /usr/lib są zaszyte; przed ponownym generowaniem przenieść do parametrów.
3. Opcjonalnie: 10 ostrzeżeń KOD-EN dotyczy nazw identyfikatorów (texts.brak_trasy itp.); można dopisać do tools/i18n/kod-en-dopuszczenia.tsv lub zmienić nazwy.
4. Brak zmian w gra/. Worktree tematu d2-70 zawiera nieśledzone pliki raportów z wcześniejszych rund; nie ruszono ich.

## Ocena per zarzut (podsumowanie)

1 ODDAL · 2 ODDAL · 3 ODDAL · 4 ODDAL (nieblokujące) · 5 ODDAL (niezmierzone opisane powyżej)

Werdykt: PASS-WITH-NOTES. defenseNeeded=false: brak ustaleń do naprawy przed integracją.

RUNDY: 4/10. Ostatni werdykt: PASS-WITH-NOTES.
NASTĘPNY KROK: integracja przez orkiestratora (Final Control nie integruje; po integracji bramki CI, w tym clippy).
DEPLOY/PUSH: NIE WYKONANO
