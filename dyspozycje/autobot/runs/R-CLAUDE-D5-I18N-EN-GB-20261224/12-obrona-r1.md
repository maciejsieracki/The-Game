# 12-obrona-r1 — R-CLAUDE-D5-I18N-EN-GB-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-GB-20261224
GOAL: każdy angielski tekst widoczny dla gracza ma pisownię brytyjską, a krótki test pilnuje tego w nowych tekstach.
BAZA: 97e91b8b062ec6ae185d23fce98058e8fdf39147 (ocena Evaluatora r1, FAIL)
ZMIANY/COMMIT:
- commit poprawek kodu `d6c063771` (4 pliki, 38+/38-): `src-tauri/frontend-v2/src/controller/newGameCatalog.ts`, `src-tauri/frontend-v2/src/controller/newGameQueries.ts`, `src-tauri/frontend-v2/src/controller/newGameCatalog.test.mjs`, `src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json`;
- ten raport w osobnym commicie na gałęzi `claude-wip/d5-en-gb` (plik `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-GB-20261224/12-obrona-r1.md`);
- Rust: bez zmian; `locales/en`, `locales/pl`, `gra/`: bez zmian w tej rundzie;
- `11-evaluator-r1.md` pozostaje niezacommitowany (plik Evaluatora, nie dotykany przez Obronę).

## 1. Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ. Zarzut trafny; Operator w G3 zapisał błędnie „nie znaleziono zaszytych widocznych literałów”.
   - Dowód ścieżki widoczności: `src-tauri/frontend-v2/src/ui/newGameFlow.ts:2591-2594` ustawia `errorText.textContent = t('ng-load-error', { message })` z `message = error.message`; `locales/en/newgame.ftl:24`: `ng-load-error = Could not read the start data from the engine: { $message }`. Komunikat Error trafia więc na ekran gracza.
   - Poprawka (prozą, bez identyfikatorów): `civilization` → `civilisation`, `catalog` → `catalogue` w 14 komunikatach w `newGameCatalog.ts` (linie 176, 214, 217, 221, 224, 226, 310, 410, 420, 422, 428, 432, 546, 552) i w 16 komunikatach w `newGameQueries.ts` (linie 94, 124, 132, 135, 138, 142, 146, 150, 154, 158, 162, 166, 174, 181, 189, 194). Komunikat pozostaje ze stałym prefiksem `get_new_game_catalog:` (nazwa polecenia IPC, identyfikator).
   - Identyfikatory bez zmian: `civilizationId`, `civilizationName` (np. `newGameCatalog.ts:217`), `civKey`, `civMatrixProfile`, `civAvailableAtEpoch`, `civAvailabilityBatch`, `get_new_game_catalog`, `catalogFromResponse`, `NewGameCatalogDto`.
   - Komentarze (`/** … Rust new-game catalog … */`, np. `newGameCatalog.ts:2` i `:95`) nie są tekstem gracza i nie zostały zmienione.
   - Testy zsynchronizowane: `newGameCatalog.test.mjs:602` (`/unexpected civilisation availability result/`), `:631` (`/get_new_game_catalog: invalid civilisation matrix/`), `:666`, `:667`, `:668`, `:669` (`/… civilisation availability batch result/`), `:673` (`/invalid civilisation availability batch input/`). `newGameQueries.test.mjs` nie wymagał zmiany: jego asercje (`/matrix profile/`, `/world query/`, `/no complete/`, `/not loaded/`, `/preview is unavailable/`) dopasowują fragmenty, których zmiana nie dotyczy.
   - Kontrola: `grep` po `src/` w literałach tekstowych nie znajduje już prozy z formą US w komunikatach nowej gry. Pozostałe trafienia to nazwy testów, klucze, pola JSON (`'defense'` w `src/controller/fieldPower.ts:43`, to nazwa pola; tekst gracza dla tego błędu idzie przez `err-field-power-fields` w `locales/en/ui-errors.ftl:4`, już w brytyjskiej pisowni „defence”).
   - Test: patrz sekcja 2 (`newGameCatalog.test.mjs` 22/22 razem z `newGameQueries.test.mjs`, pełna pętla 79/79).

2. PRZYJMUJĘ (wypisanie w raporcie; bez zmiany kodu Rust, zgodnie z zarzutem i allowlistą). Poniżej jawna lista tekstów EN z „civilization”/„catalog” w Rust, poza allowlistą. Powód braku zmiany: allowlista dopuszcza w Rust wyłącznie testy wprost porównujące tekst EN; kod produkcyjny jest poza zakresem tego tematu. Lista (commit bazowy `97e91b8b0`, plik:linia):
   - `rust-port/engine/src/bridge.rs:643` — `"get_new_game_catalog: embedded civs.json contains no civilizations"` (kod produkcyjny, przed `#[cfg(test)]` na :2475);
   - `rust-port/engine/src/bridge.rs:735` — `"new_game_catalog: civs.json contains no civilizations"` (produkcja);
   - `rust-port/engine/src/bridge.rs:757` — `"new_game_catalog: city-names-pools.json is missing civilization keys: {}"` (produkcja); test porównujący ten tekst EN: `rust-port/engine/src/bridge.rs:2656` (`starts_with("new_game_catalog: city-names-pools.json is missing civilization keys:")`), w module testowym od :2475 — dozwolony przez allowlistę wyjątek, ale NIE zmieniany w tej rundzie; zmiana :757 wymagałaby zmiany :2656 w tym samym temacie Rust;
   - `rust-port/engine/src/bridge.rs:1060` — `"get_new_game_catalog: this adapter does not provide the Rust catalog"` (produkcja, „catalog”);
   - `rust-port/engine/src/bridge.rs:2313` — `"get_new_game_catalog: mock adapter does not provide the Rust catalog"` (produkcja, adapter mock, „catalog”);
   - `rust-port/engine/src/domain/types.rs:77` — `"civilization {id} already exists"`; `:84` — `"civilization references city {id} more than once"`; `:90` — `"civilization references unit {id} more than once"`; `:94` — `"civilization references unknown city {id}"`; `:97` — `"civilization references unknown unit {id}"`; `:103` — `"city {city} is not owned by civilization {civilization}"`; `:107` — `"unit {unit} is not owned by civilization {civilization}"`; `:294` — `entity: "civilization"` (`CivilizationDto::validate`). Cały `types.rs` nie zawiera `#[cfg(test)]`, więc to kod produkcyjny.
   - Nieobjęte listą (nie są prozą EN widoczną jako tekst): identyfikatory (`DuplicateCivilization`, `civilization_id`, `civilization:` pola), klucze JSON (`"armor"`), nazwy testów i etykiety `catalog-*` w testach. Szerszy `git grep` po `rust-port/*.rs` daje 169 trafień na te słowa; większość to powyższe kategorie.
   - Nie zbadano w tej rundzie, czy powyższe teksty Rust trafiają na ekran gracza (BridgeError / ValidationError); nie ma to wpływu na tę zmianę, bo Rust nie został zmieniony. Ewentualna poprawka wymaga osobnego tematu (Rust, z aktualizacją :2656).

3. PRZYJMUJĘ. Zarzut trafny; naprawione.
   - `src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json:104`, pole `dowod`: `EN baseline „Stone Age — civilisations available: 15”.` (wcześniej `civilizations`). Walidacja JSON: `JSON.parse` OK.
   - Test `tools/dom-harness/i18n-dto-marker.test.mjs:40` (`wizard.includes('Stone Age — civilisations available: 15')`) przechodzi: `node --test tools/dom-harness/i18n-dto-marker.test.mjs tools/i18n-plural-odmiana.test.mjs` → 10/10 pass.

## 2. Korekta raportu Operatora

- Zdanie G3 w `10-operator-r1.md` („nie znaleziono zaszytych widocznych literałów z formami amerykańskimi”) jest BŁĘDNE. Komunikaty `Error` w `newGameCatalog.ts` i `newGameQueries.ts` są widoczne dla gracza przez `ng-load-error` (dowód w pkt 1). Stan G3 po tej rundzie: poprawione prozą w obu plikach i zsynchronizowane testy; Rust wypisany w pkt 1.2 (nie zmieniany).
- Zdanie G3 o „civilizations” w `i18n-dto-marker.test.mjs:45` (tytuł testu, nie tekst gracza) pozostaje bez zmian; to nazwa testu.

## 3. Bramki po poprawkach (świeży stan `d6c063771`, worktree `wt-en-gb`, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`)

| Bramka | Wynik |
|---|---|
| `npm run typecheck` (w `src-tauri/frontend-v2`) | rc 0 |
| `npm run check` | rc 0 |
| `npm run test:i18n` | 7/7 pass, rc 0 |
| `node --test src/controller/newGameCatalog.test.mjs src/controller/newGameQueries.test.mjs` | 22/22 pass |
| `node --test tools/dom-harness/i18n-dto-marker.test.mjs tools/i18n-plural-odmiana.test.mjs` | 10/10 pass |
| `npm run harness:i18n` | WYNIK: PASS, rc 0 |
| `npm run harness:i18n:mutate` | rc 0; M22, M28–M32 CZERWONE (oczekiwane), końcówka logu potwierdza M31, M32 |
| `npm run harness:newgame` | rc 0; `run-repin-ui2f-baza: oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0` |
| `node --test` wszystkich 79 plików `*.test.mjs` (lista: `scratchpad/en-gb-r2-testfiles.txt`) | 79/79 rc 0, 0 niepowodzeń (wynik: `scratchpad/en-gb-r2-alltests.tsv`) |
| `node tools/i18n/check-new-code-en.mjs --base 7ad1707bbed9eaf22910e412b9037ff3f5ac9bd5 --head HEAD --mode error` (z katalogu głównego repo) | `new-code-en: 0 hit(s); 98 in-scope added line(s) in 6 file(s) checked`, rc 0 |
| `node --test ../../tools/i18n/check-new-code-en.test.mjs` (z `src-tauri/frontend-v2`) | 60/60 pass |
| `git diff --check 97e91b8b0 HEAD` oraz `git diff --cached --check` przed commitem | rc 0 |

Nie powtórzono w tej rundzie: `cargo +1.100.1 test --locked` (w `rust-port/i18n`; brak zmian w Rust), repin ui2c/ui3b/ui3c/ui3d (zmiany dotyczą wyłącznie tekstów komunikatów w ścieżce błędu, nie wartości porównywanych przez repin; wynik z raportu Operatora bez zmian w tej rundzie — do oceny przez Evaluatora r2, jeśli uzna za konieczne). Stan CI po pushu: NIE WYKONANO (G6).

## 4. Uwagi

- Trailer commitu: zgodnie z atrybucją sesji w system-reminder commit `d6c063771` i ten raport mają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Dispatch podaje wiersz `Co-Authored-By: Claude <noreply@anthropic.com>`. Rozbieżność jest taka sama jak w raporcie Operatora; do rozstrzygnięcia przez orkiestratora (nie jest to decyzja właściciela tematu).
- Worktree `wt-en-gb` nie został usunięty; `CARGO_TARGET_DIR` nie był tworzony w tej rundzie.
- Logi bramek: `/tmp/claude-0/s/978716030049/scratchpad/en-gb-r2-*.log`.

## 5. Blokady

Brak. Żaden zarzut nie wymaga decyzji właściciela: punkt 1 i 3 rozstrzygnięte w pliku/teście, punkt 2 wypisany (zmiana Rust jest poza tym tematem, z uzasadnieniem w pkt 1.2).

RUNDY: 1/5 (Obrona r1; werdykt wraca do Evaluatora r2)
NASTĘPNY KROK: Evaluator r2 na commicie `d6c063771` i tym raporcie `12-obrona-r1.md`; następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
