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
Odczyty spoza frontend-v2 wykryte: 88 (locales/** 45, src-tauri/src/gpu3d/testdata 15, .github/workflows 12 w tym frontend-v2.yml, rust-port/engine/data 7, dyspozycje 7, rust-port/view-model/src 2). Niepokryte: 0 (po korekcie r1: 11 plików .github/workflows dodano do paths, patrz Korekta r1). Wywołania nierozstrzygnięte: 332 wystąpień w 74 plikach; każde ma cel odczytu i powód (283 wpisy w exceptions, korekta r1). Pliki zeskanowane: 450. Odniesienia do pinu gra/: 65 (git show/archive/ls-tree/cat-file w tej samej linii; patrz BLOKADY).
Zamknięcie kroków (dynamiczny replay): pełna sekwencja kroków frontend-v2.yml bez npm ci, pobrania pinów i instalacji Playwright, na katalogu worktree, pod strace (openat/stat/access, z procesami potomnymi). Odczyty z dysku spoza frontend-v2 w replay: 7 dyspozycje, 7 rust-port/engine/data (+ view-model 2), 13 testdata, locales/**. KOREKTA r1: pierwszy pomiar POMINĄŁ 11 plików .github/workflows/*.yml czytanych przez tools/check-dom-harness-ci.mjs (loadRepoInputs, readdirSync + readFileSync); wpisane do paths w korekcie. Korekta r2: loadRepoInputs czyta wszystkie 12 plików .github/workflows/*.yml (12 tekstów, w tym frontend-v2.yml), a krok 'Testy frontend-v2 (node --test)' czyta je przez check-dom-harness-ci.test.mjs (testy 'real repo' wywołują loadRepoInputs); nie 3 pliki, jak napisano w ocenie r1. Skaner statyczny obejmuje wszystkie te pliki; różnice: gen-*.cjs (skaner widzi je przez wejście do katalogu testdata, replay nie otwiera), a w replay wpisy katalogów-rodziców i sondy istnienia modułów (locales.ts itd.), które nie są odczytami plików.

## Zakres dla paths (F1)
Wybrano:
- src-tauri/src/gpu3d/testdata/** (cały katalog, zgodnie z F1),
- rust-port/engine/data/** (katalog: kroki czytają 7 plików; katalog obejmuje też przyszłe odczyty; cena to wyłącznie skutek opisany niżej),
- rust-port/view-model/src/diplo_list.rs i turn_events.rs (pojedyncze pliki),
- 7 plików dyspozycje/autobot/runs/R-RUSTPORT-P5-8-CITYPANEL-*/ (pojedyncze pliki; katalogu dyspozycji nie obejmowano, bo zmienia się często),
- .github/workflows/{actionlint,bridge-contract,cargo-locked,code-language,msrv,rust-engine,rust-lint,rust-renderer,tauri-gpu3d,tauri-windows-check,tauri-windows}.yml (korekta r1: pominięte w pierwszym pomiarze; pliki odczytywane przez loadRepoInputs).
- .github/workflows/frontend-v2.yml oraz src-tauri/frontend-v2/** (jak dotąd).
paths push i pull_request są identyczne (25 wpisów po korekcie r1; 14 przed nią); sprawdza to test.

Skutek (liczba uruchomień), korekta r1; ostatnie 100 commitów wip (origin/rust-port-wip/civ3-claude-20261220), policzone skryptem na tych commitach:
  - metoda A (100 ostatnich commitów bez merge, diff względem rodzica): stary zestaw uruchamia workflow w 8 commitach (poprzednie "6" nie odtwarza się); paths r1 (14 wpisów) w 8 i 0 dodatkowych; paths po korekcie (25 wpisów, z 11 plikami workflow) w 9, czyli 1 dodatkowe (98d20563ef8c, .github/workflows/rust-renderer.yml).
  - metoda B (100 ostatnich commitów first-parent, merge względem pierwszego rodzica): stary zestaw w 23; paths r1 w 23 i 0 dodatkowych; paths po korekcie w 36, czyli 13 dodatkowych (koszt CI wynikający z objęcia plików workflow; decyzja właściciela co do zakresu). Korekta r2: wcześniej podano 67 / 67 / 72 i +5, liczby nieodtwarzalne tą metodą; ponowny pomiar (rev-list --first-parent -n 100, diff względem pierwszego rodzica) daje 23 / 23 / 36, czyli +13.
  - paths r1 nie dotykają ani rust-port/engine/data/, ani testdata, ani dyspozycji w tych commitach; wniosek "0 dodatkowych" dotyczy wyłącznie paths r1.

## Strażnik (F2, F4)
- tools/check-frontend-ci-paths.mjs: statyczne zamknięcie od korzeni CI (wszystkie *.test.mjs w src/ i tools/, skrypty npm z `run:` i ich `npm run`, wejścia tsconfig, pliki wskazane przez skrypty i manifesty JSON). Odczyty: literały ścieżek względnych i z korzenia repo, wartości join/resolve/dirname/fileURLToPath/new URL liczone ze stałych (ROOT, REPO, `import.meta.url`, `const` w pliku; funkcje z node:path/node:url, nie Array#join ani Promise.resolve), prefiksy szablonów `dir/${x}` jako odczyt katalogu, katalog jako odczyt wszystkich plików w nim (poza przodkami frontendu). Katalog tymczasowy (tmpdir/mkdtemp) nie jest odczytem repo. gra/ jest traktowane jak pin (czytany przez git show/git archive).
- Nierozstrzygnięte wywołania (zmienne bez znanej wartości) są czerwone, chyba że plik ma wpis w check-frontend-ci-paths.exceptions.json z powodem (min. 40 znaków). Wpis bez dopasowania (stale) też jest czerwony. Zero odczytów = czerwone.
- Test w src-tauri/frontend-v2/tools/ jest zbierany przez istniejący krok "Testy frontend-v2 (node --test)" (find src tools), a strażnik i jego plik wyjątków leżą w src-tauri/frontend-v2/**, czyli w paths. Nie dodano kroku ani zmieniono kroków workflow.
- Czas testu na prawdziwym repo: 0,44 s (raport node --test).

## Testy i bramki (dispatch)
- node --test tools/check-frontend-ci-paths.test.mjs: 16/16 zielone w stanie przed korektą r1 (po r1: 27/27; po r2: 35/35) (glob, parsowanie paths, literały, argumenty, prawdziwe repo: push=PR i testdata w paths, pełne pokrycie odczytów; fixtury: odczyt spoza paths, join z ROOT/REPO, new URL, przodkowie nie są odczytami, nierozstrzygnięte bez wpisu i stale wpis, prefiks szablonu, mkdtemp, Array#join, push≠PR).
- Pełny krok "Testy frontend-v2" (74 pliki *.test.mjs, node --test): 669 testów, 668 zielonych, 0 czerwonych, 1 pominięty (stan commita c48938ad8; w replayu przed zmianą: 652 zielone, 0 czerwonych; po korekcie r1: 680 / 679 / 0 / 1; po korekcie r2: 688 / 687 / 0 / 1).
- node --test tools/bramki-przed-push.test.mjs: 44/44 (w tym K2: każda ścieżka workflow wybiera lokalną bramkę tego workflow).
- actionlint (wszystkie workflow): OK.
- tools/cargo-locked-check.mjs: workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0.
- git diff --check: OK (także na indeksie).
- tools/i18n/check-new-code-en.mjs --base 290eb9f81: 0 trafień, 745 dodanych linii w 3 plikach (stan commita c48938ad8 i cb70b9b84; na 361864d31: 1003 w 3 plikach; 0 trafień bez zmian).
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
1. Skaner jest heurystyczny. 332 wystąpienia wywołań (74 pliki) nie są rozstrzygane statycznie (parametry funkcji bez wartości, zmienne pętli, argumenty CLI, katalogi kopii i pinu). Korekta r1: każde ma wpis w exceptions z celem odczytu (cel) i powodem; cel jest sprawdzany względem paths (plik musi istnieć i być objęty paths; katalog - każdy plik w nim; gra/ zawsze czerwień). Sam cel nie jest dowodzony statycznie: to deklaracja z przeglądu kodu, a wartości pin/tmp/outside/none to znaczniki (tmp: katalog tymczasowy; pin: katalog z git archive/show; outside: poza repozytorium; none: nie czyta pliku).
2. Literały ścieżek są liczone jako odczyty, jeśli istnieją na dysku. Może to przeszacować (ciąg w danych testu, który wygląda jak ścieżka). Błąd w tym kierunku daje czerwień (nadmiarowy odczyt, trzeba dopisać paths lub wyjątek), nie zieloną bramkę.
3. gra/ jest pinem (korekta r1, zawężona w r2): odniesienie do gra/ jest pinem tylko wewnątrz listy argumentów wywołania git (execFile/spawn/exec, program git, słowo show/archive/ls-tree/cat-file; gitCallSpans), a nie przez sam fakt, że stoi w tej samej linii (r1: isGitCall); każdy inny odczyt gra/ z dysku jest czerwienią (odczyt, nie pin). Literały gra/ w zwykłym tekście nie są odczytami; ścieżka zbudowana z nich jest wywołaniem (wykrytym albo wpisanym w exceptions z celem).
4. Argumenty CLI podawane z zewnątrz (np. --wybrane) nie są analizowane; w CI są stałe lub pochodzą z manifestów FE.
5. Zmiana tego, co czyta CI, wymaga aktualizacji paths (i wyjątków) w tym samym PR; test to wymusza, ale nie zmienia zachowania workflow.
6. Konflikt atrybucji: dispatch żądał trailera "Co-Authored-By: Claude <noreply@anthropic.com>"; zastosowano atrybucję z kontekstu sesji (Claude Haiku 5.5), zgodnie z zasadą systemową. Drugi trailer (Claude-Session) jak w dispatchu.

## RUNDY
1/5 (runda 1). Bez FAIL, bez wracających poprawek.

## NASTĘPNY KROK
Evaluator (11-evaluator-r1.md) na commicie c48938ad8 i raporcie; następnie Obrona/Final Control. Integracja, merge, PR i push: wyłącznie po osobnej autoryzacji (dispatch: bez merge, PR, parity-v2, deployu).

DEPLOY/PUSH: NIE WYKONANO

## Korekta r1 (Obrona)

Zmiany względem tej rundy: (1) 11 plików .github/workflows/*.yml w paths obu wyzwalaczy i w mapie bramek (pkt 1 oceny); (2) domyślne wartości parametrów wiązane w skanerze (pkt 2); (3) wyjątki per wywołanie z celem odczytu, sprawdzanym względem paths (pkt 3); (4) ta korekta pomiaru (pkt 4); (5) liczby uruchomień z podaną metodą (pkt 6). Szczegóły i odpowiedzi na zarzuty: 12-obrona-r1.md.
