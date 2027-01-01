STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101
GOAL: Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.
ZMIANY/COMMIT: eeaa0da6e124fc1b058e3a68cfd37a16eac95178 (claude-wip/d5-njob). Baza 6ffc27538e (merge-base z origin/rust-port-wip/civ3-claude-20261220 = 6ffc27538e). Zakres zgodny z allowlistą: .github/workflows/frontend-v2.yml (+14/-4, tylko komentarze i pętla repin), katalog runu R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101 (00-dispatch, 10-operator-r1, 12-obrona-r1). Brak zmian w gra/, tools/, w innych workflow. Nie commitowałem.
TESTY: (szczegóły w tabeli K1–K3 poniżej)
BLOKADY: Brak blokad technicznych. Werdykt FAIL wynika z fałszywej tezy: zmiana nie skraca najwolniejszego joba na wip (patrz K1 i zarzut 1).
RUNDY: 1/10
NASTĘPNY KROK: Operator, runda 2: (a) powtórzyć pomiar K1 i wskazać najwolniejszy job na wip; (b) poprawić wybór celu tak, by zmiana dotyczyła tego joba (bez usuwania poleceń testowych, progów i pokrycia; pomiar przed/po w czasie CI lub z liczbami lokalnymi jak przy K2); (c) opisać w DECYZJA, czy zmiana repin w frontend-v2 ma zostać jako osobny, poboczny wkład (bez przypisywania mu skrócenia najwolniejszego joba). Dopiero po tym Evaluator i Final Control ponownie. Jeśli właściciel chce celu „frontend-v2”, musi to zlecić wprost (zmiana celu tematu to decyzja właściciela, nie agenta).
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja zarzutu 1 i odpowiedzi

Zarzut 1 (brak ustaleń; uwagi: (1) ryzyko 2 vCPU, (2) nit o czasie sekwencyjnym) — ORZECZENIE: NAPRAW.
Teza „brak ustaleń” jest fałszywa: zmierzony najwolniejszy job na wip to inny job niż ten, który zmieniono (szczegóły: pkt 1 poniżej). Obrona przyjęła zarzut w całości, więc jej odpowiedź 1 też jest błędna w zakresie celu.

Odpowiedź 1, uwaga (1) (ryzyko 2 vCPU, weryfikacja pierwszym przebiegiem CI) — ODDAL jako wada wpływająca na werdykt; uwaga zasadna, nie blokuje.
Odpowiedź 1, uwaga (2) (nit, stare zdanie o czasie sekwencyjnym) — zmiana w eeaa0da sprawdzona: komentarz w .github/workflows/frontend-v2.yml (linie ok. 404–411) rozdziela pomiar PRZED (sekwencyjny, ~5.2 min / ~48 s CPU) i PO (~170 s real, ~47 s CPU, pomiar lokalny). Zgodne z diffem. Liczb PO nie zweryfikowałem (brak CI po zmianie; nie czytałem katalogu raportów), więc traktuję je jako pomiar lokalny, nie CI.

Ustalenia do naprawy (numerowane):

1. NAPRAW — cel nie jest spełniony. Zmiana dotyczy joba „Frontend v2 (typecheck + harness mapy 168x120 w Chromium)”, plik .github/workflows/frontend-v2.yml, job „Typecheck i harness:mapa-duza”. Jego wall time na wip (run 53110145128 i 53102623804 oraz 4 ostatnie przebiegi): 15.1–16.9 min. Krok „Harnesy repin” to 309 s (run 53110145128: 08:12:37→08:17:46) i 307 s (run 53102623804). Najwolniejszy job na wip (4 ostatnie przebiegi, te same commity, ten sam runner): „Native Windows parity, tests, clippy and benchmarks”, 60.8–67.2 min (job 164438776199, run 53102623723: 06:48:03→07:53:20). Rozbicie jego kroków: „All engine targets” 51.8 min, „Public parity and golden vectors” 5.2 min, „Benchmark profile compile” 4.9 min, „Clippy” 1.8 min, reszta <0.5 min. Kolejni kandydaci: „Public parity, tests, clippy and benchmarks” 35.6–50.4 min, „Web vs Rust screenshot comparison” 32.0–42.8 min. Frontend-v2 jest w tym rankingu dopiero po kilku jobach (ok. 16 min). Skutek: nawet pełne usunięcie kroku repin skraca job frontend-v2 o ok. 5 min i nie zmienia najwolniejszego joba. Odpowiedź obrony i tytuł celu („skrócenie najwolniejszego joba”) są rozbieżne z pomiarem.
   Poprawka: Operator w rundzie 2 powtarza K1 (ten sam sposób: gh api, tylko odczyt; ostatnie przebiegi na wip; mediana i zakres), wskazuje właściwy job i jego krok dominujący, a zmianę kieruje tam. Dla „All engine targets” (51.8 min) nie wolno usuwać poleceń testowych: dozwolone są np. podział na równoległe joby o tym samym inwentarzu testów, zmiana grupowania albo cache, każda z pomiarem przed/po i bilansem pokrycia (K2). Nie ma tu wymogu zmiany progów.

2. Uwaga do K2 (nie wada): w zmienianym pliku nie ma zmian w grupach concurrency, w timeoutach (12/25 min), w poleceniach testowych ani w krokach strażników; diff dotyczy tylko kroku repin i komentarzy. Ta część zmiany jest poprawna.

3. Uwaga (nie wada) do pętli repin: sprawdziłem symulacją w bashu (set -e, `wait` na PID-ach, `declare -A`), że porażka któregokolwiek z czterech harnessów daje kod 1 i komunikat ::error:: z nazwą harnessu. Cztery harnessy mają własne mkdtemp (TMP), serwer listen(0) na 127.0.0.1 i własne --png-dir (repin-pix/<harness>), logi run-logged.sh mają unikalne nazwy dom-repin-<harness>. Wspólne zasoby: tylko read-only web export (git archive do $pin_dir). Nie znalazłem wspólnych zapisów w build.mjs, chromium-path.mjs, pix-gate.mjs, png-evidence.mjs.

## K1 — pomiar czasów jobów na wip (tylko gh api, odczyt)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: czasy jobów na wip, najwolniejszy job i rozbicie na kroki | `gh api repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip/civ3-claude-20261220` (1000 runów), następnie `actions/runs/<id>/jobs` dla 24 przebiegów (6 workflow × 4) oraz `actions/jobs/<id>` (kroki). Najwolniejszy job: „Native Windows parity, tests, clippy and benchmarks” 60.8–67.2 min (4 przebiegi); rozbicie: „All engine targets” 51.8 min. Job frontend-v2 „Typecheck i harness:mapa-duza”: 15.1–16.9 min; krok repin 309 s | NIESPEŁNIONE w zakresie celu: zmieniony job nie jest najwolniejszym jobem (patrz pkt 1) |
| K1 (mierzalność) | Pomiar wykonany dla wszystkich workflow mających przebiegi na wip w tej sesji | spełnione jako pomiar |

## K2 — zmiana bez utraty poleceń testowych, progów, pokrycia; grupy concurrency, logi i strażniki zachowane

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K2: inwentarz poleceń przed i po | `git diff 6ffc27538e..eeaa0da6 -- .github/workflows/frontend-v2.yml`: zmiana tylko w komentarzach i w pętli repin (4 harnessy, te same argumenty i nazwy logów `dom-repin-<harness>`, `|| {` zamienione na `wait`). Żadna linia poleceń testowych innego joba nie zmieniona | spełnione |
| K2: progi i pokrycie | timeout-minutes 12 i 25 bez zmian (brak zmian w diffie); żadne `--pix-report-only`, `--expected` ani progi nie zmienione | spełnione |
| K2: grupy concurrency, logi, strażniki | brak zmian w bloku concurrency; run-logged.sh i kroki strażników (27, 28) bez zmian | spełnione |
| K2: koszt wariantów przy stracie pokrycia | nie dotyczy (zmiana nie traci pokrycia) | nie dotyczy |

## K3 — actionlint, testy tools/**, strażniki, bramka języka

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| actionlint | `actionlint .github/workflows/frontend-v2.yml` (worktree na eeaa0da6) → rc 0 | spełnione |
| tools/**/*.test.mjs (root) | `node --test $(git ls-files 'tools/*.test.mjs' 'tools/**/*.test.mjs')` → `# tests 928 # pass 928 # fail 0` (rc 0). Obrona podała 802/802; liczba różni się (inny zakres glob), nie jest to wada | spełnione |
| tools/**/*.test.mjs (src-tauri/frontend-v2) | po `npm ci` w worktree: `node --test` na 37 plikach → `# tests 362 # pass 357 # fail 0 # skipped 5` (rc 0). Obrona podała 233 pass/0 fail | spełnione (0 fail; 5 skipped) |
| strażniki frontend-v2 | `npm run check` (w tym verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions, verify-port-completeness, check-no-logic-imports) → rc 0 | spełnione |
| strażniki w stylu „47/47” | nie odtworzono (brak wskazanej listy 47 kontroli) | NIE MIERZONE, powód: brak definicji zbioru |
| check-dom-harness-ci „61/20” | nie znaleziono skryptu o tej nazwie w git ls-files (worktree na eeaa0da6) | NIE MIERZONE, powód: skrypt nieobecny pod podaną nazwą |
| bramka języka | `node tools/i18n/check-new-code-en.mjs --base 6ffc27538e --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s); 14 in-scope added line(s) in 1 file(s) checked` (rc 0) | spełnione |
| git diff --check | `git diff --check 6ffc27538e..HEAD` → rc 0 | spełnione |
| zakres = allowlista | diff names: tylko .github/workflows/frontend-v2.yml i katalog runu | spełnione |

Nie uruchamiałem CI, nie uruchamiałem natywnej aplikacji Tauri, nie uruchamiałem harnessów Chromium z repin (nie było to wymagane przez K3 i dispatch zakazuje uruchamiania CI). Worktree przeglądu usunięty (git worktree remove). Worktree tematu i jego gałąź nie zmienione; node_modules zainstalowane tylko w worktree przeglądu i usunięte razem z nim.

## Orzeczenie per zarzut

- Zarzut 1 — NAPRAW (teza „brak ustaleń” nieprawdziwa; cel nieosiągnięty, patrz pkt 1).
  - Uwaga (1) ryzyko 2 vCPU — ODDAL jako wpływającą na werdykt (zasadna, bez wpływu).
  - Uwaga (2) nit komentarza — ODDAL jako wadę (zmiana w eeaa0da poprawna).
- DO DECYZJI CZŁOWIEKA: nic w tym werdykcie; ewentualna zmiana celu tematu z frontend-v2 na inny job wymaga zlecenia właściciela.

Werdykt: FAIL (defenseNeeded=true). Powód: fałszywa teza celu, nie wada techniczna kodu eeaa0da.
