# 11-evaluator-r1 — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność `src-tauri/frontend-v2/src/main.mapState.test.mjs` (z poz. 198, nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.
OCENIANY COMMIT: b996f673b7a97346e422a9b2f65ba741b5d8bdb6 (gałąź claude-wip/d5-flms), baza 5018a5b10b

## ZMIANY/COMMIT

- Zakres diffu względem bazy: 2 pliki, oba w katalogu runu (`00-dispatch.md`, `10-operator-r1.md`), +97 linii, zero zmian w kodzie i w teście. Zgodne z allowlistą (katalog runu) i z K2 gałęzią „nie odtworzono, bez zmian kodu”.
- Worktree oceny (świeży, detach na b996f673b7) usunięty po pomiarze.

## TESTY

- K3 `git diff --check 5018a5b10b b996f673b7`: czysto (rc 0).
- Bramka języka `tools/i18n/check-new-code-en.mjs --base 5018a5b10b --head b996f673b7`: 0 trafień, 0 ostrzeżeń. Uwaga: zakres nie zawierał plików objętych bramką (0 in-scope plików, zmiany to Markdown), więc wynik jest trywialnie zerowy, a nie dowodem czystości kodu. Dla tego commita nie ma kodu do sprawdzenia.
- K1, pomiar własny (node 22, `npm ci` w świeżym worktree, `node --import fakedate.mjs --test src/main.mapState.test.mjs`, env `TZ=Pacific/Kiritimati LANG=C FAKE_NOW_ISO=2027-01-01T12:00:00Z`, tj. warunki kD z raportu FC):
  - bez obciążenia: 20/20 rc 0, każdy przebieg pass=23 fail=0;
  - z obciążeniem (6 pętli CPU w tle): 20/20 rc 0, pass=23 fail=0.
- Pomiar własny nie obejmuje równoległych uruchomień (2 procesy na iterację) ani mutacji diagnostycznej operatora (opóźnienie 60 ms, 16 fail); te dane są w raporcie operatora i NIE zostały przeze mnie powtórzone.
- Łącznie z operatorem: 80 przebiegów operatora bez czerwieni + 40 moich bez czerwieni, czyli 0 czerwieni w 40 przebiegach ewaluatora i 0 w 80 operatora w warunkach kD.
- Weryfikacja źródeł (gałąź rust-port-wip/claude-d5-tdat-fc): czerwień 135/136 pod kD zgłoszona w `R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/13-final-control-r1.md` (kD = 2027-01-01T12:00Z, Pacific/Kiritimati, LANG=C, rc=1 na poziomie pliku, 14 subtestów zielonych, ponowienie 3/3 zielone). Zgodne z warunkami operatora.
- Poprawka w poz. 198 (`perf-report-pl-en.test.mjs:72`, regex `\d{2}` → `\d{1,2}`) potwierdzona w commicie `0c0a988037` (zmiana 2 linii w tym pliku, commit zbiorczy 51 plików). Zgodne z raportem operatora.
- Odniesienia liniowe operatora do `main.mapState.test.mjs`: `until()` ok. linii 194–200 (raport podaje 193–199, różnica o 1), `callsOf` z `wait(40)` w linii 205. Sens zgodny, numeracja przybliżona.

## BLOKADY I OGRANICZENIA

- Flake nie został odtworzony: 120 przebiegów w warunkach kD (operator 80, ewaluator 40), bez czerwieni. Przyczyna nie jest ustalona; zgodnie z K2 nie wprowadzono poprawki kodu, a analiza źródeł niedeterminizmu jest w raporcie operatora (stałe okna `wait(40)`/`wait(20)`, współdzielony stan między subtestami, czerwień na poziomie pliku przy 14 zielonych subtestach).
- Definicja kD jest niespójna między raportami tematu TESTY-DATA-STREFA: w raporcie FC (13) kD = 2027-01-01T12:00Z, Kiritimati, C; w raporcie operatora (14-operator-r2 w tej gałęzi) oraz w wersji 10-operator-r1 z tej gałęzi kD = 2027-01-28 23:59Z (UTC, pl_PL lub C). Operator przyjął definicję FC i zaznaczył niespójność. Wariant 2027-01-28 23:59Z pod obciążeniem równoległym (5 procesów, FC/Obrona r2: 5/5 zielone) nie był mierzony w tym temacie.
- Bramka języka nie mierzy niczego w tym zakresie (tylko Markdown).
- Nie wykonano bramek cargo (zgodnie z dispatchem: test frontendowy, bez silnika).
- Poz. 217 nie została zamknięta w rejestrze; to po stronie orkiestratora.

## WNIOSKI

1. Zakres diffu zgodny z allowlistą; brak zmian kodu zgodnie z K2.
2. K1: warunki kD odtworzone i zmierzone niezależnie (40 przebiegów, 0 czerwieni); wynik operatora potwierdzony w zakresie, który ewaluator mierzył.
3. K2: gałąź „nie odtworzono” poprawnie wybrana; poprawka kodu nie jest uzasadniona.
4. K3: diff check czysty; bramka języka zwraca 0 trafień, ale bez objęcia kodu.
5. Ustalenia do Obrony (raport, nie kod): patrz findings.

## NASTĘPNY KROK

Obrona r1 / Final Control: (a) jednoznacznie zapisać w raporcie, która definicja kD jest przyjęta i dlaczego, oraz czy wariant 2027-01-28 23:59Z ma być zmierzony (poza tym tematem albo w kolejnej rundzie); (b) uzupełnić sekcje kontraktu: jawny nagłówek TESTY (operator ma tabelę pod „TABELA WYNIKÓW (K1)”), BLOKADY (operator ma „BLOKADY I OGRANICZENIA”), RUNDY z numerem; (c) zamknięcie poz. 217 w rejestrze po stronie orkiestratora z wynikiem „nie odtworzono w 120 przebiegach kD (80 operatora, 40 ewaluatora)”, bez poprawki kodu.

RUNDY: 1/10

DEPLOY/PUSH: NIE WYKONANO
