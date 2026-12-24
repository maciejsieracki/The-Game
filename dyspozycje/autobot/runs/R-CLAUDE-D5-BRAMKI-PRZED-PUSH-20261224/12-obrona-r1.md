# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Naprawić cztery zarzuty Evaluatora (11-evaluator-r1.md) w tym samym temacie i gałęzi claude-wip/d5-bramki-push, z dowodem dla każdej poprawki. Bez push, merge, PR i zmian w gra/.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. Zarzut trafny: `bezBramki` było zawsze puste, bo reguła `**` (git-diff-check) dopisywała powód każdemu plikowi.
   Poprawka: reguły z flagą `"ogolna": true` dodają bramkę, ale nie liczą się jako bramka kodowa pliku; crate z pustą listą bramek zgłasza się w `notes` z powodem z mapy.
   - `tools/bramki-przed-push.mjs:194` (`coded`), `:209` (reguła nieogólna liczy plik jako pokryty), `:221` (uwaga „crate ... bez bramki kodowej: <powod>”), `:232` (bramka crate liczy plik jako pokryty), `:240` (`bezBramki = files.filter(!coded.has)`).
   - `tools/bramki-przed-push.map.json:171` i `:177`: `"ogolna": true` dla reguł `**` (git-diff-check) i `rust-port/**`… (i18n-kod-en). Druga reguła to lint języka po wszystkich ścieżkach kodu, a nie bramka testowa pliku, więc też jest ogólna.
   - Dowód na realnej mapie (`planGates(['rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs'], map, realGraph)`): przed poprawką `bezBramki: []`, po poprawce `bezBramki: ["rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs"]` i uwaga `crate rust-port/renderer/tools/web_compare/engine_inputs bez bramki kodowej: Narzedzie web_compare: testowane tylko przez rust-renderer.yml, ...`.
   - Testy: `tools/bramki-przed-push.test.mjs:166` (ogólna reguła nie czyni pliku pokrytym), `:172`, `:177` (crate z pustą listą i powodem), `:369` (K5, mapa realna).
   - Zmiana istniejącego testu, świadoma: `:153` (`a/front/x.js`) oczekiwał `bezBramki: []`; po poprawce plik ma tylko regułę ogólną, więc oczekiwanie to `['a/front/x.js']`. Fixtura `fixtureMap` ma teraz `ogolna: true` przy regule `**` (`:123`).

2. PRZYJMUJĘ. Zarzut trafny: brak programu dawał kod 127 z powłoki (`bash -c 'time -p "$@"'`), bez `run.error`, więc status CZERWONA.
   Zmierzone przed poprawką: `runGate({polecenia:[["bramki-no-such-tool-xyz","--version"]]})` → `{"status":"CZERWONA","kod":127,"ogon":"bash: line 1: bramki-no-such-tool-xyz: command not found"}`.
   Poprawka:
   - `tools/bramki-przed-push.mjs:402–404`: kod 127 → `NIE SPRAWDZONO`, powód `brak polecenia <program> (kod 127)`.
   - `tools/bramki-przed-push.map.json:75`: `frontend-v2-typecheck` ma `"narzedzia": ["npm"]`.
   - Testy: `tools/bramki-przed-push.test.mjs:227` (program nieistniejący → NIE SPRAWDZONO, nie CZERWONA), `:389` (K6: `frontend-v2-typecheck` deklaruje npm).
   - Po poprawce: `runGate({narzedzia:["bramki-no-such-tool-xyz"],…})` → `NIE SPRAWDZONO, brak narzedzia bramki-no-such-tool-xyz`; `runGate({polecenia:[["bramki-no-such-tool-xyz","--version"]]})` → `NIE SPRAWDZONO, brak polecenia bramki-no-such-tool-xyz (kod 127)`.

3. PRZYJMUJĘ. Zdanie w raporcie było nieprawdziwe. Zmierzone planem (`planGates(['rust-port/engine/src/bridge.rs'], map, realGraph)`): `git-diff-check, i18n-kod-en, bridge-contract-engine, engine-clippy, engine-testy, client-clippy, src-tauri-clippy`. `renderer-clippy` nie występuje.
   - Poprawka: `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/10-operator-r1.md:24` — zdanie brzmi teraz: „Dla `rust-port/engine/src/bridge.rs` plan dobiera m.in. `client-clippy` i `src-tauri-clippy` (client i src-tauri zależą od engine), zgodnie z Cargo.toml; `renderer-clippy` pojawia się dopiero przy zmianach w view-model.”
   - Kod narzędzia nie był zmieniany w tej pozycji, bo zachowanie było poprawne.

4. PRZYJMUJĘ. Zarzut trafny: workflow `code-language.yml` uruchamia `node --test tools/bramki-przed-push.test.mjs` (`.github/workflows/code-language.yml:47`), a mapa tego nie miała w `lokalne`.
   - Poprawka: `tools/bramki-przed-push.map.json:272`: `"lokalne": ["i18n-kod-en", "i18n-kod-en-testy", "bramki-testy"]`.
   - Test strukturalny, który by to złapał: `tools/bramki-przed-push.test.mjs:377` (K2: każdy pojedynczy krok `run: node --test <plik>` w workflow jest lokalną bramką tego workflow). Na kodzie sprzed poprawki test czerwieni się (zweryfikowane, patrz niżej).

## TESTY

- `node --test tools/bramki-przed-push.test.mjs`: przed poprawką 25/25; po poprawce **32/32** (dodano 7 testów).
- Te same nowe testy na selektorze i mapie z commita 435892878 (przywrócone po sprawdzeniu, `cmp` zgodny): **7 niepowodzeń** — testy `:153`, `:166`, `:177`, `:227`, `:369`, `:377`, `:389`. To dowodzi, że testy łapią zarzuty 1, 2 i 4.
- `git diff --check`: czysto (DIFFCHECK_OK).
- `node tools/i18n/check-new-code-en.mjs --mode warn --base HEAD`: 0 trafień; `node --test tools/i18n/check-new-code-en.test.mjs`: 60/60.
- `node tools/bramki-przed-push.mjs --base 435892878` (realny przebieg szybkich bramek wybranych dla tych zmian): bramki-testy ZIELONA (0,4 s real, 0,3 s user, 4 rdzenie, obciążenie 0,53), git-diff-check ZIELONA, i18n-kod-en ZIELONA; WYNIK: wszystkie wybrane bramki zielone, exit 0.
- Cargo: nie uruchamiano (zmiany nie dotykają crate'ów Rust; bramki cargo nie były wybrane). Nie powstał katalog `CARGO_TARGET_DIR` do usunięcia.
- Nie uruchamiano `npm` ani `frontend-v2-typecheck` (brak node_modules, zgodnie z dispatchem nie było potrzeby).

## BLOKADY

- Brak blokad technicznych.
- Uwaga dla Operatora r2 (nie blokada tej rundy): raport `10-operator-r1.md` podaje „25 testów” i „25/25” w punkcie ZMIANY i TESTY. Po tej poprawce są 32 testy. Aktualizacja należy do Operatora r2.
- Uwaga do decyzji Evaluatora: `"ogolna": true` przy regule `rust-port/**…` (i18n-kod-en) to interpretacja „lint języka po całym kodzie nie jest bramką testową pliku”. Jeśli Evaluator uzna inaczej, zmiana jest jednolinijkowa w mapie i testach.
- Pliki w raporcie „Bez bramki” to również pliki `.md` w `dyspozycje/` (np. raporty tematu). Tak działa reguła „sprawdz recznie, jesli to kod”, ale na każdym pushu z dokumentacją lista będzie zawierała te pliki.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/11-evaluator-r1.md` jest niezacommitowany (zostawiony przez Evaluatora). Nie dodawałem go do commita.

## RUNDY

1/5 (poprawka po FAIL, ten sam TEMAT i gałąź).

## NASTĘPNY KROK

Evaluator r2 na commicie tej rundy: sprawdzić dowody z tabeli odpowiedzi i ponownie uruchomić `node --test tools/bramki-przed-push.test.mjs` oraz `node tools/bramki-przed-push.mjs --plan --base 435892878`. Potem Operator r2 z aktualizacją liczb testów w raporcie Operatora, Final Control.

DEPLOY/PUSH: NIE WYKONANO
