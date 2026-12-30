# 13-final-control-r1 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: Zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość.
ZMIANY/COMMIT: Final Control nic nie zmienił i nie commitował. Badany stan: 361864d31f3026dbb96184aa123edbf92e8b4cc6 (gałąź claude-wip/d5-frontend-sciezki, baza 290eb9f81f8dd05726f400e9658993d28d95ec73, merge-base zgodny). Zakres zmian w commitach od bazy (8 plików, wszystkie w allowliście): .github/workflows/frontend-v2.yml (jeden hunk, tylko sekcja `on:` z paths i komentarz; kroki bez zmian), src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs, check-frontend-ci-paths.test.mjs, check-frontend-ci-paths.exceptions.json, tools/bramki-przed-push.map.json, runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/{00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md}. gra/, WERSJE.md, pin weba i istniejące testy frontendu bez zmian. Worktree przeglądu (detached, pin) usunięto; w katalogu scratchpad nie zostawiono fixtur.
TESTY: patrz tabela K1 i sekcja Pomiary.
BLOKADY: (1) F6 (przebieg CI po pushu) nie da się zmierzyć lokalnie: NIE ZMIERZONO, wymienione osobno. (2) Harnessy Playwright (harness:mapa-duza, harness:newgame) nie były w liście bramek dispatchu i nie były uruchamiane (wymagają Chromium). (3) Pomiar dynamiczny (strace) z 10-operator-r1 nie był powtarzany; pomiar listy odczytów wykonano statycznie przez skaner z tego commita. (4) Metoda B z 10-operator-r1 i 12-obrona-r1 nie daje podanych liczb (sekcja Ustalenia, pkt 1).
RUNDY: 1/5 (Final Control, runda 1). Limit nieosiągnięty.
NASTĘPNY KROK: Operator r2 na tym samym ID i gałęzi: poprawki z sekcji Ustalenia (pkt 1-4 obowiązkowe; 5-6 nie blokują). Potem Evaluator r2 na nowym SHA i Final Control r2. Bez merge, PR, push i deployu.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

FAIL, defenseNeeded=true. Trzy powody:
- fałszywa teza liczbowa: koszt uruchomień metody B podany jako 67 / 67 / 72 (+5); po ponownym policzeniu tą samą metodą jest 23 / 23 / 36 (+13);
- fałszywy opis kroku: 12-obrona-r1.md pkt 4 mówi, że krok node --test czyta 3 pliki workflow; kod czyta wszystkie 12;
- realna luka strażnika względem F2: szablon `${ROOT}/...` i konkatenacja `ROOT + '/...'` odczytujące katalog spoza paths przechodzą zielono bez błędu i bez wpisu.

Zakres paths (25 wpisów, identyczne na push i pull_request), pokrycie 88 odczytów, mutacje F3, bramki lokalne i wszystkie bramki z dispatchu są zgodne z kryteriami.

## Ustalenia (do naprawy przez Operatora r2)

1. (obowiązkowe, fałszywa liczba) 10-operator-r1.md, sekcja "Skutek", metoda B, oraz 12-obrona-r1.md pkt 6 i BLOKADY 2. Podane: stary 67, paths r1 67 (0 dodatkowych), paths po korekcie 72 (+5). Zmierzone tą samą metodą (rev-list --first-parent -n 100 na origin/rust-port-wip/civ3-claude-20261220, diff względem pierwszego rodzica): stary 23, paths r1 23 (0 dodatkowych), paths po korekcie 36 (+13). Wniosek "0 dodatkowych dla paths r1" zostaje. Metoda A (rev-list --no-merges -n 100, diff-tree) zgadza się: 8 / 8 / 9 (+1). Poprawić liczby metody B i koszt w BLOKADY 2 oraz w pkt 6 odpowiedzi. Zanim wpis wejdzie do raportu, policzyć ponownie skryptem z podaną metodą.
2. (obowiązkowe, fałszywy opis kroku) 12-obrona-r1.md, odpowiedź 4: zdanie "krok node --test czyta 3: code-language, msrv, tauri-windows" jest niezgodne z kodem. check-dom-harness-ci.mjs, funkcja loadRepoInputs, czyta przez readdirSync i readFileSync wszystkie pliki *.yml z .github/workflows: loadRepoInputs() zwraca workflowTexts o długości 12. Krok "Testy frontend-v2 (node --test)" przez check-dom-harness-ci.test.mjs czyta wszystkie 12. Poprawić zdanie i sekcję "Pomiar PO" w 10-operator-r1.md tak, by wskazywała krok i pełną listę 12 plików.
3. (obowiązkowe, luka F2) src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs, scanSource, pętla literałów (ok. :404-416) oraz builderRe. Szablon z prefiksem bez katalogu repo (np. `readFileSync(\`${ROOT}/docs/x.md\`)`) daje wartość prefiksu '' i jest pomijany przez `if (!TOP_DIRS.test(v) ...) continue`. Konkatenacja `readFileSync(ROOT + '/docs/x.md')` nie jest rozpoznawana przez builderRe i literał '/docs/x.md' nie pasuje do TOP_DIRS. Obie formy: 0 błędów przy odczycie docs/ spoza paths. Potwierdzone fixturami na tym commicie (fixtury b i c; kontrola join(ROOT,'docs/...') daje czerwień). Test "fixture: a template prefix read..." (l.184) obejmuje tylko `dir/${x}`. Poprawka: szablon lub konkatenację, której część pierwsza jest identyfikatorem (nie literałem), traktować jak wywołanie nierozstrzygnięte (wymaga wpisu z celem i powodem) albo ją ewaluować według tych samych stałych co join/resolve; dodać fixtury b i c jako czerwień. Po zmianie CLI może zgłosić nowe nierozstrzygnięte wywołania; uzupełnić exceptions zgodnie z wzorcem.
4. (obowiązkowe, zawężenie pinu gra/) check-frontend-ci-paths.mjs, isGitCall (ok. :172) i classify (ok. :347). Pin rozpoznawany jest po obecności słów git i show/archive/ls-tree/cat-file w tej samej linii, a nie jako argument wywołania git. Fixtura g3: w jednej linii `execFileSync('git',['show','HEAD:gra/src/x.ts'])` i `readFileSync(join(ROOT,'gra/src/x.ts'))` daje zielono (odczyt gra/ z dysku nie jest wykryty). Odpowiedź 5 i 12-obrona-r1.md BLOKADY 3 mówią "tylko w wywołaniu git show/archive", co jest zbyt mocne. Poprawka (zalecana): pin tylko gdy gra/ jest literałem argumentu git show/archive/ls-tree/cat-file, każdy inny odczyt gra/ w tej samej linii czerwony; dodać test. Alternatywnie opisać lukę jawnie w BLOKADY. Bieżące zamknięcie kroków nie ma takiego odczytu (CLI: 0 naruszeń), więc to nie jest wada wykonawcza.
5. (nit) 10-operator-r1.md, akapit "Testy i bramki": "node --test tools/check-frontend-ci-paths.test.mjs: 16/16" i "Testy" w odpowiedziach to stan przed korektą r1; obecnie 27/27. Zaktualizować. Liczba dodanych linii w check-new-code-en (745) to stan commita; na 361864d31 skrypt podaje 1003 w 3 plikach, wynik 0 trafień bez zmian. Podać commit przy liczbie.
6. (nit, proces) 11-evaluator-r1.md nie jest w commicie ani w historii gałęzi (według 12-obrona-r1.md jest nieśledzony). Przy r2 zapisać wynik Ewaluatora w runs/<ID>/ i zacommitować razem z raportem, albo jawnie wskazać, gdzie jest.
7. (nit) Test "mutation" msrv i wiele fixtur zwraca po jednym naruszeniu z duplikatem (np. zz-fc-mut: ta sama linia 5 dwukrotnie w komunikacie). Bez wpływu na werdykt.

## Orzeczenia per zarzut

1. NAPRAW (zrealizowane, zweryfikowane). 11 plików .github/workflows dodano do paths na obu wyzwalaczach; runCheck: 25 = 25, 0 naruszeń; msrv usunięty z paths daje czerwień (test l.361 zielony). Zakres: lista jawna, nie glob (decyzja właściciela co do kosztu, zob. pkt 6 i 1 ustaleń).
2. NAPRAW (zrealizowane w części, zob. ustalenie 3). Parametry z wartością domyślną są wiązane (paramBindings); call-site z literałem docs/ jest wykrywany (fixtura A: czerwień przez literał). Nie wszystkie formy wywołania są pokryte: szablon i konkatenacja nie (ustalenie 3). Parametr bez wartości domyślnej pozostaje nierozstrzygnięty (fail closed), test l.317.
3. NAPRAW (zrealizowane). Wyjątek ma cel per wywołanie: CLI "283 wpisów, 0 stale, 0 bez celu"; testy l.245, 253, 264, 271, 282 zielone. Zastrzeżenie: cele markerów (pin 54, tmp 28, none 28, outside 4) i cele repo są deklaracjami z przeglądu, nie dowodem statycznym; autorzy to przyznali (BLOKADY 1).
4. NAPRAW (wymagana korekta raportu). Pomiar PO (88 odczytów: locales 45, testdata 15, .github/workflows 12, rust-port/engine/data 7, dyspozycje 7, view-model 2; 450 plików; 332 nierozstrzygnięte w 74 plikach; 65 odniesień do pinu) zgadza się z moim pomiarem. Błędny pozostaje tylko opis kroku w odpowiedzi 4 (ustalenie 2).
5. NAPRAW częściowo (ustalenie 4). Odczyt gra/ z dysku jest czerwienią (fixtury g1 i g4: red); test l.333 i l.353 zielone. Zbyt mocne sformułowanie "tylko w wywołaniu git show/archive" i luka w tej samej linii (g3).
6. NAPRAW (ustalenie 1). Metoda A potwierdzona (8 / 8 / 9). Metoda B nie potwierdzona (23 / 23 / 36, nie 67 / 67 / 72). Wniosek "0 dodatkowych" dla paths r1 zgodny z obiema metodami.
7. DO DECYZJI CZŁOWIEKA. Fakt potwierdzony: frontend-v2-typecheck wybierany dla wszystkich nowych ścieżek (sprawdzone na 4 próbkach: .github/workflows/msrv.yml, rust-port/engine/data/civs.json, src-tauri/src/gpu3d/testdata/units.json, dyspozycje/.../wybrane.json), a jego polecenie to tylko `npm run typecheck`. node --test i npm run check działają tylko w CI. Test bramki 44/44 zielony. Decyzja, czy dodać lokalną bramkę na testy i check, należy do właściciela.
8. DO DECYZJI CZŁOWIEKA. Commity c48938ad8, cb70b9b84 i 361864d31 mają trailer "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>" i Claude-Session. Dispatch żądał literalnego "Claude <noreply@anthropic.com>". Rozstrzygnięcie należy do właściciela. Final Control nie zmienia commitów.

## Kryteria końca (K1), pomiar na 361864d31f3026dbb96184aa123edbf92e8b4cc6

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| F1a: paths push = pull_request | runCheck (node, parseTriggerPaths): push 25, pull_request 25, brak błędu "paths ... differ"; CLI guard: exit 0 | spełnione |
| F1b: paths obejmują każdy odczyt spoza frontend-v2 (88) i 12 plików workflow | CLI: "reads outside frontend-v2: 88", "uncovered" 0; loadRepoInputs: 12 plików workflow, wszystkie w paths | spełnione |
| F1c: katalog src-tauri/src/gpu3d/testdata/** w całości | grep paths: wpis `src-tauri/src/gpu3d/testdata/**` na obu wyzwalaczach | spełnione |
| F1d: rust-port/engine/data (katalog lub pliki), powód i skutek w raporcie | wpis `rust-port/engine/data/**`; metoda A: 8 / 8 / 9, metoda B: 23 / 23 / 36 (zob. ustalenie 1) | częściowo: wybór i metoda spełnione; liczba B w raporcie niepoprawna |
| F2a: test czerwieni przy odczycie spoza paths (join, resolve, new URL, stała ROOT) | fixtury: join(ROOT,'docs/…') czerwień; literał 'docs/…' czerwień; gra/ z dysku czerwień (g1, g4) | spełnione |
| F2b: nierozstrzygnięte ścieżki czerwienią lub mają jawny wpis, nie są po cichu pomijane | nierozstrzygnięte bez wpisu: czerwień (test l.147); szablon `${ROOT}/docs/x.md`: 0 błędów (fixtura b); konkatenacja `ROOT + '/docs/x.md'`: 0 błędów (fixtura c) | niespełnione (luka cicha, ustalenie 3) |
| F3a: usunięcie testdata z paths czerwieni | M1: usunięcie linii testdata z obu list, CLI exit 1, 45 naruszeń (w tym src-tauri/src/gpu3d/testdata) | spełnione |
| F3b: odczyt spoza paths w teście frontendu czerwieni | M3: nowy test czytający docs/decyzje/R-PROC-AUTOBOT.md, CLI exit 1 | spełnione |
| F3c: różnica push i pull_request czerwieni | M2: usunięcie locales/** tylko z push, CLI exit 1; testy l.86 i l.221 zielone | spełnione |
| F4: test w istniejącym kroku CI, bez dodatkowych pobrań; strażnik i wyjątki w paths | find src tools: 74 pliki, w tym nowy test; pełny krok "Testy frontend-v2" odtworzony: 680 testów, 679 zielonych, 0 czerwonych, 1 pominięty (3m37s); strażnik i wyjątki w src-tauri/frontend-v2/** (w paths); strażnik używa tylko node built-in i check-dom-harness-ci.mjs | spełnione |
| F5: lokalne bramki dobierają się dla nowych ścieżek jak w CI | bramki-przed-push.test.mjs 44/44; map: 4 próbki nowych ścieżek → frontend-v2-typecheck | spełnione co do doboru; zakres bramki = zarzut 7 (DO DECYZJI) |
| F6: przebieg CI po pushu | nie da się zmierzyć bez pushu i CI działu | NIE ZMIERZONO (wymienione osobno) |
| Reguła zero odczytów | test l.143 i l.206 "no external reads found"; CLI podaje liczbę odczytów 88 | spełnione |
| Reguła listy z pomiaru | skan tego commita: 450 plików, 88 odczytów w grupach jak w 10-operator-r1 | spełnione (statycznie; pomiar dynamiczny nie powtórzony) |
| Bramka: node --test nowego testu | check-frontend-ci-paths.test.mjs 27/27 | spełnione |
| Bramka: node --test check-dom-harness-ci.test.mjs | 15/15 | spełnione |
| Bramka: node --test bramki-przed-push.test.mjs | 44/44 | spełnione |
| Bramka: actionlint | actionlint .github/workflows/*.yml: exit 0 | spełnione |
| Bramka: tools/cargo-locked-check.mjs | naruszeń=0 (workflow 12, komendy cargo 49, Cargo.lock 8) | spełnione |
| Bramka: git diff --check | 290eb9f81..361864d31: brak wyjścia, exit 0 | spełnione |
| Bramka: tools/i18n/check-new-code-en.mjs | --base 290eb9f81: 0 trafień (tryb warn; 1003 linie w 3 plikach) | spełnione |
| Bramka: npm run typecheck | exit 0 (tsc --noEmit) | spełnione |
| Bramka: npm run check | exit 0 (verify-pin-copies, verify-repin-*, verify-port-completeness) | spełnione |
| Allowlista i gra/ | git diff --stat: 8 plików w allowliście; gra/ bez zmian; kroki workflow bez zmian | spełnione |
| Cargo | nie dotyczy: brak zmian w Rust, brak kompilacji, brak CARGO_TARGET_DIR do usunięcia | nie dotyczy |

## Pomiary (polecenia)

- Skan CI: `node src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs` (exit 0): files scanned 450; reads outside frontend-v2 88; gra/ pin refs 65; unresolved 332 (283 wpisy w exceptions, 0 stale, 0 bez celu).
- Testy: `node --test` na check-frontend-ci-paths.test.mjs (27/27), check-dom-harness-ci.test.mjs (15/15), tools/bramki-przed-push.test.mjs (44/44).
- Pełny krok CI "Testy frontend-v2": `find src tools -name '*.test.mjs' | sort | xargs node --test`: 74 pliki, 680 testów, 679 zielonych, 0 czerwonych, 1 pominięty.
- Mutacje (worktree przeglądu, przywrócone przez git checkout; po przywróceniu CLI exit 0): M1 testdata usunięte z obu list (exit 1, 45); M2 locales/** tylko z push (exit 1); M3 nowy test czytający docs/decyzje/R-PROC-AUTOBOT.md (exit 1).
- Fixtury (katalog tymczasowy, usunięty): A default param z call-site docs/ (czerwień przez literał); b szablon `${ROOT}/docs/…` (0 błędów); c konkatenacja `ROOT + '/docs/…'` (0 błędów); d join(ROOT, sub, …) z sub='docs' (czerwień); g1 i g4 gra/ z dysku (czerwień); g2 git show bez odczytu z dysku (0 błędów); g3 git show i odczyt gra/ w jednej linii (0 błędów, luka).
- Liczby uruchomień: `rev-list --no-merges -n 100` z diff-tree: 8 / 8 / 9. `rev-list --first-parent -n 100` z diff względem pierwszego rodzica: 23 / 23 / 36 (23 commity dotykają samego src-tauri/frontend-v2/, co zgadza się z bazą). Wariant z wszystkimi commitami (bez filtra pierwszego rodzica) daje 17 / 17 / 21. Żaden wariant nie daje 67 / 72.
- Liczby odczytów po grupach: locales 45, src-tauri/src/gpu3d 15, .github/workflows 12, rust-port/engine/data 7, dyspozycje 7, rust-port/view-model 2 (razem 88); paths 25 wpisów.
- Workflow: `actionlint .github/workflows/*.yml` exit 0.
- Frontend: `npm ci` (53 pakiety) w worktree przeglądu, potem npm run typecheck i npm run check: oba exit 0.

## Wniosek dla integracji

Nie integrować. Po poprawkach 1-4 wymagany jest Evaluator r2 na nowym SHA i Final Control r2, z tym samym ID. Integracja, merge, PR, push i deploy wymagają osobnej autoryzacji po READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
