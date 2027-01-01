STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)
GOAL: Marsz z rozkazem ataku na sąsiedniego wroga/wroga w zasięgu ma zostawiać atakującego (i stos) na tym samym heksie co web (pin 07d2fbd72).
ZMIANY/COMMIT: allowlista runu: `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/10-operator-r1.md` (poprawka cytatu K1, zarzut 1) oraz `.../12-obrona-r1.md` (ten raport). Kod silnika, testy i `gra/` bez zmian. Commit: patrz pole `commit` w StructuredOutput. Plik `11-evaluator-r1.md` pozostaje nieśledzony i nie jest częścią commita.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — cytat K1 był błędny (wskazywał `heapPop`). Poprawiono `10-operator-r1.md`, linia 12. Dowód z pinu 07d2fbd72 (`git show 07d2fbd72:gra/src/units/setup.ts`):
   - `:1019` `export function computePath(` (wrapper),
   - `:1030-1035` `function computePathImpl(` (parametr `occupied` w `:1035`),
   - `:1077` `function heapPop()` (to był błędny cytat `:1080-1085`),
   - `:1141-1153` gałąź `if (nKey === destKey)` z komentarzem „Destination: always passable as final step. … do not block due to occupied”,
   - `:1157` `if (occupied.has(nKey)) continue;` dotyczy tylko niecelowych heksów.
   Uwaga do zalecenia Evaluatora: `:1032` to linia parametru `map`, a nie logika `occupied`, więc zamiast samego `:1032` podano zakres `:1030-1035` oraz faktyczną linię blokady `:1157`. Zakotwiczenie zweryfikowane `sed -n '1141p;1157p'` na pinie: `if (nKey === destKey) {` i `if (occupied.has(nKey)) continue;`. `git diff --check`: rc=0.

2. PRZYJMUJĘ — K3 (okno bitwy, `cancel_field_battle`, wynik bitwy) nie został zmierzony w rundzie 1 i nie jest zamknięty. Nie wykonano go w tej rundzie, zgodnie z zaleceniem Evaluatora („do zrobienia w rundzie K3”). Temat pozostaje otwarty do rundy K3, przed READY_FOR_DEPLOY.

3. ODRZUCAM — zarzut nie wskazuje defektu wytworu. Zakres względem bazy 52bbb3d945 zweryfikowany poleceniami git:
   - `git diff --name-only 52bbb3d945 HEAD` = 90 plików.
   - Merge `b6d5f49ce2` (wip `rust-port-wip/civ3-claude-20261220`) jest potomkiem bazy `52bbb3d945` i wnosi 87 plików (`git diff --name-only 52bbb3d945 b6d5f49ce2`).
   - Trzy pliki spoza diffu merge to wyłącznie pliki własnych commitów: `00-dispatch.md` (commit `1b0644bd0d`), `10-operator-r1.md` i `rust-port/engine/tests/p4_1h_move_q6.rs` (commit `065ef9edae`). Wszystkie trzy są w allowliście lub w katalogu runu. `comm` potwierdza, że nie ma innych plików.
   - `git diff --name-only 52bbb3d945 HEAD | grep '^gra/' | wc -l` = 0.
   - Dispatch (`00-dispatch.md`, linia 3) jawnie podaje bazę „claude-d6-marsz-bitwa-fc@52bbb3d945 (38A+38-B) scalone z wip”, więc scalenie jest częścią bazy dispatchu.
   - Liczby 141 nie udało się odtworzyć (zmierzono 90 plików w HEAD i 87 w merge).
   Decyzja, czy ten zakres jest zgodny z bazą dispatchu, należy do Final Control. Obrona podaje dowody, nie rozstrzyga tego sama.

## TESTY
- Poprawka dotyczy wyłącznie dokumentacji runu: `git diff --check`: rc=0.
- Nie uruchamiano `cargo` ani bramek K5 w tej rundzie (brak zmian kodu). Katalog `.target` nieużywany; usunięcie wykonano jako porządkowe.
- Pomiary K1 z rundy Operatora nie były powtarzane; zmieniono tylko cytaty.

## BLOKADY
Brak twardych blokad. Otwarte: K3 (zarzut 2), decyzja Final Control co do zakresu bazy (zarzut 3). Zachowanie K1 zgodne z webem (wcześniejszy pomiar Operatora, nie podważony).

## RUNDY
1/10 (obrona: poprawka cytatu zarzutu 1, odpowiedzi 2 i 3 z dowodami).

## NASTĘPNY KROK
Evaluator: weryfikacja poprawki cytatu K1 (`10-operator-r1.md` linia 12) i odpowiedzi 1–3. Następnie Final Control. Runda K3 przed READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
