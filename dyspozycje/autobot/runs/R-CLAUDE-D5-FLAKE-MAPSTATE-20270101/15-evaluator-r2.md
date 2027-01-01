# 15-evaluator-r2 — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność `src-tauri/frontend-v2/src/main.mapState.test.mjs` (z poz. 198, nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.

## ZMIANY/COMMIT

Oceniany commit: `bd15a8edc92ed35299ea46156c12db94b04dea58` (HEAD gałęzi `claude-wip/d5-flms`, „D5 flms r2: poprawka ustaleń FC r1”). Uwaga: identyfikator z zadania `bd15a8edc9e1a5c4b3d2f8a0e6c9b1d7f4a2e8c3` nie istnieje w repo (`git cat-file` zwraca „could not get object info”); prefiks `bd15a8edc9` zgadza się z realnym HEAD, więc oceniono HEAD gałęzi.

Zakres diffu względem bazy `5018a5b10b1cd78d7a332805e673d8b38171631d` (cały diff, 4 pliki, wszystkie w katalogu runu):
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/00-dispatch.md` (dispatch, dołączony commitem 61c74de5c8)
- `.../10-operator-r1.md`, `.../12-obrona-r1.md`, `.../14-operator-r2.md`

Poza allowlistą: nic. W `src-tauri/frontend-v2` zero zmian względem bazy (`git diff --stat ... -- src-tauri/frontend-v2` puste), `tools/**` nietknięte, `gra/` nietknięte. Allowlista (test, `tools/**`, katalog runu) zachowana. `git diff --check` względem bazy: rc 0.

Commit nie zawiera SHA w treści raportu: pole `ZMIANY/COMMIT` w `14-operator-r2.md` odsyła do „pola commit odpowiedzi” (patrz findings, pkt 1).

## TESTY

Środowisko Ewaluatora: świeży worktree `/tmp/claude-0/s/978716030049/scratchpad/eval--FLAKE-MAPSTATE-20270101-r2` (detached, `bd15a8edc9`), `npm ci` w `src-tauri/frontend-v2` (rc 0). Cargo nie uruchamiano (test frontendowy), katalog `.target` nie powstał. Preload zegara: własna kopia `fakedate.mjs` w scratchpadzie Ewaluatora (ten sam mechanizm stałego offsetu `Date.now`).

Warunki kD zgodnie z definicją przyjętą w tym temacie: `FAKE_NOW_ISO=2027-01-01T12:00:00Z TZ=Pacific/Kiritimati LANG=C`, `node --import <preload> --test src/main.mapState.test.mjs`.

| warunki | przebiegi | wynik |
|---|---|---|
| kD, bez obciążenia | 20 | 20/20 rc 0, 23 pass, 0 fail, 1 pominięty; wall 14,2–14,9 s |
| kD + 6 pętli obciążających (4 rdzenie współdzielone) | 20 | 20/20 rc 0, 23 pass, 0 fail, 1 pominięty; wall 18,3–30,3 s |

Łącznie 40/40 zielone. Czerwień z FC r1 (135/136, rc=1) NIE została odtworzona przez Ewaluatora.

Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 5018a5b10b1cd78d7a332805e673d8b38171631d --head HEAD` → `new-code-en: 0 hit(s); 0 in-scope added line(s) in 0 file(s) checked`, rc 0. Wynik trywialny (zakres to wyłącznie pliki `.md`), zgodnie z deklaracją Operatora r1/r2. Self-test bramki `tools/i18n/check-new-code-en.test.mjs`: rc 0.

Weryfikacja odwołań w raportach (zgodność z gałęzią źródłową `origin/rust-port-wip/claude-d5-tdat-fc`):
- `13-final-control-r1.md:6` — kD = 2027-01-01T12:00Z, Pacific/Kiritimati, C; 135/136, rc=1, 14 subtestów zielonych, ponowienie 3/3 zielone. Zgodne z cytatem w `10-operator-r1.md` i `14-operator-r2.md`.
- `14-operator-r2.md:42` (tdat) — 5/5 pojedynczo i 5/5 równolegle, ale przy innej definicji kD (2027-01-28 23:59Z, UTC, pl_PL). Zgodne z deklaracją, że wariant 2027-01-28 nie jest tu dowodem.
- Linia `wait(40)` w `callsOf` to faktycznie `src/main.mapState.test.mjs:205`; `until()` to linie 194–199. Zgodne z analizą (punkt 1 i 2 źródeł niedeterminizmu).

K2: brak odtworzenia, więc zgodnie z dispatchem nie ma poprawki testu; analiza źródeł niedeterminizmu jest w `10-operator-r1.md` i jest rzeczowa (brak dowodu przyczyny, oznaczone jako nie potwierdzone). Brak zmian kodu w tej rundzie jest zgodny z K2.

K1 (warunki poz. 198): zrealizowane (Operator r1: 20 + 20 + 40 przebiegów; Operator r2: 3+3 w dwóch strefach; Ewaluator: 20 + 20 niezależnie). Łącznie w temacie ponad 100 przebiegów, 0 czerwieni.

## BLOKADY

- Flake nie odtworzony w ponad 100 przebiegach (tematu + Ewaluatora). Przyczyna nieustalona; K2 nie uruchamia poprawki bez odtworzenia. Zgodnie z dispatchem wymagana decyzja, czy zamknąć poz. 217 jako „nie odtworzono (dane)” czy zlecić rundę z zapisem stderr przy czerwieni.
- Wariant 2027-01-28 23:59Z UTC pl_PL nie jest zmierzony w tym temacie.
- Bramka języka nie obejmuje żadnego kodu w tym temacie (0 plików).
- Poz. 217 nie zamknięta w rejestrze (po stronie orkiestratora).

## RUNDY

RUNDY: 2/10 (ocena Ewaluatora r2)

## NASTĘPNY KROK

Final Control: przyjąć K1 jako zrealizowane (pomiar Operatora i Ewaluatora, 0 czerwieni) i rozstrzygnąć zamknięcie K2 („nie odtworzono, analiza”) albo zlecić ukierunkowaną rundę z zapisem stderr przy czerwieni. Przed FC: uzupełnić SHA commitu w `14-operator-r2.md` (pole ZMIANY/COMMIT), patrz findings pkt 1.

DEPLOY/PUSH: NIE WYKONANO

## ustalenia (findings)

1. `14-operator-r2.md`, sekcja `## ZMIANY/COMMIT`: brak SHA commitu w treści raportu (tekst odsyła do „pola commit odpowiedzi”). Kontrakt wymaga `SHA albo brak zmian` w raporcie. Poprawka: wpisać SHA `bd15a8edc92ed35299ea46156c12db94b04dea58` (lub SHA commitu raportu, jeśli inny).
2. Zadanie/dispatch: oceniany identyfikator `bd15a8edc9e1a5c4b3d2f8a0e6c9b1d7f4a2e8c3` nie istnieje w repo. Oceniano HEAD `claude-wip/d5-flms` (`bd15a8edc92ed35299ea46156c12db94b04dea58`). Poprawka po stronie orkiestratora (poprawny SHA w zleceniu); nie dotyczy treści branchu.
3. `10-operator-r1.md` i `14-operator-r2.md`, bramka języka: wynik „0 trafień” jest prawdziwy, ale obejmuje 0 plików; nie może być przedstawiany jako dowód czystości. Obecne zastrzeżenia są poprawne; FC nie powinien liczyć K3 jako spełnione merytorycznie (K3 jest spełnione formalnie, bo w zakresie nie ma kodu).
4. `10-operator-r1.md`, sekcja o danych FC: opis układu równoległego („20 równoległych w 5 procesach × 4 rundy”) i układ Operatora („20 iteracji × 2 procesy”) pozostają rozbieżne; Operator to odnotował jako nierozstrzygnięte. Poprawka opcjonalna: przypisać opis do źródła FC bez próby uzgadniania.

Bez wad w zakresie tematu wymagających poprawki kodu; pkt 1 jest drobną, ale realną luką kontraktu raportu.
