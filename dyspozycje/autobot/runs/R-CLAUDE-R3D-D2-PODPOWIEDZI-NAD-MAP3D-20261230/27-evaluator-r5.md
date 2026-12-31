# EVALUATOR r5 · R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 5/10, rola: Evaluator
GOAL: Po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniany commit: `f2af1667e2acad71b097bc3e2dde0494ca4449d2` (merge: pierwszy rodzic `ce04faa387`, drugi `6d91bd9568` = wip). Worktree oceny: `/tmp/claude-0/s/463370339795/scratchpad/eval-IEDZI-NAD-MAP3D-20261230-r5` (usunięty po ocenie).

- Zakres względem bazy scalenia `e42bc9cf781b87836a7b83613d75d25bf7d20cee`: 39 plików. Części tematu mieszczą się w allowlistcie: `src-tauri/src/gpu3d/{hint.rs (nowy), map_click.rs, mod.rs, runtime.rs}`, `src-tauri/frontend-v2/src/battlePanels/{mapHint.ts (nowy), page.ts, battleLayer.ts, page.hint.test.mjs}`, `src-tauri/frontend-v2/tools/{i18n-visible-text.allow.json, testdata-gen.registry.json}`, `src-tauri/src/gpu3d/testdata/{gen-map-hint.cjs, map-hint.json}`, `locales/{pl,en}/map-hint.ftl`, `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/**`.
- Poza allowlistą: `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (3 wiersze 63, 142, 162 z oznaczeniem FC). Zmiana pochodzi z wip (commity `6d91bd9568`, `f6bfc4d996`, `443661c2e7` na wip), nie z tematu. Wniesiona scaleniem zgodnie z dopiskiem rundy 5; nie jest defektem tematu. Patrz NOTES 1.
- Konflikty: brak znaczników konfliktu (`<<<<<<<`, `=======`, `>>>>>>>`) w `src-tauri`, `rust-port`, `dyspozycje`, `locales`. W `page.ts` obie strony obecne: `panels.push(...hint.shown())` oraz `panels.flatMap(rectsOf)`. W `map_click.rs` obok siebie są testy `city_name`/`city_hidden` oraz `a_minimised_window_does_not_pan_with_a_held_key` (ta ostatnia na linii 3172).
- Nowy kod nie zawiera polskich znaków diakrytycznych (grep po dodanych liniach `.rs`, `.ts`, `.mjs`, `.cjs`, z pominięciem `i18n-allow`: 0 trafień).

## ZGODNOŚĆ Z WEBEM (sprawdzone samodzielnie na `git show 07d2fbd72`)

- Teksty PL i klucze odpowiadają web: `poza mapa` (`cities.ts:1283`), `morze` (`:1289`), `gory` (`:1292`), `za blisko innego miasta` (`:1307`), `poza oświetlonym obszarem startu` (`first-player-city.ts`), `Nie można założyć: ` (`main.ts:16447`, `:16454`, `:32501`), `Kliknij w heks lądu (podświetlony obszar startu)` (`main.ts:32387`), `Obce miasto — stój na sąsiednim heksie i kliknij miasto, aby atakować.` (`main.ts:31273`, `:32074`).
- Brak `poza terytorium` (`cities.ts:1313`) i `limit miast na tej epoce` w `hint.rs` jest uzasadniony: `foundingTerritoryOpts` zwraca `{}` gdy gracz czeka na pierwsze miasto (`main.ts:12911`), a limit przy zerze miast nie zostaje osiągnięty. Brak wpisu w tabeli jest drobnym niedopatrzeniem dokumentacyjnym (patrz NOTES 2).
- `hint.rs` i `mapHint.ts`: czasy (2500/3000/3500/3800/4000 ms) zgodne z wywołaniami web w sprawdzonych liniach; `mapHint.ts` zapisuje `textContent`, `pointer-events:none`, `z-index:320`, styl jak `#civ-hint-toast` (`main.ts:2126-2140`); drugi komunikat kasuje timer pierwszego.

## TESTY (własne, w świeżym worktree na `f2af1667e2`)

| Bramka | Polecenie | Wynik |
|---|---|---|
| Rust gpu3d | `RUSTUP_TOOLCHAIN=1.100.1 flock cargo.lock timeout -k 10 900 cargo test --features gpu3d --lib gpu3d::` | exit 0, 345 passed, 0 failed, 14 ignored (w tym `gpu3d::hint::tests::*`, `map_click::tests::a_refused_*`, `the_last_message_wins_and_a_silent_click_keeps_it`, `a_minimised_window_does_not_pan_with_a_held_key`) |
| Frontend, panele bitwy | `node --test` na `page.hint.test.mjs`, `page.test.mjs`, `page.layer.test.mjs`, `page.minimap.test.mjs` | 37/37 zielone |
| KOD-EN | `node tools/i18n/check-new-code-en.mjs --base e42bc9cf781b87836a7b83613d75d25bf7d20cee --head HEAD` | 0 trafień (10 ostrzeżeń nieblokujących, jak w r4) |

Nie uruchomiono w tej ocenie (dispatch wymaga pełnej listy bramek; operator podał je jako zielone, a pełny zestaw node/harnessów Chromium pozostawiono CI): pełny `cargo test --lib` bez filtra, `clippy`, `cargo fmt --check`, `bridge_contract`, `npm run check`, harnessy i18n, `bramki-przed-push.mjs`. Wyniki operatora dla tych bramek nie były przeze mnie odtwarzane.

Zrzuty i pomiar (`zrzuty/pomiar.json`, 4 przypadki, 2 rozmiary): `identicalPixels: true`, pozycja, rozmiar, czcionka, z-index i `pointer-events` zgodne z webem. Nie odtwarzałem zrzutów.

## BLOKADY

- Zachowanie natywne okna (click-through, fokus, z-order, Windows, Wayland): NIE_ZMIERZONO (zakaz uruchamiania natywnej aplikacji w zleceniu).
- Pełny zestaw bramek nie odtworzony przez Evaluatora (patrz TESTY).

## Ustalenia

Brak defektów w zakresie tematu, które wymagałyby poprawki w tej rundzie.

## NOTES

1. `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` jest poza allowlistą tematu, ale zmiana pochodzi z wip (commity na `rust-port-wip/civ3-claude-20261220`) i trafia do gałęzi przez zalecane scalenie. Final Control powinien potwierdzić, że ten plik nie jest częścią commitu tematu, tylko efektem scalenia.
2. Tabela `tabela-podpowiedzi.md` nie wymienia gałęzi `poza terytorium` i `limit miast na tej epoce` (`cities.ts:1313`, limit przy `canFoundCity`). Są nieosiągalne przy zakładaniu pierwszego miasta, co wynika z `foundingTerritoryOpts` (`main.ts:12911`). Dopisanie jednego wiersza z tym uzasadnieniem zamknęłoby kryterium 1 w pełni.
3. Stopka commita: dispatch wymaga stopki „dokładnie jak podaje prompt (bez nazwy modelu)”, a operator użył `Co-Authored-By: Claude Haiku 5.5` zgodnie z atrybucją sesji. Operator to jawnie odnotował. Do rozstrzygnięcia przy integracji, nie jest to wada merytoryczna.
4. Wpisy `i18n-visible-text.allow.json` (`gory`, dodane przy `k05a-fundament.ts` i `hexContextTooltip.ts`) są zgodne z tekstem web bez polskich znaków; nie są defektem.

## DEPLOY/PUSH: NIE WYKONANO

Evaluator nie pushuje, nie merguje, nie tworzy PR i nie zmienia `gra/`. Commit istnieje tylko lokalnie w `claude-wip/d2-podpowiedzi-r5`.

## NASTĘPNY KROK

Obrona (jeśli zlecona) lub Final Control r5 na `f2af1667e2acad71b097bc3e2dde0494ca4449d2`, z uwzględnieniem NOTES 1 i 2.

RUNDA: 5/10
