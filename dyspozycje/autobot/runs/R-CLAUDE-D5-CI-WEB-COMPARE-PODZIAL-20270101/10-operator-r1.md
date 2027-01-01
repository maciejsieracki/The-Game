STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101
GOAL: Job web-compare w .github/workflows/rust-renderer.yml (CI 48c5e325f1, anulowany po limicie 45 min, krok high nie zdążył) rozbić na równoległe joby (medium / high w 2 shardach / low) plus job podsumowania, który łączy metryki; żadna scena, krok, próg ani artefakt nie ginie; bez podnoszenia limitu.

ZMIANY/COMMIT:
- Commit: ten, w którym leży ten raport (pełny SHA w polu commit wyniku, gałąź claude-wip/d5-wcmp, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wcmp). Baza 5d7d5df25c.
- Allowlista (wszystkie pliki w allowliście: .github/**, tools/**, katalog runu; rust-port/renderer/tools/web_compare/** NIE zmieniony, run.sh już czyta WEB_COMPARE_SCENES, więc shard to tylko inna lista):
  - .github/workflows/rust-renderer.yml: job web-compare zostaje jako job medium (krok medium, metryki medium). Nowe joby: web-compare-high-1 (62 sceny, pierwsza połowa listy high, w tym terrain i ujemny test check-reference.sh), web-compare-high-2 (62 sceny, druga połowa), web-compare-low (krok low bez zmian), web-compare-summary (needs: wszystkie cztery; if: always(); checkout bez persist-credentials; straznik pokrycia check-web-compare-high.mjs; pobranie metryk przez gh run download --pattern 'web-compare-metrics-*' do rust-port/renderer/target/web_compare; podsumowanie; trend baseline; upload baseline tylko gdy wszystkie cztery joby success). Każdy job buduje własny bundle i klatkę Rust (brak współdzielenia cache między jobami).
  - tools/check-web-compare-high.mjs: parseHighList czyta WEB_COMPARE_SCENES ze wszystkich kroków "Web compare at quality high" (jeden na shard), łączy listy; duplikat między shardami = błąd pokrycia (shardy rozłączne).
  - tools/check-web-compare-high.test.mjs: test "dwa kroki high" zamiast "found 2"; nowe testy: shardy rozłączne i pełne (OK), scena poza obydwoma shardami (kontrola negatywna), scena w dwóch shardach (błąd).
  - tools/web-compare-podsumowanie.mjs: bez zmian kodu (czyta listę high przez parseHighList, więc widzi sumę shardów).
  - tools/ci-persist-credentials.mjs: wyjątki TOKEN_EXCEPTIONS dla web-compare-high-1, web-compare-high-2, web-compare-low (ten sam krok Fetch web pin object co w web-compare).
  - tools/bramki-przed-push.map.json i tools/bramki-przed-push.test.mjs: odwołanie do kroku "Web compare summary" przeniesione z linii 486-489 na 943-946 (3 opisy + literał testu).

MIERZENIE PRZED (gh api, odczyt; runy rust-renderer.yml, job "Web vs Rust screenshot comparison (lavapipe + Chromium)"):
- Zielony przebieg 53181432953 (0b431c0c, 2027-01-01 18:34-19:18 UTC, 44 min): setup (checkout, pin, build bundle, Chromium) ok. 2 min; krok medium 18 min 58 s (18:36:43-18:55:41); krok high 21 min 53 s (18:55:41-19:17:34) dla 124 scen; low 55 s; baseline 2 s; summary i upload < 1 min.
- Anulowany przebieg 53191892239 (48c5e325, 20:01-20:47, cancelled po limicie 45 min): setup 3 min; medium 21 min 25 s (20:03:16-20:24:41, wolniej bo cztery rdzenie dzielone z innymi tematami); high anulowany po 22 min 9 s (20:24:41-20:46:50), low/baseline/summary pominięte.
- Liczby scen: SCENES = 124, lista high = 124 (ta sama kolejność; guard: 0 braków, 0 nadmiarów), medium = wszystkie 124.

PO PODZIALE (szacunki, NIE zmierzone w CI; wymagają pierwszego przebiegu po push):
- web-compare (medium): ok. 2 min setup + ok. 19-21 min medium (zmierzone w obu przebiegach) = ok. 22-24 min (szacunek).
- web-compare-high-1 / -2: ok. 2 min setup + kompilacja testu w osobnym jobie (nieznana, szacunek 3-5 min) + ok. 11 min scen (połowa z 21 min 53 s) = ok. 16-20 min (szacunek).
- web-compare-low: ok. 2 min setup + kompilacja (szacunek 3-5 min) + 55 s = ok. 6-8 min (szacunek).
- web-compare-summary: ok. 2 min (szacunek).
- Ścieżka krytyczna: ok. 24 min (szacunek) przy limicie 45 min (zapas ok. 20 min). Limit job nie został podniesiony.

TESTY:
- Przed zmianą: wszystkie tools/*.test.mjs (27 plików) zielone, fail 0 w każdym.
- Po zmianie: wszystkie tools/*.test.mjs (27 plików) osobno: fail 0 w każdym (pełny wynik w logu /tmp/claude-0/s/978716030049/scratchpad/wcmp-logs/post-tools-tests.txt). tools/i18n/check-new-code-en.test.mjs: 136 pass, 0 fail.
- actionlint .github/workflows/*.yml: rc 0 (z shellcheck w run-blokach).
- git diff --check: czysto.
- Bramka języka (0 trafień): w dodanych liniach 0 polskich znaków diakrytycznych (grep na git diff -U0); pełna bramka tools/i18n/check-new-code-en.mjs uruchomiona na zakresie commita, wynik: 0 trafień (new-code-en, zakres d2d5082764..commit, 482 dodane linie w zakresie).
- Kontrola negatywna straznika: usunięcie fog_objects z listy shardu 1 (plik kopii, nie repo) -> 123 w kroku high, exit 1 z błędem "scene fog_objects has no high entry". Sam straznik na prawdziwym pliku: exit 0.
- Smoke podsumowania: node tools/web-compare-podsumowanie.mjs na pustym katalogu wyników: exit 0, 124 sceny medium i 124 high bez danych, werdykt INCOMPLETE (nie zielony), lista high = suma shardów.
- NIE uruchomiono: cargo, build-web.sh, natywnej aplikacji Tauri, żadnego przebiegu web compare (pełny przebieg to godziny; CI nie był uruchamiany, bo nie wolno pushować). Cargo nie było potrzebne; CARGO_TARGET_DIR nie powstał, nic do usuwania.

BLOKADY:
- Nie zweryfikowano w CI: gh run download --pattern w web-compare-summary, kolejność needs i warunki success() z needs.* w krokach baseline, rzeczywiste czasy nowych jobów (tylko szacunki). To wymaga pierwszego przebiegu po push (poza tym zadaniem).
- Liczba kroków/jobów wzrosła z 1 do 5 (więcej równoległych setupów: 4 x build bundle i Chromium); koszt runnerów większy, czas ścienny mniejszy.

RUNDY: 1/10

NASTĘPNY KROK: Evaluator: sprawdzić diff (commit w claude-wip/d5-wcmp), zwłaszcza kolejność jobów w summary (needs, if) oraz przebieg pod CI po zatwierdzeniu push przez właściciela. Final Control po Evaluatorze. Bez deployu i bez push z tego zadania.

DEPLOY/PUSH: NIE WYKONANO
