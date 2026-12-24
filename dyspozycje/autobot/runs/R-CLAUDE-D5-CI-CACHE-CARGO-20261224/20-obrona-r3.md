# 20-obrona-r3 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (cel z dispatchu, bez zmian).
ZMIANY/COMMIT: Baza tej rundy: b868cce855e31ac53fdf772284aec55314f013f2 (gałąź claude-wip/d5-ci-cache). Commit tej rundy: pełny SHA w polu `commit` wyniku (raport jest częścią tego commita, więc SHA nie jest wpisany w treść). Zmienione pliki (allowlista, `git add` konkretnych plików):
- `.github/workflows/rust-lint.yml`: job `src-tauri` (civ-desktop) bez kroków cache. Usunięte: `Rust version for the cargo cache key`, `Restore cargo cache`, `Prune own crates`, `Save cargo cache`. Plan pomiaru K6 zostaje jako komentarz (linie 186–200). Względem bazy `afc919059`: +16 linii, 0 usuniętych (wyłącznie komentarz).
- `.github/workflows/tauri-gpu3d.yml`: krok `Restore apt package cache` z `continue-on-error: true` (linia 115) i komentarzem po angielsku (linie 111–112). Reszta bez zmian.
- `tools/ci-cache-guard.mjs`: reguła 7 „restore step is continue-on-error: true” (opis linie 19–21, helper `hasActiveContinueOnError` linie 30–37, sprawdzenie linie 103–105). Komentarze w kodzie są ignorowane przy szukaniu opcji.
- `tools/ci-cache-guard.test.mjs`: fixtury `GOOD_CARGO_JOB` i `APT_JOB_TEMPLATE` dostały `continue-on-error: true` przy kroku restore; trzy nowe testy (linie 213, 221, 229).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/20-obrona-r3.md` (ten raport).
Bez zmian: `gra/`, kod Rust, `timeout-minutes`, wyzwalacze `paths`, zestaw testów, `.github/scripts/ci-cargo-cache-prune.sh`, `cargo-locked.yml`. Nieśledzone raporty 11, 13, 15, 19 nie zostały dodane.
TESTY:
- `actionlint .github/workflows/*.yml`: rc=0, bez komunikatów (po zmianach).
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0.
- `node --test tools/ci-cache-guard.test.mjs`: 20/20 pass (było 17/17; trzy nowe testy).
- Kontrola negatywna: stary `tauri-gpu3d.yml` z `HEAD` (przed tą rundą) przechodzi przez nową regułę z wynikiem `1 problem: restore step "Restore apt package cache" must be continue-on-error: true`. Reguła łapie właśnie ten przypadek.
- `node tools/cargo-locked-check.mjs`: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0, rc=0; `node --test tools/cargo-locked-check.test.mjs`: 18/18. (Liczba komend-cargo wynosiła 50 w raporcie 19; przyczyny zmiany nie zbadałem, naruszeń nadal 0.)
- `node tools/rust-lint-coverage.mjs`: pokryte=7, wyjątki=1 (rust-port/spike-gpu-embed), brak=0, rc=0; testy 13/13.
- `node tools/msrv-spojnosc.mjs`: OK, 8 crates, 2 pliki workflow (MSRV 1.88), rc=0; testy 11/11.
- `node tools/cargo-lock-wersje.mjs`: wspólnych=4, rozjazdów=0, rc=0; testy 9/9.
- `node tools/i18n/check-new-code-en.mjs --base afc919059a30c2ab43c7b0aade2661e4e3af0ca3`: 0 trafień, 601 dodanych linii w 6 plikach, mode=warn.
- `git diff --check` (worktree i `HEAD`): rc=0, bez wyjścia.
- Cargo nie był uruchamiany (zmiany tylko w YAML, komentarzach i skrypcie Node). Katalog `.target` nie powstał, nic do usunięcia.
- Nie uruchamiano natywnej aplikacji Tauri. Nie wykonano pushu, PR, merge ani rerunu CI (K7).
BLOKADY:
- K7 (przebieg CI po pushu działu) NIE WYKONANO. Pomiar K6 nie został wykonany.
- Limit repozytorium 10 GB i retencja 7 dni: niezweryfikowane (dokumentacja GitHub niedostępna przez proxy, 403). Wartości założone.
- Źródło `actions/cache` (zachowanie restore przy uszkodzonym wpisie) niedostępne (403). Poprawka z zarzutu 3 jest zgodna z K5 niezależnie od tego zachowania.
- `actions/cache/usage` i lista wpisów: 403, rozmiary wpisów CI niezmierzone.
RUNDY: 3/5
NASTĘPNY KROK: Evaluator r4 na nowym commicie (ten sam TEMAT i ID), potem Final Control. Decyzje D-3 i D-4 wymagają orkiestratora przed READY_FOR_DEPLOY (sekcja „Decyzje”).
DEPLOY/PUSH: NIE WYKONANO

---

## Odpowiedzi na zarzuty Evaluatora rundy 3

### 1. (important, K6) PRZYJMUJĘ — krok cache civ-desktop wyłączony do pomiaru (wariant B, D-1 z raportu 18)

Dowód poprawki:
- `.github/workflows/rust-lint.yml` (job `src-tauri`, linia 142): usunięte kroki `Rust version for the cargo cache key`, `Restore cargo cache (dependencies only)`, `Prune own crates before saving the cargo cache`, `Save cargo cache (push only, after pruning, cache miss only)`. Przed zmianą były w liniach 200–240.
- `git diff afc919059a30c2ab43c7b0aade2661e4e3af0ca3 -- .github/workflows/rust-lint.yml`: hunk `@@ -183,6 +183,22 @@`, +16 linii, 0 usuniętych. Jedyna treść to komentarz (linie 186–200): stan „NIE włączony”, liczba 27% z joba 159069206421 jako górna granica, plan pomiaru K6 i próg 25% z uwzględnieniem restore i save.
- Krok `Install stable Rust with quality tools` (linia ~181) i kroki `Format check`, `Clippy (cechy domyslne)`, `Clippy (feature gpu3d)` (linie 202–211) zostały bez zmian. Permissions: `contents: read` (linia 28–29), bez zmian względem bazy.
- Wynik: civ-desktop nie zapisuje ani nie czyta pamięci cargo. Zysk nie jest używany bez dowodu. Uwaga: wariant „włącz mimo to” nie został wybrany; to byłaby osobna decyzja orkiestratora.

### 2. (important, K1, błąd arytmetyczny) PRZYJMUJĘ — tabele przeliczone poniżej (sekcja „K1”)

Dowód: wpisy apt nie mnożą się przez pokolenia lockfile (klucz apt nie zawiera hasha Cargo.lock, `tauri-gpu3d.yml:119`). Poprawna wartość S2 bez partiali to 5 220 MB = 5,22 GB (nie 5,77). S4 w górnej granicy to 6 876 MB = 6,88 GB (nie 7,43), czyli pod progiem 7 GB z zapasem 124 MB (1,8%). Obliczone skryptem Python, wyniki w tabelach poniżej. Raporty 16 i 18 nie zostały przepisane (historia); ten raport zastępuje ich tabele.

### 3. (important, K5, PLAUSIBLE) PRZYJMUJĘ — `continue-on-error: true` na restore, reguła w strażniku

Dowód:
- `.github/workflows/tauri-gpu3d.yml:111–116`: `# A missing or unreadable entry is a normal download (K5)...`, `- name: Restore apt package cache`, `id: apt-cache`, `continue-on-error: true` (linia 115), `uses: actions/cache/restore@v4` (linia 116).
- Krok restore w `rust-lint.yml` został usunięty przez poprawkę 1, więc zarzut dotyczy już tylko kroku apt. Nie dodawano kroku restore z powrotem.
- `tools/ci-cache-guard.mjs:19–21` (reguła 7), `:30–37` (helper, pomija linie komentarza), `:103–105` (`restore step ... must be continue-on-error: true`).
- `tools/ci-cache-guard.test.mjs`: fixtury `GOOD_CARGO_JOB` i `APT_JOB_TEMPLATE` mają `continue-on-error: true` przy restore; nowe testy: linia 213 (restore bez opcji jest odrzucany), linia 221 (opcja w komentarzu się nie liczy), linia 229 (restore apt bez opcji jest odrzucany). Wynik: 20/20.
- Kontrola negatywna: `git show HEAD:.github/workflows/tauri-gpu3d.yml` przez `checkWorkflow` daje 1 problem. Po poprawce `node tools/ci-cache-guard.mjs` → „all cache rules hold”.
- Skutek dla logiki: przy błędzie restore `cache-hit` nie jest `'true'`, więc krok `Save apt package cache` (exact key, push, success) może się uruchomić; zapis na istniejący klucz kończy się ostrzeżeniem i ma `continue-on-error`.
- Źródło `actions/cache` nadal niezweryfikowane (403). Poprawka nie zależy od tego zachowania.

---

## K1 — przeliczone sumy (zarzut 2)

Składniki (jednostki dziesiętne, MB = 10^6 B):
- cargo civ-desktop na jeden zestaw (jedna gałąź × jeden lockfile): 389 MB. POMIAR LOKALNY (raport 10, `10-operator-r1.md:78–85`), górna granica. Rozmiar w CI niezmierzony (`actions/cache/usage`: 403). **Ten składnik nie jest już w commicie** (wariant B).
- apt exact (`apt-debs`, tauri-gpu3d, pełny zestaw): 92 MB na gałąź. POMIAR CI: job 159083450876, „Fetched 92.0 MB”.
- apt partial za nieudany przebieg push: przyrost kumulatywny 27,5 MB na próbę (raport 16 §2), za 3 nieudane przebiegi 27,5 + 55 + 82,5 = 165 MB; górna granica 3 × 92 = 276 MB na gałąź.
- Liczba gałęzi: 6 (założenie z raportu 16, nie odczytane przez API). Wpisy są zakresowane do gałęzi, więc każda gałąź ma własną kopię.

### Konfiguracja commita (wariant B: cargo wyłączony, tylko apt tauri-gpu3d)

| scenariusz | suma, bez partiali | + partiale, kumulatywnie | + partiale, górna granica (3 × 92 MB na gałąź) | górna granica wobec 7 GB |
|---|---|---|---|---|
| B1: 6 gałęzi × apt exact | 0,55 GB | — | — | 7,9% |
| B2: B1 + 6 gałęzi po 3 nieudane przebiegi | 0,55 GB | 1,54 GB | 2,21 GB | 31,5% |

Wynik K1 dla commita: spełnione z dużym zapasem. Górna granica 2,21 GB, zapas do 7 GB wynosi 4,79 GB (68%).

### Konfiguracja z cargo (tylko gdyby orkiestrator włączył cargo civ-desktop po pomiarze K6)

Założenia z raportu 16: 2 pokolenia lockfile na gałąź dla cargo; apt jak wyżej.

| scenariusz | suma, bez partiali | + partiale, kumulatywnie | + partiale, górna granica |
|---|---|---|---|
| S1: 6 gałęzi × 1 zestaw (cargo 389 + apt 92) | 2,89 GB (41% celu) | — | — |
| S2: 6 gałęzi × 2 pokolenia lockfile (cargo) + apt 6 × 92 MB | 5,22 GB (75% celu) | — | — |
| S3: S2 + jedna gałąź z 3 nieudanymi przebiegami | 5,22 GB | 5,39 GB (77%) | 5,50 GB (78,5%) |
| S4: S2 + wszystkie 6 gałęzi po 3 nieudane przebiegi | 5,22 GB | 6,21 GB (89%) | **6,88 GB (98,2%)** |

Wynik dla tej konfiguracji: S1–S3 spełnione także w górnej granicy. S4 w górnej granicy mieści się pod 7 GB, ale zapas wynosi 124 MB (1,8%). To cienki zapas; jeśli orkiestrator włączy cargo, decyzja o polityce partiali (D-2) pozostaje jego.

### Zastrzeżenia do K1

- Limit repozytorium 10 GB i retencja 7 dni są **niezweryfikowane** (dokumentacja GitHub niedostępna, 403). Zapas 30% liczony od 10 GB, czyli cel 7 GB, także zakłada te wartości.
- Polityka wypierania (opis, zachowanie GitHub zakładane, nie odczytane): gdy repozytorium przekroczy limit, usuwane są najdawniej używane wpisy (LRU); wpisy nieużywane 7 dni wygasają. Workflow nie kasuje wpisów (`permissions: contents: read`, bez `actions: write`).
- Liczba partiali na gałąź nie jest ograniczona przez workflow. Każdy nieudany push w ciągu 7 dni dodaje wpis, a tabela zakłada 3 na gałąź. Partiale są przywracane tylko jako najnowszy pasujący prefiks, więc starsze są kandydatami do wypierania jako pierwsze. Skutek wypierania to zimna kompilacja lub pełne pobieranie (K5), nie błąd.
- Wpisy `setup-node` z `cache: npm` (`rust-lint.yml:170` w bazie, `tauri-windows.yml`, `msrv.yml`, `frontend-v2.yml`) istniały przed tym tematem. Nie są w tej sumie; rozmiaru nie zmierzono (403).

### Decyzja per job (K1)

- `rust-lint.yml` job `src-tauri` (civ-desktop): **nie przechowywać** (cache wyłączony do pomiaru K6). Liczba: 389 MB na zestaw (górna granica), zysk górna granica 27% joba (56 s z 208 s, job 159069206421), zysk netto niezmierzony.
- `tauri-gpu3d.yml` apt: **przechowywać** (exact 92 MB na gałąź; partiale 0–276 MB na gałąź za 3 nieudane przebiegi).
- `tauri-gpu3d.yml` cargo: **nie dodawać** w tym temacie (odroczenie, warunek w raporcie 18 §5 i D-3).
- `rust-renderer.yml`: brak cache (usunięty w rundzie 2).

---

## K2 — stan po poprawce

- W commicie nie ma aktywnego klucza cargo, więc K2 nie jest pokazywane na zawartości katalogu w CI.
- Właściwości K2 zostają jako reguły strażnika (reguła 3 w `tools/ci-cache-guard.mjs`, testy `cargo key without the rustc version` i `cargo key without a Cargo.lock hash`) i jako wymóg dla przyszłego włączenia.
- Mechanizm „brak własnego kodu w pamięci” (`ci-cargo-cache-prune.sh`) został sprawdzony na fixture w rundzie 3 (raport 19, pkt TESTY). Skrypt nie jest teraz wywoływany przez żaden workflow; zostaje, bo strażnik sprawdza jego `cargo clean --manifest-path`, a plan K6 go używa.

## Stan kryteriów K po rundzie 3 (Obrona)

- K1: spełnione dla commita (górna granica 2,21 GB < 7 GB). Limit 10 GB i 7 dni niezweryfikowane.
- K2: patrz wyżej; brak aktywnego klucza cargo w commicie.
- K3: bez zmian względem rundy 2 (`tauri-gpu3d.yml` update z `Acquire::http::Timeout=30` i `Retries=3`, pobieranie 3 × 75 s, instalacja bez limitu, błąd pobrania czerwieni job, brak ponawiania testów).
- K4: bez nowych akcji zewnętrznych; `dtolnay/rust-toolchain@stable` pre-existing; `permissions: contents: read` bez zmian; zapis cache tylko na push.
- K5: spełnione w commicie: restore apt z `continue-on-error: true` (`tauri-gpu3d.yml:115`), reguła 7 strażnika. Cargo nie ma kroku restore.
- K6: civ-desktop nie włączony; plan pomiaru i próg 25% w `rust-lint.yml:186–200`. Pomiar po pushu (K7).
- K7: NIE WYKONANO (nie blokuje wg dispatchu).

## Decyzje do podjęcia (DECISION_REQUIRED, nie rozstrzygam poza wskazanym)

- D-1 (K6): ROZSTRZYGNIĘTE w tej rundzie przez wariant B (cache civ-desktop wyłączony do pomiaru). Wariant „włącz mimo to” nie został wybrany. Gdyby orkiestrator go wybrał, musi to być jawna decyzja, a górna granica netto nadal nie jest pokazana.
- D-2 (K1, S4 z cargo): nieaktualne dla commita (brak cargo). Dotyczy tylko przyszłego włączenia cargo: S4 w górnej granicy 6,88 GB, zapas 124 MB (1,8%). Opcje: (a) partiale tylko na gałęzi `wip`; (b) ręczne czyszczenie `apt-partial-*` przez właściciela (`gh cache delete` wymaga `actions: write`); (c) tygodniowy przegląd rozmiaru w UI Actions. Plus potwierdzenie limitu 10 GB i 7 dni w dokumentacji.
- D-3 (D4/D8): liczba prób apt gpu3d (3 × 75 s czy 120 s) i odroczenie cache cargo dla gpu3d z warunkiem pomiaru K6 po pushu. Decyzja właściciela.
- D-4 (trailer, konflikt): dispatch wymaga literalnie `Co-Authored-By: Claude <noreply@anthropic.com>` w BRAMKACH i w tekście commitu. Instrukcja atrybucji tej sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: …`. Commit tej rundy ma linie z instrukcji sesji (Haiku 5.5 i Claude-Session), bez dodatkowej linii z dispatchu, bo instrukcja sesji nie zawiera takiej linii. Pięć wcześniejszych commitów tematu ma Haiku 5.5. Przepisanie historii wymaga decyzji orkiestratora.

## Źródła przeczytane w tej rundzie

- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/19-evaluator-r3.md` (zarzuty 1–3), `18-operator-r3.md` (pkt 1–8, D-1–D-4), `16-obrona-r2.md` (§2 tabele, §3 decyzje), `00-dispatch.md` (BRAMKI, GRANICE).
- `.github/workflows/rust-lint.yml` (linie 140–240 przed zmianą), `.github/workflows/tauri-gpu3d.yml` (linie 20–40, 85–135).
- `tools/ci-cache-guard.mjs` (cały plik), `tools/ci-cache-guard.test.mjs` (cały plik).
- Brak odczytu `docs.github.com` ani API cache (403 w tej sesji).
