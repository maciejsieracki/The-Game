# 15-evaluator-r2 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: Zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość.
ZMIANY/COMMIT: Ocena commita 2886ad4c8bd7723456706bfd51d36d7209b09bec (gałąź claude-wip/d5-frontend-sciezki, baza 290eb9f81). Diff względem bazy: 10 plików: .github/workflows/frontend-v2.yml (tylko blok `on:`/paths; kroki bez zmian), tools/bramki-przed-push.map.json, src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs (guard), src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs (test, 35 testów), src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json (291 wpisów w 78 plikach), raporty w runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/ (00, 10, 11, 12, 14). Wszystkie pliki mieszczą się w allowliście dispatchu. Żadnego pliku gra/, pinów ani kroków workflow nie zmieniono. Kodu nie poprawiałem, nie commitowałem, nie pushowałem. Worktree oceny (eval-RONTEND-SCIEZKI-20261224-r2) usunięty na końcu.

## Kryteria końca (binarnie)

- F1 (paths identyczne, katalogi, liczby): PASS-WITH-NOTES. Zestaw paths push i pull_request identyczny (25 wpisów, runCheck: brak błędu „paths of push and pull_request differ”). Zawiera src-tauri/src/gpu3d/testdata/** i rust-port/engine/data/** w całości. Liczby kosztu: patrz pkt 3 (nit).
- F2 (test czerwieni się przy odczycie spoza paths; nic nie pomijane po cichu): FAIL. Patrz pkt 1 (ważne).
- F3 (mutacje): PASS. Zmierzone w worktree oceny (kopie, potem przywrócone; git status czysty):
  - M1: usunięcie src-tauri/src/gpu3d/testdata/** z obu triggerów -> exit 1, 45 naruszeń.
  - M2: usunięcie rust-port/engine/data/** tylko z push -> exit 1 (odczyt spoza paths: rust-port/engine/data/units.json przez i18n-dto-marker-entry.ts:14 oraz „paths of push and pull_request differ”).
  - M3: w src-tauri/frontend-v2/src/controller/cameraFocus.test.mjs dopisany odczyt 'tools/cargo-locked-check.mjs' -> exit 1 („read outside the paths … (read by …cameraFocus.test.mjs:274)”).
  - Różnica push/PR jest wykrywana (M2).
- F4 (test w istniejącym kroku CI, strażnik i wyjątki w paths): PASS. Krok „Testy frontend-v2 (node --test, wszystkie *.test.mjs)” uruchamia find src tools; strażnik i jego exceptions leżą w src-tauri/frontend-v2/** (w paths). Nie ma dodatkowych pobrań. Przebieg kroku odtworzony w worktree oceny (node --test na tej samej liście plików, pod strace): 688 testów, 687 zielonych, 0 czerwonych, 1 pominięty, exit 0.
- F5 (map i test mapy zgodne z workflow, lokalne bramki dobierają się jak CI): PASS-WITH-NOTES. Pkt 4 (nit).
- F6 (przebieg CI po pushu): NIE WYKONANO (nie jest powodem DECISION_REQUIRED).

## Pomiar (własny, w świeżym worktree na 2886ad4c8)

- Statyczny skaner (node tools/check-frontend-ci-paths.mjs): exit 0; files scanned 450; reads outside frontend-v2: 88 (wszystkie w paths); pin refs gra/: 65; unresolved: 352 (wszystkie z wpisem).
- Dynamiczny pomiar: strace -f (openat/statx/newfstatat/access) nad całym krokiem testów frontend-v2. Sparowane wywołania unfinished/resumed. Poza src-tauri/frontend-v2 udane odczyty 102 ścieżek: 65 gra/ (wyłącznie access F_OK, zero otwarć treści z working tree), 37 pozostałych (pliki: locales/*.ftl, rust-port/engine/data/*, rust-port/view-model/src/*.rs, src-tauri/src/gpu3d/testdata/*, dyspozycje/.../r3-logi/*.json, .github/workflows/*.yml; katalogi: locales, rust-port, src-tauri, src-tauri/src/gpu3d/testdata, src-tauri/frontend-v2). Wszystkie pliki z pomiaru dynamicznego są w zbiorze statycznym; poza gra/ żaden odczyt pliku nie jest spoza paths. Część plików (locales/*.ftl, gen-*.cjs) jest czytana przez readdir całego katalogu, więc w strace widać katalog, nie pliki.
- Lokalne bramki i weryfikacje:
  - node --test tools/check-frontend-ci-paths.test.mjs: 35/35.
  - node --test tools/bramki-przed-push.test.mjs (root): 44/44.
  - actionlint .github/workflows/*.yml: exit 0.
  - node tools/cargo-locked-check.mjs: naruszeń=0.
  - git diff --check 290eb9f81 2886ad4c8: OK.
  - tools/i18n/check-new-code-en.mjs --base 290eb9f81 --head 2886ad4c8: 0 trafień (mode=warn; 1250 dodanych linii w 3 plikach).
  - npm ci (src-tauri/frontend-v2, w worktree oceny): OK.
  - npm run typecheck: exit 0.
  - npm run check: exit 0 (verify-pin-copies, verify-repin-ui2/ui3/r4-exclusions, verify-port-completeness, check-no-logic-imports: OK).
- Harnessy Playwright (harness:mapa-duza, harness:newgame) nie uruchamiane (wymagają Chromium; poza bramkami dispatchu).

## Ustalenia

1. [ważne, F2] src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs:535 — `if (!isTemplate && splitConcat(arg).length === 1) continue;` pomija po cichu każdy pierwszy argument API plików będący zwykłą nazwą (zmienną) bez znanej wartości; nie trafia do unresolved, więc wymaga wpisu z celem i powodem tylko wtedy, gdy wywołanie jest konstruktorem ścieżki. Stała zbudowana bez builder-a (np. array join) też nie trafia do unresolved.
   Repro (zweryfikowany): plik testowy w src-tauri/frontend-v2/tools/ z treścią
   `const target = ['..', '..', 'tools', 'cargo-locked-check.mjs'].join('/'); test('probe', () => { readFileSync(target, 'utf8'); });`
   -> guard: exit 0, „check-frontend-ci-paths: ok”; test: pass; realny odczyt tools/cargo-locked-check.mjs, którego tools/ nie jest w paths. Drugi wariant (`const file = \`${base}/tools/cargo-locked-check.mjs\`; readFileSync(file)`, base nieznany) też daje exit 0.
   Operator r2 sam to przyznaje (BLOKADY 1): 114 wywołań w 45 plikach nie są sprawdzane. Dispatch wymaga, by taka ścieżka czerwieniła albo miała jawny wpis z powodem; „nie wolno jej po cichu pominąć”. Kryterium F2 jest więc niespełnione.
   Oczekiwana poprawka: (a) argument API plików, którego wartości nie da się ustalić (nazwa bez znanej wartości, stała z nieznaną częścią, konstrukcja nie-builder), ma trafiać do unresolved, czyli wymagać wpisu z celem i powodem albo czerwienić; (b) dodać do testu fixturę tego przypadku (czerwień bez wpisu, zielono z wpisem); (c) wpisy dla 114 wywołań albo przepisanie na jawne ścieżki; (d) ponowić pomiar statyczny i dynamiczny i zapisać wynik w raporcie.

2. [nit, F1/F2 pogranicze] Dynamiczne sondy istnienia plików gra/ w working tree: 65 plików, wyłącznie access F_OK (zero O_RDONLY), z procesów weryfikatorów manifestów (np. ścieżki tools/repin-ui3-manifest.json). Skaner klasyfikuje wartości JSON zaczynające się od gra/ jako pin (scanSource, isJson, classify(..., true)), więc nie są odczytami. Ryzyko: zmiana (usunięcie) pliku w gra/ nie uruchomi workflow, a może zmienić gałąź weryfikatora. Oczekiwana poprawka: udokumentować w exceptions/komentarzu, że to sondy istnienia, albo zaliczać je do odczytów; dodać asercję testową, że żaden odczyt treści gra/ z working tree nie występuje.

3. [nit, F1] Liczby kosztu CI. Mój pomiar (git rev-list --first-parent -n 100 origin/rust-port-wip/civ3-claude-20261220; diff względem pierwszego rodzica; globy push 8 -> 25): 24 -> 38 uruchomień, czyli +14. Raport r2 podaje 23 -> 36 (+13). Różnica jest jednego commita w każdej z kolumn. Oczekiwana poprawka: podać dokładną metodę (rename detection, merge) i wynik zgodny z powtórzeniem.

4. [nit, F5] Lokalne bramki dla nowych ścieżek: wszystkie 25 globów paths wybiera frontend-v2-typecheck (sprawdzone w bramki-przed-push.mjs planGates). Sam plik frontend-v2.yml ma jawny wyjątek w mapie z powodem (OK). Ale żadna lokalna bramka nie uruchamia testu strażnika (check-frontend-ci-paths.test.mjs), a testy frontendu i npm run check dla tych ścieżek są w mapie oznaczone jako tylko-CI (rozbieznosci). Zmiana testdata lub rust-port/engine/data lokalnie nie uruchomi więc strażnika. Oczekiwana poprawka: dopisać szybką bramkę `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs` (kilka sekund) przypisaną do wzorców paths workflow, albo zostawić jawną decyzję właściciela z uzasadnieniem w mapie.

## Uwagi bez wpływu na werdykt

- Atrybucja commita: dispatch żąda `Co-Authored-By: Claude <noreply@anthropic.com>`, commit ma wersję systemową (Haiku 5.5). Konflikt zapisany przez operatora w BLOKADY 6; poza zakresem oceny kodu.
- Raporty tematu 10/11/12/14 w commicie opisują stan r1/r2 zgodnie z korektami. Wpisy „pin”/„tmp”/„none”/„outside” w exceptions (54/31/29/4) są deklaracjami, nie dowodem statycznym (jak przyznaje operator, BLOKADY 2).

## RUNDY

2/5. Ostatni werdykt: FAIL (F2, pkt 1). Wynik r2 wymaga poprawki pkt 1 przed Final Control. Pkt 2–4 do decyzji operatora lub właściciela.

## NASTĘPNY KROK

Operator r3 (ten sam ID i gałąź): zamknąć pkt 1 (unresolved dla argumentów API bez znanej wartości, fixtura, wpisy albo przepisanie, ponowny pomiar). Pkt 2–4 opcjonalnie w tej samej rundzie. Następnie Evaluator r3 na nowym SHA. Bez merge, PR, push i deployu.

DEPLOY/PUSH: NIE WYKONANO
