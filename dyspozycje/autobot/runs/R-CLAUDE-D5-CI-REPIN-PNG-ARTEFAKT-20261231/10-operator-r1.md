# 10-operator-r1 — R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231
GOAL: Przy różnicy (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu; brak różnic nie tworzy plików.
ZMIANY/COMMIT: commit 75bae73957 w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-png (gałąź claude-wip/d5-repin-png, baza f24ee15893). Allowlista zachowana:
- .github/workflows/frontend-v2.yml (krok upload PNG: actions/upload-artifact@v4 → @v6, komentarz po angielsku)
- src-tauri/frontend-v2/tools/dom-harness/png-evidence.mjs (nowy: zapis tylko różniących się par, limit 40 par i 16 MiB na wywołanie)
- src-tauri/frontend-v2/tools/dom-harness/png-evidence.test.mjs (nowy: 6 testów)
- src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2c.mjs, run-repin-ui3b.mjs, run-repin-ui3c.mjs, run-repin-ui3d.mjs (blok --png-dir → writePngEvidence; log PNG-EVIDENCE)
Pliki gra/ nie zmienione. Raport (ten plik) zapisany w worktree, niezacommitowany.

K1 — stan przed (zmierzone w kodzie):
- Harnessy zapisywały przy --png-dir web-PNG dla WSZYSTKICH scen (także identycznych) oraz port-PNG tylko przy różnicy (ui2c, ui3b, ui3c, ui3d). Katalog nie był pusty nawet przy zielonym przebiegu, więc założenie z dispatchu „krok repin nie zapisuje zrzutów PNG” jest nieprecyzyjne: zapisywał, ale za dużo (pełny zestaw web).
- Krok upload (`if: always()`, `if-no-files-found: ignore`, retencja 7 dni, actions/upload-artifact@v4 na Node 20) już istniał.
- Efekt: artefakt przebiegu zawsze zawierał wszystkie web-zrzuty; brak różnic nie dawał pustego, czytelnego wyniku.

K2 — stan po zmianie:
- Zapis tylko przy różnicy (bajty web ≠ port, albo brak portu). Obie strony trafiają na dysk. Brak różnic: brak pliku i brak katalogu.
- Limit rozmiaru: 40 par i 16 MiB na wywołanie harnessu; pominięte pary są liczone i wypisywane (skipped_over_bound).
- Upload: @v6 (Node 24). Weryfikacja: action.yml w upstream (raw.githubusercontent, tag v6) ma `using: 'node24'`; tag v5 ma `node20`. Nie weryfikowano na GitHub-runnerze (brak dostępu do API GitHub dla tego repo w sesji).
- Retencja zostawiona 7 dni (już krótka, zgodna z newgame-pix-diag). Gdyby owner chciał krócej, to jedna zmiana liczby.
- Bramkowanie DOM/VEC/ERR/COVER bez zmian; PIX nadal raportowane przez --pix-report-only; logika porównania nie zmieniona (zmienił się tylko sposób zapisu).

K3 — test:
- Testy jednostkowe png-evidence.test.mjs: identyczne pary → brak pliku i brak katalogu; sztuczna różnica → dwa pliki (web-/port-); port brakujący → plik web; mieszany przebieg → tylko różniąca się scena; limit par i limit bajtów.
- Test end-to-end lokalny: run-repin-ui3b.mjs z --png-dir na pinie repin-ui3-9b019a7d (git archive gra/src gra/data) w Chromium 159 (HeadlessChrome). Wynik: PNG-EVIDENCE written=9 skipped_over_bound=0 bytes=9076746; katalog zawiera 18 plików (9 web + 9 port); PIX_różnych=9 zgodnie z notatką w workflow („locally 9 PNG differences, all in the baseline”); BAZA-ODSTEPSTW nieoczekiwanych=0 nieaktualnych=0; EXIT 0. Przed zmianą ten sam przebieg zapisałby 22 web + 9 port (zrzutów=22 w logu).

K4 — bramki:
- node --check: run-repin-ui2c/3b/3c/3d, png-evidence — OK.
- node --test png-evidence.test.mjs — 6/6 OK; razem z pix-gate.test.mjs i png-diff-map.test.mjs — 19/19 OK.
- node tools/check-dom-harness-ci.mjs — ok (harness files reached from CI: 13; run-*.mjs poza CI z wpisem: 58); node --test tools/check-dom-harness-ci.test.mjs — 15/15 OK.
- actionlint .github/workflows/frontend-v2.yml — OK.
- node --test tools/check-frontend-ci-paths.test.mjs tools/check-web-pins-ci.test.mjs — 11/11 OK.
- git diff --check (roboczo i f24ee15893..HEAD) — OK.
- node tools/i18n/check-new-code-en.mjs --base f24ee15893 --head 75bae73957 — 0 trafień, 161 dodanych linii w 7 plikach sprawdzonych, mode=error. (Wcześniej usunięto polskie znaki z tekstu logu PNG-EVIDENCE.)
- Cargo: nie uruchamiany (zmiany tylko JS/YAML), więc .target nie powstał.
- npm ci w src-tauri/frontend-v2 worktree tematu: wykonane (53 pakiety), potrzebne do harnessu.

Czas kroku (K2, „zmierz lokalnie”):
- Zmierzono jeden harness (ui3b) po zmianie: real 2m32s (user 25.5 s, sys 6.2 s) na tej maszynie.
- NIE zmierzono wersji PRZED dla porównania czasu. Zmiana nie dotyka obliczeń porównania ani renderu; dodaje tylko zapis różniących się par (9 par, 9 MB). Różnica czasu jest w praktyce pomijalna, ale nie jest to pomiar przed/po.
- Czas czterech harnessów na runnerze (ubuntu-latest, 2 vCPU) nieznany; timeout 12 min zostaje bez zmian, do weryfikacji po pierwszym przebiegu CI.

TESTY: patrz K4 (wszystkie wymienione komendy zielone).
BLOKADY:
- Brak pomiaru czasu przed/po dla pełnego kroku (4 harnessy). Potrzebny przebieg CI lub osobny pomiar przed zmianą.
- Brak weryfikacji na GitHub: upload-artifact@v6 i kształt artefaktu dopiero w pierwszym przebiegu CI (commit nie został wypchnięty).
- Pozostałe harnessy (ui2c, ui3c, ui3d) nie zostały uruchomione lokalnie; zmiana w nich jest mechaniczna (ten sam helper, testy helpera pokrywają logikę), ale nie zobaczono ich wyniku.
RUNDY: 1/10 (Operator).
NASTĘPNY KROK: Evaluator: sprawdzić commit 75bae73957 względem allowlisty K1–K4 i zdecydować o zamknięciu braku pomiaru czasu (przed/po) oraz o v6 na CI.
DEPLOY/PUSH: NIE WYKONANO

---

## Uzupełnienie Obrony r1 (odpowiedzi na zarzuty 1–3 Evaluatora)

### Pomiar czasu kroku przed i po zmianie (zarzut 1, K2 „zmierz lokalnie”)

Pomiar na tej samej maszynie (4 vCPU, współdzielona z innymi procesami; średnie obciążenie ok. 2–3,6), te same cztery harnessy
w kolejności CI, te same argumenty (`--web-dir` = pin `repin-ui3-9b019a7d` z `git archive`, `--playwright`, `--png-dir`,
`--pix-report-only`). Przed = commit `f24ee15893` (różni się od `5d655ff9d7` tylko plikiem `00-dispatch.md`, więc kod
harnessów jest tu stanem sprzed zmiany). Po = commit `75bae73957`. Przebiegi naprzemiennie: przed r1, po r1, przed r2, po r2.
Surowe logi: `scratchpad/timing/` (summary.txt, katalogi `before-r1`, `after-r1`, `before-r2`, `after-r2`).

| harness   | przed r1 [s] | przed r2 [s] | przed średnia | po r1 [s] | po r2 [s] | po średnia | różnica |
|-----------|-------------:|-------------:|--------------:|----------:|----------:|-----------:|--------:|
| ui2c      | 36,4         | 36,7         | 36,6          | 36,6      | 37,3      | 36,9       | +0,3 s (+0,9%) |
| ui3b      | 152,6        | 150,6        | 151,6         | 153,4     | 152,3     | 152,9      | +1,3 s (+0,8%) |
| ui3c      | 41,1         | 40,5         | 40,8          | 42,0      | 41,1      | 41,6       | +0,8 s (+2%)   |
| ui3d      | 75,2         | 74,5         | 74,9          | 77,6      | 77,2      | 77,4       | +2,6 s (+3,4%) |
| **krok (4 harnessy)** | 305,3 | 302,4 | **303,8** | 309,7 | 307,9 | **308,8** | **+5,0 s (+1,6%)** |

Wnioski: łączny czas kroku wzrósł o ok. 5 s na ok. 5 minut (1,6%), w rozrzucie pomiarów przed/po (±2 s przy dwóch
przebiegach). Dodatkowy koszt zmiany ma źródło w zapisie tylko różniących się par: w przebiegu po zmianie ui3c i ui3d
nie zapisały żadnej pary (`PNG-EVIDENCE written=0`), a ui3b zapisało 9 par (9 076 746 B, 18 plików). Przed zmianą
ui3b zapisywało 22 zrzuty web + 9 port (31 plików w katalogu). Różnica w ui3d (+2,6 s) nie wynika z zapisu PNG, bo
nic nie zapisano; traktuję ją jako szum obciążenia maszyny, co nie jest dowodem, bo n=2. Uznaję to za „bez istotnej
zmiany” zgodnie z K2. Czas na runnerze CI (ubuntu-latest, 2 vCPU) nadal nieznany, limit `timeout-minutes: 12` bez zmian.

### Nazwy plików w artefakcie (zarzut 2)

Potwierdzone w diffie `f24ee15893..75bae73957`:
- ui3c: przed `ui3c-web-<k>.png` / `ui3c-port-<k>.png` (`run-repin-ui3c.mjs`, były wpisy `writeFileSync`); po `web-ui3c-<k>.png` / `port-ui3c-<k>.png` (prefiks harnessu przeniesiony z przodu przez `png-evidence.mjs`, linia wywołania `run-repin-ui3c.mjs:895`, `name: ui3c-${key}`).
- ui3b: przed sanityzacja `[\w.-]` (znak `@` zamieniany na `_`); po `[\w.@-]` (`png-evidence.mjs`, `evidenceFileStem`), więc `@` w kluczu sceny zostaje w nazwie.
- Katalogi per harness (`repin-pix/<harness>`) nie zmieniły się, więc kryteria dispatchu są spełnione. Zmiana nazw jest świadoma i odnotowana tutaj: czytelnik starego artefaktu, szukający `ui3c-web-*`, musi szukać `web-ui3c-*`. Kod nie zmieniany (nit).

### Pełne zestawy node --test (zarzut 3, dowód K4)

Uruchomione ponownie w worktree tematu (`75bae73957`, po `npm ci` w `src-tauri/frontend-v2`), z katalogu `src-tauri/frontend-v2`:
- `node --test tools/dom-harness/*.test.mjs`: tests 95, pass 95, fail 0.
- `node --test tools/*.test.mjs`: tests 207, pass 202, fail 0, skipped 5 (pominięcia zadeklarowane w testach, nie błędy).
- `node --test tools/dom-harness/png-evidence.test.mjs`: 6/6 (K3).
- `git diff --check 5d655ff9d7 HEAD`: rc=0.

### Stan po odpowiedziach

- K1: bez zmian (stan przed opisany w sekcji K1 wyżej i potwierdzony w diffie).
- K2: pomiar czasu wykonany (tabela wyżej), zapis tylko różniących się par, v6 (Node 24, potwierdzone przez Evaluatora z action.yml). Weryfikacja na GitHub runnerze nadal czeka na pierwszy przebieg CI.
- K3: test jednostkowy helpera zielony (6/6). Sztuczna różnica w pełnym harnessie nie była uruchamiana, tylko helper.
- K4: jak wyżej.
- Commit tematu `75bae73957` nie został zmieniony przez Obronę (kod bez zmian).

BLOKADY (aktualne): brak weryfikacji `upload-artifact@v6` i kształtu artefaktu na GitHub (wymaga pierwszego przebiegu CI); pomiar czasu na runnerze CI nieznany.
