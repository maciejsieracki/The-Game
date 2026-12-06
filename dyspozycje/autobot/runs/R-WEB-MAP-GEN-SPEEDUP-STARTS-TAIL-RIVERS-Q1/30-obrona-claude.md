# R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1 — obrona (runda 2/5), Operator HAIKU

STATUS: PASS-WITH-NOTES (zakres ograniczony: dowód tożsamości skrótów dodany; optymalizacja NIE wykonana)
DOMAIN: GAME (narzędzie testowe generatora; zero zmian w kodzie gry)
TEMAT: R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1
GOAL: przyspieszyć generowanie mapy bez zmiany wyniku — w TEJ rundzie: dostarczyć test tożsamości skrótów map z zapisanymi skrótami referencyjnymi (warunek wstępny każdej optymalizacji). Cel czasowy (≤ 75 s) NIE został ruszony optymalizacją.
BAZA: 0d3b4cdf0d2a858d5b98f5370c89ba4512fef425 (detach). Sprawdzone: `git merge-base --is-ancestor 64c151a51 HEAD` = OK (origin/main 64c151a51 jest przodkiem bazy).
ZMIANY/COMMIT: jedyny zmieniony plik: `gra/tools/map-gen-hash-identity-test.cjs` (nowy). SHA commita: patrz pole sha w StructuredOutput (czubek gałęzi detached). Brak zmian w gra/src, gra/data, newGameMapDefaults.ts, WERSJE.md.

## Odpowiedzi na zarzuty Evaluatora

1. Brak commita z pracą Operatora — PRZYJMUJĘ. W tej rundzie powstał realny commit: test tożsamości (pkt 2 poniżej). Optymalizacji (pkt 2 dispatchu: cache, typowane tablice, wczesne wyjścia) NIE napisałem; to świadomy zakres rundy, nie pominięcie.
2. Brak `gra/tools/map-gen-hash-identity-test.cjs` z zapisanymi skrótami — PRZYJMUJĘ i NAPRAWIONE. Plik istnieje, zawiera REF_HASHES dla 15 konfiguracji (ponad 12 wymagane), skróty zebrane na bazie 0d3b4cdf0.
3. Brak raportu 10-operator-claude.md (profil, tabela skrótów, tabela CPU, mutacja) — PRZYJMUJĘ. Profil per funkcja (pkt 1) NIE wykonany w tej rundzie. Tabela skrótów: w sekcji TESTY. Mutacja: w sekcji TESTY (z zastrzeżeniem).
4. Kryterium CPU niezmierzone i nieosiągnięte — PRZYJMUJĘ. Patrz TESTY, pkt CPU: pomiar jednorazowy, nie 2 powtórzenia; wynik NIE jest porównywalny z 121,2 s z dispatchu.
5. Niespójność bazy (origin/main vs 0d3b4cdf0; brak 00-dispatch-DODATEK-claude.md) — PRZYJMUJĘ. Potwierdzone: `git show origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0:dyspozycje/autobot/runs/R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1/00-dispatch-DODATEK-claude.md` → "path does not exist". Pracowałem wyłącznie wg 00-dispatch.md i bazy 0d3b4cdf0 (przodek origin/main).

## Błąd testu znaleziony i naprawiony w tej rundzie
Pierwsza wersja skrótu obejmowała pole `mapGenTimings` (czasy faz, zmienne między przebiegami) — dwa przebiegi tej samej mapy dawały różne skróty. Pole wykluczono z hasha (`mapHash` w teście). Skróty referencyjne zebrane ponownie po tej poprawce. Diagnoza: w jednym procesie dwa wywołania `generujSwiat(42,'maly','ziemia')` dają 0 różnic w 7992 heksach i tylko różnicę w mapGenTimings — generator jest deterministyczny co do wyniku.

## TESTY

### Tożsamość skrótów (kryterium 3) — baza 0d3b4cdf0
Komenda: `node tools/map-gen-hash-identity-test.cjs` (w gra/). Wynik: `HASH-IDENTITY: PASS`, 15/15 OK.
Konfiguracje (typ × rozmiar × rzeki; suwaki pozostałe = Normalnie, pustynia Normalnie poza jedną konfiguracją):
| konfiguracja | skrót mapy (md5) | CPU s (1 przebieg) |
|---|---|---|
| pangea-Maly-rzNormalnie-s42 | bf8b9015e3c1711abcc8964c3202e0ae | 13,9 |
| pangea-Maly-rzDużo-s42 | 488f1d90967e39e253171d644bcc1efb | 15,4 |
| pangea-Standardowy-rzNormalnie-s42 | 5b3ccaba1a51c2ef0000a0048e6c766a | 48,6 |
| pangea-Standardowy-rzDużo-s42 | 9e9991672a09dbcb56405bfd96be2d21 | 52,5 |
| kontynenty-Maly-rzNormalnie-s42 | 244655f2233ad7b46630c2f1d8059731 | 13,6 |
| kontynenty-Maly-rzDużo-s42 | 83cd2890783002900a5601d42e7424e2 | 11,4 |
| kontynenty-Standardowy-rzNormalnie-s42 | 4c4dcd24c0146fe2024abbd9152efe94 | 51,1 |
| kontynenty-Standardowy-rzDużo-s42 | a3d3b9ccdc040a99e17ffaefe8538157 | 52,0 |
| ziemia-Maly-rzNormalnie-s42 | 2d9621db3730baf5ed0f7fabfaca37ff | 4,6 |
| ziemia-Maly-rzDużo-s42 | d6450391a7222eec7997a24a8f1bad26 | 4,6 |
| ziemia-Standardowy-rzNormalnie-s42 | 348151525d7ce6b054499d8b5a96b8bf | 32,9 |
| ziemia-Standardowy-rzDużo-s42 | 88cfd2209bb2f43de86749ac190b3020 | 24,2 |
| pangea-Standardowy-rzDuzo-s7 | 777301fdaf8d76ce8ef6fd977d6ca77d | 62,3 |
| kontynenty-Standardowy-rzDuzo-s7 | 6f19db9eaa2975157f151c58fabd68d6 | 62,4 |
| pangea-Standardowy-rzDuzo-pustynDuzo-s42 | 218e5f7e25c836debf66206aac02c6e5 | 40,2 |

Zastrzeżenie do poziomu „maksymalnego”: zgodnie z ZASADĄ TESTOWANIA rzeki = Dużo (maksimum). Pozostałe suwaki (zasoby, las, rzeźba) są na Normalnie — NIE ZMIERZONO na maksimum; pustynia Dużo użyta tylko w jednej konfiguracji. Uzupełnienie tych poziomów wymaga osobnej decyzji (koszt czasu testu).

### Mutacja (kryterium 5) — test czerwienieje
Wbudowany przełącznik `MG_MUTATE=1` zmienia jedno pole jednego heksa po wygenerowaniu mapy. Wynik: `FAIL ziemia-Maly-rzNormalnie-s42 hash=1c0884b4… ref=2d9621db…`, `HASH-IDENTITY: FAIL (1)`. Bez przełącznika: PASS. UWAGA: to mutacja wyniku testu, a nie zoptymalizowanej funkcji — zoptymalizowanej funkcji jeszcze nie ma. Mutacja generatora dojdzie z pierwszą optymalizacją.

### CPU (kryterium 4) — NIE OSIĄGNIĘTO / NIE ZMIERZONO w sensie dispatchu
- Pomiar: jeden przebieg na konfigurację (NIE 2 powtórzenia mediany). Pangea Standardowy s42: Dużo 52,5 s CPU, Normalnie 48,6 s CPU (proces node, CPU user+system).
- Load podczas pomiarów: od ~2,0 do ~8,8 (lista uptime) — część pomiarów przy load > 4, co dispatch wyklucza.
- Pomiar z dispatchu (121,2 s) pochodzi z innego hosta/warunków; wynik 52,5 s tutaj NIE jest z nim porównywalny i NIE dowodzi, że kryterium ≤ 75 s jest spełnione na hoście dispatchu. Nie ogłaszam sukcesu czasowego.
- Brak zmian optymalizacyjnych, więc nie ma „przed/po”.

### Bramki referencyjne i testy z gra/tools (kryterium 2 i 5 dispatchu) — NIE ZMIERZONO w tej rundzie
tsc, logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, map-gen-dry-patch-perf-test, river-*-test, seed-world-sort-test, world-density-test — nie uruchamiałem (zakres rundy = tożsamość skrótów; load > 4 podczas sesji). Nie zgłaszam ich jako zielone.

### Środowisko
- `npm ci --ignore-scripts` w gra/ (71 pakietów, tylko do esbuild; node_modules w .gitignore). Nie uruchamiałem `npm run build/dev`.
- Bundle testowy tworzony w katalogu tymczasowym systemu i kasowany po teście (w repo nic nie zostaje).
- Dysk: 13 GB wolne przed rundą (df /).

## BLOKADY
- Optymalizacja (pkt 2) i profil (pkt 1) NIE wykonane — praca na następną rundę.
- Pomiar CPU powtórzony tylko raz, load > 4 w części pomiarów — NIE porównywalny z dispatchem.
- Bramki z pkt 5 dispatchu NIE uruchomione.

## RUNDY
2/5 (obrona po FAIL r1). Ostatni werdykt Evaluatora: FAIL (5 zarzutów, patrz wyżej).

## NASTĘPNY KROK
Runda 3: (a) profil ogona starts/riversMain (liczniki lokalne, bez wpływu na wynik) → 2–3 najdroższe funkcje; (b) pierwsza optymalizacja w gen-helpers.ts z testem tożsamości po każdej zmianie (ten sam skrót co w tabeli); (c) mutacja zoptymalizowanej funkcji; (d) CPU pangea Standardowy s42 Dużo: 2 powtórzenia, load zapisany; (e) bramki referencyjne i testy rzek/mapy baza vs kandydat.

DEPLOY/PUSH: NIE WYKONANO
