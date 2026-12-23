# 26-operator-r5 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
BAZA: f5c8b715e (claude-wip/d5-i18n-manifest-2; runda 4 FC: FAIL). Zakres tej rundy: ustalenia FC r4 1–9 (poprawka, nie nowy zakres).

## ZMIANY/COMMIT

Commit na gałęzi `claude-wip/d5-i18n-manifest-2` (pełny SHA w polu `commit` wyniku; plik raportu jest w tym commicie, więc nie zawiera własnego SHA). Dodane konkretnymi ścieżkami, bez `git add -A`. Pliki 23-evaluator-r4.md i 25-final-control-r4.md są untracked i nie wchodzą do commita.

- `src-tauri/frontend-v2/tools/port-web-diff.mjs` (nowy; nit 3): jedna definicja port − web (`portMinusWeb`, `signedLineDelta`, `signedSum`) dla obu bramek.
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`:
  - ustalenie 1 (wariant a): dla 5 plików `portDomUI3B` dopisano linie odziedziczone, czyli port − web minus onlyPort, ze znakiem. Pola: `odziedziczone` ([znak, linia, klasa]), `odziedziczoneCount`, `odziedziczoneKlasy`, `odziedziczoneUzasadnienia`, `wylaczeniaRazem` (= onlyPortCount + odziedziczoneCount). Dopisano też opis tych pól w `portDomUI3BNote`.
  - nit 6: uzasadnienia klas newGameFlow (onlyPort) przenoszą treść reguły zamiast odsyłać do raportu obrony. Zero wystąpień „obrony” w manifeście.
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs`: bramka portDomUI3B sprawdza (1) odziedziczoneCount i wylaczeniaRazem, (2) klasy: suma = odziedziczoneCount, każda klasa użyta ma uzasadnienie ≥ 40 znaków bez „pozostałość”, nieużyta klasa to błąd, (3) per linia: port − web (znakowany, z git albo --web-dir) = onlyPort + odziedziczone. Rozjazd = `WYŁĄCZENIA-DIFF <plik> (portDomUI3B): port−web N linii, zapisano M (onlyPort a + odziedziczone b); rozbieżnych linii K` z listą linii. Wspólna logika z port-web-diff.mjs (nit 3).
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs`: nit 4 (bez SKIP; brak node_modules nie pomija testu, brak obiektu pina daje czerwień); nowe M13–M16 (patrz TESTY).
- `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.mjs`: usunięto lokalną kopię portMinusWeb, import ze wspólnego modułu (nit 3).
- `src-tauri/frontend-v2/tools/verify-pin-copies.mjs`: nit 2, odwrócenie nakładki w try/catch; zepsute = `NAKŁADKA <plik>: nakładka i18n nie odwraca się (…)`, nie niezłapany wyjątek.
- `src-tauri/frontend-v2/tools/verify-repin-ui2-copies.mjs`: nit 2, helper `pinnedOrFail` (SHA i KBLOK) z nazwaną czerwienią.
- `src-tauri/frontend-v2/tools/i18n-visible-text.test.mjs`: nit 5, I18N_VISIBLE_WRITE zablokowane w CI (`process.env.CI`); lokalny zapis wypisuje każdy dopisany wpis na stderr.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/22-operator-r4.md`: nit 7 (108/31 zamiast 109/30) i sekcja KOREKTA R5 z miarą port − web.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/26-operator-r5.md`: ten raport.

Nie zmieniano: `src-tauri/frontend-v2/src/` (w tym newGameFlow.ts, sha bez zmian), `locales/`, `gra/`, `tools/dom-harness/`, `tools/i18n-panels*`, `package.json` (skrypt check bez zmian), żadnych sha ani limitów wyłączeń.

## MIARY (port − web; web = `9b019a7d8:gra/src/ui/*`; port = `pinnedBytes`)

| plik | port − web | onlyPort (delta od bazy) | odziedziczone | wylaczeniaRazem | pary skompensowane |
|---|---:|---:|---:|---:|---:|
| armyStackHud.ts | 5 | 0 | 5 | 5 | 0 |
| siegeMapPanel.ts | 70 | 5 | 67 | 72 | 1 |
| unitRecruitCard.ts | 42 | 0 | 42 | 42 | 0 |
| newGameFlow.ts | 620 | 467 | 163 | 630 | 5 |
| empireDetailTypes.ts | 72 | 0 | 72 | 72 | 0 |
| razem | 809 | 472 | 349 | 821 | 6 |

Co znaczą liczby:
- Poprzednie „onlyPort 467 = poza bramką” to miara DELTA względem portBase (dde5e90), nie port − web. Różnica port − web dla newGameFlow to 620 (było 848 przed nakładką, 620 po odwróceniu nakładki); 153 linie „poza licznikiem” z FC były uproszczeniem 620 − 467.
- Odziedziczone = port − web minus onlyPort, ze znakiem. Pochodzą z różnicy portBase wobec web 86d510c6 (oraz świadomie nieprzeniesionych zmian weba, onlyWeb). Ta partia ich nie rusza.
- Pary skompensowane: 6 linii, w których wpis onlyPort i wpis odziedziczony mają przeciwne znaki i znoszą się w różnicy port − web. Obie strony są w liczniku, więc wylaczeniaRazem (821) = 809 + 2 × 6. Bramka sprawdza równość znakowaną per linia, więc ta różnica nie ukrywa żadnej linii.

## KLASY ODZIEDZICZONE (reguły, nie ręcznie linia po linii)

Klasy przypisano klasyfikatorem regułowym (generator poza repo, jak w r4). Kolejność reguł: linia pusta lub same nawiasy → STRUKT; komentarz → KOMENT; linia z bloku importu → IMP (dla portu i dla weba osobno); deklaracja typu lub pola → TYP; odczyt pola DTO po stronie portu → ODCZYT; linia tylko w webie → WEB-logika-gry; reszta po stronie portu → PORT-kod-lokalny. Rozkład per plik jest w polach `odziedziczoneKlasy`. Największa klasa to IMP-dto-zamiast-game (110 w newGameFlow): w większości linie importów wieloliniowych po obu stronach, a nie logika. Klasy są regułowe, więc bramka sprawdza liczności i uzasadnienia, nie semantykę pojedynczej linii. Przegląd próbkowy (zalecany w FC r4) nie był wykonany w tej rundzie.

## TESTY (PRZED = f5c8b715e; PO = ta runda; wszystkie na tym samym drzewie)

| bramka | PRZED | PO |
|---|---|---|
| npm run typecheck | rc 0 | rc 0 |
| npm run check | rc 0 (zmierzone na starcie rundy): pin 426/0; ui2 4/0; ui3 kopii 12/0; overlayDomPorts 14 plików / 287 wyłączeń; r4 12 plików / 946 wyłączeń | rc 0: pin 426/0; ui2 4/0; ui3 kopii 12/0, overlayDomPorts 14 / 287, portDomUI3B 5 plików (web i delta sprawdzone, odziedziczone 349 zgodne per linia); r4 12 / 946 / 0 |
| npm run test:i18n | rc 0, 7/7 (FC r4, ten sam commit) | rc 0, 7/7 |
| npm run harness:i18n | rc 0, WYNIK: PASS (FC r4) | rc 0, WYNIK: PASS; klucze en 4707 / pl 4603; użyte 4463; brak w en 0; brak w pl 0 |
| npm run harness:newgame | rc 0; oczekiwane=124, known_bug=6, nieoczekiwane=0; różnic=99; pageerror=0 (FC r4) | rc 0; oczekiwane=124, known_bug=6, nieoczekiwane=0, nieaktualne=0; różnic=99; pageerror=0 |
| node --test $(find src tools -name '*.test.mjs') | 35 plików, 248 testów, pass 248 (FC r4) | 35 plików, 252 testy, pass 252, fail 0, skipped 0 (+4: M13–M16) |
| node --test tools/verify-repin-ui3-copies.test.mjs | 13/13 (FC r4) | 17/17: kontrola kopii bez zmian + M1–M16; zero SKIP |
| node --test tools/verify-repin-r4-exclusions.test.mjs | 17/17 | 17/17 |
| git diff --check | rc 0 | rc 0 |

Czas: typecheck 10 s; check 29 s; harness:newgame 142 s (wall; równoległe tematy na rdzeniach). Cargo nie uruchamiano (brak zmian w Rust), katalog .target nie powstał, aplikacji Tauri nie uruchamiano.

Mutacje w teście (kopia drzewa w katalogu tymczasowym, repo nietknięte):
- M13: linia dopisana do portu armyStackHud.ts bez wpisu → `WYŁĄCZENIA-DIFF src/ui/armyStackHud.ts (portDomUI3B): port−web 6 linii, zapisano 5 (onlyPort 0 + odziedziczone 5); rozbieżnych linii 1`, z `bez wpisu +1 "const zbedne = 1;"`.
- M14: usunięty jeden wpis z odziedziczone (licznik zostaje, empireDetailTypes.ts) → `WYŁĄCZENIA … odziedziczoneCount=72 ≠ wpisów odziedziczone 71`.
- M15: zawyżona klasa w odziedziczoneKlasy → `suma klas odziedziczonych 6 ≠ odziedziczoneCount 5` i `klasa odziedziczona KOMENT-komentarz-portu: wpisów 1, odziedziczoneKlasy 2`.
- M16: etykieta „pozostałość” w uzasadnieniu klasy odziedziczonej → `klasa odziedziczona IMP-dto-zamiast-game ma etykietę „pozostałość” zamiast powodu`.
- M1–M12 (r4) bez zmian; nadal zielone.

## KRYTERIA KOŃCA (stan po rundzie 5)

- K1: rozpoznanie bez zmian w zakresie; podział poprawiony na 108 (`t(`) + 31 (alias) = 139 (ustalenie 7).
- K2: bez nowego mechanizmu dla plików z istniejącą bramką; ledger odziedziczonych obejmuje tylko 5 plików portDomUI3B, bo pozostałe mają już bramki.
- K3: newGameFlow: port − web 848 przed nakładką, 620 po odwróceniu; onlyPort 467 (delta); odziedziczone 163 w 153 liniach. Każda linia port − web ma teraz powód (onlyPort albo odziedziczone z klasą). Kryterium „pozostałe linie mają powód” spełnione dla 5 plików portDomUI3B.
- K4: liczby jawne (onlyPortCount, odziedziczoneCount, wylaczeniaRazem); wzrost czerwieni WYŁĄCZENIA-DIFF lub WYŁĄCZENIA z nazwą pliku i liczbami; testy M13–M16 i r4 M1–M12; mutacje ręczne .ftl z r4 bez zmian.
- K5: bez zmian zachowania. src/ i locales/ nietknięte; wszystkie bramki zielone (tabela TESTY).
- K6: web tylko przez `git show` pinów z manifestów; gra/ nietknięte (`git diff --name-only` bez gra/).
- K7: bez zmian (ustalenie 9 FC r4: poza zakresem tej poprawki).

## USTALENIA FC R4 — ROZLICZENIE

1. [ważne] Zrobione, wariant a (domyślny). Linie odziedziczone dopisane z klasą i uzasadnieniem; bramka DIFF per linia; testy M13–M16. Wariant b (semantyka delta jako decyzja działu) nie został wybrany. Gdyby właściciel wolał wariant b, to zmiana definicji K3/K4/GOAL, nie kodu.
2. [pre-existing; nit] Zrobione. verify-pin-copies.mjs i verify-repin-ui2-copies.mjs (SHA i KBLOK) mają nazwaną czerwień zamiast niezłapanego wyjątku. Reprodukcja z FC (usunięta linia dusn-zamknij) nie była powtarzana w tej rundzie; zmiana jest w kodzie obu skryptów.
3. [nit] Zrobione: tools/port-web-diff.mjs; oba skrypty importują tę samą definicję.
4. [nit] Zrobione: test nie pomija się przy braku node_modules ani obiektu pina; czerwień zamiast SKIP. Symlink node_modules tworzony tylko gdy istnieje (weryfikator go nie potrzebuje).
5. [pre-existing; nit] Zrobione: I18N_VISIBLE_WRITE zablokowane w CI; lokalny zapis wypisuje dopisane wpisy. Brak testu mutacyjnego dla tej ścieżki (poza zakresem tej poprawki).
6. [nit; dokumentacja] Zrobione: treść reguły w uzasadnieniach onlyPort, bez odsyłania do raportu obrony; w manifeście zero wystąpień „obrony”.
7. [nit; odpowiedź 4] Zrobione: 108/31 w raporcie 22 z notą korekty.
8. [informacja] Bez zmian: 36 plików z t() bez pinu, dług D5-33 I18N-PIN-RESZTA.
9. [informacja, K7] Bez zmian, poza zakresem tej poprawki.

## BLOKADY

- Brak blokad technicznych.
- Decyzja właściciela: nie wymagana w tej rundzie. Wariant b pozostaje do wyboru właściciela.
- Uwaga atrybucji (DECYZJA-6): polecenie dispatchu podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wersję systemową plus linię `Claude-Session`, tak jak w r4. Do potwierdzenia przez orkiestrator.

## NOTATKI (PASS-WITH-NOTES)

1. Klasy odziedziczone są regułowe (jak w r4); generator nie jest w repo (scratchpad), a bramka nie odtwarza klasyfikacji, tylko sprawdza liczności i uzasadnienia.
2. Skompensowane pary (6 w pięciu plikach) są zamierzone i opisane; liczby w raporcie to pomiar, nie szacunek.
3. Ostrzeżenie proxy agenta w czasie node --test (połączenia do www.google.com:443 odrzucone 403) jest zgodne z obserwacją FC r4; testy przechodzą.

RUNDY: 5/5 (ostatnia zaplanowana). Po kolejnym FAIL: LIMIT-5-EXCEEDED z decyzją właściciela.
NASTĘPNY KROK: Evaluator r5 (ten sam ID; weryfikacja ledgera odziedziczonych, testów M13–M16 i pełnego zestawu bramek), następnie Final Control r5. Bez integracji, deployu i pusha w tym kroku.
DEPLOY/PUSH: NIE WYKONANO
