# FINAL CONTROL R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223, runda 2

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223
GOAL: render_session niesie per heks "wycinka lasu w toku" z PlayableGame::hex_clearing, tak aby 3D mogło narysować to co web; nic ponad web.
ZMIANY/COMMIT: oceniony stan a40bdb56da0427d6a7548393a3019137b9b70a36 (gałąź claude-wip/d3-wycinka), merge-base z bazą 19fb18e793 = 19fb18e793. Final Control nie zmienił kodu i nie commitował. Jedyny zapis to ten plik.
RUNDY: 2/10
BLOKADY: jedna decyzja (zarzut 3): akceptacja wyjścia poza allowlistę w rust-port/renderer.
DEPLOY/PUSH: NIE WYKONANO

Ocena wytworu: kod, testy i bramki są zielone, poprawek w kodzie nie ma do zrobienia (merytorycznie PASS-WITH-NOTES). Status DECISION_REQUIRED wynika z agregacji R-PROC-AUTOBOT §3c pkt 3: zero NAPRAW i jedno DO DECYZJI CZŁOWIEKA.

## Werdykt per zarzut

### 1. run-mapa-duza.mjs bez forestClearing: ODDAL (trafny, naprawiony, zamknięty)
Na świeżym worktree a40bdb56da:
- `npm run harness:mapa-duza`: rc=0, 11/11 OK; `-- --mutate`: rc=1.
- Po usunięciu `forestClearing: false` z `defaultHex`: rc=1, `FAIL decodeRenderSession(format 4) == full DTO (deep equality)`.
- Dekoder z bazy i harness bez pola: rc=0.
Pole jest dopisane (bc764b821a). Nie ma czego naprawiać.

### 2. Brak strażnika `!hex.forest_clearing` w is_default_hex: ODDAL (trafny, naprawiony, zamknięty)
Mutacja: usunięta linia render_payload.rs:285.
- Ze strażnikiem (lib.rs:678-680), `cargo test --lib compact_payload`: rc=101, `panicked at src/lib.rs:692:9`. Bramka `cargo test --lib` obejmuje ten test, więc ją czerwieni.
- Bez strażnika (stan jak przed poprawką), pełne `cargo test --lib`: rc=0, 90 passed. Zarzut był prawdziwy.
- Po przywróceniu kodu: rc=0.

Uwaga do odpowiedzi 2 (nie wymaga rundy): podane w niej polecenie `cargo test --lib render` NIE uruchamia testu ze strażnikiem (`tests::compact_payload_round_trips_...` nie pasuje do filtra). Z tym filtrem mutacja daje rc=0, 9/9, także na a40bdb56da. Czerwień (rc=101, lib.rs:692:9) uzyskuje się filtrem `compact_payload` albo pełnym `--lib`. Do cytowania dalej należy brać to polecenie, nie `--lib render`.

### 3. Pliki rust-port/renderer poza allowlistą: DO DECYZJI CZŁOWIEKA
Potwierdzone:
- 9 plików po `1 0`: src/session_map/mod.rs:304 i 8 plików tests/, wszędzie `forest_clearing: false`.
- Dispatch r2 wprost wyklucza rust-port/renderer/src/** (D1). Testy renderera też nie są na liście dozwolonych.
- Po usunięciu wiersza z mod.rs `cargo check --lib` daje rc=101, `error[E0063]: missing field forest_clearing` (mod.rs:293). Kryterium 1 (pole na DTO heksa) nie da się spełnić bez tej linii.
- Renderer: 854 passed, 0 failed, 2 ignored; clippy i fmt rc=0.

Sam wytwór nie rozstrzyga, czy wyjątek od allowlisty jest przyznany. Nie rozszerzam go za zlecającego. Potrzebna decyzja: przyjąć 9 wierszy `forest_clearing: false` w rust-port/renderer (obszar D1) przed integracją, tak lub nie. Sprawa jest techniczna, bez skutku dla gry, więc wg §10 rozstrzyga ją orkiestrator, nie jest to pytanie ABC do właściciela. Obrona nie ma tu nic do poprawienia.

## Kryteria końca, pomiar na a40bdb56da

### Dispatch r2

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Pole na DTO heksa (compact i full) z hex_clearing przez session_render_frame; inaczej brak/false | diff: view-model/src/map.rs `forest_clearing` z serde default; render_frame.rs:1117 i :1230 ustawia z `turn_keys.clearing_hex_keys` (playable.rs:3768); render_payload.rs: pomijane gdy false; renderPayload.ts przywraca false; map_view.rs daje false. Testy p6_wycinka_dto i obieg compact zielone | spełnione |
| 2. Test przez komendy: start, tura, koniec po 3 turach, cofnięcie, miasto na heksie, save/load; czerwony bez źródła; bez wstrzykiwania DTO | p6_wycinka_dto.rs (5 testów) zielony w pełnym `cargo test`. Usunięte wywołanie mark_forest_clearing: 0 passed, 5 failed. `forest_clearing = false` w znaczniku: 0 passed, 5 failed. Przypadek 3 tur używa sejwu ze zmienionym `turnsLeft: 3` (dane pinu dają 1 turę); las i pula Pracy ustawione w stanie (scenariusz); wartości DTO nie są wstrzykiwane | spełnione |
| 3. Luka "hexState[] wycinka w toku" usunięta | diff render_frame.rs usuwa wpis RenderFrameGap; straże p4_364 i ramka_luki_straz zaktualizowane i zielone | spełnione |
| 4. Compact poniżej 500 000 B; dekoder i testy przy zmianie drutu | `cargo test --locked --lib payload_limit -- --ignored --nocapture`: 13 passed; największa wartość 459 000 B (Kontynenty 99, dense wizard, late SYNTHETIC). Dekoder i fixture zaktualizowane, testy node zielone | spełnione |
| 5. Tabela web vs port w raporcie | NIE ZMIERZONE, patrz niżej; treść ścieżek sprawdzona własnym przeglądem (tabela niżej) | niezmierzalne dla FC |
| 6. Zielone: engine | `cargo +1.100.1 test --locked --all-targets --no-fail-fast`: rc=0, 53 binarki, 5904 passed, 0 failed, 8 ignored (bridge_contract 67/67); clippy -D warnings i fmt rc=0; generate.py bez diffu | spełnione |
| 6. view-model i client | view-model: 162 passed, 0 failed; client: 329 passed, 0 failed; clippy rc=0; fmt view-model rc=0 | spełnione |
| 6. src-tauri --lib i gpu3d | `--lib`: 90 passed, 13 ignored; `--lib --features gpu3d`: 386 passed, 24 ignored; clippy --all-targets (z gpu3d i bez) i fmt rc=0 | spełnione |
| 6. front: testy node i tsc | `node --test` wszystkich *.test.mjs: 826 testów, 821 pass, 0 fail, 5 skipped; typecheck, typecheck:harness, npm run check, harness:i18n, harness:mapa-duza rc=0 | spełnione |
| 6. node tools/bramki-przed-push.mjs (KOD-EN) | `--base 19fb18e793`: rc=0; zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, view-model-testy, engine-inputs-clippy. Bramki długie puszczone osobno (wiersze wyżej) | spełnione (szybkie bramki) |

### Dispatch r1 (00-dispatch.md, przeczytany przez git show)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Tabela web -> DTO z liniami; braki dodane albo uzasadnione | jak r2 kryterium 5: obecność tabeli w raporcie niezmierzona; własny przegląd nie znalazł brakującego stanu rysowanego przez web dla wycinki | niezmierzalne dla FC (tabela) |
| 2. Pole ze stanu silnika; test start, tura, koniec, cofnięcie; czerwony po mutacji | jak r2 kryterium 2 | spełnione |
| 3. Pole przeżywa zapis/odczyt | a_save_keeps_the_mark zielony; r3d_sejw_stan_3d z wycinką zielony | spełnione |
| 4. Rozmiar 168x120 w limicie; bridge_contract zielony | 459 000 B < 500 000 B; bridge_contract 67/67 | spełnione |

### Zakres, GOAL, reguły

| Wymóg | Pomiar | Wynik |
|---|---|---|
| Allowlista | `git diff --numstat 19fb18e793 HEAD`: poza listą tylko 9 plików rust-port/renderer; src-tauri/src/lib.rs to wiersze w module testów; run-mapa-duza.mjs to harness dekodera; gra/, gpu3d/, mapgen/ bez zmian | niespełnione dla renderera, do decyzji (zarzut 3) |
| Nic ponad web (bez turnsLeft) | dodany jeden bool; wszystkie odwołania do hexClearingStates w main.ts przejrzane, żadne nie pokazuje turnsLeft wycinki w panelu ani podpowiedzi | spełnione |
| Stopka commitów bez nazw modeli | `git log 19fb18e793..HEAD`: `Co-Authored-By: Claude <noreply@anthropic.com>` | spełnione |
| git diff --check | rc=0 | spełnione |

### Kryteria niezmierzone i powód
Zlecenie Final Control zabrania czytania katalogu raportów, dlatego nie sprawdziłem: tabeli web vs port w raporcie (r2 kryterium 5, r1 kryterium 1), szczegółowego opisu modelu `wyrab` dla D1 i zapisu o mgle (sekcja Reference), języka raportów i oznaczania bramek nieuruchomionych. Orkiestrator powinien potwierdzić ich obecność przed integracją.

## Ścieżki web vs port (własny przegląd, pin 07d2fbd72)

| Zdarzenie | Web gra/src/main.ts | Port |
|---|---|---|
| start gracza | 16651-16680 | playable.rs:3625 commit_improvement_build |
| start automatu | 40180-40196 | to samo pole hex_clearing, które DTO czyta w całości; osobnej ścieżki automatu w playable.rs nie znalazłem |
| wczytanie | 47314-47318 | playable.rs:3386 |
| koniec po turach | 38710-38753 | playable.rs:3776 tick_hex_clearing |
| miasto / las pod miastem | 16172-16173, 16199-16200 | playable.rs:3932 end_clearings_under_cities |
| cofnięcie | 16558-16561 | gałąź WYCINKA_ACTION w cofaniu ulepszenia |
| rysowanie, każdy właściciel | 16958-16983 | render_frame.rs:1117, :1230 |

Model: gra/src/render/improvements.ts:268 `wyrab()`, wybór w :359.

Mgła: web ukrywa mesh wycinki na heksach ani widocznych, ani odkrytych i przyciemnia odkryte (main.ts:3322-3328). Port niesie flagę przed mgłą, tak jak ulepszenia; D1 musi zastosować mgłę po stronie renderera.

## Uwagi dla integracji (nie są wadą tematu)
- `git merge-tree` z origin/rust-port-wip/civ3-claude-20261220 (ba63e409bf) daje konflikty: engine/src/domain/mod.rs (temat go nie dotyka, pochodzi z bazy stosu D3), tests/suites/README.md, g11.rs, g12.rs (suity do regeneracji przez generate.py). Stanu po scaleniu nie budowałem.

## TESTY nieuruchomione
`node tests/bridge_contract.cjs` (pełny), MSRV 1.88, `harness:newgame` (Chromium), joby Windows i web_compare: nie sprawdzone.

Przebieg: pierwszy skrypt bramek w tle został zatrzymany po 2 h limitu w trakcie bramki zbiorczej (po zakończeniu wszystkich bramek cargo); szybkie bramki uruchomiłem ponownie w całości. CARGO_TARGET_DIR usuwany po bramkach, worktree kontrolny usunięty. Logi: /tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-wyc-r2-logs/.

## NASTĘPNY KROK
Orkiestrator: decyzja w sprawie zarzutu 3 i potwierdzenie obecności tabeli i opisu modelu w raporcie, potem integracja. Obrona i nowa runda nie są potrzebne.
