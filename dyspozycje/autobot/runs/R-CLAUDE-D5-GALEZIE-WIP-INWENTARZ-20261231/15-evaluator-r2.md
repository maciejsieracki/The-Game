STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-GALEZIE-WIP-INWENTARZ-20261231
GOAL: Spis gałęzi rust-port-wip/*-wip i *-fc: które są już w rust-port-wip/civ3-claude-20261220, które czekają. Tylko raport, niczego nie usuwać.
ZMIANY/COMMIT: ocenia commit c735d81e7a (gałąź claude-wip/d5-inwentarz-galezi). Diff względem bazy 831c6d115e: 4 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md, inwentarz.md). Allowlista zachowana, gra/ nietknięta. Evaluator nie commitował i nie zmieniał kodu. Zapisany tylko ten raport (untracked, w worktree tematu).
TESTY:
- K3 `git diff --check 831c6d115e c735d81e7a`: rc=0, bez błędów.
- Zakres diffu: 4 pliki w katalogu runu, 0 plików w gra/ i poza katalogiem runu.
- Pomiar własny (klon bare pełny z origin, 736 refów rust-port-wip/*-wip|*-fc; cel = bieżący tip origin rust-port-wip/civ3-claude-20261220 = dbc15165dc, pin operatora 424b8e1981 jest jego przodkiem, 9 commitów wcześniej):
  - vs bieżący tip: ANCESTOR 622, NOT_IN_TARGET 114.
  - vs pin 424b8e1981 (jak w tabeli): ANCESTOR 621, NOT_IN_TARGET 115 (raport: 621/112 dla 733 gałęzi).
  - Gałęzie w remote, których nie ma w tabeli: 3 (claude-d3-podpowiedz-heksa-fc c1fe6a1f0d NOT; claude-d5-clean-ci-fc 8ffd5d6f10 ANC względem bieżącego tipu; claude-d5-vite8-fc f109cdf29c NOT).
  - Gałąź w tabeli z nieaktualnym SHA: claude-p4-tooltip-wip (tabela 5f67b59e5a, remote 45fb0ad155; status NOT w obu przypadkach).
  - Spójność wewnętrzna tabeli: wszystkie 733 wiersze mają HAS_MB, a kolumny AHEAD/CHERRY/CONTENT są spójne ze STATUS. Pozycje YES_PATCHID (7) i NO (105) potwierdzone spot-checkiem: rdyplo-r2-fc git cherry+ = 0 (YES_PATCHID poprawne), p6-k5doc-t1-r1-fc git cherry+ = 2 (NO poprawne).
  - Dla 733 wspólnych gałęzi SHA z tabeli zgodne z remote z wyjątkiem claude-p4-tooltip-wip.
- Nie uruchamiano bramek Cargo/npm (tylko dokumentacja, zgodnie z dispatchem nie dotyczy).
BLOKADY:
1. K1 (każda gałąź z remote, względem celu z dispatchu) niespełnione dla bieżącego stanu: 3 gałęzie pominięte, 1 SHA nieaktualny.
2. Cel tabeli to stary pin 424b8e1981, a nie bieżący tip rust-port-wip/civ3-claude-20261220 (dbc15165dc). Dispatch pyta o „już w civ3-claude-20261220”. Różnica w statusie: 1 gałąź (claude-d5-clean-ci-fc). Operator uczciwie zadeklarował pin w raporcie, ale nie uzasadnił wyboru starego SHA zamiast tipu.
3. K2 (komenda generująca w raporcie): blok w nagłówku inwentarz.md jest szkicem z komentarzami (`# ANCESTOR: ...`, `# inaczej YES_PATCHID ...`), a nie wykonalnym skryptem; faktyczny skrypt `d5-measure.sh` leży w scratchpadzie poza repo. Wyniku nie da się odtworzyć z samego raportu bez domyślania się logiki.
RUNDY: 2/10 (ostatni werdykt operatora: PASS-WITH-NOTES; decyzja wymagana: nie)
NASTĘPNY KROK: Operator r3 (ten sam TEMAT): (1) przepisać tabelę względem bieżącego tipu civ3-claude-20261220 (dbc15165dc, lub jawnie uzasadnić pin i dołożyć kolumnę/sekcję dla tipu); (2) dodać 3 brakujące gałęzie (claude-d3-podpowiedz-heksa-fc, claude-d5-clean-ci-fc, claude-d5-vite8-fc) i poprawić SHA claude-p4-tooltip-wip na 45fb0ad155; (3) zastąpić blok w nagłówku działającym skryptem (klon bare, pętla po for-each-ref, git merge-base --is-ancestor, git cherry dla nie-przodków) i zapisać w raporcie liczbę gałęzi z `git ls-remote` w chwili pomiaru; (4) git diff --check; Evaluator r3 ponownie porówna z remote.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (plik:linia, poprawka):
1. inwentarz.md (nagłówek, tabela): brak gałęzi claude-d3-podpowiedz-heksa-fc, claude-d5-clean-ci-fc, claude-d5-vite8-fc. Dodać wiersze z SHA i statusem względem celu.
2. inwentarz.md, wiersz claude-d5-clean-ci-fc (po dodaniu): wg bieżącego tipu dbc15165dc jest ANCESTOR (8ffd5d6f10), a nie NOT_IN_TARGET. Pokazuje, że pin 424b8e1981 daje błędny status dla tej gałęzi.
3. inwentarz.md, linia nagłówka „Cel tabeli”: pin 424b8e1981 jest 9 commitów za bieżącym tipem origin rust-port-wip/civ3-claude-20261220 (dbc15165dc). Przepisać na bieżący tip albo jawnie uzasadnić pin i podać wynik dla tipu.
4. inwentarz.md, wiersz claude-p4-tooltip-wip: SHA 5f67b59e5a, aktualny remote 45fb0ad155. Zaktualizować SHA (status NOT bez zmian).
5. inwentarz.md, blok „Komenda generująca” (nagłówek): fragment z komentarzami zamiast kodu (`# ANCESTOR: ...`, `# inaczej YES_PATCHID ...`) i odwołanie do skryptu poza repo (`d5-measure.sh` w scratchpadzie). Zastąpić wykonalnym skryptem zapisanym w runie albo w repo, z liczbą gałęzi z ls-remote.
6. 14-operator-r2.md, TESTY/„Cel przesunął się”: liczby 733 i pin 424b8e1981 są aktualne tylko na chwilę pomiaru. Dopisać datę/SHA pomiaru i stan remote w chwili pomiaru (736 refów wip/fc).
