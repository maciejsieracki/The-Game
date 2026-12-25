# 29-final-control-r5 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki `.github/workflows/frontend-v2.yml` uruchamia ten workflow, a test pilnuje tego na przyszłość (dispatch + dopisek r4).
ZMIANY/COMMIT: Final Control niczego nie zmieniał ani nie commitował. Oceniany stan: `6848b71860fde03dff182ab1a805219c41845345` (gałąź `claude-wip/d5-frontend-sciezki`), sprawdzony w świeżym worktree detached (usunięty na końcu). Baza tematu 290eb9f; merge-base z 8f365db53 (start r4) potwierdzony.
  Zakres (allowlista): commity tematu (`git log -i --grep=sciezk 290eb9f..HEAD`) zmieniają tylko: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/check-frontend-ci-paths{.mjs,.probe.mjs,.test.mjs}`, `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs`, `dyspozycje/`. Poza allowlistą: brak. `gra/`: brak zmian (`git diff 290eb9f HEAD -- gra/` puste). Pliki `check-frontend-ci-paths.exceptions.json` i `probe-hooks.mjs` zostały usunięte w r4/r5 (brak w HEAD).
TESTY: patrz tabela K1 poniżej.
  Dodatkowo: pełny przebieg kroków node z probe (kolejność z workflow, bez kroków Chromium): `node --test` na 78 plikach (712 testów: 711 pass, 1 fail — patrz N1), `npm run check` rc=0, `harness:i18n` rc=0, `typecheck:harness` rc=0, `harness:i18n:mutate` rc=0, `harness:newgame-rust-path` (pin edb8fb56 przez git archive) rc=0, `npm run typecheck` rc=0. Guard na prawdziwym logu: `repo files read outside frontend-v2: 220; not covered by paths: 0`, rc=0.
BLOKADY: brak blokad po stronie tematu. Decyzje właściciela poza tematem: N1 (test newgame-error), zarzuty 4, 5, 6. Kroki Chromium (`harness:mapa-duza`, `harness:newgame`) niezmierzone (brak Playwright w sesji, nagłówek workflow wyłącza przeglądarkę z pomiaru).
RUNDY: 5/5 (Final Control r5). Brak LIMIT-5-EXCEEDED; ta ocena nie wymaga kolejnej rundy Obrony (defenseNeeded=false).
NASTĘPNY KROK: orkiestrator: decyzje właściciela (zarzut 4 rozmiar, N1 test newgame-error, zarzuty 5 i 6), potem integracja przez orkiestratora. Final Control nie integruje.
DEPLOY/PUSH: NIE WYKONANO

## Zakres pomiaru i metoda

- Odczyty (F1, F2): probe `check-frontend-ci-paths.probe.mjs` włączony przez `NODE_OPTIONS=--import=...` i `CI_PATHS_PROBE_LOG`, kroki node jak w workflow. Guard `node tools/check-frontend-ci-paths.mjs --dynamic <log>` na tym logu.
- Liczba commitów wip (F1): `git rev-list -n 100 origin/rust-port-wip/civ3-claude-20261220`, dla każdego `git diff-tree --name-only -r --root`, dopasowanie do globów `push:` z `parseTriggerPaths` (funkcje guardu). Przed: `paths` z 290eb9f (8 globów) → 6 z 100 commitów. Po: HEAD (15 globów) → 8 z 100. Różnica: +2.
- Narzut (r4 pkt 7): czas `node --test` na wszystkich 78 plikach, naprzemiennie 3 razy bez probe i 3 razy z probe.

## Tabela K1 (kryteria końca: dispatch F1–F6, F2 w brzmieniu dopisku r4, pkt 1–7 dopisku r4)

| kryterium | pomiar (polecenie → wynik) | wynik |
|---|---|---|
| F1: `paths` push i pull_request identyczne | `node --test tools/check-frontend-ci-paths.test.mjs` → 11/11 pass (w tym „real workflow: push and pull_request list the same paths”); mutacja M3 (usunięcie `locales/**` tylko z push) → rc=1, „paths of push and pull_request differ” | spełnione |
| F1: każdy plik z pomiaru objęty `paths` | guard na logu pełnych kroków node → 220 odczytów spoza frontend-v2, 0 niepokrytych, rc=0 | spełnione |
| F1: `src-tauri/src/gpu3d/testdata/**` w całości | wpis `src-tauri/src/gpu3d/**`; odczyty testdata z logu (np. `city-pick.json`, `map-keys.json`, `ui-focus.json`) pokryte | spełnione |
| F1: `rust-port/engine/data` (katalog lub pliki) | wpis `rust-port/engine/data/**`; odczyty (`civs.json`, `ui-params.json`, `terrain-improvements.json`, `derived/…`) pokryte | spełnione |
| F1: powód i skutek dla liczby uruchomień (100 commitów wip) | skrypt FC, patrz wyżej: 6/100 przed, 8/100 po (+2) | spełnione (liczba zweryfikowana) |
| F2 (r4): czerwień przy odczycie spoza `paths` | M2: nowy test czyta `README.md` (poza `paths`) → rc=1, „read outside paths: README.md (read by src/zz-mut-r5.test.mjs); add to paths …: "README.md"”; M4: test czyta `package.json` przez zmienną wewnątrz frontend-v2 → rc=0 | spełnione |
| F2 (r4): pusty wynik = błąd, liczba odczytów w wyjściu | test „an empty set of reads is an error” pass; guard zawsze drukuje `repo files read outside frontend-v2: N` (220) bez przypinania N w asercji | spełnione |
| F3: usunięcie testdata z `paths` czerwieni | M1: usunięcie `src-tauri/src/gpu3d/**` z obu triggerów na prawdziwym logu → rc=1, błędy dla `testdata/*.json` i `window_keys.rs` | spełnione |
| F3: nowy odczyt spoza `paths` w teście czerwieni | M2 (jak wyżej) → rc=1 | spełnione |
| F3: różnica push/pull_request czerwieni | M3 → rc=1, komunikat „differ” obecny | spełnione |
| F4: test w istniejącym kroku CI, bez dodatkowych pobrań; strażnik i probe w `paths` | test w kroku „Testy frontend-v2” (`find src tools -name '*.test.mjs'`); `tools/check-frontend-ci-paths.test.mjs` w wyjściu tego kroku; `src-tauri/frontend-v2/**` w `paths`; plik wyjątków usunięty (`ls tools`) | spełnione |
| F5: mapa i jej test zgodne z workflow | `node --test tools/bramki-przed-push.test.mjs` → 46/46 pass | spełnione |
| F5: lokalne bramki dobierają się dla nowych ścieżek jak w CI | `node tools/bramki-przed-push.mjs --plan --base HEAD` z untracked `gra/data/zz-r5.json`, `src-tauri/src/gpu3d/testdata/zz-r5.json`, `.github/workflows/zz-r5.yml` → gate `frontend-v2-typecheck` i `frontend-ci-sciezki-testy` dla gra/data, gpu3d i workflow; pliki usunięte, worktree czysty | spełnione |
| F5 (r4 pkt 6): gate szybki, bez npm ci | gate `frontend-ci-sciezki-testy` = `node --test tools/check-frontend-ci-paths.test.mjs` w `src-tauri/frontend-v2`, przechodzi bez npm ci | spełnione |
| r4 pkt 1: usunięty skaner, plik wyjątków i ich testy | `ls tools`: brak skanera i pliku wyjątków tematu; diff: 3 pliki guardu | spełnione |
| r4 pkt 1: rząd 250 linii razem z testami | `wc -l`: 119 + 43 + 158 = 320 | do decyzji (cel niebinarny, rząd zachowany, +28% wobec 250) |
| r4 pkt 2: probe na wszystkich krokach node, jeden log, jedno porównanie na końcu `if: always()` | odczyt workflow: jeden `CI_PATHS_PROBE_LOG`, NODE_OPTIONS dopisywane przez GITHUB_ENV, ostatni krok `if: always()` | spełnione |
| r4 pkt 2: odczyty nie-node wymienione jako limit i sprawdzone raz przez strace | `strace -f -e trace=file` na `npm run check` + `npm run typecheck`: procesy nie-node dotykają repo tylko przez git (discovery `.git` i przodków katalogu); brak odczytów plików roboczych poza frontend-v2 | spełnione (FC: check+typecheck; operator r4: testy) |
| r4 pkt 3: komunikat: plik, skrypt czytający, linia do `paths` | M2: „read outside paths: README.md (read by src/zz-mut-r5.test.mjs); add to paths of .github/workflows/frontend-v2.yml: "README.md"” | spełnione |
| r4 pkt 4: `paths` z pomiaru, katalogi tam gdzie sensownie, `gra/**` uzasadnione, liczba przed/po | `.github/workflows/**`, `gra/**` (uzasadnienie w nagłówku), `src-tauri/src/gpu3d/**`, `locales/**`, `rust-port/engine/data/**`, pliki `dyspozycje/…` i `rust-port/view-model/src/*.rs` jako pliki; 6 → 8 z 100 | spełnione |
| r4 pkt 5: F3 bez zmian + odporność (test ze zmienną ścieżką w frontend-v2 albo w `paths` nie wymaga wpisu) | M1–M4 jak wyżej | spełnione |
| r4 pkt 7: narzut kroku testów z probe ≤ 10%, pomiar naprzemienny 3×3 | wall: bez probe średnio 138,8 s, z probe 145,5 s (+4,8%; mediana −4,9%; rozrzut 116–158 s); CPU user: 313,5 s vs 309,8 s (−1,2%) | spełnione |
| bramka r1: `node --test` nowego testu | 11/11 | spełnione |
| bramka r1: actionlint | `actionlint .github/workflows/frontend-v2.yml` rc=0; `actionlint .github/workflows/*.yml` rc=0 | spełnione |
| bramka r1: cargo-locked-check | `node tools/cargo-locked-check.mjs` rc=0: „workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0” | spełnione |
| bramka r1: git diff --check | rc=0 (zakres .github, tools, src-tauri/frontend-v2/tools, map) | spełnione |
| bramka r1: check-new-code-en | `--base 8f365db53`: 0 trafień w 396 dodanych liniach (5 plików); `--base 290eb9f`: 85 trafień, żadne w plikach tematu (trafienia w plikach innych wątków wip) | spełnione dla kodu tematu |
| bramka r1: npm run typecheck, npm run check | rc=0 i rc=0 | spełnione |
| bramka r1: npm ci dozwolone w worktree własnym | `npm ci` w worktree FC, 53 pakiety | spełnione |
| zakaz: brak zmian w gra/ i poza allowlistą | `git diff 290eb9f HEAD -- gra/` puste; commity tematu tylko w allowliście | spełnione |
| F6: przebieg CI po pushu | wymaga pushu; NIE WYKONANO (zgodnie z dispatchem, nie jest DECISION_REQUIRED) | niemierzalne tutaj |
| harness:mapa-duza, harness:newgame (Chromium) | brak Playwright w sesji; nagłówek workflow wyłącza odczyty przeglądarki z pomiaru | niemierzalne tutaj |

## Odpowiedzi na zarzuty

1. NAPRAW. Zarzut dotyczy tekstu raportu operatora (26-operator-r5.md:59). Zgodnie z zakazem nie czytałem katalogu raportów, więc oceniam po cytatach w zarzucie i odpowiedzi (22-operator-r4.md:45 i :100). Poprawka tekstu, bez wpływu na bramki.
2. NAPRAW (wykonano). Nagłówek workflow (linie 4–10) i lista „Not seen” w probe (linie 4–5) zawierają copyFileSync, realpathSync, opendirSync, readlinkSync, async fs i procesy nie-node. Zweryfikowane: `grep` w src-tauri/frontend-v2 bez node_modules: copyFileSync, opendirSync, readlinkSync — 0 użyć; realpathSync tylko w `tools/dom-harness/mutate-k07b-copies.mjs:2,40`, plik nie jest podpięty w package.json ani w .github; fs/promises tylko w komentarzu probe. Potwierdzone testem: copyFileSync poza `paths` nie trafia do logu (guard zielony) — zgodnie z dokumentacją limitu. Pozostały nit: patrz N2.
3. NAPRAW (wykonano). Komentarz „# Bramki statyczne: import-guard, kopie pinow, manifesty repin i wyjatki r4 (wymagaja pinow z kroku wyzej).” przywrócony przed krokiem „Bramki statyczne (npm run check)”. Tekst identyczny z 8f365db53 (diff tylko w numerach linii).
4. DO DECYZJI CZŁOWIEKA. Rozmiar to 320 linii (119 + 43 + 158), nie 319: probe ma 43 linie. Cel „rząd 250” z dopisku r4 nie jest kryterium binarnym; uwaga z zarzutu jest słuszna. Bez zmiany logiki w tej rundzie.
5. DO DECYZJI CZŁOWIEKA. Plik `src/main.mapState.test.mjs` nie zmieniony w temacie (diff 0 linii względem 8f365db53). W moich 7 pełnych przebiegach `node --test` (3 z probe, 3 bez, 1 z probe) mapState przeszedł za każdym razem. Korelacji z probe nie stwierdzono. Decyzja: osobny temat albo akceptacja z notą. Patrz też N1, który jest innym, twardym problemem.
6. DO DECYZJI CZŁOWIEKA. `/tc.out` (19:16) i `/tmp/x` (19:34), właściciel root, istnieją na maszynie, poza repo i worktree. Nie usuwałem; usunięcie przez właściciela.
7. NAPRAW (wykonano). Komunikat braku logu wskazuje krok, który się nie wykonał, i przykład (npm ci). Zweryfikowane: `node tools/check-frontend-ci-paths.mjs --dynamic /nonexistent.log` → nowy komunikat, rc=1; test guardu 11/11 (test nie asertuje treści — zgodnie z odpowiedzią).

## Ustalenia FC poza zarzutami

- N1 (DO DECYZJI CZŁOWIEKA, waga wysoka, poza allowlistą). `src/main.newgame-error.test.mjs` kończy się `FATAL ERROR: Reached heap limit` (SIGABRT) po ok. 110–120 s (limit sterty w tej sesji 8240 MB). Wynik: fail=1 w 7 z 7 pełnych przebiegów `node --test` (710 z 712 pass) oraz w 2 pojedynczych uruchomieniach: z probe i bez probe. Plik nie zmieniony w temacie. Probe więc nie jest przyczyną, ale krok „Testy frontend-v2” jest czerwony w tym środowisku niezależnie od zmian tematu. Czy także na CI — nie wiem (CI nie uruchamiałem). Jeśli CI też to pokaże, integracja tego workflow da czerwony wynik. Decyzja: osobny temat na test newgame-error, albo zgoda na czerwony krok.
- N2 (nit, nieblokujący). `check-frontend-ci-paths.probe.mjs:4` odnosi się do „the list at line 24”; lista funkcji jest w linii 25 (`for (const name of [...])`). Poprawka jednego słowa.
- N3 (nit). Odpowiedź na zarzut 4 podaje 42 linie probe i 319 razem; poprawnie: 43 i 320.
- N4 (udokumentowany limit, nieblokujący). Poza probe zostają: copyFileSync (potwierdzone), async fs, procesy nie-node i Chromium. cpSync jest widoczny w logu (zarówno katalog, jak i plik), więc nie jest luką.
- N5 (nit). Komunikat „read outside paths” dla plików czytanych przez ~60 skryptów (np. `locales/pl/*.ftl`) wypisuje wszystkie skrypty w jednej bardzo długiej linii. Czytelność, opcjonalnie.
- N6 (nit, nie dotyczy kryteriów). Trailery commitów tematu to `Co-Authored-By: Claude Haiku 5.5` i `Claude-Session`, a dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`. Rozstrzygnięcie zgodnie z zasadą sesji.

## Werdykt

PASS-WITH-NOTES, defenseNeeded=false. Temat spełnia F1–F5 oraz pkt 2–7 dopisku r4. Pkt 1 (rozmiar 320 vs 250) jest do decyzji. F6 niemierzalne lokalnie. Przed integracją potrzebne decyzje właściciela: N1 (test newgame-error, najpilniejsze), zarzuty 4, 5, 6. Żadna z nich nie wymaga poprawki w tym temacie.
