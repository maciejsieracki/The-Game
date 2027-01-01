STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 4/10, rola: Evaluator
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## Zakres oceny

- Oceniany commit: `79bd5f8418514f55e0beb6f2fbbb15e8f5dccd27` (HEAD gałęzi `claude-wip/d2-podpowiedzi-r3`, `r4 (operator)`). Hash `79bd5f84185a3a92a37d1f8e0fe30a2a1b5e86cf` z zlecenia nie istnieje w repo (`invalid reference`); 10-znakowy prefiks `79bd5f8418` zgadza się z HEAD gałęzi, więc oceniono HEAD gałęzi.
- Baza: zlecenie podaje dwie bazy. Zakres rundy liczony względem `cff160a02de5ea6450b571f2832d9d75fceab182` (baza przeglądu z dopisku rundy 3). Dodatkowo zakres liczony względem `84bef02256986285d7963ea759a5a1bac8b1e146` (baza izolacji z dispatchu, ma 694 pliki z poprzednich scaleń wip, więc nie nadaje się do przeglądu tej rundy).
- Worktree oceny: `/tmp/claude-0/s/463370339795/scratchpad/eval-IEDZI-NAD-MAP3D-20261230-r4` (usunięty na końcu). Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/`.

## ZMIANY/COMMIT

Zakres rundy vs `cff160a`: 33 plików, 2628 dodań, 64 usunięć. Wszystkie w allowliście:
- `src-tauri/src/gpu3d/{hint.rs (nowy), map_click.rs, mod.rs, runtime.rs}`, `src-tauri/src/gpu3d/testdata/{gen-map-hint.cjs (nowy), map-hint.json (nowy)}`;
- `src-tauri/frontend-v2/src/battlePanels/{mapHint.ts (nowy), page.ts, battleLayer.ts, page.hint.test.mjs (nowy)}`, `src-tauri/frontend-v2/tools/{testdata-gen.registry.json, i18n-visible-text.allow.json}`;
- `locales/{pl,en}/map-hint.ftl` (nowe);
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/**` (raporty, tabela, zrzuty).

Poza allowlistą: 0. Brak zmian w `gra/`, `lib.rs`, `scene.rs`, `capabilities`, `rust-port/engine`, `.github/`. Brak usuniętych testów ani asercji (grep po usuniętych liniach `#[test]`/`assert`/`fn test` w zakresie: 0 trafień).

## TESTY (własne pomiary w świeżym worktree, HEAD 79bd5f8418)

- `cargo fmt --all -- --check`: exit 0.
- `cargo test --locked --features gpu3d --lib` (RUSTUP_TOOLCHAIN=1.100.1, pod flock i timeout): `421 passed; 0 failed; 14 ignored`, exit 0 (zgodne z raportem Operatora).
- `cargo clippy --locked --all-targets --features gpu3d -- -D warnings`: exit 0.
- `cargo clippy --locked --all-targets -- -D warnings`: exit 0.
- Mutacja K1.7 (własna): w `map_click.rs:299` `OnRefusal::March => Hint::of_march(&e.message),` zamienione na `OnRefusal::March => None,`. Wynik: `a_refused_march_says_why` FAILED (exit 101). Po przywróceniu z kopii (cmp OK): `1 passed`, exit 0. Test czerwienieje po cofnięciu kodu.
- `node --test` (jawna lista: `page.hint.test.mjs page.test.mjs page.layer.test.mjs page.minimap.test.mjs`, w `src-tauri/frontend-v2`): `tests 36, pass 36, fail 0`.
- `node --test tools/testdata-gen.test.mjs`: `pass 11, fail 0`.
- `npm run typecheck` (tsc): exit 0. `npm run harness:i18n`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --head HEAD` z bazą `cff160a` i z bazą `84bef02`: exit 0, `0 hit(s); 10 warning(s)`.
- `git diff --check` zakresu rundy: OK.
- Fixture web: `gen-map-hint.cjs` uruchomiony ponownie, wynik bajt w bajt identyczny z `testdata/map-hint.json` (20 przypadków, teksty z `git show 07d2fbd72`).
- Teksty PL: porównanie 20 kluczy `locales/pl/map-hint.ftl` (po podstawieniu `{ $city }`=Rzym, `{ $limit }`=500) z tekstami web z fixture: 0 rozbieżności.
- Parytet kluczy PL/EN: 20/20. Klucze użyte w `gpu3d/*.rs` = klucze w ftl (bez różnic).

## Kryteria końca (zlecenie) — status

1. Tabela `tabela-podpowiedzi.md`: obecna, przypadek → web (plik:linia, tekst, czas) → port przed/po → status. Sprawdzone przeze mnie w `07d2fbd72:gra/src/main.ts`: linie 31268, 31272-31275, 31280, 31249, 31233-31236, 31513, 31521, 32387, 32543, 32575, 32603, 32691, 32693, 32697, 32701, 32412, 33412, 17268-17283, 2126: teksty i czasy zgodne. Dodatkowo `game/cities.ts` 1283 (`poza mapa`), 1289 (`morze`), 1292 (`gory`), 1307 (`za blisko innego miasta`), `first-player-city.ts:7`, `main.ts:16447`: zgodne. Gałąź fog (`:31469-31470`): nieosiągalna potwierdzona w silniku (`fog_limited` przypisywane wyłącznie `None` w `pathfinding.rs:2150, 2226`, jedyne odczytanie `== Some(true)` w `pathfinding.rs:2525`). `:31491` (3000 ms, `brak punktów ruchu`) i `:31216` zgodne z opisem.
2. Teksty PL identyczne z web: ZROBIONE (sprawdzone maszynowo, 0 rozbieżności). EN w `locales/en/map-hint.ftl`, parytet kluczy: ZROBIONE.
3. Komunikat nad oknem 3D, bez przechwytywania kliknięć i fokusu, znika po czasie, drugi zastępuje pierwszy: kod to potwierdza (`mapHint.ts`: `pointer-events:none`, `display:none` po `ms`, `clearTimeout` przy zastąpieniu; `page.ts` rects z `input: false`; test `the_last_message_wins_and_a_silent_click_keeps_it`). Zachowanie natywne (klik przez okno, fokus, z-order, Windows) — NIE_ZMIERZONO (zgodnie z zleceniem: bez natywnego uruchamiania).
4. Zrzuty Chromium port vs web w dwóch rozmiarach: pliki istnieją (`zrzuty/*.png`, `zrzuty/pomiar.json`: 4 przypadki, `identicalPixels: true`, pozycja/rozmiar/czcionka/z-index zgodne). NIE odtworzyłem zrzutów (patrz BLOKADY/uwagi).
5. Test przez prawdziwą pętlę okna i silnik (odrzucony klik → komunikat), czerwienieje po cofnięciu: ZROBIONE (testy `a_refused_click_reaches_the_window_over_the_map`, `a_refused_march_says_why`, mutacja powyżej). Istniejące testy nieusunięte. Bramki lib/fmt/clippy/front: zielone (patrz TESTY).

## Ustalenia

Nie znaleziono wady w zakresie tematu. Brak poprawek wymaganych przed FC.

## BLOKADY / NIE_ZMIERZONO przez Evaluatora

- Zachowanie natywne okna (click-through, fokus, z-order, Windows, Wayland): NIE_ZMIERZONO (zlecenie wyklucza uruchamianie natywnej aplikacji).
- Zrzuty: nie uruchomiłem ponownie `zrzuty/zrzuty.mjs`. Skrypt ma zaszyty katalog `/tmp/claude-0/s/463370339795/scratchpad/d2-70` oraz import Playwrighta z `/usr/lib/node_modules/x.js`; zmierzyłem tylko zapisane pliki.
- Nie uruchomiłem `npm run check`, `npm run harness:i18n:mutate` ani `node tools/bramki-przed-push.mjs` (w r3 ten ostatni dał exit 2, NIEPEŁNY). Bramka `bridge_contract` nie dotyczy tej rundy: `lib.rs` nie zmieniano.
- Hash commita z zlecenia nie istnieje (patrz ZAKRES). Orkiestrator powinien poprawić identyfikator oceny.
- 10 ostrzeżeń KOD-EN (nieblokujące, exit 0): zgodnie z ustaleniem 4 Operatora r4 to nazwy pól danych silnika i literały w kodzie web. Decyzja zostaje po stronie orkiestratora.

## NASTĘPNY KROK

Final Control r4 na zakresie `cff160a02de5ea6450b571f2832d9d75fceab182..79bd5f8418514f55e0beb6f2fbbb15e8f5dccd27`. Przed FC orkiestrator decyduje o 10 ostrzeżeniach KOD-EN i o wpisie gałęzi fog jako nieosiągalnej. Push, integracja i READY_FOR_DEPLOY dopiero po Final Control i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
