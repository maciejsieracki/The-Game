# 10-operator-r1 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: Zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość.
ZMIANY/COMMIT: commit c48938ad87042ca773fa9cc5a3c7f0edced8c5b5 (gałąź claude-wip/d5-frontend-sciezki, baza 290eb9f81); raport w osobnym commicie tej gałęzi (SHA końcowy w polu commit odpowiedzi StructuredOutput).
  Allowlista (commit c48938ad8, 5 plików):
  - .github/workflows/frontend-v2.yml (tylko paths obu wyzwalaczy oraz komentarz nad `"on":`; bez zmian kroków)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs (nowy: skaner zamknięcia kroków + sprawdzenie pokrycia)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs (nowy: 16 testów, w tym mutacje i fixtury)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json (nowy: jawne wpisy nierozstrzygniętych wywołań z powodem)
  - tools/bramki-przed-push.map.json (nowe ścieżki -> bramka frontend-v2-typecheck; tools/bramki-przed-push.test.mjs bez zmian)
  Nie zmieniono: gra/, istniejących testów frontendu, kroków instalacji Playwright, pinów weba, package.json, WERSJE.md.

## Pomiar PRZED (ten sam skaner, stary tekst workflow z ec9250ef0)
Odczyty spoza src-tauri/frontend-v2 wykryte w zamknięciu kroków CI i NIE objęte paths: 26.
- dyspozycje, 7 plików: K01A-Q1 r3-logi/odroczone.json, K01A-Q1 r3-logi/pomiar-r2.json, K05A-Q1 r3-logi/wybrane.json, K06A-Q1 r2-logi/wybrane.json, K06B-Q1 r2-logi/wybrane.json, K07A-Q1 r3-logi/wybrane.json, K08A-Q1 r1-logi/wybrane.json (czyta npm run check -> verify-repin-ui2-copies -> repin-ui2g-kblocks-manifest.json -> verify-k*-copies / run-k01a).
- rust-port/engine/data, 5 plików: buildings.json, civs.json, e-start-params.json, units.json (tools/dom-harness/i18n-dto-marker-*.ts, harness:i18n/typecheck:harness), derived/ulepszenia-reguly.json (tools/i18n-tile-resource-keys.test.mjs). Już były w paths: ui-params.json, terrain-improvements.json.
- rust-port/view-model/src: diplo_list.rs (src/controller/diploList.test.mjs), turn_events.rs (src/controller/turnEvents.test.mjs).
- src-tauri/src/gpu3d/testdata, 12 plików: 10 JSON (arrival, battle-keys, city-attack, city-pick, key-layouts, map-click, map-keys, map-press, siege-end, state-event; czytane przez testy src/) oraz gen-key-layouts.cjs i gen-map3d-input.cjs (skaner widzi je przez wejście do katalogu z prefiksem dynamicznym). Już były w paths: ui-focus.json, main-keys.json, map3d-input.json.

## Pomiar PO (ten sam skaner, nowy workflow)
Odczyty spoza frontend-v2 wykryte: 77 (w tym locales/** już objęte). Niepokryte: 0. Wywołania nierozstrzygnięte: 332 w 74 plikach, wszystkie z wpisem w exceptions (z powodem). Pliki zeskanowane: 449. Odniesienia do pinu gra/: 72 (nie są odczytami z dysku, patrz BLOKADY).
Zamknięcie kroków (dynamiczny replay): pełna sekwencja kroków frontend-v2.yml bez npm ci, pobrania pinów i instalacji Playwright, na katalogu worktree, pod strace (openat/stat/access, z procesami potomnymi). Odczyty z dysku spoza frontend-v2 w replay: 7 dyspozycje, 7 rust-port/engine/data (+ view-model 2), 13 testdata, locales/**. Skaner statyczny obejmuje wszystkie te pliki; różnice: gen-*.cjs (skaner widzi je przez wejście do katalogu testdata, replay nie otwiera), a w replay wpisy katalogów-rodziców i sondy istnienia modułów (locales.ts itd.), które nie są odczytami plików.

## Zakres dla paths (F1)
Wybrano:
- src-tauri/src/gpu3d/testdata/** (cały katalog, zgodnie z F1),
- rust-port/engine/data/** (katalog: kroki czytają 7 plików; katalog obejmuje też przyszłe odczyty; cena to wyłącznie skutek opisany niżej),
- rust-port/view-model/src/diplo_list.rs i turn_events.rs (pojedyncze pliki),
- 7 plików dyspozycje/autobot/runs/R-RUSTPORT-P5-8-CITYPANEL-*/ (pojedyncze pliki; katalogu dyspozycji nie obejmowano, bo zmienia się często),
- .github/workflows/frontend-v2.yml oraz src-tauri/frontend-v2/** (jak dotąd).
paths push i pull_request są identyczne (14 wpisów); sprawdza to test.

Skutek (liczba uruchomień): z ostatnich 100 commitów wip (origin/rust-port-wip/civ3-claude-20261220): stary zestaw uruchamiał workflow w 6 commitach; nowe ścieżki dodają 0 dodatkowych uruchomień (żaden z tych 100 commitów nie dotyka rust-port/engine/data/, src-tauri/src/gpu3d/testdata/, dyspozycje ani diplo_list.rs/turn_events.rs).

## Strażnik (F2, F4)
- tools/check-frontend-ci-paths.mjs: statyczne zamknięcie od korzeni CI (wszystkie *.test.mjs w src/ i tools/, skrypty npm z `run:` i ich `npm run`, wejścia tsconfig, pliki wskazane przez skrypty i manifesty JSON). Odczyty: literały ścieżek względnych i z korzenia repo, wartości join/resolve/dirname/fileURLToPath/new URL liczone ze stałych (ROOT, REPO, `import.meta.url`, `const` w pliku; funkcje z node:path/node:url, nie Array#join ani Promise.resolve), prefiksy szablonów `dir/${x}` jako odczyt katalogu, katalog jako odczyt wszystkich plików w nim (poza przodkami frontendu). Katalog tymczasowy (tmpdir/mkdtemp) nie jest odczytem repo. gra/ jest traktowane jak pin (czytany przez git show/git archive).
- Nierozstrzygnięte wywołania (zmienne bez znanej wartości) są czerwone, chyba że plik ma wpis w check-frontend-ci-paths.exceptions.json z powodem (min. 40 znaków). Wpis bez dopasowania (stale) też jest czerwony. Zero odczytów = czerwone.
- Test w src-tauri/frontend-v2/tools/ jest zbierany przez istniejący krok "Testy frontend-v2 (node --test)" (find src tools), a strażnik i jego plik wyjątków leżą w src-tauri/frontend-v2/**, czyli w paths. Nie dodano kroku ani zmieniono kroków workflow.
- Czas testu na prawdziwym repo: 0,44 s (raport node --test).

## Testy i bramki (dispatch)
- node --test tools/check-frontend-ci-paths.test.mjs: 16/16 zielone (glob, parsowanie paths, literały, argumenty, prawdziwe repo: push=PR i testdata w paths, pełne pokrycie odczytów; fixtury: odczyt spoza paths, join z ROOT/REPO, new URL, przodkowie nie są odczytami, nierozstrzygnięte bez wpisu i stale wpis, prefiks szablonu, mkdtemp, Array#join, push≠PR).
- Pełny krok "Testy frontend-v2" (74 pliki *.test.mjs, node --test): 669 testów, 668 zielonych, 0 czerwonych, 1 pominięty (w replayu przed zmianą: 652 zielone, 0 czerwonych).
- node --test tools/bramki-przed-push.test.mjs: 44/44 (w tym K2: każda ścieżka workflow wybiera lokalną bramkę tego workflow).
- actionlint (wszystkie workflow): OK.
- tools/cargo-locked-check.mjs: workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0.
- git diff --check: OK (także na indeksie).
- tools/i18n/check-new-code-en.mjs --base 290eb9f81: 0 trafień, 745 dodanych linii w 3 plikach.
- npm run typecheck: OK. npm run check: OK (verify-repin-*, verify-port-completeness).
- Cargo: nie uruchamiano kompilacji (bramki bez cargo build); nie tworzono katalogu CARGO_TARGET_DIR, więc nie było czego usuwać.
- Worktree frontend: npm ci wykonano w src-tauri/frontend-v2 worktree (node_modules nieśledzone, zignorowane przez .gitignore).

## Mutacje (F3), na kopiach, oryginały przywrócone (cmp OK)
- M1: usunięcie wpisu src-tauri/src/gpu3d/testdata/** z obu list -> strażnik czerwony, 15 naruszeń dotyczących src-tauri/src/gpu3d/testdata (13 plików JSON + 2 gen-*.cjs), CLI; test "mutation: removing the testdata directory" zielony (wykrywa to).
- M2: lista pull_request bez locales/** -> "paths of push and pull_request differ" + 1 naruszenie (czerwony).
- M3: nowy odczyt istniejącego pliku spoza paths (rust-port/renderer/src/camera.rs) w src/controller/cityPick.test.mjs -> "read outside the paths" (czerwony, 1 naruszenie).
- Dodatkowo fixtury testów pokrywają odczyt nowego pliku w teście frontendu.

## Pozostałe kryteria
- F5: map bramek zgodna z workflow; test K2 zielony (44/44).
- F6: przebieg CI po pushu przez dział: NIE WYKONANO. Nie jest to powód DECISION_REQUIRED.

## BLOKADY / ograniczenia (jawnie)
1. Skaner jest heurystyczny. 332 wywołania (74 pliki) nie są rozstrzygane statycznie (parametry funkcji, zmienne pętli, argumenty CLI, katalogi kopii i pinu); są przyjęte jako wyjątki z powodem do przeglądu. Wpis w exceptions nie jest dowodem, że odczyt nie wychodzi poza paths. Zmiana takiego wywołania czerwieni test (dopasowanie wywołań w pliku), więc wymusza przegląd.
2. Literały ścieżek są liczone jako odczyty, jeśli istnieją na dysku. Może to przeszacować (ciąg w danych testu, który wygląda jak ścieżka). Błąd w tym kierunku daje czerwień (nadmiarowy odczyt, trzeba dopisać paths lub wyjątek), nie zieloną bramkę.
3. gra/ jest pinem: odczyty przez git show/git archive nie są liczone (72 odniesienia). Odczyt gra/ z dysku nie zostałby wykryty jako odczyt; obecny kod takiego nie ma (replay nie pokazał żadnego).
4. Argumenty CLI podawane z zewnątrz (np. --wybrane) nie są analizowane; w CI są stałe lub pochodzą z manifestów FE.
5. Zmiana tego, co czyta CI, wymaga aktualizacji paths (i wyjątków) w tym samym PR; test to wymusza, ale nie zmienia zachowania workflow.
6. Konflikt atrybucji: dispatch żądał trailera "Co-Authored-By: Claude <noreply@anthropic.com>"; zastosowano atrybucję z kontekstu sesji (Claude Haiku 5.5), zgodnie z zasadą systemową. Drugi trailer (Claude-Session) jak w dispatchu.

## RUNDY
1/5 (runda 1). Bez FAIL, bez wracających poprawek.

## NASTĘPNY KROK
Evaluator (11-evaluator-r1.md) na commicie c48938ad8 i raporcie; następnie Obrona/Final Control. Integracja, merge, PR i push: wyłącznie po osobnej autoryzacji (dispatch: bez merge, PR, parity-v2, deployu).

DEPLOY/PUSH: NIE WYKONANO
