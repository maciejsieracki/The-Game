# 14-operator-r2 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (dispatch, sekcja GOAL).
ZMIANY/COMMIT: Gałąź claude-wip/d5-ci-cache, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-cache. Commit: pole `commit` wyniku (jeden commit: zmiana workflow + ten raport). Zmienione: `.github/workflows/tauri-gpu3d.yml` (kroki apt, limity czasu, komentarze), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/14-operator-r2.md`. Bez zmian: gra/, timeout-minutes (30), wyzwalacze paths, zestaw testów, pozostałe workflow, tools/, .github/scripts/. Nieśledzone z rundy 1 (11-evaluator-r1.md, 13-final-control-r1.md) nie zostały dodane.
RUNDA: 2/5

## 1. Odpowiedzi na ustalenia Final Control rundy 1

1. **Apt, dpkg przerwany przez timeout — naprawione.** Krok `Install Tauri system libraries and Mesa lavapipe` (id `apt-install`) ma dwie fazy. Faza 1: `apt-get -d -y install` w 3 próbach, każda pod `timeout --kill-after=10 75`, pauza 15 s. Faza 2: `sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y` bez limitu czasu, na plikach już pobranych (bez sieci). Timeout nie może już przerwać dpkg. Lista `APT_PACKAGES` bez zmian.
2. **Częściowe pliki apt — naprawione przez zmianę katalogu.** `Dir::Cache::Archives` wskazuje na `$RUNNER_TEMP/apt-debs`, czyli na ścieżkę, którą zapisuje i przywraca actions/cache. Gotowe `.deb` i `partial/` są więc w pamięci. Krok `Keep downloaded apt packages` (cp) usunięto. Zapis częściowy (`apt-partial-…-run_id-run_attempt`) nadal idzie na `failure()` kroku `apt-install` (warunek wymagany przez `tools/ci-cache-guard.mjs`). Krok `Give the apt package cache back to the runner` (`if: always()`, chown) — apt jako root tworzy `partial/` niedostępny dla użytkownika runnera. **Wznowienie apt (Range) i zachowanie plików po SIGTERM są założone, nie zweryfikowane na CI.**
3. **Budżet 30 min — limity zmniejszone, timeout-minutes bez zmian (30).** Update: 2 próby × (75 s + 10 s kill) + pauza 15 s ≤ 185 s. Pobieranie: 3 próby × (75 s + 10 s) + 2 pauzy po 15 s ≤ 285 s. Razem kroki apt przed instalacją ≤ 470 s ≈ **7,8 min** (w rundzie 1 liczono ok. 19 min). Instalacja lokalna, bez limitu (w zielonym przebiegu ok. 0,3 min). Szacunek nominalny: pozostałe kroki 9,8–15,4 min (pomiar, sekcja 3) + 7,8 min apt + 0,3 min instalacji ≈ 24 min wobec 30 min, zapas ok. 6 min. Przy maszynie 40% wolniejszej zapasu nie ma — patrz D4. Komentarze przy nagłówku i przy `apt-keys` przepisane po angielsku, z liczbami z CI.
4. **Raport operatora (zarzut 6) — uzupełniony tutaj.** Mediana i rozrzut z 3 ostatnich zielonych przebiegów, numer joba przy każdej liczbie, decyzja per job, polityka wypierania: sekcje 3–5. Final Control w rundzie 1 uznał API Actions za niedostępne; to nie dotyczy runów, jobów, kroków i logów (działają). Niedostępne są tylko rozmiary cache (`actions/cache/usage` i `actions/caches` zwracają HTTP 403 przez proxy).
5. **Zarzut 4 (trailer) i 5 (`cargo-locked.yml:12–24`)** — decyzje orkiestratora, nie zmieniono (D2, D3).
6. `10-operator-r1.md` nie został zmieniony (historia rundy 1). Jego teza o przyczynie triggera jest skorygowana w sekcji 2.

## 2. Korekta przesłanki triggera (do decyzji orkiestratora, D1)

Dispatch: „tauri-gpu3d 51445199290 przekroczył limit 30 min, bo 28 min trwało samo pobieranie”. Sprawdzone przez API i logi:

- **Odwołanie (runda 4, zarzut 4 Evaluatora):** teza „51445199290 nie przekroczył limitu” była błędna, bo sprawdzono tylko próbę 2. Próba 2 (`attempts/2`, job 159019445246) trwała 23 s i została anulowana. Próba 1 (`attempts/1/jobs`, job 158972462317) trwała 21:44:09–22:14:25 UTC, 30 min 16 s, krok apt 28 min, anulowana przez timeout. Dispatch był poprawny (zob. 10-operator-r1.md:28).
- **Historia `tauri-gpu3d.yml`** (49 przebiegów): 38 success, 7 cancelled, 4 w toku, 0 failure. Jedyny job powyżej 25 min, który nie jest zielony, to **51465650488** (job **159041785705**, branch claude-d3-render-payload-wyspy-fc): 30,3 min, krok apt 29,6 min. Pobieranie zatrzymało się na pakiecie 172 z ok. 220 (ostatni wpis `Get:172` o 00:10:49, anulowanie 00:10:55 UTC). Nie ma nowszego przebiegu na tej gałęzi, który by go anulował; w logu nie ma komunikatu o przekroczeniu limitu, więc przyczynę 30 min traktuję jako limit czasu z dużym prawdopodobieństwem (nie potwierdzone).
- **Zielony przebieg z wolnym apt:** job **159083450876** (run 51478026083): krok apt 13,4 min. Log: `Fetched 6938 kB in 30s` (update), potem `Fetched 92.0 MB in 12min 35s (122 kB/s)`. Job zakończył się na zielono po 28,8 min.
- Typowe przebiegi: krok apt 0,4–0,5 min.

Wniosek: wolne pobieranie apt w CI jest realne (dwa przebiegi), ale przebieg wskazany w dispatchu jest błędny (23 s, anulowany). Zbiór pobieranych `.deb` to **92,0 MB** (zmierzone), a nie 467 MiB (szacunek lokalny z rundy 1). Zysk z cache apt w typowym przebiegu to ok. 0,4 min; istotny jest tylko przy wolnym archiwum.

## 3. Pomiary CI (przebiegi PRZED zmianą: w żadnym z użytych przebiegów nie ma kroków cache)

Źródła: `gh api` — runy, joby, kroki (API) i logi jobów (`jobs/<id>/logs`). Czasy w minutach. Mediana (rozrzut) z 3 ostatnich zielonych przebiegów każdego joba.

**Tabela A — tauri-gpu3d, job „gpu3d tests on lavapipe”** (A = 159083450876 / run 51478026083; B = 159077704075 / run 51476306882; C = 159069206820 / run 51473768266)

| składnik | A | B | C | mediana (rozrzut) |
|---|---|---|---|---|
| całość joba (API) | 28,8 | 15,2 | 10,2 | 15,2 (10,2–28,8) |
| krok apt „Install Tauri system libraries…” (API) | 13,4 | 0,5 | 0,4 | 0,5 (0,4–13,4) |
| pobieranie crate'ów (log, 382 crates) | 0,03 | 0,02 | 0,02 | 0,02 |
| faza cargo „Finished test profile” (log) | 6,2 (6m10s) | 6,25 (6m15s) | 4,13 (4m08s) | 6,2 (4,1–6,3) |
| rozpiętość linii Compiling, zależności (356 crates) | 2,55 | 2,42 | 1,64 | 2,42 |
| rozpiętość linii Compiling, własny kod (6 crates) | 0,94 | 0,94 | 0,61 | 0,94 |
| testy: od `Running` do `test result` (log) | 8,47 | 7,65 | 5,03 | 7,65 (5,0–8,5) |
| krok Tests (API) | 14,65 | 13,9 | 9,2 | 13,9 (9,2–14,7) |

Krok apt w A (13,4 min) = update 0,5 min (6,9 MB, 30 s) + pobranie 92,0 MB w 12 min 35 s (122 kB/s) + instalacja.

**Tabela B — rust-lint, job „civ-desktop (fmt, clippy; cechy domyślne i gpu3d)”** (D = 159079431390 / run 51476819101; E = 159077957611 / run 51476380516; F = 159077704172 / run 51476306871)

| składnik | D | E | F | mediana (rozrzut) |
|---|---|---|---|---|
| całość joba (API) | 3,82 | 3,08 | 3,47 | 3,47 (3,08–3,82) |
| krok apt „Biblioteki systemowe Tauri” (API, bez cache) | 0,45 | 0,37 | 0,33 | 0,37 (0,33–0,45) |
| pobieranie crate'ów (log, 382 crates) | 1,82 | 1,73 | 1,76 | 1,76 |
| faza cargo clippy, profil dev, „Finished” (log) | 1,83 (1m50s) | 1,73 (1m44s) | 1,77 (1m46s) | 1,77 |
| clippy gpu3d, „Finished” (log) | 28,8 s | 27,7 s | 27,8 s | 27,8 s |
| rozpiętość linii Compiling, zależności (243/242/243 crates) | 1,89 | 1,79 | 1,83 | 1,83 |
| rozpiętość linii Compiling, własny kod (2 crates) | 0,72 | 0,73 | 0,74 | 0,73 |

**Tabela C — rust-renderer, job „Format, clippy and tests (no GPU)”** (G = 159083450599 / run 51478026201; H = 159069207206 / run 51473768320; I = 159067496916 / run 51473253025)

| składnik | G | H | I | mediana (rozrzut) |
|---|---|---|---|---|
| całość joba (API) | 14,05 | 16,5 | 11,2 | 14,05 (11,2–16,5) |
| krok Mesa lavapipe (API) | 0,13 | 0,2 | 0,1 | 0,13 |
| pobieranie crate'ów (log, 111 crates) | 0,27 | 0,34 | 0,26 | 0,27 |
| faza cargo „Finished” — suma czterech wywołań (log) | 3,12 | 3,67 | 3,00 | 3,12 (3,00–3,67) |
| testy CPU / GPU, kroki (API) | 4,05 / 8,37 | 4,8 / 9,7 | 3,0 / 6,6 | 4,05 / 8,37 |
| testy: od `Running` do `test result` (log) | 11,89 | 13,91 | 9,18 | 11,89 |
| rozpiętość linii Compiling, zależności (150 crates) | 5,34 | 6,39 | 4,26 | 5,34 (nakłada się na wiele wywołań; nie sumuje się z „Finished”) |

Uwagi do tabel:
- „Pobieranie crate'ów” = od `Downloading crates` do ostatniego `Downloaded`. Cargo pobiera równolegle z kompilacją, więc to nie jest osobna faza sekwencyjna.
- „Finished” = czas wywołania cargo (włącznie z pobieraniem i linkowaniem, bez uruchomienia testów). Jest górną granicą kompilacji, którą cache mógłby usunąć.
- „Rozpiętość Compiling” = czas od pierwszej do ostatniej linii Compiling danej grupy. Nie jest sumą pracy; w rust-renderer przekracza „Finished”, bo obejmuje kilka wywołań z przerwami.
- Kroki (API) mają dokładność 0,1 min. Logi cargo pochodzą z tych samych jobów. Parser: `/tmp/claude-0/s/978716030049/scratchpad/ci-meas/parse_cargo_log.py`, logi: `/tmp/claude-0/s/978716030049/scratchpad/ci-meas/logs/`.

## 4. Decyzja per job (K1, K6)

K6: zysk ≥ 25% czasu joba albo usunięcie pobierania apt. Dla cargo używam górnej granicy zysku: „Finished” / całość joba (mediana). Dolnej granicy log nie daje, bo nie rozdziela linkowania binarek testowych od kompilacji zależności.

| job | krok cache w pliku | górna granica zysku (mediana) | decyzja |
|---|---|---|---|
| rust-lint civ-desktop, cargo | TAK (rust-lint.yml:194–230) | 2,23 / 3,47 ≈ 64% (zależności, rozpiętość: 1,83 min ≈ 53%) | **PRZECHOWYWAĆ** (warunkowo: zysk prawdopodobnie ≥25%, pomiar wymagany — plan poniżej). Rozmiar: niezmierzony. |
| rust-renderer linux, cargo | TAK (rust-renderer.yml:83–129) | 3,12 / 14,05 ≈ 22% (w przebiegu I: 27%) | **NIE wg K6** (górna granica mediany poniżej 25%). Rekomendacja: usunąć krok cache cargo — zmiana poza ustaleniami rundy 2, decyzja orkiestratora (D5). Rozmiar: niezmierzony. |
| tauri-gpu3d, cargo | NIE (brak kroku w pliku) | 6,2 / 15,4 ≈ 40% (bez apt w mianowniku) | **NIE w tej rundzie**: górna granica powyżej progu, ale brak pomiaru dolnej granicy. Decyzja po pomiarze (D6). |
| tauri-gpu3d, apt | TAK (tauri-gpu3d.yml, apt-cache) | pobieranie apt: typowo 0,4–0,5 min; w wolnym przebiegu do 13,4 min | **PRZECHOWYWAĆ** wg klauzuli K6 „usunięcie pobierania apt”. Zbiór .deb: 92,0 MB (zmierzone). |
| rust-lint civ-desktop, apt | NIE | 0,33–0,45 min | poza tematem (nie cache'owany) |

**Plan pomiaru K6 (CI, po pushu przez dział; K7 — NIE WYKONANO):** dla każdego joba z cache porównać 3 przebiegi z trafieniem i 3 bez (ta sama gałąź, ta sama klasa maszyny). Metryka: całość joba i suma linii „Finished”. Próg: 25% mediany całości joba. Wynik zapisać w raporcie działu.

## 5. Polityka wypierania przy wielu gałęziach (K1)

- Limit repozytorium: 10 GB (domyślny limit GitHub Actions; wartość zakładana, nie odczytana z API). Cel: ≤ 7 GB (zapas 30%).
- Rozmiary wpisów: apt (klucz z kandydatami) = 92,0 MB (zmierzone); cargo rust-lint civ-desktop i rust-renderer linux = **niezmierzone** (listy cache i usage zwracają 403). Dlatego suma nie jest sprawdzona; K1 nie jest spełnione liczbowo.
- Zakres gałęzi: wpisy są widoczne dla gałęzi, która je zapisała, i dla PR przeciw niej. Każda gałąź robocza (claude-d1-…, claude-d2-…, claude-d3-…, claude-d5-…, civ3-…) dostaje własne wpisy: liczba wpisów rośnie z liczbą gałęzi, nie z liczbą przebiegów.
- Wypieranie: po przekroczeniu limitu platforma usuwa wpisy najdawniej używane (LRU), a wpisy nieużywane przez 7 dni wygasają — zachowanie GitHub, zakładane. Workflow nie kasuje wpisów (`permissions: contents: read`, brak `actions: write`).
- Ryzyko: wpisy częściowe apt są unikalne na przebieg (`run_id`) i rosną z liczbą nieudanych pushy, każdy do ok. 92 MB. Wpisy cargo rosną z każdą zmianą `Cargo.lock` (nowy hash w kluczu).
- Propozycja (decyzja właściciela, D7): ręczne czyszczenie starych wpisów `apt-partial-*` (`gh cache delete` wymaga `actions: write`, którego agent nie ma); tygodniowy przegląd rozmiaru w UI Actions; utrzymać zapis częściowy tylko przy `failure()` kroku apt (już tak).

## 6. Co zmieniono w `.github/workflows/tauri-gpu3d.yml`

- Nagłówek (linie 25–31): czasy z CI zamiast pomiarów lokalnych; budżet 7,8 min dla apt; „timeout-minutes is unchanged”.
- `apt-keys` (update): 2 próby × `timeout --kill-after=10 75`, pauza 15 s (było 3 × 120 s, pauza 20 s).
- `apt-install`: faza 1 (`-d` download, 3 próby × 75 s, pauza 15 s, `Dir::Cache::Archives` = ścieżka cache), faza 2 (`install -y`, bez limitu, `DEBIAN_FRONTEND=noninteractive`).
- Usunięto `Keep downloaded apt packages`; dodano `Give the apt package cache back to the runner` (`if: always()`, chown).
- Zapis `exact` (success, push, cache miss) i zapis `partial` (failure apt-install, push) bez zmian warunków; komentarz `partial` zaktualizowany.
- Nie zmieniono: `permissions`, `concurrency`, wyzwalacze `paths`, `timeout-minutes`, lista pakietów, kroki testów i guard.

## 7. Bramki (worktree, bez cargo)

- `actionlint .github/workflows/*.yml` (z shellcheck): rc=0.
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0; `node --test tools/ci-cache-guard.test.mjs`: 17/17.
- `node tools/cargo-locked-check.mjs`: naruszeń=0, rc=0; testy 18/18.
- `node tools/rust-lint-coverage.mjs`: pokryte=7, wyjątki=1, brak=0, rc=0; testy 13/13.
- `node tools/msrv-spojnosc.mjs`: OK, 8 crates, 2 workflow; testy 11/11.
- `node tools/cargo-lock-wersje.mjs`: rozjazdów=0, rc=0; testy 9/9.
- `git diff --check`: rc=0.
- Kontrola języka nowych komentarzy: bez znaków polskich w dodanych liniach. Oficjalny `tools/i18n/check-new-code-en.mjs` działa na zatwierdzonym commicie; wynik po commicie podany w wyniku operatora.
- Symulacja kroku `apt-install` na atrapach `sudo`/`apt-get`/`sleep` (skrypt kroku wyciągnięty z pliku): pobranie za pierwszym razem → rc 0, instalacja raz; 2 błędy pobrania → 3 próby, rc 0; 3 błędy → rc 1, instalacja nie wywołana. Pliki: `/tmp/claude-0/s/978716030049/scratchpad/ci-meas/apt-sim/`.
- Cargo nie uruchamiano: brak zmian w kodzie Rust. Katalog `CARGO_TARGET_DIR` nie został utworzony (nic do usunięcia).
- Lokalnego cold build i natywnej aplikacji nie uruchamiano.

## 8. Decyzje dla orkiestratora (nie blokują poprawek, ale wymagają odpowiedzi)

- **D1 — przesłanka triggera** (sekcja 2, odwołana w rundzie 4): przebieg 51445199290 ma dwie próby; próba 1 (job 158972462317) trwała 30 min 16 s, próba 2 (job 159019445246) 23 s. Prawdziwe przypadki: 51465650488 (apt 29,6 min, job ~30 min) i 51478026083 (apt 13,4 min, job 28,8 min). Czy temat kontynuować z tą przesłanką? Zalecenie: tak, ale dispatch i rejestr powinny wskazywać właściwe przebiegi.
- **D2 — trailer commitu:** dispatch rundy 2 wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: …`. W commicie użyto atrybucji z instrukcji sesji: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Konflikt (zarzut 4): decyzja orkiestratora; w razie potrzeby korekta trailera.
- **D3 — `cargo-locked.yml:12–24` (zarzut 5):** wyzwalacze nie obejmują `tools/ci-cache-guard*.mjs` ani `.github/scripts/**`. Poza allowlistą; nie zmieniano.
- **D4 — margines 30 min:** timeout-minutes bez zmian. Zapas nominalny ok. 6 min (sekcja 1, pkt 3); przy maszynie 40% wolniejszej nie wystarcza. Podniesienie progu to decyzja (np. 40 min).
- **D5 — cache cargo rust-renderer linux:** górna granica zysku 22% < 25% (K6). Rekomendacja: usunąć krok cache. Zmiana poza ustaleniami rundy 2.
- **D6 — cache cargo tauri-gpu3d:** górna granica ok. 40%, brak pomiaru dolnej granicy. Decyzja po pomiarze (plan w sekcji 4) albo osobna runda z dodaniem kroku.
- **D7 — polityka wypierania** (sekcja 5): limit 10 GB, rozmiary cargo niezmierzone, partial wpisy. Potrzebna decyzja właściciela i dostęp do `actions: write` lub UI.
- **D8 — kompromis limitów:** przy wolnym archiwum (122 kB/s, 92 MB) pobranie wymaga ok. 3 przebiegów z wznowieniem; do tego czasu job jest czerwony. Zgodne z K3 („błąd pobrania nadal czerwieni job”), ale wydłuża czas do zielonego. Wznowienie apt z pamięci częściowej nie jest zweryfikowane.

## 9. Blokady

- Rozmiary cache (`actions/cache/usage`, `actions/caches`): HTTP 403 przez proxy. K1 (suma < 7 GB) nie jest zweryfikowana.
- Wznowienie apt (Range), zachowanie plików po SIGTERM, uszkodzony `.deb`: niezweryfikowane na CI.
- Zarzuty 4 i 5: poza zakresem Operatora (D2, D3).
- K7 (przebieg CI po pushu): NIE WYKONANO.

## 10. Pliki przeczytane

- `00-dispatch.md` z gałęzi `claude-wip/d5-ci-cache` (`git show`); `git fetch origin rust-port-wip/civ3-claude-20261220` (f033250f0).
- `13-final-control-r1.md` (worktree, nieśledzony).
- `.github/workflows/tauri-gpu3d.yml` (przed i po zmianie); `afc919059:.github/workflows/tauri-gpu3d.yml` (linie 1–30).
- `.github/scripts/ci-cargo-cache-prune.sh` (1–62); `tools/ci-cache-guard.mjs` (1–60 i grep); `tools/ci-cache-guard.test.mjs` (grep); `tools/i18n/check-new-code-en.mjs` (1–40).
- API (`gh api`): listy runów `tauri-gpu3d.yml`, `rust-lint.yml`, `rust-renderer.yml`, `cargo-locked.yml`; joby i kroki: runy 51478026083, 51476306882, 51473768266, 51473253021, 51476819101, 51476380516, 51476306871, 51478026201, 51473768320, 51473253025, 51465650488, 51445199290; logi: joby 159083450876, 159077704075, 159069206820, 159079431390, 159077957611, 159077704172, 159083450599, 159069207206, 159067496916, 159041785705, 159019445246.

## 11. Następny krok

Final Control (runda 2) na commicie tematu. Decyzje D1, D2, D4 i D5 przed integracją; D3 i D6–D8 wg decyzji orkiestratora.

RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO
