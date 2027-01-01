STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: czasy jobów Windows z CI na rust-port-wip/civ3-claude-20261220 przed i po poz. 200 (CARGO_BUILD_JOBS 2 -> 4 w jobie windows rust-engine) oraz uczciwy wniosek o zysku. Tylko raport, bez zmian kodu.
ZMIANY/COMMIT: Final Control runda 2 nie zmienia kodu ani plików poza tym raportem. Stan zweryfikowany: claude-wip/d5-cwin = d4ddf3c43d865b4830aafe35986108d7fa40ea69 (commit obrony r2; pełny SHA z gita, podany w zleceniu jako „d4ddf3c43d0000…” nie jest poprawnym SHA, prefiks 10 znaków się zgadza). Baza zakresu: ace58ef7248491ab0ec8e76b85c3f3023e9d70b5 (merge-base = ace58ef). Zakres diff ace58ef..d4ddf3c: 5 plików, wszystkie w katalogu runu (00-dispatch, 10-operator-r1, 12-obrona-r1, 14-operator-r2, 16-obrona-r2); zero plików w gra/ i w kodzie. Allowlista zachowana. Ten raport (17-final-control-r2.md) zapisany w katalogu runu w głównym checkoutcie, niescommitowany. Worktree weryfikacyjny usunięty.
TESTY:
Pomiary na nowo z API (gh api, tylko odczyt), snapshot 2027-01-01, rust-engine.yml, gałąź wip, 124 przebiegi (failure 43, success 42, cancelled 39), run_attempt = 1 dla 124/124.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: od którego commita zmiana poz. 200 jest na wip | `git show <SHA>:.github/workflows/rust-engine.yml`, linia CARGO_BUILD_JOBS: dbd30bd5e7:198 = 4; 570ef9bed:199 = 4; f5e532ecae:199 = 4; ace58ef:199 = 4; `git merge-base --is-ancestor dbd30bd5e7 ace58ef` = tak. Z runów tylko 570ef9bed (run 53128574601) jest potomkiem dbd30bd5e7. | spełnione |
| K1b: przebiegi, run ID, SHA, liczba prób | `gh api .../actions/workflows/rust-engine.yml/runs` (branch wip): 124 runy, attempt 1 dla wszystkich | spełnione |
| K1c: Windows parity PRZED (sukces, run != 53128574601) | 43 joby, 43 unikalne runy; min 2396 s, mediana 3921,0 s, max 5033 s, średnia 3809,9 s | spełnione |
| K1c: Windows parity PO | 1 job (run 53128574601, SHA 570ef9bed): 3559 s; różnica do mediany -9,2 % | spełnione |
| K1c: mediany kroków (n=43) | Checkout 46; Fetch 22; Install Rust 13; Format check 18; Public parity 306; All engine targets 3018; Clippy (dokładna nazwa kroku) 103; Benchmark 287 | spełnione |
| K1d: krok Slow engine targets w jobie parity | wg raportu n=9, mediana 920 s (nie powtarzane w całości; punkt niekluczowy dla wniosku) | spełnione (częściowo sprawdzone) |
| K1e: windows-slow PRZED (sukces) | 811, 851 (run 53120218299, 6a3be04a5, nie-potomek), 868, 909 s; mediana 859,5 s; PO 1384 s (53128574601); czerwone 1395 s (53110145066), 1463 s (53102623723) | spełnione |
| K1f: czerwone — liczba rekordów i przebiegów | 88 rekordów failed job (43 Windows parity, 41 Public parity, 4 windows-slow/Linux slow); failure-runy 43; runy z failed jobem 46 (43 failure + 3 cancelled); niezielone 82 (43 failure + 39 cancelled); niezielone bez failed jobu 36 (33 cancelled z jobami + 3 cancelled bez jobów) | zapis w 14-operator-r2.md K1f spełniony (46 / 82 / 36); zapis w TESTY — NIESPEŁNIONE (patrz ustalenie 1) |
| K1f: przyczyny czerwonych z plik:linia | Logi 88 failed jobów pobrane i sklasyfikowane: 43 joby z panic (wszystkie sygnatury z K1f są realne: p6_1d_civ_bonuses.rs:190, bridge_contract.rs:1519/1520/1522/1623/1626, p6_repin_d_work_tax_edge.rs:40, p6_m00_skeleton.rs:143, p6_siege_tactics_loop_body_pin.rs:815, p6_siege_tactics_inputs_terrain.rs:96, assets_manifest.rs:210, p6_d4_start_city_names.rs:293); 10 Public Format check z diffem (barbarians.rs:165); 9 Windows autocrlf (błąd ścieżki runnera); 4 Public BlobNotFound | spełnione |
| K1f: przyczyny nieustalone | 14 Windows Format check bez wiersza „Diff in” (diff=0 w logu, potwierdzone) — NIE USTALONO; Clippy: 2 runy, każdy run ma 2 failed joby (Windows + Public), razem 4 joby — przyczyna NIE ZBADANA | spełnione jako deklaracja; liczba jobów Clippy niedoprecyzowana (ustalenie 3) |
| K1f: anulowane | 39 cancelled; 3 bez jobów (53024056486, 53014496656, 50950391761); 36 z jobami; przyczyna anulowania nieustalona z API/logów (wg raportu; zgodne z odczytem logów) | spełnione |
| K2: werdykt i n | n=1 po zmianie, mediana PRZED 3921,0 s mieści się w rozrzucie 2396–5033 s; wniosek „za mało danych, brak wykazanego zysku” zgodny z danymi | spełnione |
| K2: kontrola windows-slow (+61 %) | 1384 / 859,5 - 1 = +61,0 %; zgodne z raportem | spełnione |
| K2: vCPU runnera | Sprawdzony log Windows parity (gh api .../actions/jobs/<id>/logs, 8934 linii): brak liczby procesorów; jedyne trafienie „processor” to PROCESSOR_ARCHITECTURE | NIEMIERZALNE z logu/API (powód: log nie podaje liczby vCPU) |
| K2: czas CPU (user) | Zlecenie przewiduje pomiar lokalny; runner zdalny, brak porównywalnych warunków | NIEMIERZALNE tutaj (powód: czas CPU runnera nie jest dostępny z API; lokalnie brak porównywalnych warunków) |
| K3: git diff --check | `git diff --check ace58ef..d4ddf3c` rc=0, pusty wynik | spełnione |
| K3: bramka języka | `node tools/i18n/check-new-code-en.mjs --base ace58ef… --head HEAD` → 0 hit(s), 0 warning(s), rc=0 | spełnione |
| Procedura: granice (brak merge/PR/push, brak zmian gra/) | `git diff --name-only ace58ef..d4ddf3c` — tylko katalog runu | spełnione |

Zarzuty (odpowiedzi Obrony oceniane punkt po punkcie):

1. PRZYJMUJĘ → NAPRAW. Zweryfikowane: n=43, mediana 3921,0 s, min 2396 s, max 5033 s, średnia 3809,9 s; różnica -9,2 %. Poprawka w 14-operator-r2.md K1c i K2 pkt 1 jest w d4ddf3c i zgadza się z API.

2. PRZYJMUJĘ → NAPRAW NIEPEŁNE (patrz ustalenie 1). Liczby 46 / 82 / 36 i zdanie w K1f są poprawne (failrecs 88, failruns 46, niezielone 82, 82-46=36). Jednak fałszywe zdanie „88 rekordów failed job w 82 przebiegach niezielonych” nadal stoi w sekcji TESTY pliku 14-operator-r2.md (linia 95 na d4ddf3c).

3. PRZYJMUJĘ (nit) → NAPRAW (bez zmiany treści jest poprawnie). Deklaracje „NIE USTALONO” / „NIE ZBADANA” zachowane w K1f i BLOKADACH. Potwierdzone: 14 Windows Format check bez „Diff in”, 2 runy Clippy (51610314403, 50778393185).

Ustalenia (numerowane):

1. [ważne, blokuje] 14-operator-r2.md, sekcja TESTY, linia 95: „gh api .../actions/runs/<id>/jobs (88 rekordów failed job w 82 przebiegach niezielonych)” jest fałszywe. Poprawka: „88 rekordów failed job w 46 przebiegach (82 przebiegi niezielone, w tym 36 bez failed jobu)”. To ta sama wada, którą zarzut 2 miał usunąć; poprawka objęła tylko K1f.

2. [nit, nie blokuje] 14-operator-r2.md, K1f „Clippy: 2 runy … przyczyna NIE ZBADANA” oraz BLOKADY/ustalenie 5: to są 4 failed joby (po 2 na run: Windows i Public parity). Dopisać „(4 joby)” przy dwóch runach.

3. [nit, nie blokuje] 14-operator-r2.md, K1f, liczby jobów per sygnatura panic nie zgadzają się z przytoczonymi runami ani z ponownym liczeniem z logów: p6_repin_d_work_tax_edge.rs:40 — raport „4 joby”, lista 3 runów, recount 3; p6_m00_skeleton.rs:143 — raport „2 joby”, lista 1 run, recount 1; p6_siege_tactics_loop_body_pin.rs:815 — raport „2”, recount 1; p6_siege_tactics_inputs_terrain.rs:96 — raport „2”, recount 1; p6_1d_civ_bonuses.rs:190 — raport „8 runach”, recount 7 (w kroku All engine targets; ewentualna ósma pozycja z kroku autocrlf niewyjaśniona). Poprawić liczby na zgodne z listą runów albo oznaczyć jako „w tym”. Same sygnatury plik:linia są poprawne.

Do decyzji człowieka: brak. Kwestie zakresu nie wymagają decyzji właściciela; sprawa czasu CPU i vCPU jest rozstrzygnięta jako niemierzalna, nie jako decyzja.

Uwaga o źródłach: zgodnie z zleceniem oceniono zarzuty, odpowiedzi, stan repo i wytwór (14-operator-r2.md). Odczytano też 00-dispatch.md (ze zlecenia) oraz 16-obrona-r2.md przez git show, bo odpowiedzi Obrony są częścią zarzutów. Nie czytano 10, 12, 13, 15 ani innych raportów.

BLOKADY:
- Ustalenie 1 (fałszywe zdanie w TESTY 14-operator-r2.md, linia 95) — wymaga poprawki przed integracją.
- Liczba vCPU runnera niemierzalna z logu i API.
- Czas CPU (user) niemierzalny tutaj (runner zdalny).
- Przyczyny anulowania 36 przebiegów nieustalone (API i logi nie podają kto i dlaczego).
- Przyczyny 14 Windows Format check i 2 runów Clippy nieustalone (deklarowane jako takie).
- Brak danych do rozstrzygnięcia zysku: n=1 po zmianie.

RUNDY: 2/10 (Final Control runda 2; ta runda kończy się FAIL z jednym ustaleniem do poprawki)
NASTĘPNY KROK: Obrona runda 3 z tym samym ID i gałęzią poprawia ustalenie 1 (obowiązkowo) oraz 2 i 3 (opcjonalnie, nit); potem Evaluator i Final Control. Po poprawce FC powtarza pomiar tylko linii TESTY/K1f oraz K3.
DEPLOY/PUSH: NIE WYKONANO
