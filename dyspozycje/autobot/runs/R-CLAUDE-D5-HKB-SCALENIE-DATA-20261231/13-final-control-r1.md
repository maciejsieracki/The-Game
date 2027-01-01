STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231
GOAL: (1) scalić origin/rust-port-wip/claude-d5-hkb-fc (220c2ad3ce) do claude-wip/d5-hkbm bez utraty żadnej ze stron; (2) test daty pl-PL w perf-report-pl-en.test.mjs działa dla dni i miesięcy jedno- i dwucyfrowych; (3) bramki K3/K4 zielone.
ZMIANY/COMMIT: przegląd na stanie 929f926a8cbfb606657d574a113551d6e00bda4e (gałąź claude-wip/d5-hkbm), merge 0c0a988037 (parenty 121b0ee446 i 220c2ad3ce), zakres = diff 7a578196ce..929f926a8c: 53 pliki. Poza allowlistą tylko pliki katalogów runów innego tematu (R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231, 21 plików), które wchodzą z łańcucha merge hkb-fc; gra/ nietknięte (0 plików). git diff --check: czysto. Kod nie był zmieniany przez Final Control (tylko odczyt, mutacje cofnięte przez kopię).
ZARZUTY: 1 = NAPRAW (teza raportu fałszywa); 2 = NAPRAW (brak listy i powodu w raporcie); 3 = ODDAL (informacyjnie).
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak blokad technicznych. Niezmierzone w tej rundzie: bramki Chromium/Playwright (harness:i18n, harness:newgame, harness:mapa-duza, run-tile-yield, testdata-gen) i czas jobów CI (pkt K1 „wolne joby”) - nie uruchamiane.
RUNDY: 1/10
NASTĘPNY KROK: Obrona R2: poprawić wpisy w raporcie operatora 10-operator-r1.md wg zarzutów 1 i 2 (tylko treść raportu, bez zmian kodu i bez commita w tej rundzie); potem Evaluator i Final Control z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (każdy bez odpowiedzi autora, liczony jako PRZYJMUJĘ)

1. tools/bramki-przed-push.map.json, bramka frontend-v2-harnesy-kb. Werdykt: NAPRAW (poprawka dotyczy raportu, nie kodu).
   Pomiar: `git diff 7a578196ce HEAD -- tools/bramki-przed-push.map.json` pokazuje, że istniejący wpis (linia 264 wcześniej, polecenia bash -c) został zmieniony, a nie tylko dopisany obok. Prefiks starego polecenia jest zachowany, na końcu łańcucha && dopisano 15 poleceń node (run-k06a-units ... run-k08c-owned-purchase-pin). Zmieniona jest więc treść istniejącego wpisu, co przeczy tezie „Nie zmieniono żadnego istniejącego wpisu”.
   Kod: poprawny. Wykonanie tego polecenia (wyodrębnione z mapy, uruchomione w src-tauri/frontend-v2 z pinem 9b019a7d) zakończyło się EXIT 0.
   Wymagana poprawka: w raporcie 10-operator-r1.md napisać, że istniejące polecenie rozszerzono o 15 dopisanych na końcu łańcucha &&.

2. src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json. Werdykt: NAPRAW (raport, nie kod).
   Pomiar: `git diff 7a578196ce HEAD -- ...dom-harness-ci-exceptions.json` to 15 usuniętych linii, 0 dodanych. Usunięte wpisy zgadzają się z zarzutem (run-k06a-units, run-k06a-wiring, run-k06b-units, run-k07a-units, run-k07b-units, run-k08b-rail, run-k08b-title, run-k08b-title-pin, run-k08c-owned-purchase-pin, run-k08c-praca-pin, run-k08d-handel-pin, run-k08d-religia-pin, run-k08d-wealth-pin, run-k08e-pin, run-k09a-pin).
   Uzasadnienie usunięcia jest prawdziwe: każdy z 15 harnessów jest wpięty w .github/workflows/frontend-v2.yml (grep: po 1 wystąpieniu każdego) i przechodzi w bramce frontend-v2-harnesy-kb (EXIT 0).
   Wymagana poprawka: w raporcie dopisać listę 15 usuniętych wpisów i powód (wpięte w CI K-series partia B na pinie repin-ui3-9b019a7d, przechodzą na pinie).

3. Informacyjnie: raport podaje „69 plików” testów frontend-v2. Werdykt: ODDAL.
   Pomiar: `find src tools -name '*.test.mjs'` w src-tauri/frontend-v2 = 106 plików. Pełny przebieg `node --test` na tej liście: tests 1034, pass 1027, fail 0, skipped 7, EXIT 0. Liczba 69 nie wpływa na wynik. Osobno tools/ w korzeniu repo: 26 plików, 891/891 pass.

## Kryteria końca (K1) - pomiar na 929f926a8c

Dispatch 00-dispatch.md (jedyny dispatch w gałęzi, bez dopisków rund w pliku).

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: `git merge --no-ff origin/rust-port-wip/claude-d5-hkb-fc` | `git show -s --format=%P 0c0a988037` = 121b0ee446 + 220c2ad3ce (merge --no-ff z parentem hkb-fc) | spełnione |
| K1: obie strony zachowane w całości | Pliki zmienione tylko po stronie hkb-fc: HEAD = 220c2ad3ce (0 różnic). Plik .github/workflows/frontend-v2.yml: HEAD zawiera kroki run-logged po obu stronach (kroki K-series, uploady `Test logs (only on failure)`, selftest repin ui3d). `actionlint .github/workflows/*.yml` EXIT 0. `tools/ci-logi-guard.mjs`: "ok (14 workflows, 34 jobs)". Wolne joby: nie zmierzono czasu (poza zakresem tej rundy). | spełnione w zakresie zmierzonym; czas jobów niezmierzony |
| K2: test daty przechodzi dla dnia i miesiąca 1- i 2-cyfrowych | Daty podmienione w Date (--import shim): 2027-01-01 (1.01), 2026-11-15 (15.11), 2027-10-10: każda 4/4 pass, 0 fail. Rzeczywista data: 4/4 pass. | spełnione |
| K2: test czerwienieje przy złym formacie | Mutacja: stary regex `\d{2}\.\d{2}` przy 1.01 → 3 pass, 1 fail. Mutacja produktu (src/ui/perfReport.ts:85 usunięta linia daty) → 2 pass, 2 fail. Mutacja formatu (toISOString) → 2 pass, 2 fail. | spełnione |
| K2: brak daty w raporcie | patrz wyżej: usunięcie linii daty w produkcie czerwieni test | spełnione |
| K2: zgodność z webem przy pinie (nie zmieniać produktu, jeśli port robi to samo) | web 07d2fbd72:gra/src/ui/perfReport.ts:75 = `Data: ${new Date().toLocaleString('pl-PL')}`; port src/ui/perfReport.ts:85 = `new Date().toLocaleString(currentLocale())` (ta sama formatka dla pl). Produkt nietknięty w merge (git diff 7a578196ce HEAD: tylko test). | spełnione |
| K2: inne testy zależne od daty/dnia (src, tools) | `grep` po *.test.mjs w src i tools: tylko perf-report-pl-en.test.mjs | spełnione |
| K3: guard logów | `node tools/ci-logi-guard.mjs` EXIT 0; `node --test tools/ci-logi.test.mjs` 16/16 pass | spełnione |
| K3: actionlint | `actionlint .github/workflows/*.yml` EXIT 0 | spełnione |
| K3: wszystkie tools/**/*.test.mjs | korzeń repo: 26 plików, `node --test` tests 891, pass 891, fail 0, EXIT 0 | spełnione |
| K3: testy src-tauri/frontend-v2 (src i tools, po npm ci) | `npm ci` EXIT 0 (60 pakietów). `node --test` na 106 plikach: tests 1034, pass 1027, fail 0, skipped 7, EXIT 0 | spełnione |
| K3: harnessy K-series z CI EXIT 0 | Partia B (gate frontend-v2-harnesy-kb z mapy, 15 rozszerzonych wpisów uwzględnionych): EXIT 0. Partia A (run-k03, run-k02-breakdown, run-k02-units, run-k04-units, run-k04-units-b2, pin 9b019a7d): każdy EXIT 0. | spełnione dla partii A i B |
| K3: harnessy CI inne niż K-series (harness:i18n, harness:newgame, harness:mapa-duza, run-tile-yield, testdata-gen, repin-ui2c/ui3b/ui3c/ui3d z PNG) | niezmierzone (wymagają Chromium/Playwright) | NIEZMIERZONE - powód: brak przeglądarki w tej rundzie |
| K3: bramki-przed-push nie traci sprawdzeń (każdy krok CI ma bramkę albo udokumentowaną różnicę) | Zmiany w mapie to dopisane polecenia (zarzut 1) i 15 nowych wzorców różnic dla CI-kroków (argv nie pasuje). tools/bramki-przed-push.test.mjs przechodzi w przebiegu tools/ (891/891). Pełnego przeglądu 1:1 kroków CI z bramkami nie wykonano. | częściowo spełnione; pełny przegląd niezmierzony |
| K4: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów | `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` EXIT 0 (tree 2e88fa69f1) | spełnione |

Kryteria niezmierzone osobno, z powodem: czas jobów CI (K1, brak pomiaru czasu), harnessy Chromium/Playwright (K3), pełny przegląd kroków CI względem bramek (K3, czas).

## Uwagi poza zarzutami (nie blokują)

- Zakres: 21 plików z katalogów runów innego tematu (R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231) wchodzi przez łańcuch merge hkb-fc. Zgodne z allowlistą pozycją „pliki wchodzące z merge”.
- W worktree claude-wip/d5-hkbm jest nieśledzony plik dyspozycje/autobot/runs/R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231/11-evaluator-r1.md (nie wchodzi w commit). Do uprzątnięcia przed integracją.
- Ten raport zapisano w worktree tematu (ścieżka poniżej), nieśledzony, bez commita.

## Sprzątanie

Worktree przeglądu fc-B-SCALENIE-DATA-20261231-r1 usunięto (git worktree remove --force; prune). Nie ma pozostałości w git worktree list. Brak pushu, merge, PR i zmian w gra/.

Ścieżka raportu: /tmp/claude-0/s/978716030049/scratchpad/wt-hkbm/dyspozycje/autobot/runs/R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231/13-final-control-r1.md

## Werdykt

FAIL. Kod merge, test daty i harnessy są poprawne i zmierzone (K1-K4 spełnione w zakresie zmierzonym). Fałszywa teza w raporcie operatora (zarzut 1: „Nie zmieniono żadnego istniejącego wpisu”) oraz brak listy 15 usuniętych wpisów i ich powodu (zarzut 2) wymagają poprawki raportu w kolejnej rundzie (defenseNeeded=true).
