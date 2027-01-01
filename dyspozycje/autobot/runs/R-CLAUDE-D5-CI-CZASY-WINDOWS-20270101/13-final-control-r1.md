# 13-final-control-r1 — R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: czasy jobów windows z przebiegów CI na wip; czy poz. 200 (CARGO_BUILD_JOBS 2 -> 4 w jobie windows rust-engine) dała zysk.
ZMIANY/COMMIT: Zakres oceniany: a15528ad41ed1b27520bb077ae6df5f8dda7c97d (merge-base z ace58ef7248491ab0ec8e76b85c3f3023e9d70b5 = baza). Zmiany ace58ef7..HEAD dotyczą wyłącznie katalogu runu (3 pliki, +203 linie: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Brak zmian w gra/ i w workflow. Ten raport nie jest commitowany; zapisany w worktree tematu wt-cwin (niezacommitowany plik). SHA raportu: brak (raport nie został scommitowany).
TESTY: (szczegóły w tabeli poniżej)
BLOKADY: brak blokad po stronie FC. Nie sprawdzono przyczyn anulowania dla 36 z 39 anulowanych przebiegów i dla 41 z 43 czerwonych przebiegów (poza wymienionymi w zarzutach i niżej). Przyczyny wewnętrzne nie mogły być wyłuskane z logów anulowanych przebiegów bez logów jobów (dwa przebiegi mają 0 jobów).
RUNDY: 1/10
NASTĘPNY KROK: Operator (ta sama runda 2, ten sam TEMAT) ma: (1) rozdzielić dane krok/job w K1 wg punktów niżej; (2) dopisać w K2 +61 % kontroli i zakres n; (3) poprawić cytat linii; (4) wpisać wyniki bramek i przyczyny anulowań albo wprost „nie sprawdzono”; (5) zmierzyć lub jawnie wyłączyć z wniosku przyczyny anulowań pozostałych przebiegów. Po poprawce Evaluator + FC.
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenie per zarzut

Brak odpowiedzi na zarzuty (sekcja „Odpowiedzi” pusta), więc każdy zarzut liczy się jak PRZYJMUJĘ (§3c pkt 2). Niezależnie zweryfikowano każdą tezę na faktach z git i gh api. Wszystkie cztery zarzuty potwierdzone.

1. NAPRAW. Zarzut poprawny: liczby „n=9 przed, n=0 po, mediana 920 s, min 577 s, max 1061 s” dotyczą kroku „Slow engine targets” wewnątrz jobu „Native Windows parity, tests, clippy and benchmarks” (9 runów), a nie jobu windows-slow. Job windows-slow ma inne liczby (punkt 2 poniżej). Poprawka: rozdzielić (a) krok w jobie parity: PRZED n=9, mediana 920 s, min 577 s, max 1061 s; PO brak kroku; (b) job windows-slow (CARGO_BUILD_JOBS: 2, kontrola): PRZED success n=4, mediana 859,5 s, min 811 s, max 909 s (runy 53073416824, 53088221780, 53095596848, 53120218299); PO success n=1, 1384 s (53128574601); czerwone 1395 s (53110145066) i 1463 s (53102623723).
2. NAPRAW. Zarzut poprawny. Job windows-slow w PO (1384 s) jest o 61 % dłuższy od mediany PRZED (859,5 s): 1384/859,5 = 1,61. Raport musi to jawnie odnotować w K2. Teza „porównanie niemożliwe” jest nieprawdziwa: porównanie jest możliwe, ale n jest za małe. Dodatkowo: czasy kontroli są dwumodalne (PRZED 811–909 s; czerwone 1395–1463 s; PO 1384 s), a run 53120218299 o 09:37 (ta sama konfiguracja co PRZED) ma 851 s. Kontrola więc zmienia się o ok. 60 % bez zmiany konfiguracji, co jest co najmniej tak dużym szumem jak ewentualny efekt zmiany. Wniosek „brak dowodu zysku, n=1” pozostaje poprawny.
3. NAPRAW (nit). Zarzut poprawny. W dbd30bd5e7 CARGO_BUILD_JOBS: 4 jest w linii 198 (`git show dbd30bd5e7:.github/workflows/rust-engine.yml`). W 570ef9bed, f5e532ecae i ace58ef7 jest w linii 199. Cytat musi podawać SHA, np. „rust-engine.yml:198 @dbd30bd5e7”.
4. NAPRAW. Zarzut poprawny. (a) Wyniki bramek mają być wpisane, nie odsyłane: `git diff --check ace58ef7248491ab0ec8e76b85c3f3023e9d70b5..HEAD` zwraca pusty wynik, rc=0; `node tools/i18n/check-new-code-en.mjs --base ace58ef7248491ab0ec8e76b85c3f3023e9d70b5 --head HEAD` zwraca „new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s)”, rc=0. (b) Przyczyny anulowań, których raport nie może podać bez sprawdzenia: 51737137211 (job parity anulowany 06:29:07 w kroku „All engine targets”; ostatnia linia testu 06:28:56; następny run 51739765874 utworzony 06:29:03; w logu brak wpisu o przyczynie anulowania — zapisać „log nie zawiera przyczyny”, nie „bez przyczyny w logu” bez wyjaśnienia). 53024056486 i 53014496656: 0 jobów, brak logów, przyczyna nieustalona. Uwaga: na wip `cancel-in-progress` jest `false` (rust-engine.yml, linia 31 @a15528ad: `cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}`), więc koincydencja z następnym pushem nie jest dowodem mechanizmu concurrency; nie wolno tego przypisywać concurrency bez dowodu.

## Dodatkowe ustalenia FC (nie z zarzutów)

5. NAPRAW. Kryterium K1 wymaga przyczyn dla anulowanych i czerwonych przebiegów. W zestawie 124 runów wip: 39 anulowanych, 43 czerwone, 42 zielone; run_attempt = 1 dla 124/124. Zbadano: 2 czerwone windows-slow (przyczyna poniżej) i 3 anulowane (z zarzutu 4). Pozostałe 36 anulowanych i 41 czerwonych przebiegów nie są zbadane. Poprawka: zbadać albo jawnie napisać „nie sprawdzono” z liczbą i zakresem.
6. NAPRAW. Brakujący pomiar traktowany (krok „All engine targets” w jobie parity, gdzie działa zmiana CARGO_BUILD_JOBS 4): PO n=1 (53128574601: 2835 s); PRZED n=6 bez kroku „Slow engine targets” (53073416824 2806 s, 53088221780 3120 s, 53095596848 3180 s, 53102623723 3105 s, 53110145066 3424 s, 53120218299 3350 s): mediana 3150 s, min 2806 s, max 3424 s. Całe joby parity (ta sama kompozycja): PRZED 3648, 3960, 4033, 3917, 4280, 4223 s (mediana 3996,5 s); PO 3559 s. Wynik PO mieści się w zakresie PRZED, wolno napisać „brak wykazanego zysku, n=1”. Runy 9 przebiegów z krokiem „Slow engine targets” (52966689200 … 53067112124) mają inną kompozycję jobu i nie są porównywalne z PO.
7. NAPRAW (dopisać do K2). Zmierzone przyczyny czerwonych przebiegów windows-slow: runy 53102623723 (sha 7e0ef22df2) i 53110145066 (sha 8566ec3cb2), job „Slow engine targets (suite_slow, p6_d4_relief_seeds), native Windows”: test `p6_d4_start_city_names::session_start_city_names_match_web`, asercja „start cities differ from web”, `rust-port/engine/tests/p6_d4_start_city_names.rs:293` (linia w obu SHA; w a15528ad ta asercja jest w linii 333). Job Linux tego samego suite w obu runach także ma konkluzję failure; jego przyczyna nie była sprawdzona.
8. NAPRAW (K2, vCPU). Kryterium „sprawdzić z logu faktyczną liczbę vCPU runnera” nie jest mierzalne: logi (`actions/jobs/{id}/logs`, windows-slow 164438776235 i parity 164519669369) podają tylko obraz `windows-2025-vs2026`, wersję 20261213.340.1 i nie podają liczby procesorów. Liczba „4 vCPU” w komentarzu workflow jest założeniem (commit f5e532ecae to przyznaje), nie danymi. Raport musi to zapisać jako niezmierzalne z logu/API, nie jako potwierdzone.

## Tabela kryteriów końca (K1–K3, dispatch + dopiski)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: od którego commita zmiana poz. 200 jest na wip | `git log -S"CARGO_BUILD_JOBS: 4" -- .github/workflows/rust-engine.yml` → dbd30bd5e7; `git merge-base --is-ancestor dbd30bd5e7 a15528ad` → tak; dbd30bd5e7 jest przodkiem ace58ef7 | spełnione |
| K1b: czasy jobów windows przed/po (min/mediana/max, run ID, SHA, liczba prób) | `gh api repos/maciejsieracki/The-Game/actions/workflows/rust-engine.yml/runs` (124 runy na rust-port-wip/civ3-claude-20261220), `gh api .../runs/{id}/jobs` dla 124 runów; wyniki w pkt 1, 2 i 6; run_attempt = 1 dla 124/124 | spełnione (dane); raport wymaga rozdziału zgodnie z pkt 1 i 6 |
| K1c: anulowane i czerwone osobno z przyczyną plik:linia | czerwone windows-slow (2/2): `p6_d4_start_city_names.rs:293` (pkt 7); anulowane zbadane (3/39): bez przyczyny ustalonej (pkt 4b); reszta 36 anulowanych i 41 czerwonych nie zbadana (pkt 5) | niespełnione |
| K2: uczciwy wniosek (zysk / brak / za mało danych, z n) | PO n=1; treatment (krok All engine targets) PO 2835 s vs PRZED mediana 3150 s (n=6), w zakresie PRZED; kontrola windows-slow PO 1384 s vs PRZED mediana 859,5 s (n=4), +61 %. Wniosek: za mało danych, brak dowodu zysku | wniosek spełniony; uzasadnienie wymaga poprawek (pkt 2, 6) |
| K2: liczba vCPU runnera z logu | logi nie podają liczby vCPU (pkt 8) | niezmierzalne z logu/API — wymienione osobno, z powodem |
| K3a: git diff --check czysto | `git diff --check ace58ef7248491ab0ec8e76b85c3f3023e9d70b5..HEAD` → pusty wynik, rc=0 | spełnione |
| K3b: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base ace58ef7248491ab0ec8e76b85c3f3023e9d70b5 --head HEAD` → 0 hit(s), 0 in-scope lines, rc=0 | spełnione |
| Zakres = allowlista (katalog runu) | `git diff --stat ace58ef7..a15528ad` → 3 pliki w runs/R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101/ | spełnione |

Kryteria niezmierzalne z powodu: liczba vCPU runnera z logu (logi jej nie zawierają), czas CPU (user) z dispatchu (API GitHub go nie podaje; lokalnego czasu CPU nie było w zakresie tej rundy).

## Weryfikacja bramek

Cargo, npm i build nie były uruchamiane (tylko odczyt git i gh api). Nie tworzono CARGO_TARGET_DIR. Worktree FC fc-I-CZASY-WINDOWS-20270101-r1 usunięty na końcu. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/.

## Werdykt

FAIL: defenseNeeded=true. Zarzuty 1–4 przyjęte jako NAPRAW. Błąd K1 (pkt 1) to fałszywe przypisanie liczb do jobu, więc wymaga poprawki. Nie jest to błąd metodologiczny wniosku (ten pozostaje „brak dowodu zysku, n=1”). Po poprawce: kolejna runda Operatora, potem Evaluator i FC. Limit 10 rund nie jest zbliżony (runda 1/10).
