# 13-final-control-r1: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231
GOAL: przy różnicy PNG (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu; bez zmiany bramek DOM/VEC/ERR/COVER.
ZMIANY/COMMIT: Final Control nie zmieniał kodu i nie commitował. Badany stan: 9fbdebacfc1bb64dceddefa7f8ca5c56d870fd69 (commity 75bae73957 i 9fbdebacfc nad f24ee15893). Baza 5d655ff9d70b0e18dbd95993aef495f1b52893e0 jest merge-base. Zakres baza..HEAD: 10 plików, wszystkie w allowliście: `.github/workflows/frontend-v2.yml`; `src-tauri/frontend-v2/tools/dom-harness/` (png-evidence.mjs, png-evidence.test.mjs, run-repin-ui2c/ui3b/ui3c/ui3d.mjs); katalog runu `R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231` (00, 10, 12). Brak zmian w `gra/`. `git diff --check` rc 0. Poza zakresem diffu: w worktree tematu jest nieśledzony plik `11-evaluator-r1.md` (nie jest w commicie 9fbdebac); nie ruszany.
TESTY: patrz tabela poniżej. Świeży worktree `fc-IN-PNG-ARTEFAKT-20261231-r1` (usunięty na końcu). Przed `npm ci` w `src-tauri/frontend-v2` testy dom-harness dawały 12 błędów `ERR_MODULE_NOT_FOUND` (i18n-dto-marker). Po `npm ci` (53 pakiety) zielono.
BLOKADY: brak blokad uniemożliwiających PASS. Kryteria niemierzalne lokalnie wymienione niżej.
RUNDY: 1/10
NASTĘPNY KROK: Operator, runda 2, dokumentacyjnie (bez zmiany kodu): zarzuty 1–3 z sekcji „Zarzuty”. Potem Evaluator i Final Control z tym samym ID. Integracja dopiero po ich PASS.
DEPLOY/PUSH: NIE WYKONANO

## Pomiary kryteriów końca (K1–K4) na 9fbdebacfc1bb64dceddefa7f8ca5c56d870fd69

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 stan przed (co zapisywane, --png-dir) | `git show 5d655ff:.github/workflows/frontend-v2.yml`: krok repin przekazuje `--png-dir "$RUNNER_TEMP/repin-pix/$h"` dla ui2c, ui3b, ui3c, ui3d; upload `actions/upload-artifact@v4`, `if: always()`, `if-no-files-found: ignore`, retencja 7. Diff harnessów (`git diff 5d655ff HEAD -- .../run-repin-*.mjs`): przed zmianą każdy harness zapisywał `web-<klucz>.png` dla KAŻDEJ sceny, a `port-<klucz>.png` tylko przy różnicy (ui3c: `ui3c-web-`/`ui3c-port-`; ui2c bez sanityzacji klucza). | spełnione |
| K2a harnessy zapisują PNG różniących się scen | Po zmianie, ui3b na pinie 9b019a7d8 (`node tools/dom-harness/run-repin-ui3b.mjs --web-dir <pin> --png-dir <dir> --pix-report-only ...`, Chrome 159): log `PNG-EVIDENCE written=9 skipped_over_bound=0 bytes=6806261`; `PIX_różnych=9`; katalog: 18 plików = 9 par `web-`/`port-`. Przed zmianą: 31 plików (22 web + 9 port). Pozostałe trzy harnessy: tylko składnia (`node --check`) i przegląd diffu, bez uruchomienia. | spełnione dla ui3b; ui2c, ui3c, ui3d nie uruchomione |
| K2b upload także przy zielonym kroku z różnicami | `.github/workflows/frontend-v2.yml` (HEAD): krok upload ma `if: always()`, `path: ${{ runner.temp }}/repin-pix/`, `if-no-files-found: ignore`, `retention-days: 7`. Statycznie spełnione. Realny upload na runnerze wymaga przebiegu CI. | spełnione statycznie; przebieg CI nie zmierzony lokalnie |
| K2c upload-artifact v6 (Node 24) | `curl https://raw.githubusercontent.com/actions/upload-artifact/<tag>/action.yml`: v4 `runs.using: node20`, v5 `node20`, v6 `node24`. Wejścia `name`, `path`, `retention-days`, `if-no-files-found` obecne w v6. | spełnione |
| K2d rozmiar ograniczony | Stałe w `png-evidence.mjs`: `MAX_PNG_EVIDENCE_PAIRS = 40`, `MAX_PNG_EVIDENCE_BYTES = 16 MiB` na wywołanie (= na harness, łącznie najwyżej 4 harnessy). Test „pair bound” i „byte bound” zielone. Pomiar: 9 par = 6,8 MB. | spełnione (limit na harness, nie łączny) |
| K2e retencja krótka | `retention-days: 7` w kroku upload (HEAD). | spełnione |
| K2f czas kroku bez istotnej zmiany (zmierz lokalnie) | ui3b, ten sam host, ten sam pin, po dwa przebiegi (`fc-time-ui3b.sh`): przed (5d655ff) 156,8 s i 158,7 s; po (9fbdebac) 158,9 s i 156,1 s. Średnio 157,8 s przed, 157,5 s po; rozrzut ±1,5 s. | spełnione dla ui3b; cztery harnessy i krok CI (12 min) nie zmierzone |
| K3a artificial difference daje dwa pliki | `node --test src-tauri/frontend-v2/tools/dom-harness/png-evidence.test.mjs`: 6/6 pass (test „artificial difference: both files are written”). | spełnione (test jednostkowy) |
| K3b brak różnic = brak plików | Test „identical web and port PNG: no file, no directory” pass. Przebieg ui3b z zerem różnic nie wykonany. | spełnione (test jednostkowy) |
| K3c bramkowanie DOM/VEC bez zmian | Diff czterech harnessów zmienia wyłącznie blok zapisu PNG (w ui3b/ui3d także pętla sprawdzania PIX została przeniesiona do bloku zapisu bez zmiany `diffs`). ui3b przed i po: `różnic=0`, `asercji_pokrycia=57/57`, `błędów_strony=0`, `webVectorsSha256=a0222251…b32e86` identyczny w obu. | spełnione |
| K4a actionlint | `actionlint -no-color` w worktree: rc 0, bez wyjścia. | spełnione |
| K4b check-dom-harness-ci | `node src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs`: `ok; harness files reached from CI: 13; run-*.mjs outside CI with an entry: 58`, rc 0. Jego test `check-dom-harness-ci.test.mjs`: 15/15 pass. | spełnione |
| K4c node --test dom-harness | `node --test $(find tools/dom-harness -name '*.test.mjs')` w `src-tauri/frontend-v2` (11 plików): 95 testów, 95 pass, 0 fail, 0 skip. | spełnione |
| K4d node --test tools | (i) `src-tauri/frontend-v2/tools` (33 pliki): 316 testów, 311 pass, 0 fail, 5 skip. (ii) CI-style `find src tools` w frontend-v2: 884 testy, 878 pass, 0 fail, 6 skip. (iii) root `tools` (16 plików, styl tools-testy): 715 testów, 715 pass, 0 fail. Liczba „202” z zarzutu 3 nie odpowiada żadnemu z tych zestawów. | spełnione (0 fail) |
| K4e KOD-EN | `node tools/i18n/check-new-code-en.mjs --base 5d655ff9… --head HEAD`: `0 hit(s); 0 warning(s); 161 in-scope added line(s) in 7 file(s)`, rc 0. | spełnione |
| K4f git diff --check | `git diff --check 5d655ff9… HEAD`: rc 0. | spełnione |

Kryteria niemierzalne lokalnie (wymienione osobno, z powodem):
- K2b, realny upload-artifact na runnerze CI przy zielonym kroku z różnicami: wymaga przebiegu GitHub Actions. Lokalnie nie da się odtworzyć uploadu artefaktu.
- K2f, czas kroku CI (4 harnessy, runner 2 vCPU, limit 12 min): lokalny pomiar obejmuje tylko ui3b na 4-rdzeniowym hoście.
- K3b end-to-end (przebieg harnessu z zerem różnic, katalog nie powstaje): sprawdzone tylko testem jednostkowym.
- ui2c, ui3c, ui3d: nie uruchomione lokalnie, sprawdzone składnią i diffem.

## Ocena zarzutów (numer = numer zarzutu)

1. NAPRAW (dokumentacja, bez zmiany kodu). Teza trafna: raport Operatora ma tylko pomiar po zmianie. Pomiar przed zmianą wykonałem na tym samym hoście dla ui3b (K2f: 156,8 s / 158,7 s przed; 158,9 s / 156,1 s po). Wynik potwierdza brak istotnej zmiany czasu. Operator ma dopisać te liczby do swojego raportu, z podaniem polecenia, pinu i hosta. Pomiar czterech harnessów nie jest wymagany przez zarzut (wystarczy co najmniej ui3b).

2. NAPRAW (nota w raporcie, bez zmiany kodu). Teza trafna: ui3c zapisuje teraz `web-ui3c-<klucz>.png` (przedtem `ui3c-web-<klucz>.png`). Zmiana wynika z wspólnego `writePngEvidence`, nie łamie kryteriów. Do noty dopisuję dwa fakty, których zarzut nie podał: (a) ui3b i ui3d zachowują teraz `@` w nazwie pliku (dawny regex w ui3d nie zawierał `@`), (b) ui2c sanityzuje klucz (przedtem wstawiał surowy klucz). Harnessy zapisują do osobnych podkatalogów `repin-pix/<harness>`, więc kolizje nazw między harnessami nie występują.

3. NAPRAW (dokumentacja). Teza trafna: raport Operatora nie podaje pełnych zestawów. Wynik 0 fail potwierdzam. Liczby „dom-harness 95/95” i „tools 202” nie są spójne: dom-harness 95/95 zgadza się; „202” nie odpowiada żadnemu zestawowi. Operator ma podać polecenia i liczby z sekcji K4c i K4d oraz zapisać, że w świeżym worktree przed `npm ci` dom-harness daje 12 błędów `ERR_MODULE_NOT_FOUND`.

## Uwagi bez zarzutu (do wiadomości)
- Limit 16 MiB i 40 par działa na harness, nie łącznie. Komentarz w workflow („per harness”) jest zgodny z kodem.
- ui3b wyszukuje port przez `shots.find(...)` w pętli po `webShots`: O(n²) przy 174 scenach. Koszt pomijalny (zmierzony czas nie zmienił się).

## Zakres i sprzątanie
- Usunięte: worktree `fc-IN-PNG-ARTEFAKT-20261231-r1` i `fc-base-ui3b` (symlink do node_modules usunięty przed usunięciem worktree), katalogi `fc-pin`, `fc-pw`, zrzuty PNG z pomiarów. Brak cargo target.
- Zachowane logi: `/tmp/claude-0/s/978716030049/scratchpad/fc-ui3b-{before,after}-{1,2}.log`, `/tmp/claude-0/s/978716030049/scratchpad/fc-time-results.txt`, `/tmp/claude-0/s/978716030049/scratchpad/fc-fe-all.log`, `/tmp/claude-0/s/978716030049/scratchpad/fc-tools.log`, `/tmp/claude-0/s/978716030049/scratchpad/fc-fe-tools.log`.
- Nie czytałem katalogu raportów poza `00-dispatch.md` (wymagany przez dispatch).

## Podsumowanie werdyktu
Zmiana robi to, co GOAL: zrzuty różniących się par trafiają do artefaktu, bez zmiany bramek i czasu kroku (zmierzone na ui3b). Wszystkie testy i bramki statyczne zielone. Uwagi dotyczą raportu Operatora (zarzuty 1–3), nie kodu. Status PASS-WITH-NOTES z defenseNeeded=true, bo trzy poprawki dokumentacyjne muszą wejść przed integracją.
