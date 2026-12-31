# 10 Operator r1 — R-CLAUDE-D5-KOD-EN-LUKI-SCALEN-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-LUKI-SCALEN-20261230
GOAL: Linie dopisane przy rozwiązywaniu konfliktu są sprawdzane, a brak refu wip daje NIE SPRAWDZONO z poleceniem fetch, nigdy zielone i nigdy cała historia.
ZMIANY/COMMIT: commit 6c40fa17f293eee5f5bc57f8dcf2ed79a47b6056 na gałęzi claude-wip/d5-kod-en-luki (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-luki). Allowlista zachowana: tools/i18n/check-new-code-en.mjs (80 zmienionych linii), tools/i18n/check-new-code-en.test.mjs (104 zmienione linie); razem 168 wstawień i 16 usunięć. Nic poza allowlistą, gra/ i .github/ bez zmian, bez git add -A. Ten raport leży w katalogu runu jako plik nieśledzony (nie w commicie).

## Pomiar PRZED (skrypt z 0418d4df, identyczny z HEAD przed zmianą)

Odtworzone przypadki w syntetycznych klonach (scratchpad, po pomiarze usunięte):

| Przypadek | Układ | PRZED |
|---|---|---|
| V1: konflikt, obie strony od tipu wip, rozwiązanie z polską linią | lokalny (zero base, --push, --check-merged-side) | rc 3, NIE SPRAWDZONO (pickWipSide), 0 trafień |
| V1 | CI-PR (base = wip, head = scalenie) | rc 0, 0 trafień, "merges not linted 1" |
| V2: konflikt, jedna strona = tip wip, rozwiązanie z polską linią | lokalny | rc 0, 0 trafień |
| V2 | CI-PR | rc 0, 0 trafień |
| NOWIP: świeża gałąź na tipie wip, wip ref usunięty, polska linia | CI-push (zero base, --own-branch) | rc 1, 1 trafienie, cała historia od origin/main (own commits 1, linia z commita wip) |
| NOWIP | lokalny | rc 1, 1 trafienie, cała historia |

Przyczyny (plik:linia, PRZED):
- (a) tools/i18n/check-new-code-en.mjs:1255 — linia przypisana blame do scalenia trafia do mergedInSkipped (bo tools/i18n/check-new-code-en.mjs:703 `--no-merges` wyklucza scalenia z ownCommits). Nic nie sprawdza, czy linia jest w rodzicu.
- (b) tools/i18n/check-new-code-en.mjs:621-668 (chooseZeroBase) i :1098 — bez refu kandydata zerowa baza spada na origin/main i linter liczy całą historię (rc 1 na HEAD będącym tipem wip).

## Zmiany (PO)

1. Linia ręczna w scaleniu (W1/W3): ownership w lintOneRange (tools/i18n/check-new-code-en.mjs ok. :1303) — linia, którą blame przypisuje do scalenia z zakresu, jest własna, gdy żaden rodzic tego scalenia nie ma tekstu (trimmed) tej linii w tym samym pliku. Nowa funkcja mergeParentLines (ok. :731, cache na scalenie+plik). Linie przyniesione z rodziców nie są liczone drugi raz.
2. Brak refu wip (W4): gdy baza zerowa, --base-candidate jest podany, a żaden ref nie pasuje w klonie — NIE SPRAWDZONO (exit 3), z poleceniem `git fetch --no-tags origin <gałąź wip>:refs/remotes/origin/<gałąź wip>`; bez listy historii, bez zielonego. Scalenie z --check-merged-side zachowuje dotychczasowy komunikat (noWipRef). Gdy nie podano wzorców, zachowanie bez zmian.
3. Noty: tekst noty o scaleniach i o scaleniu-drugiej-stronie zaktualizowany (stare "linie ręczne nie są sprawdzane" usunięte). Nagłówek skryptu opisuje nową regułę i nie wspomina już "znanej luki".

## Pomiar PO (synthetyczne)

| Przypadek | Układ | PO |
|---|---|---|
| V1 | lokalny | rc 1, 1 trafienie (tools/c.mjs:1, komentarz "Obsługa"), nota NIE SPRAWDZONO drugiej strony nadal (pickWipSide) — trafienie wygrywa, rc 1 |
| V1 | CI-PR | rc 1, 1 trafienie |
| V2 | lokalny | rc 1, 1 trafienie |
| V2 | CI-PR | rc 1, 1 trafienie |
| NOWIP | CI-push | rc 3, "nie sprawdzono: brak refu wip pasującego do refs/remotes/origin/rust-port-wip/civ3-* ... git fetch --no-tags origin ..." |
| NOWIP | lokalny | rc 3, to samo |

## Pomiar PO na prawdziwych zakresach (W5, PRZED → PO)

Zakresy: 9 scaleń z historii claude-wip/d5-kod-en-luki (CI-PR base = pierwszy rodzic, lokalny = zero base z --push --check-merged-side) oraz 10 pojedynczych commitów z plikami w zakresie (base = commit~1, bez --base-candidate, żeby linie nie były wykluczone przez wip). Wszystkie wyniki PRZED i PO identyczne:

- scalenia, CI-PR: rc 0 PRZED = rc 0 PO (9/9); lokalny: rc 3 PRZED = rc 3 PO, 1 pozycja NIE SPRAWDZONO (9/9).
- commity, PR i PUSH (base niezerowa), bez zmian w liczbach: np. 5e7aa3d516 — rc 1, 53 trafienia, 16 ostrzeżeń, 1059 linii w zakresie, PRZED i PO takie same; pozostałe 9 — rc 0, 0 trafień, liczby ostrzeżeń i linii równe.
- Wniosek: zmiana nie zmienia wyniku CI dla żadnego z 19 zakresów. Zmiana (a) i (b) nie została uruchomiona przez zakresy historii (brak ręcznych linii w scaleniach i brak refu w tym klonie), co pokrywają syntetyczne przypadki.

## Testy (W6)

- Self-test skryptu: PRZED 117/117 zielone; PO 122/122 zielone (5 nowych przypadków): "conflict resolution: a Polish line written by hand in the merge is a hit (plain range, CI shape)"; "conflict resolution: a Polish line the resolution keeps from a parent is not counted again"; "conflict resolution on wip with --check-merged-side: a Polish line written by hand is a hit"; "conflict resolution: a line the merge repeats from a parent (text in a parent) is not counted as the merger's own"; "zero base with a configured wip pattern and no wip ref in the clone: NOT CHECKED (exit 3) with the fetch". Zaktualizowana jedna asercja noty ("deeper than the head on the other side").
- Wszystkie testy tools/*.test.mjs i tools/i18n/*.test.mjs: 688/688 zielone.
- Mutacje (każde wyłączenie czerwieni): m1 wyłączona reguła ręcznej linii → 2 czerwone (ręczna linia w scaleniu, zwykły zakres i --check-merged-side); m2 wyłączony NIE SPRAWDZONO dla braku refu → 1 czerwony; m3 wyłączony wyjątek "tekst w rodzicu" → 1 czerwony (test powtórzonej linii).
- KOD-EN na zatwierdzonym zakresie: `node tools/i18n/check-new-code-en.mjs --base 0418d4df5391225fff7de7522df43a818aa5588e --mode error` → rc 0, 0 trafień, 4 ostrzeżenia (nie blokują): słowa "brak" i "sprawdz" w nowych komunikatach i asercjach. Wynik identyczny z PRZED-skryptem na tym samym zakresie.
- actionlint (workflows): rc 0 (workflow nie zmieniany).
- git diff --check: czysto.
- Cargo nie użyte; node_modules nie instalowane; natywna aplikacja nie uruchamiana.

## Uwagi i ryzyka (do decyzji Evaluatora/Final Control)

1. Zmiana (b) (W4) dotyczy każdej zerowej bazy z wzorcem, gdy w klonie nie ma refu wip — także zwykłego HEAD bez scalenia. Zarzut 4 FC z poprzedniej rundy wskazywał to jako decyzję właściciela; w tej rundzie wdrożono ją wg dispatchu (W4). W CI checkout z fetch-depth 0 zwykle ma refy, więc zmiana nie powinna dotykać CI, ale gdy ref brakuje, krok CI zakończy się exit 3, czyli niezielono (dotychczas: rc 1 z historią). Do rozstrzygnięcia przez właściciela, czy to akceptujemy.
2. Ręczna linia, której tekst powtarza się w rodzicu w tym samym pliku, nie jest liczona (reguła tekstowa z W3). Zgodne z kryterium "niewystępująca w żadnym rodzicu"; świadome ograniczenie.
3. Scalenie z --check-merged-side, gdy strona wip nie daje się ustalić (V1), nadal daje NIE SPRAWDZONO dla drugiej strony; trafienia w głównym scaleniu już są wykrywane.
4. Liczba rund: 00-dispatch.md podaje RUNDA 1/5, zlecenie tekstowe podaje 1/10. Raport przyjmuje 1/5 z pliku dispatchu.
5. Podpis commita: zlecenie wymagało `Co-Authored-By: Claude <noreply@anthropic.com>`; zastosowano podpis sesji `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z dyrektywą atrybucji sesji. Trailer Claude-Session bez zmian.

BLOKADY: brak blokad wykonawczych. Nie pushowano, nie mergowano, nie tworzono PR, gra/ nietknięta, worktree tematu zachowany.

RUNDY: 1/5 (ostatni werdykt: brak; decyzja wymagana: brak w tej rundzie, poza uwagą 1 o zachowaniu W4 w CI).

NASTĘPNY KROK: Evaluator R1 na commicie 6c40fa17f293eee5f5bc57f8dcf2ed79a47b6056, potem Final Control; integracja poza tym tematem (orkiestrator).

DEPLOY/PUSH: NIE WYKONANO
