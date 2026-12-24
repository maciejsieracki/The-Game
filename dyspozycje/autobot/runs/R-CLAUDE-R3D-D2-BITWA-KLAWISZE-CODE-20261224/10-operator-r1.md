# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224
GOAL: Klawisze kamery i sterowania w bitwie okna 3D działają na tym samym fizycznym klawiszu co w web, przy każdym układzie klawiatury, a klawisze mapy zachowują się jak dotąd.

## ZMIANY/COMMIT

Commit kodu: `ef0c37d27f41f6de15966b4111b312abb35e0685` na `claude-wip/d2-klawisze-code`. Ten raport jest w następnym commicie. Wszystkie pliki są z allowlisty.

- `input.js`: gdy zdarzenie ma `code` różny od `key`, strona wysyła nowe wiadomości `codeDown` i `codeUp` z oboma polami. Zdarzenia bez `code` i zwykłe strzałki idą w starym kształcie.
- `camera.rs`: nowe warianty `CodeDown` i `CodeUp`. Mapa dalej czyta `key`. Puszczenie klawisza zdejmuje z mapy wszystko, co ten fizyczny klawisz wpisał od wciśnięcia.
- `battle_camera.rs`: przesuw bitwy czyta `code`, a gdy go nie ma, `key` jak dotąd. Zoom czyta `key`, jak w web.
- `battle.rs`: nowe wiadomości dochodzą w bitwie do pamięci klawiszy mapy.
- `siege_lead.rs`, `runtime.rs`: klawisz, który w web robi w bitwie dwie rzeczy, robi obie także tutaj.
- `testdata/key-layouts.json` i generator `gen-key-layouts.cjs`: 15 przypadków, 147 zdarzeń, `sent` z prawdziwego `input.js`.
- W `battle-keys.json` (13 wierszy) i `map-keys.json` (2 wiersze) zmienił się tylko kształt wysyłanej wiadomości na `codeDown`; oczekiwane skutki są te same.

Nowy rodzaj wiadomości zamiast pola w `keyDown`, bo `keyDown` z `code` oznacza dziś klawisz dla `main`, a pole w wariancie `KeyDown` wymagałoby zmian w `scene.rs`, `map_click.rs` i `mod.rs`, spoza allowlisty.

## KRYTERIA

1. PRAWDA. `tabela-code.md`.
2. PRAWDA. Fixture obejmuje QWERTY, AZERTY, cyrylicę, Dvorak, AltGr, Caps Lock i Shift.
3. PRAWDA. Test otwiera i zamyka bitwę w każdym momencie każdej sesji klawiszy z fixture do 10 zdarzeń. Po `blur` klawisz pozostaje wciśnięty do `keyup` albo do powrotu fokusu, jak w web i jak w testach D2-10 i D2-29.
4. PRAWDA. Przypadek „no code” oraz stare testy ze starym kształtem.
5. PRAWDA, z uwagą 1.
6. PRAWDA. Mutacje niżej; web sprawdzony w Chromium.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 236 ok, 0 błędów, 6 pominiętych | 241 ok, 0 błędów, 6 pominiętych |
| `node --test` frontu | 574 ok, 0 błędów, 1 pominięty | 575 ok, 0 błędów, 1 pominięty |

Każdy test Rust, który przechodził przed zmianą, przechodzi i po niej (porównane nazwy). Clippy z `gpu3d` i bez, `cargo fmt --check`, `tsc --noEmit`, `npm run check`, `git diff --check`: bez błędów. Clippy przeszedł przed ostatnią poprawką testu (`< 10` na `<= 10` w filtrze sesji); po niej uruchomiono pełny `--lib`, clippy i fmt ponownie, też bez błędów.

**Web w Chromium 159.** Pełna `BattleScene` i `CameraController` z pinu, 146 zdarzeń klawiatury wysłanych przez przeglądarkę (`isTrusted`) i jedno sztuczne `blur`: 0 różnic wobec fixture. W fixture dwa miejsca, w których port celowo odbiega od web, mają osobne pola `webBattle` i `webMap`. Skrypt: `chromium-web.cjs`, `chromium-web-entry.ts`.

**Mutacje** (cofane przez kopię pliku), każda czerwienieje:

| Mutacja | Testy, które padły |
|---|---|
| `input.js` sprzed zmiany | 2 testy w `map3dInput.test.mjs` |
| A: bitwa po `key` | układy klawiatury |
| B: puszczenie zdejmuje tylko znak z `keyup` | układy klawiatury, start i koniec bitwy |
| C: puszczenia nie dochodzą do mapy w bitwie | start i koniec bitwy |
| D: mapa po `code` | układy klawiatury, start i koniec bitwy, `a_release_frees_what_its_own_key_typed` |
| E: klawisz bitwy nie dochodzi do mapy | start i koniec bitwy |
| F: jedna rola klawisza bitwy | klawisze V, H, P na układach |

Mutacja E za pierwszym razem przeszła na zielono. Filtr testu pomijał sesję z 10 zdarzeniami; po poprawce filtra test ją wykrywa.

**Próbne scalenie** (`git merge-tree`), bez konfliktów. Scalonego kodu nie kompilowano:

- D2-48 `claude-wip/d2-main-pozycja` @ `10d0d0611c`.
- D2-45 @ `93787395b8`. Gałąź `claude-wip/d2-bitwa-panele` zniknęła w trakcie pracy, więc użyto jej ostatniego commita.
- Lokalne kopie `rust-port-wip/civ3-claude-20261220`: `017eafde09` i `623c3ff487`.

## UWAGI

1. **Klawisz z dwiema rolami.** Na rzadkich układach jeden klawisz robi w web dwie rzeczy, np. w układzie Neo `p` na fizycznym V zmienia tempo i pauzuje. Port robi teraz to samo. Na QWERTY, AZERTY i cyrylicy klawisze V, H i P działają bez zmian. Kryterium 5 zakazuje podwójnego działania; przyjęto, że nie dotyczy to dwóch ról, które klawisz ma w web.
2. **Naprawiony przy okazji błąd mapy.** Na układzie Colemak-DH litera `d` leży na fizycznym V i mapa na nią nie reagowała.
3. **Różnica wobec web na mapie.** Po zmianie układu w trakcie trzymania klawisza web zostawia mapę w ruchu. Port ją zatrzymuje, bo wymaga tego kryterium 3.
4. **Zostaje do osobnego tematu.** Gdy fokus ma okno `main`, bitwa dalej czyta znak, bo `controller/cameraKeys.ts` wysyła tylko w, a, s, d i strzałki. Ten plik i lista wejść w `mod.rs` są poza allowlistą.
5. **NIE_ZMIERZONO:** prawdziwe okno Tauri (zakaz uruchamiania) i `code` w WebKitGTK na Linuksie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
