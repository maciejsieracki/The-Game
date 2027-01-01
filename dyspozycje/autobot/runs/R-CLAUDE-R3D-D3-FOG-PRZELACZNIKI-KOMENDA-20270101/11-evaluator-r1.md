# R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101 - raport Evaluatora, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101 (D3-83)
GOAL: Komenda mostu przełącza `fog_on` i `reveal_all_land` w `PlayableFogSession` 1:1 jak web `toggleDevFogFull` (`main.ts:13577`) i `toggleDevRevealAllLand` (`main.ts:13592`), pin `07d2fbd72`. Klawisze F/M zostają dla D2.

## ZMIANY/COMMIT

Oceniany commit: `13d81fdad7` (gałąź `claude-wip/d3-fog`), baza dispatchu `844e34b2b8`. Nie pushowano, nie mergowano.

Diff względem bazy: 9 plików, +367 / -2, `git diff --check` czysto. Wszystkie pliki w allowliście:
- `rust-port/engine/src/bridge.rs`, `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/tests/bridge_contract.rs`
- `src-tauri/frontend-v2/src/controller/`: `bridgeTypes.ts`, `bridgeTypes.typetest.ts`, `commands.ts`, `fogToggle.ts`, `fogToggle.test.mjs`
- `dyspozycje/autobot/runs/.../00-dispatch.md`

Poza allowlistą: brak. Nie dotknięto `gra/`, `WERSJE.md`, `playbook.json`, podpinania klawiszy, `src-tauri/src/`.

## K1 - tabela zachowań weba vs kod (sprawdzone samodzielnie na `07d2fbd72`)

- Stan początkowy `fogOn = true`, `revealAllLand = false` (`gra/src/main.ts:12801-12803`) zgodny z `PlayableFogSession` (`playable.rs:2095-2096`).
- F (`toggleDevFogFull`, `main.ts:13577-13588`): `fogOn = !fogOn`; `if (!fogOn) revealAllLand = false`. Zgodne z `toggle_dev_fog_full` (`playable.rs` ~2116-2122).
- M (`toggleDevRevealAllLand`, `main.ts:13592-13603`): `revealAllLand = !revealAllLand`; `if (revealAllLand) fogOn = true`. Zgodne z `toggle_dev_reveal_all_land` (`playable.rs` ~2125-2132).
- Zapis: `fogOn`/`revealAllLand` nie występują w żadnej ścieżce serializacji weba; przypisania resetujące są w `:9788` i `:46412`, bez zapisu. Rust nie wprowadza ich do `EngineState` ani do zapisu. Zgodne.
- Niemodelowane w silniku (świadomie, jak napisał Operator): toast, `refreshFog`, `updateHud`, `minimapPlaytestFogHooks`. To UI, zostaje dla D2.
- Niemodelowane i NIE opisane jako luka w komentarzach kodu: `if (galleryOn) return;` w obu funkcjach web (`main.ts:13578`, `:13593`). Patrz finding 2.

## Ocena kryteriów końca

- K1 (tabela zachowań weba): spełnione, tabela zgodna z kodem web; jedyny wyjątek to guard galerii (finding 2).
- K2 (komenda działa przez most): spełnione. Test `fog_switches_flip_through_the_bridge_and_answer_the_flags` przechodzi przez `EngineBridge::handle` z `sessionGeneration`, sprawdza `fogToggle`, brak `StateChanged`, odrzucenie bez sesji i bez generacji. Odpowiedź `fogToggle` ma camelCase `fogOn`/`revealAllLand`.
- K3 (testy zielone, mutacja czerwona): spełnione. Moja mutacja (M-on nie wymusza `fogOn`, `playable.rs` w `toggle_dev_reveal_all_land`) daje czerwony test: `tests/bridge_contract.rs:2706`, `toggle_dev_reveal_all_land: fogOn`, left false, right true. Po `git checkout` test zielony. Mutacja Operatora (F-off nie gasi reveal) nie była przeze mnie powtarzana.
- K4 (bramki): patrz sekcja TESTY.

## Ustalenia Evaluatora (ponowne uruchomienie samodzielnie w świeżym worktree `13d81fdad7`)

Komenda bramki `node tools/bramki-przed-push.mjs --base 844e34b2b8`: 11 bramek zielonych, 1 czerwona: `frontend-v2-testy-node`. Czerwona jest wyłącznie jedna asercja, `src/i18n/perf-report-pl-en.test.mjs` "PL: header, pl-PL date and build stamp": test używa `new Date().toLocaleDateString('pl-PL')`, a dzisiejsza data (2027-01-01) daje "1.01.2027" bez zera wiodącego. Plik testu nie jest w diffie tematu, więc to wada przed tematem (data-zależna), zgodnie z dispatchem nie jest wadą tematu. Bramki CI-only (msrv, tauri-windows, gpu3d, client) nie były uruchamiane lokalnie; bramka oznaczyła je jako NIE URUCHOMIONO.

Ustalenia wymagające poprawki (wszystkie w zakresie tematu, żadne nie zmienia zachowania):

1. `rust-port/engine/src/bridge.rs:1315-1329`: komentarz `R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224` (opisujący `diplo_list`) został wstawiony nad nowy `fn toggle_dev_fog` (linia 1319). W efekcie `fn diplo_list` (linia 1329) nie ma już swojego dokumentu, a dokument dyplomacji wisi nad `toggle_dev_fog`. Oczekiwana poprawka: przenieść blok `/// R-CLAUDE-R3D-D3-FOG-...` wraz z `fn toggle_dev_fog` nad linię komentarza dyplomacji (przed 1315), tak aby dokument dyplomacji wrócił do `fn diplo_list`.

2. `rust-port/engine/src/bridge.rs:318-325` (dokumenty `ToggleDevFogFull` / `ToggleDevRevealAllLand`) oraz `src-tauri/frontend-v2/src/controller/fogToggle.ts:4-7`: dokumenty mówią "1:1 jak web", ale web ignoruje F i M przy `galleryOn` (`main.ts:13578`, `:13593`), a silnik nie ma stanu galerii i przełącza bezwarunkowo. Oczekiwana poprawka: dopisać do dokumentu wariantów i do `fogToggle.ts` jednozdaniową informację, że guard `galleryOn` jest po stronie UI (D2) i że UI nie wysyła komendy w galerii. Alternatywnie zgłosić to do D2 jako warunek podpięcia klawiszy.

3. `rust-port/engine/src/bridge.rs:2563-2565` (ramię `EngineCommand::ToggleDevFogFull | ToggleDevRevealAllLand` w `execute` `CivEngineAdapter`): ramię jest nieosiągalne przez `handle` (komendy są przechwytywane wcześniej), ale wywołuje `self.toggle_dev_fog(&command)?`, czyli mutację stanu mgły poza ścieżką odpowiedzi. Gdyby ktoś kiedyś przekierował komendę przez `execute`, przełącznik zadziałałby bez `fogToggle` i bez sprawdzenia `sessionGeneration`. Oczekiwana poprawka: ramię zastąpić odrzuceniem `BridgeError::engine_rejected("toggle_dev_fog: handled before execute")`, jak w `MockEngineAdapter`, albo dopisać komentarz wyjaśniający nieosiągalność. (Nit.)

4. Stopka commita `13d81fdad7`: użyto `Co-Authored-By: Claude <model> <noreply@anthropic.com>` oraz `Claude-Session`. Dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>` BEZ nazwy modelu. Obie wersje pochodzą z różnych źródeł instrukcji, więc to decyzja orkiestratora, nie wada kodu. Jeśli wymagany jest zapis z dispatchu, trzeba zrobić `git commit --amend` przed integracją (co zmieni SHA i wymusi ponowne sprawdzenie bramki).

Nie są wadami tematu: test braku sesji nie rozróżnia, czy odrzuca brak sesji czy brak `sessionGeneration` (oba zwracają `EngineRejected`); to luka pokrycia, nie błąd.

## TESTY (uruchomione przez Evaluatora w `/tmp/claude-0/s/895838939024/scratchpad/kontrola/eval-ACZNIKI-KOMENDA-20270101-r1`, usunięty na końcu, target usunięty)

- `cargo +1.88.0 test --locked --test bridge_contract` (engine): 71 passed, 0 failed.
- `cargo +1.88.0 test --locked --lib` (engine): 281 passed, 0 failed.
- `cargo +1.100.1 fmt --check` (engine): czysto.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` (engine): czysto.
- `cargo +1.88.0 check --locked` (engine): OK.
- `cargo +1.88.0 test --locked` (view-model): OK.
- `npm ci` w `src-tauri/frontend-v2` (worktree): OK, 0 vulnerabilities.
- `npm run typecheck` (tsc --noEmit): OK.
- `npm run check`: OK (wszystkie weryfikatory zielone).
- `node --test src/controller/fogToggle.test.mjs`: 3/3.
- `node --test src/controller/*.test.mjs`: 311/311.
- `git diff --check 844e34b2b8 13d81fdad7`: czysto.
- `node tools/bramki-przed-push.mjs --base 844e34b2b8`: zielone git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, engine-inputs-clippy; czerwona frontend-v2-testy-node (1 z 1018, perf-report-pl-en, data-zależna, patrz wyżej).
- Nie uruchomiono (poza zakresem zmian lub CI-only): testy src-tauri (`src-tauri/src/` nie zmienione; frontend typecheck OK), clippy view-model i src-tauri, testy client/renderer, gpu3d.

## BLOKADY

- Brak twardej blokady tematu.
- Czerwona `frontend-v2-testy-node` (perf-report-pl-en, data-zależna) jest poza tematem i występuje niezależnie od diffu tematu; Final Control potwierdza przeciw bazie `844e34b2b8` (plik testu nietknięty).
- Decyzja orkiestratora: stopka commita (finding 4).

## RUNDY

1/10. Ostatni werdykt: PASS-WITH-NOTES. Zalecana runda poprawkowa Operatora na findings 1-3 (czysto dokumentacyjno-strukturalne) i decyzja w sprawie findings 4.

## NASTĘPNY KROK

Operator (runda 2): poprawić findings 1-3 na tym samym ID; ewentualnie decyzja orkiestratora w sprawie stopki (finding 4). Potem ponowna ocena Evaluatora i Final Control. D2 (klawisze F/M, toast, podpięcie `sendFogToggle`) pozostaje odblokowany dopiero po integracji.

DEPLOY/PUSH: NIE WYKONANO
