STATUS: INTEGRATION_PENDING
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231
GOAL: (1) scalić rust-port-wip/claude-d5-hkb-fc@220c2ad3ce z gałęzią tematu claude-wip/d5-hkbm (konflikt .github/workflows/frontend-v2.yml, bazą jest wip/lcw-fc) z zachowaniem obu stron; (2) naprawić test daty src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72 (pl-PL: dzień i miesiąc bez zera wiodącego), sprawdzić web przy pinie 07d2fbd72 i inne testy zależne od daty.

ZMIANY/COMMIT:
- Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-hkbm, gałąź claude-wip/d5-hkbm. Baza przed merge: 7a578196ce. Commit: merge --no-ff (SHA końcowego commita podaje pole commit wyniku StructuredOutput; nie pushowano).
- Allowlista: .github/workflows/frontend-v2.yml (konflikt, rozwiązany przez sumę obu stron), src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs (1 linia), tools/bramki-przed-push.map.json (dopisek, patrz niżej), pliki wchodzące z merge, katalog runu. gra/ nietknięte. Brak git add -A.
- Rozwiązanie konfliktu frontend-v2.yml: blok „K-series harnesses B”. Z wip (HEAD) zostawiono 11 kroków w formie run-logged.sh (k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k01b, k02-styles, k05a-units). Z gałęzi hkb dołożono 15 kroków, których wip nie ma (k06a-units, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin, k06a-wiring, k07a-units, k06b-units, k07b-units, k08d-handel-pin, k08e-pin, k08d-wealth-pin, k09a-pin, k08c-praca-pin, k08c-owned-purchase-pin), każdy owinięty w run-logged.sh dom-<nazwa>, z tymi samymi argumentami co w hkb. Nic nie usunięto; diff workflow względem HEAD: 15 insertions, 0 deletions. Komentarze nagłówkowe z HEAD zostały.
- Test daty: linia 72 zmieniona z \d{2}\.\d{2}\.\d{4} na \d{1,2}\.\d{1,2}\.\d{4}. Web (pin 07d2fbd72, gra/src/ui/perfReport.ts:75) formatuje Data: new Date().toLocaleString('pl-PL'), czyli dzień i miesiąc bez zera wiodącego, więc port (src/ui/perfReport.ts:85, toLocaleString(currentLocale())) jest zgodny z webem. Zmiany produktu: brak.
- Dopisek w tools/bramki-przed-push.map.json (poza pierwotnym GOAL, wymuszony testem K2 tools/bramki-przed-push.test.mjs:681, który po merge padał: 15 kroków CI B bez bramki lokalnej i bez udokumentowanej różnicy). Dodano 15 poleceń do bramki frontend-v2-harnesy-kb (na końcu łańcucha, w kolejności kroku CI) oraz 15 wpisów rozbieznosci dla frontend-v2.yml z powodem (ta sama formuła co dla kroków B). Bez tego dopisku test K2 i K2 pin nie przechodzą. Korekta (po ustaleniu Evaluatora nr 1): istniejące polecenie bramki frontend-v2-harnesy-kb (jeden element polecenia, bash -c) ROZSZERZONO o 15 poleceń dopisanych na końcu łańcucha && (stary ciąg jest prefiksem nowego; 815 → 1817 znaków). Liczba bramek (51) i reguły bez zmian.
- Usunięcie wpisów wyjątków (ustalenie nr 2): src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json, 15 wpisów usuniętych (diff względem 121b0ee446: 15 usunięć, 0 dodań): run-k06a-units.mjs, run-k06a-wiring.mjs, run-k06b-units.mjs, run-k07a-units.mjs, run-k07b-units.mjs, run-k08b-rail.mjs, run-k08b-title.mjs, run-k08b-title-pin.mjs, run-k08c-owned-purchase-pin.mjs, run-k08c-praca-pin.mjs, run-k08d-handel-pin.mjs, run-k08d-religia-pin.mjs, run-k08d-wealth-pin.mjs, run-k08e-pin.mjs, run-k09a-pin.mjs. Powód: każdy z tych harnessów jest teraz uruchamiany krokiem CI w frontend-v2.yml (blok K-series harnesses B), a tools/check-dom-harness-ci.mjs traktuje wpis dla harnessu uruchamianego przez CI jako nieaktualny (błąd „stale exception … remove the entry”). Dowód: z przywróconym plikiem z 121b0ee446 checker zgłasza 15 naruszeń; z plikiem po merge: „check-dom-harness-ci: ok; harness files reached from CI: 59; run-*.mjs outside CI with an entry: 22”, rc 0. Pozostałe wpisy pliku bez zmian. Korekta (runda 2, zarzut 1 Evaluatora): zdanie „nie zostały w tym commicie usunięte” było nieprawdziwe względem hkb-fc. Wpisy run-k01b.mjs, run-k02-styles.mjs, run-k05a-units.mjs były w 220c2ad3ce (linie 7, 8, 13), nie było ich w bazie wip 121b0ee446, a merge ich nie zawiera: względem hkb-fc usunięto 3 wpisy, uzasadnienie w 14-operator-r2.md (zarzut 1).

DATA TEST — ARGUMENT DOWODOWY (K2):
- PRZED (data systemowa 01.01.2027, node --test src/i18n/perf-report-pl-en.test.mjs): 3 pass, 1 fail „PL: header, pl-PL date and build stamp” (AssertionError na regexie Data:), real 0.306 s, user 0.176 s.
- PO (ta sama data, ta sama komenda): 4 pass, 0 fail, real 0.181–0.190 s, user 0.167–0.185 s.
- Sztuczna data (preload nadpisujący Date, scratchpad/hkbm-date-proof/fake-date.mjs): 2027-01-01 12:00, 2026-11-15 12:00 (dzień 15, miesiąc 11), 2027-01-09 12:00 (dzień 1-cyfrowy po stronie dnia), 2026-12-31 23:30: za każdym razem 4/4 pass.
- Ujemny test: kopia testu (tymczasowa, usunięta) z tekstem „Data: 2027-01-01” zamiast daty pl-PL: 1 fail „PL: header, pl-PL date…”. Regex nadal czerwienieje przy złym formacie. Przy braku daty regex też nie przechodzi (brak dopasowania).
- Inne testy zależne od daty: przeszukanie src/ i tools/ (frontend-v2) oraz tools/ (root) — toLocale*/getDate/\d{2}.\d{2} — tylko locale-format.test.mjs (stała data 2026-12-31T13:05:00Z, porównanie z toLocaleString, bez zależności od bieżącej daty) i i18n-overlay.mjs (tłumaczenie literałów, nie data). Zmiany zbędne.

TESTY (po merge + fix; odtworzenie kroków CI przez skrypt emulujący bloki run: z frontend-v2.yml, GITHUB_WORKSPACE = worktree, RUNNER_TEMP = scratchpad/hkbm-ci/runner-temp, sondy odczytu ustawione; npm ci w src-tauri/frontend-v2 wykonane w worktree):
- actionlint .github/workflows/frontend-v2.yml: rc 0 (wcześniej shellcheck SC1070/SC1141 przy złym wierszu: usunięto, po poprawce czysto). Ten sam wynik dla wersji hkb.
- Fetch web pin objects: rc 0, 20.3 s wall / 6.7 s CPU.
- Testy frontend-v2 (node --test, find src tools *.test.mjs, 106 plików, korekta z 69; formuła jak krok CI frontend-v2.yml:139): rc 0, 163.7 s wall / 309.3 s CPU. Wynik liczbowy po stronie Evaluatora: 1034 testy, 1027 pass, 0 fail, rc 0.
- Testy listy pinow weba (web-pins.test.sh + check-web-pins-ci.test.mjs): rc 0, 0.7 s wall.
- Bramki statyczne (npm run check): rc 0, 16.5 s / 22.2 s CPU.
- Selftest weryfikatora repin ui3d: rc 0, 16.2 s / 23.3 s CPU.
- Harness i18n: rc 0; Typecheck harnessu i18n: rc 0; Mutacje harnessu i18n: rc 0 (90.3 s wall, 91.8 s CPU).
- Harness Start Rust kreatora nowej gry (jsdom): rc 0.
- K-series harnesses (pin-manifest, część A): rc 0, 5.6 s (5 harnessów, logi dom-k03, dom-k02-breakdown, dom-k02-units, dom-k04-units, dom-k04-units-b2).
- K-series harnesses B (pin repin-ui3-9b019a7d): rc 0, 45.1 s wall / 28.0 s CPU; 26 harnessów (11 z wip + 15 z hkb), logi w test-logs, 0 komunikatów „exited with code”.
- Check the web pins named by the node steps: rc 0. Check the reads of the node steps against paths (sondy odczytu, także nowe harnessy): rc 0.
- Root tools/**/*.test.mjs (26 plików, listy z git ls-files): PRZED poprawką mapy 890/891, 1 fail (K2 bramki-przed-push, brak bramki dla k06a-units). PO poprawce mapy: 891/891 pass, rc 0, 41 s wall / 36 s user. Guard logów (tools/ci-logi.test.mjs, tools/ci-logi-guard.mjs): w zielonym zestawie.
- frontend-v2 tools/*.test.mjs po poprawce: 222/222 pass.
- Playwright, harnessy Chromium (tile-yield, mapa, newgame, repin PNG, gpu3d) i natywna aplikacja Tauri: NIE uruchamiano (poza zakresem dispatchu i bez przeglądarki w tej rundzie).
- Cargo: nie uruchamiano (brak zmian w src-tauri/*.rs); CARGO_TARGET_DIR nie powstał, nic do usunięcia.
- K4 merge-tree: git merge-tree --write-tree <merge commit> origin/rust-port-wip/civ3-claude-20261220 (ref d11f391e1165): rc 0, 0 konfliktów. Uwaga: merge-tree HEAD względem civ3 przed merge także 0 konfliktów (poza frontend-v2.yml względem hkb, który był rozwiązany).
- git diff --check i git diff --cached --check: czysto.

UWAGI:
- Kroki pochodzące z hkb są w bloku „K-series harnesses B” (pin repin-ui3-9b019a7d), bo tam były w gałęzi hkb. Kroki k01b/k02-styles/k05a-units z wip mają ten sam pin, więc kolejność i pin są spójne z bramką kb.
- Wpis rozbieznosci w mapie mówi „ten sam pin (git archive 9b019a7d)” zgodnie z bramką frontend-v2-harnesy-kb; bramka kb ma już pin 9b019a7d89.
- Trailery commita: dispatch podawał Co-Authored-By: Claude <noreply@anthropic.com>. Zastosowano atrybucję z bieżących instrukcji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session). Wiersze w tej kolejności, każdy w osobnym wierszu.
- Dispatch wymagał pomiaru czasu CPU; w tabeli podano user+sys z RUSAGE_CHILDREN, na 4 rdzeniach z innymi tematami.

BLOKADY: brak dla zakresu tego dispatchu. Nie wykonano: push, PR, merge do wip, deploy, rerun CI, zmiany gra/.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator R1 weryfikuje diff merge (4 pliki zmienione ręcznie, reszta z merge) i powtórzenie bramek wskazanych wyżej; potem Final Control; integracja orkiestratora po ich PASS. Bez pusha.
DEPLOY/PUSH: NIE WYKONANO
