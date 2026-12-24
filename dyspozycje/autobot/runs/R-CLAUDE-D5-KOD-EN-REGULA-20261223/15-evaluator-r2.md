# 15-evaluator-r2 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
OCENIANY COMMIT: c684dc33609c87a0abd3e988e94a9bacefbb7cda (gałąź claude-wip/d5-kod-en-regula; kod w 3751a9267)
BAZA DISPATCHU: 2257fd2940f50cf5e435200d6b585de2d02ab6ac
RUNDA: 2/5

## ZAKRES DIFFU (przeczytany w całości)

Względem bazy zmienione są: `.github/workflows/code-language.yml` (nowy), `tools/i18n/check-new-code-en.mjs` (nowy), `tools/i18n/check-new-code-en.test.mjs` (nowy), oraz katalog `runs/` tematu (`00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`, `k7-pomiar.mjs`). Zakres mieści się w allowliście. `gra/` nietknięte. `git diff --check` czysto. Brak polskich liter w trzech plikach kodu (sprawdzone skanem). Diff R1→R2 w kodzie to blok kotwicy (`check-new-code-en.mjs` ok. linii 229–240), nowa gałąź testu i akapit nagłówka.

## KRYTERIA KOŃCA — wynik własnej weryfikacji

Worktree: świeży `git worktree add --detach ... c684dc336`, usunięty po sprawdzeniu.

- K1 (skrypt node, bez zależności, plik:linia + fragment): SPEŁNIONE.
- K2 (zakres i wyłączenia w jednym miejscu z powodem): SPEŁNIONE. Tabela `EXCLUSIONS` ma id i powód dla każdego wpisu; test sprawdza każde wyłączenie przez dokładną wartość `outOfScopeReason`. Uwaga: patrz ustalenie 6 (wzorzec `pin-`).
- K3 (tryby warn/error, zła baza → kod 2): SPEŁNIONE. Sprawdzone: zerowa baza bez `--fallback-base` → kod 2 z komunikatem „all zeros”; zerowa baza z fallbackiem → kod 0 z notatką; płytki klon bez bazy → kod 2 „not a commit in this clone”.
- K4 (płytki klon, nowa gałąź, merge, rename, przeniesione linie): SPEŁNIONE testami, z zastrzeżeniami z ustaleń 3 i 4.
- K5 (test node --test, tymczasowe repo, ≥3 mutacje czerwone): SPEŁNIONE. Testy: `node --test tools/i18n/check-new-code-en.test.mjs` → 38 pass, 0 fail (Node 22.24.0). Moje mutacje na kopii skryptu, każda czerwona:
  - M-a: wyłączone sprawdzenie przodka (kotwica) → 1 fail;
  - M-b: usunięte obcinanie TAB w `+++` → 2 fail;
  - M-c: wyłączone wykluczenie `web:` → 2 fail;
  - M-d: wyłączone wykrywanie przeniesionych linii → 1 fail;
  - M-e: tryb error zawsze kod 0 → 1 fail.
  Plik po mutacjach przywrócony, `cmp` identyczny.
- K6 (workflow: push i pull_request, warn, contents: read, własna concurrency, limit 5 min, test z K5, actionlint 0): SPEŁNIONE co do wymienionych punktów. `actionlint` (v1.7.7 z `tools-bin`) na `code-language.yml`: 0 błędów. Wada w konfiguracji concurrency: ustalenie 1.
- K7 (wynik lintu dla ostatnich 20 commitów wip zmieniających kod, 5 przykładów, odsetek fałszywych alarmów z próby 20): SPEŁNIONE z zastrzeżeniem ustalenia 5. Sprawdzone własnym przebiegiem na pełnej historii (`k7-full`, klon bez shallow, tip `b8c8bdfc7`):
  - commity: 8 618 wszystkich, 934 merge'e, 1 root, 8 617 nie-merge z rodzicem — zgodne z raportem;
  - kod-commity w zakresie lintu: 1 478 — zgodne;
  - okno 20 ostatnich kod-commitów: 3 trafienia, wszystkie w `85128744a` (`src-tauri/frontend-v2/src/main.mapView.test.mjs:173-175`), 5 082 dodanych linii w zakresie — zgodne z raportem.
  Próba systematyczna 20 trafień (pozycje `floor((k+0.5)·N/20)`, N = 23 440): nie przeliczyłem całej (ok. 12 min); wybrane pozycje spot-check (4a165e3d2, 4debc04ff, 598da6429): trafienia istnieją, fragmenty zgodne z raportem.
- K8 (tryb error i słownik polskich rdzeni opisane jako kandydaci z liczbami z K7, nic nie wdrożone): NIESPEŁNIONE w części słownika. Operator sam pisze: słownik „NIE zmierzony”. Tryb error ma liczby (738 z 1 478 kod-commitów z trafieniem). Patrz ustalenie 2.

## USTALENIA (zweryfikowane)

Pełny opis w polu `findings` wyniku. Skrót:

1. Konfiguracja concurrency w CI cicho gubi zakresy pushy (important).
2. K8: słownik polskich rdzeni bez liczb z K7 (important).
3. Push na gałąź domyślną z merge zgłasza ponownie linie scalone z gałęzi feature (nit, zweryfikowane eksperymentem).
4. Przeniesienie tekstu z wykluczonej ścieżki (locales/) do nowego kodu jest pomijane jako „przeniesione” (nit, zweryfikowane eksperymentem).
5. K7: odsetek fałszywych alarmów 10% zależy od klasyfikacji dwóch trafień, które wg reguły są trafieniami (nit).
6. Wzorzec `pin-` jest szerszy niż cel (nit, bez skutku dziś).

## OCENA RUNDY 1 (korekty operatora R2)

Korekty operatora (płytki klon, zanegowane liczby R1, błąd kotwicy) są zgodne z tym, co zmierzyłem: populacja i okno 20 potwierdzone, błąd kotwicy naprawiony testem (mutacja M-a czerwona). Nie odnotowano sprzeczności między raportami R1, R2 i kodem.

## TESTY (co uruchomiłem)

- `node --test tools/i18n/check-new-code-en.test.mjs`: 38 pass, 0 fail.
- Pięć mutacji skryptu (M-a…M-e): wszystkie czerwone; kopia przywrócona.
- `actionlint` na `code-language.yml`: 0 błędów.
- `git diff --check` (baza..c684dc336): czysto.
- Self-lint w trybie error na zakresie 2257fd29..c684dc33: 0 trafień, kod 0.
- Zerowa baza bez fallbacku: kod 2; z fallbackiem: kod 0.
- Skan polskich liter w trzech plikach kodu: 0.
- Pomiar K7: populacja i okno 20 powtórzone na `k7-full`; sample 20 — spot-check trzech pozycji.
- Eksperymenty w tymczasowych repo: merge push (ustalenie 3), przeniesienie z locales/ (ustalenie 4), kontrola bez przeniesienia (trafienie, poprawnie).

## BLOKADY

- Brak blokad po mojej stronie. Nie uruchamiałem pełnej próby 20 K7 (ok. 12 min) i nie wykonałem pełnego przebiegu na GitHub Actions (agenci nie pushują i nie uruchamiają CI).
- Worktree ewaluatora usunięty. Worktree tematu `wt-kod-en-regula` nietknięty, poza nowym plikiem raportu.

## NASTĘPNY KROK

Obrona R3 (to samo ID, gałąź `claude-wip/d5-kod-en-regula`) ma usunąć ustalenia 1 i 2 (ważne) oraz rozstrzygnąć 3–6. Ustalenie 2 wymaga pomiaru słownika na populacji K7 albo jawnego oznaczenia K8 jako niespełnionego z powodem, do decyzji właściciela. Po poprawkach Evaluator ponownie mierzy zmienione części. Final Control nie zamyka rundy 2 bez poprawek 1 i 2. Decyzje właściciela, które pozostają poza wykonaniem: wyjątki testów i18n, klucze danych gry, wymagalność checka przy force-pushu, tryb error, słownik.

## RUNDY

2/5 (ocena Evaluatora). Ta runda kończy się FAIL z powodu ustaleń 1 i 2.

## DEPLOY/PUSH: NIE WYKONANO
