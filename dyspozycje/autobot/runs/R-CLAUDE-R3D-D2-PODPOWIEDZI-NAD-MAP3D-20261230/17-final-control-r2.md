STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 2/10, rola: Final Control
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniony commit: `fef570ca9c5eba51b7488f64a3a1dbd4c2a3174c`. Kodu nie poprawiałem i nie commitowałem.

- `git merge-base 84bef02256 HEAD` = `84bef02256986285d7963ea759a5a1bac8b1e146` (baza z IZOLACJI).
- Gałąź zawiera scalony wip `aa0c21526c`, więc diff od bazy obejmuje 320 plików. Zakres samego tematu (`git diff aa0c21526c HEAD`) to 29 plików, wszystkie w allowliście (rejestr testdata dopuszczony dopisanym D5-82).
- Bez zmian tematu: `scene.rs`, `rust-port/renderer`, `rust-port/engine`, `.github/`, `gra/`, `src-tauri/src/lib.rs`, `src-tauri/capabilities`.
- Po `986e65b12b` doszły tylko: `2efb04321e` (jedno zdanie w tabeli i raport w katalogu runu) oraz `fef570ca9c` (raport w katalogu runu).

## Orzeczenie o zarzutach

1. **NAPRAW: zarzut zasadny, poprawka jest już w `2efb04321e` i ją potwierdzam. Nic więcej do zrobienia.**
   - Teza zarzutu prawdziwa: `src-tauri/frontend-v2/src/controller/hintToast.ts` istnieje w `84bef02256`, `986e65b12b` i `fef570ca9c`; `:6` `TOAST_ID = 'civ-hint-toast'`, `:20` `showHintMessage`. `diff` tablic `STYLE` z `hintToast.ts` i `battlePanels/mapHint.ts`: brak różnic.
   - Nowe zdanie w `tabela-podpowiedzi.md:3` jest prawdziwe. Importują `showHintMessage` tylko `cityAttack.ts`, `cityPanelHost.ts`, `cityPanelMount.ts`, `diploListMount.ts` i `cameraFocusPanels.ts`, a klucze to `storm-*`, `city-panel-*`, `dlist-*`. Teksty PL tych kluczy (w tym wyniki `refusal(..)` w `cityAttack.ts:70-95`) nie odpowiadają żadnemu przypadkowi tabeli.
   - Wspólny eksport `STYLE` był w zarzucie opcjonalny. Jego brak nie jest wadą w zakresie kryteriów.

## Kryteria końca (pomiar na fef570ca9c)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Tabela: przypadek, web (plik:linia, tekst PL, czas), port przed i po, status | Przeczytałem `tabela-podpowiedzi.md`: 19 wierszy z wymaganymi kolumnami i statusami. Porównałem z handlerem `mouseup` (`main.ts:32352-32720`) i listą `showHintMessage(` z pinu; sprawdziłem linie `:16447`, `:31249`, `:31513`, `:31521`, `:33412`, `cities.ts:1283/1289/1292/1307`, `first-player-city.ts:7`. Gałęzie `:32547/:32555/:32561` faktycznie nieosiągalne z kliknięcia. Zdanie o oknie `main` poprawione. | spełnione |
| K2. Teksty PL identyczne z web; EN przez locales | `node src/gpu3d/testdata/gen-map-hint.cjs \| cmp - .../map-hint.json`: identyczne. Własne porównanie `locales/pl/map-hint.ftl` z polem `web`: 20 przypadków, 0 różnic; PL i EN po 20 kluczy, ten sam zbiór. | spełnione |
| K3. Widać nad oknem 3D, bez klików, klawiszy i fokusu; znika po czasie z weba; drugi zastępuje pierwszy | `page.hint.test.mjs`: 8/0. Moje mutacje `mapHint.ts`: `pointer-events:auto` 3 fail; drugi komunikat nie zastępuje 4 fail; czas +1500 ms 5 fail; brak tekstu 4 fail. Pomiar Chromium: `pointer-events: none`, `z-index 320`, prostokąt zgłaszany z `input:false`. Kod okna: `panel_window.rs:503-504` `focusable(false)`, `focused(false)`. | spełnione w zakresie mierzalnym bez natywnego okna |
| K4. Zrzuty Chromium: port i web obok siebie, dwa rozmiary; różnice wypisane | `zrzuty.mjs` (kopia poza repo, wyjście do katalogu logów): 1280x800 i 640x480, `identicalPixels: true` 4/4; `pomiar.json` i 4 PNG bajtowo identyczne z zatwierdzonymi (`cmp`). Obejrzałem 640x480 long. Różnice warstwy wypisane w tabeli. | spełnione |
| K5a. Test przez pętlę okna i silnik, czerwienieje po cofnięciu | `a_refused_click_reaches_the_window_over_the_map` i testy `map_click`. Mutacja `runtime.rs` (`send_to_main` nie pokazuje): 40 pass / 6 fail. Mutacja `mod.rs` (`show_hint` nic nie wysyła): 44 pass / 2 fail. Pliki przywrócone z kopii. | spełnione |
| K5b. Istniejące testy nie usunięte ani nie osłabione | Porównanie nazw `#[test]` w `map_click.rs` (34 -> 41), `mod.rs` (17 -> 20), `runtime.rs` (26 -> 26) z `aa0c21526c`: nic nie zniknęło; brak usuniętych asercji w `map_click.rs`; brak dodanych `#[ignore]`, `skip`, `only`. | spełnione |
| K5c. `cargo test --features gpu3d --lib` | 406 passed, 0 failed, 13 ignored (Rust 1.100.1). | spełnione |
| K5d. clippy z cechą i bez, fmt | `cargo clippy [--features gpu3d] --all-targets -- -D warnings`: kod 0 i 0; `cargo fmt --check`: 0. | spełnione |
| K5e. `git diff --check` | względem `84bef02256` i `aa0c21526c`: kod 0. | spełnione |
| K5f. Front: tsc, node --test, check, harnessy i18n | `node --test` z jawną listą 90 plików: 871 testów, 865 pass, 0 fail, 6 skipped. `typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate`: zielone (bramka `frontend-v2-szybkie`). | spełnione |
| K5g. `node tools/bramki-przed-push.mjs` | `--base aa0c21526c`: kod 0, szybkie bramki zielone. Długich i tylko-CI sam nie uruchamia; z długich osobno uruchomiłem `gpu3d --lib`, `node --test`, clippy i testy `rust-port/i18n`. | spełnione (lokalnie, patrz niżej) |
| D. KOD-EN | `check-new-code-en.mjs --base 84bef02256... --head HEAD`: kod 0, 0 trafień, 10 ostrzeżeń nieblokujących. | spełnione |
| D. Rejestr testdata (D5-82) | wpis `gen-map-hint.cjs` -> `map-hint.json` z pinem; `testdata-gen.test.mjs` zielony. | spełnione |
| D. `bridge_contract` po zmianie `lib.rs`; `generate.py`; `--pelne` dla `rust-port/client`; `web-pins.tsv` dla nowego pinu | Warunki nie zachodzą: brak zmian w `lib.rs`, `rust-port/engine/tests`, `rust-port/client`; pin 07d2fbd72 ma już wpis (`repin-r4-07d2fbd7`). | nie dotyczy |

Nie da się zmierzyć:

- Natywne okno (Linux i Windows): widoczność nad prawdziwym oknem 3D, rzeczywiste przepuszczanie myszy i brak przejęcia fokusu. Dispatch zabrania natywnego uruchamiania: NIE_ZMIERZONO.

Nie uruchomiłem (tylko CI): pełny szeregowy zestaw gpu3d z `REQUIRE_GPU=1`, `harness:newgame` i mapa-duża, MSRV, budowy i sprawdzenia Windows, kontrakt mostu w JS.

## Uwagi (bez poprawki przed integracją)

- Wskazane w IZOLACJI gałęzie `claude-wip/d2-pixelratio`, `d2-warstwa-c`, `d2-esc-nakladki` nie istnieją już lokalnie, więc próbnego scalenia z nimi nie powtórzyłem. `git merge-tree` z bieżącym `origin/rust-port-wip/civ3-claude-20261220` (`7a13ba2c2b`) przechodzi bez konfliktów tekstowych; bramek na drzewie scalonym nie uruchamiałem.
- Jawność: polecenie `git show 2efb04321e` wypisało mi początek raportu z katalogu runu, który ten commit dodaje. Nie opierałem na nim żadnej oceny; wszystkie pomiary w tabeli wykonałem sam.

## TESTY

Jak w tabeli. Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/fc-r2/`. Worktree kontrolny i `CARGO_TARGET_DIR` usunięte.

## BLOKADY

brak

## RUNDY

2/10

## NASTĘPNY KROK

Push na `rust-port-wip/claude-d2-podpowiedzi-fc` i integracja przez orkiestratora. Obrona nie jest potrzebna.

## DEPLOY/PUSH: NIE WYKONANO
