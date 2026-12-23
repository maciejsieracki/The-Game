# 27-evaluator-r5 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
RUNDA: 5/5 (ewaluacja ostatniej rundy; kolejny FAIL oznaczałby LIMIT-5-EXCEEDED)
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
OCENIANY COMMIT: cad0f1ac1ad5347505ebe1e5bb178eae821482d1 (gałąź claude-wip/d5-kod-en-regula)
BAZA (dispatch): 2257fd2940f50cf5e435200d6b585de2d02ab6ac (przodek HEAD: tak)
WORKTREE EWALUATORA: /tmp/claude-0/s/978716030049/scratchpad/eval-5-KOD-EN-REGULA-20261223-r5 (świeży, detached, usunięty na końcu)

## ZAKRES I ALLOWLISTA

- `git diff --stat 2257fd29..cad0f1ac`: 28 plików, 3838 linii dodanych, 0 usuniętych.
- Wszystkie pliki w allowliście: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `.github/workflows/code-language.yml` (nowy), `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/*`.
- Poza allowlistą: nic. Brak zmian w `gra/`, w istniejących workflow i w kodzie Rust/TS.
- `git diff --check 2257fd29..cad0f1ac`: rc 0.
- Polskich znaków w nowych plikach `tools/i18n/*` i w workflow: brak (rg).
- Różnica `cad0f1ac` vs `8dac591e7` w kodzie lintu: wyłącznie tekst pola `reason` (linia 77). Logika bez zmian.

## KRYTERIA KOŃCA (K1–K8) — pomiar własny

- K1 — SPEŁNIONE. Skrypt bez zależności (tylko `node:child_process`, `node:path`, `node:url`), porównuje dodane linie base..head, raportuje `plik:linia` i fragment, komunikaty i nazwy po angielsku.
- K2 — SPEŁNIONE. `SCOPE_DIRS` = rust-port/, src-tauri/, tools/, .github/; `SCOPE_EXTENSIONS` = .rs .ts .tsx .mjs .js .sh .yml. Wyłączenia w jednym obiekcie `EXCLUSIONS` z powodem: outside-port-scope, locales, fixtures-and-vectors, pinned-web-copies, web-citation (`web:`), oraz `i18n-allow:` z wymaganym powodem.
- K3 — SPEŁNIONE z zastrzeżeniem (finding 2). Tryb warn: exit 0 i adnotacje `::warning`. Tryb error: exit 1. Błędy: zły tryb, nieznany argument, nieistniejący rev, zero-base bez `--fallback-base`, brak repo → exit 2. Sprawdzone ręcznie: `--base 0000…` bez fallbacku → exit 2; `--base deadbeef…` → exit 2 z czytelnym komunikatem; `--mode bogus` → exit 2.
- K4 — SPEŁNIONE. Testy 27–41 pokrywają: nowy branch (zero-base), rename bez zmiany treści, rename ze zmienioną linią, przeniesienie linii między plikami, linia usunięta z wykluczonego pliku, merge (PR i push, z i bez `--default-branch`), push do main, płytki klon, rozłączna historia.
- K5 — SPEŁNIONE. `node --test tools/i18n/check-new-code-en.test.mjs`: 47 pass, 0 fail (node v22.24.0). Mutacje wykonane na kopii pliku i przywrócone (`cmp` OK, `git status` czysty):
  - M1 wyłączenie `fixtures-and-vectors` → 5 testów czerwonych;
  - M2 tryb error zwraca 0 → 17 czerwonych;
  - M3 wyłączenie wykrywania ruchów → 2 czerwone;
  - M4 wyłączenie `i18n-allow` → 1 czerwony;
  - M5 usunięcie `.sh`/`.yml` z zakresu → 2 czerwone.
  Wymóg: co najmniej 3 mutacje. Spełnione (5 z 5).
- K6 — SPEŁNIONE. Workflow: `push` i `pull_request` z filtrami ścieżek; `permissions: contents: read`; `concurrency` osobno dla PR (cancel) i push (bez anulowania); `timeout-minutes: 5`; krok self-testu `node --test`; lint w `--mode warn`. `actionlint .github/workflows/code-language.yml`: rc 0. Istniejące workflow nietknięte.
- K7 — ODTWORZONE NIEZALEŻNIE (pełny klon `scratchpad/k7-full`, lint z mojego worktree). Okno: 20 ostatnich commitów `--no-merges` z kodem na tipie `e2e8b0fe`:
  - 136 trafień, 9 commitów z trafieniem, 3212 dodanych linii w zakresie.
  - Zgodne z raportem 26 (tabela w pkt 1).
  - Przegląd ręczny (próba 20 z 136: 20 P, 0 F) zapisany w `k7-przeglad-r5.txt`; klasyfikacji nie powtarzałem ręcznie.
  - Ograniczenie jawnie podane w raporcie: 116/136 (e2e8b0fe), 139/159 (a9dc88746) i 94/114 (4a0c6d4dc) bez przeglądu; FA dla całych okien nieznany.
  - Tip wip przesunął się od pobrania: `FETCH_HEAD` w tej chwili = 7eacb070 (49 commitów dalej). Liczby K7 są przypięte do `e2e8b0fe`, co raport podaje. Nie jest to wada commita.
- K8 — SPEŁNIONE jako kandydaci (nic nie wdrożono): tryb error nie jest włączony, słownik nie jest w kodzie, workflow działa w `warn`. Populacja 1522 commity na `b8c8bdfc7` (`git log --no-merges -- rust-port src-tauri tools .github`):
  - niezależna suma lintu per commit: 23 348 trafień w 728 commitach (zgodne z raportem);
  - generator `k8-slownik-pomiar.mjs` (uruchomiony ponownie): 23 350 trafień w 729 commitach, 827 963 linii w zakresie (odtworzone; patrz finding 1).

## TESTY WYKONANE PRZEZE MNIE

- `node --test tools/i18n/check-new-code-en.test.mjs`: 47/47 pass.
- `actionlint .github/workflows/code-language.yml`: rc 0.
- `git diff --check 2257fd29..cad0f1ac`: rc 0.
- Lint na zakresie `2257fd29..HEAD`, tryb warn i error: 0 trafień, 1093 dodanych linii w zakresie w 3 plikach, exit 0.
- Mutacje M1–M5 (jw.).
- Pomiar K7 i K8 w `/tmp/claude-0/s/978716030049/scratchpad/eval5-r5-measure/measure.mjs` (tryb `window20` i `pop`); wyniki jw.

## BLOKADY

- Brak blokad technicznych.
- Decyzje właściciela (zgodnie z raportem 26, nie wdrożone i nie powinny być): populacja K8 (pełna historia lub 1522), zakres `*_vectors/`, literały testów z polskim tekstem, słownik K8, tryb `error`.

## FINDINGS

1. [defenseNeeded] `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/26-operator-r5.md`, sekcja „3. K8”. Raport oznacza jako „zweryfikowane” liczbę 827 963 linii w zakresie (generator) i 23 350 / 729 (generator). Ja odtworzyłem generator, a niezależna suma lintu per commit na tej samej populacji daje 23 348 trafień w 728 commitach i 827 717 dodanych linii w zakresie. Różnicę 2 trafień / 1 commit raport wskazuje jako nierozstrzygniętą. Różnicy 246 linii w zakresie raport nie wspomina. Oczekiwana poprawka: wskazać commit i plik dwóch różniących się trafień oraz przyczynę różnicy w liczeniu linii w zakresie. Jeśli przyczyny nie da się ustalić, oznaczyć liczby generatora jako „nieuzgodnione z lintem” zamiast „zweryfikowane”.

2. [nit, nie blokuje] `tools/i18n/check-new-code-en.mjs:305–317` (`lintRange`, `merge-base` i `git diff`). Gdy base jest potomkiem head, np. `--base HEAD --head HEAD~1`, skrypt kończy z exit 0 i komunikatem „0 in-scope added line(s)”, bez błędu. K3 mówi „zła baza → nigdy cichy sukces”. Przy push po wymuszonym cofnięciu historii 0 trafień jest jednak poprawne, więc twardy błąd nie jest oczywistym wyborem. Oczekiwana poprawka: albo udokumentować to zachowanie w nagłówku skryptu i dodać test przypadku „base ahead of head”, albo dodać notę w wyniku, np. „base is ahead of head; empty range”.

## NOTATKI (bez wymagań)

- Pole `reason` wykluczenia `fixtures-and-vectors` (linia 72) mówi o „helper and generator scripts”, czego dosłowny K2 („wektory i fixtures”) nie mówi. Raport 26 zgłasza to jako decyzję właściciela; zgadzam się, że wymaga rozstrzygnięcia przed integracją.
- Liczby K7 dotyczą tipu `e2e8b0fe`; wip przesunął się dalej. Zmiana tipu wymagałaby ponownego pomiaru, nie jest wadą tej rundy.
- Trailer commita: operator użył `Co-Authored-By: Claude Haiku 5.5` zamiast wersji z dispatchu. Zgodne z aktualną instrukcją atrybucji sesji.

## NASTĘPNY KROK

Obrona R5 (wyjaśnienie lub korekta findingu 1; decyzja co do findingu 2), następnie Final Control. Ewaluator nie integruje, nie pushuje, nie merguje.

RUNDY: 5/5 (ewaluacja). Werdykt PASS-WITH-NOTES, nie zużywa kolejnej rundy.
DEPLOY/PUSH: NIE WYKONANO
