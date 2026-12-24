# 24-obrona-r4 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Odpowiedzieć na zarzuty 1–7 Evaluatora z `23-evaluator-r4.md` (commit 62077c6a85244ad9954b8587e72db75b02cadbd5) i naprawić zarzuty przyjęte, bez zmiany progów, kroków, kluczy, `timeout-minutes`, `permissions` i wyzwalaczy. Zarzuty 3 i 7 dotyczą wyborów właściciela i nie są rozstrzygane tutaj.
ZMIANY/COMMIT: allowlista. Zmienione pliki: `.github/workflows/tauri-gpu3d.yml` (klucz partiala apt bez run_id, warunek zapisu partiala, restore-keys, komentarze K1, K3, K6, nagłówek czasów), `.github/workflows/rust-lint.yml` (komentarz K6: liczby 52/54 s i 25,0/26,0%), `tools/ci-cache-guard.mjs` i `tools/ci-cache-guard.test.mjs` (komentarz i fixture: klucz partiala bez run_id), raporty `14-operator-r2.md` (odwołanie korekty, punkt 2 i D1) i `22-operator-r4.md` (usunięta sekcja „Korekta danych dispatchu” i wskaźnik w BLOKADACH), ten raport. Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-cache` na gałęzi `claude-wip/d5-ci-cache`; SHA w polu `commit` odpowiedzi strukturalnej (raport nie może zawierać własnego SHA). Nieśledzone `11-`, `13-`, `15-`, `19-`, `23-evaluator-r4.md` nie zostały dodane (artefakty innych etapów). Kod Rust, `gra/`, `WERSJE.md` nietknięte.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — K1 przeliczone na zmierzonych gałęziach; partiale ograniczone.
   - Pomiar (API, 2026-12-24): `gh api repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/runs?per_page=100 --paginate`, filtr `created_at >= 2026-12-23T19:00:00Z`: 36 przebiegów na 23 gałęziach head (Evaluator podał 35 na 22; liczba wzrosła o jeden przebieg i jedną gałąź od jego zapytania). Lista: `/tmp/claude-0/s/978716030049/scratchpad/gpu3d-runs-since-1900.tsv`.
   - Poprawka partiala: `.github/workflows/tauri-gpu3d.yml:230` klucz `apt-partial-…-${{ steps.apt-keys.outputs.candidates }}` (bez `github.run_id` i `run_attempt`); `:225` warunek `… && steps.apt-cache.outputs.cache-matched-key == ''` (zapis tylko wtedy, gdy restore nie zwrócił żadnego partiala); `:172` restore-keys bez końcowego myślnika. Jeden partial na gałąź i zestaw kandydatów.
   - Suma (K1): 23 gałęzie × (1 exact 92 MB + 1 partial 92 MB) = 4,23 GB < 7 GB (10 GB minus 30%). Granica: poniżej 7 GB do 37 gałęzi. Usunięto „6 branches (assumed)” i „2,21 GB” (`grep` po pliku: brak).
   - Zastrzeżenie wpisane w komentarz K1 (`:116–132`): limit 10 GB, wygasanie po 7 dniach i wypieranie LRU są założeniami niezweryfikowanymi (bez dokumentacji GitHub w tej sesji). Przy dwóch zestawach kandydatów jednocześnie suma to 8,46 GB, czyli ponad 7 GB; K1 zależy więc od wygaśnięcia lub LRU starego zestawu. To pozostaje do sprawdzenia na CI.
   - Koszt tej poprawki (dla K3): partial zapisany raz na gałąź i zestaw; kolejne nieudane przebiegi go nie rozszerzają, więc partial cache wznawia co najwyżej jedno wcześniejsze pobranie. Opisano w komentarzu (`:133–137`).
   - Cargo nadal odroczone (0 MB w sumie).

2. PRZYJMUJĘ — plan K6 dla apt dopisany o czas restore/save i o oczekiwany zysk.
   - Metryki dodane (`tauri-gpu3d.yml:139–161`): T_restore (krok restore z API), T_install, T_save (tylko miss), czas pobierania z linii `Fetched … in`, liczba `Get:`, czas joba z API.
   - Oczekiwany zysk dla mediany: pobieranie w medianie to 7 s (job 159091276696, log: `Fetched 92.0 MB in 7s (13.7 MB/s)`, 01:49:00 UTC, sprawdzone ponownie), czyli 0,9% joba 13,6 min. Próg (a) ≥25% jest na medianie nieosiągalny. Próg (b) (0 linii `Get:` i zysk netto = pobieranie − T_restore nie ujemny) daje na medianie zysk poniżej 1%, a przy T_restore > 7 s zysk ujemny. Reguła: ujemny zysk na medianie → usunięcie kroków restore i save tego klucza.
   - Napisano wprost, że cache apt skraca ogon (wolne archiwum: 12,6 min w jobie 159083450876, 29,6 min w jobie 159041785705), a nie medianę.

3. DO DECYZJI CZŁOWIEKA — próg pobierania apt (wybór właściciela, nie zmieniono).
   - Stan: `tauri-gpu3d.yml:` pętla apt-install ma 3 próby po `timeout --kill-after=10 75`, pauza 15 s; budżet = 3 × 75 + 2 × 15 + 3 × 10 = 285 s ≈ 4,75 min (komentarz w `:91–97`).
   - Dane: job 159083450876 (zielony) pobierał 92 MB 12 min 35 s (122 kB/s); przy budżecie 4,75 min ten sam job czerwieni się po ok. 5 min z ok. 27 MB postępu (partial zapisany tylko raz, zob. pkt 1). Run 51445199290 próba 1 (job 158972462317) pobierał 27 min 20 s (56,1 kB/s).
   - Opcje dla właściciela: (i) zostawić ok. 4,75 min (czerwień wcześnie, odzysk przez kolejne pushe tylko z jednym partialem na gałąź i zestaw); (ii) podnieść budżet pobierania (np. do N min) — skutek: zielone przebiegi powolnego archiwum trwają dłużej, a przy ok. 12–17 min reszty joba rośnie ryzyko przekroczenia `timeout-minutes: 30`. Operator nie zmienia progu bez decyzji.

4. PRZYJMUJĘ — błędna „Korekta danych dispatchu” usunięta i odwołana.
   - Sprawdzono API: `gh api repos/maciejsieracki/The-Game/actions/runs/51445199290/attempts/1/jobs` zwraca job 158972462317: started 2026-12-23T21:44:09Z, completed 22:14:25Z, `cancelled` (30 min 16 s; krok apt 28 min). Próba 2 (`attempts/2`, job 159019445246) trwała 23 s.
   - `22-operator-r4.md`: usunięta sekcja „Korekta danych dispatchu” (dawny wiersz 62) i wskaźnik „(d)” w BLOKADACH.
   - `14-operator-r2.md:23` (punkt 2) i `:127` (D1): dopisano odwołanie z numerami prób i odwołaniem do `10-operator-r1.md:28`.
   - Dispatch wskazuje run 51445199290 poprawnie jako przekroczenie limitu 30 min (próba 1).

5. PRZYJMUJĘ — liczby z joba 159069206421 poprawione.
   - Log (`gh api repos/maciejsieracki/The-Game/actions/jobs/159069206421/logs`, kopia `/tmp/claude-0/s/978716030049/scratchpad/job-159069206421.log`): pierwsze `Compiling` zależności `proc-macro2` w linii 1955 (00:44:30.97); pierwsze `Compiling civ-desktop` w linii 2273 (00:45:22.95); start kroku clippy w linii 1598 (00:44:28.62).
   - Span zależności: 52,0 s (od pierwszego Compiling zależności do civ-desktop); 54,3 s od startu clippy. 52/208 = 25,0%; 54/208 = 26,0%.
   - `rust-lint.yml:186–196`: „56 s” i „27%” zastąpione przez 52–54 s i 25–26%; wyjaśniono, że raport 18 dodał 3,5 s kroku clippy gpu3d (00:45:49.61 do 00:45:53.09, raport 18, punkt 3), które nie są częścią spanu pierwszej kompilacji.

6. PRZYJMUJĘ — mediana apt poprawiona: `tauri-gpu3d.yml:29` „(median 0.47 min)” (było „median 0.5 min”); wartości 28 s, 23 s, 28 s dają 0,47 min.

7. DO DECYZJI CZŁOWIEKA — cache cargo i skrypt `ci-cargo-cache-prune.sh` (wybór właściciela: wariant A albo B).
   - Stan faktyczny: K2 (klucze z wersją Rust, hashem Cargo.lock i nazwą joba; własny kod crate'ów poza cache) nie jest zaimplementowane w tauri-gpu3d ani w rust-lint. `grep -rn "ci-cargo-cache-prune" .github/workflows/` zwraca tylko komentarz w `rust-lint.yml:204`; żaden workflow go nie wywołuje i nie został uruchomiony. Skrypt jest sprawdzany tylko przez `tools/ci-cache-guard.mjs` (stała PRUNE_SCRIPT).
   - Wariant A: temat zamknięty jako apt-only z odroczeniem K2 i cargo-K1; skrypt do usunięcia albo zachowania na kolejny temat.
   - Wariant B: powrót do cache cargo po pomiarze K6; tu suma wg raportu 20 (S4) 6,88 GB przy limicie 7 GB (zapas 1,8%) wymaga przeliczenia na 23 gałęziach. Operator nie wybiera.

BRAMKI (po zmianach, ten sam worktree):
- `actionlint .github/workflows/*.yml` (actionlint 1.7.12): rc=0.
- `node tools/ci-cache-guard.mjs`: „ci-cache-guard: all cache rules hold”, rc=0; `node --test tools/ci-cache-guard.test.mjs`: pass 20, fail 0.
- `node tools/cargo-locked-check.mjs`: workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0, rc=0; testy pass 18, fail 0.
- `node tools/rust-lint-coverage.mjs`: pokryte=7 wyjatki=1 brak=0, rc=0; testy pass 13, fail 0.
- `node tools/msrv-spojnosc.mjs`: OK, 8 crates and 2 workflow files use MSRV 1.88, rc=0; testy pass 11, fail 0.
- `node tools/cargo-lock-wersje.mjs`: wspolnych=4 rozjazdow=0, rc=0; testy pass 9, fail 0.
- `node tools/i18n/check-new-code-en.mjs --base afc919059a30c2ab43c7b0aade2661e4e3af0ca3`: 0 hit(s), mode=warn; dodane linie bez znaków spoza ASCII (sprawdzone grepem po `git diff`).
- `git diff --check`: rc=0.
- Cargo nie uruchamiano: brak zmian w kodzie Rust. Katalog `CARGO_TARGET_DIR` nie został utworzony (nic do usunięcia). Worktree nie usunięto.

TESTY: jak wyżej; wszystkie bramki zielone po poprawkach; testy `ci-cache-guard` sprawdzają tylko prefiks i warunki kroku, więc nie wykrywają wartości klucza (zmiana klucza partiala przeszła bez zmiany testu poza fixturą).

BLOKADY:
- DO DECYZJI CZŁOWIEKA: zarzut 3 (próg pobierania apt, `tauri-gpu3d.yml:91–97`, 4,75 min).
- DO DECYZJI CZŁOWIEKA: zarzut 7 (K2 cargo: wariant A albo B; los `ci-cargo-cache-prune.sh`).
- Ograniczenie: limit 10 GB, wygasanie po 7 dniach i LRU niezweryfikowane (`gh api .../actions/cache/usage` daje 403 przez proxy); K1 wymaga potwierdzenia na CI.
- K7 (przebieg CI po pushu): NIE WYKONANO; nie blokuje wg dispatchu, ale pomiar K6 i wznowienie partiali wymagają tych przebiegów.
- Konflikt trailera (do rozstrzygnięcia przez orkiestratora): dispatch i zadanie tej rundy wymagają dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`; instrukcja atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Ta runda używa wierszy z zadania, zgodnie z dispatchem; rundy 2–4 używały wiersza Haiku. Wybór jest jawny w commicie i w tym raporcie.

RUNDY: 4/5 (ta odpowiedź Obrony jest w rundzie 4; po niej zostaje 1 runda, a zarzuty 3 i 7 wymagają decyzji właściciela przed kolejnym przeglądem).
NASTĘPNY KROK: Evaluator R4 (ponowna weryfikacja zarzutów 1, 2, 4, 5, 6 w tym commicie, z pominięciem decyzji 3 i 7); właściciel rozstrzyga zarzut 3 (próg) i zarzut 7 (wariant A albo B) i trailer; po Final Control i integracji orkiestratora READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
