TEMAT: R-CLAUDE-D4-STAN-MAPGEN-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME (tylko odczyt)
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji działu D4, 2026-12-23)
MODEL + EFFORT per rola: Operator opus/low, Evaluator opus/low, Obrona opus/low, Final Control opus/low

## WYZWALACZ
Decyzja właściciela 2026-12-23 (dział D4 MAPGEN), pozycja 1 sekcji D4 w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md (commit 5aa0efdb9), zlecenie orkiestratora.

## KONTEKST
Poprzednie rozpoznanie: runs/R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221/ROZPOZNANIE.md (baza 21f0926e0). Od tego czasu powstały m.in. M07C-B, M07D-B, M07E1-B, M07E2-B, M08-C, M18-A, M18-B, D2-A, E1-ROZPOZNANIE, SESJA-MAPA-A. Tabela jest więc nieaktualna. Kod portu: rust-port/engine/src/domain/mapgen/** (nie src/mapgen), domain/map_generator.rs, domain/playable_map_gen.rs. Web: pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, gra/src/map/** (nie src/mapgen), gra/src/main.ts, odczyt przez git show.

## GOAL
Istnieje aktualny na bazie 5aa0efdb94417e67f092d17a29505f7cdf74b92e dokument STAN-MAPGEN.md, z którego wynika, które funkcje generatora webu są wiernie przeniesione, które faktycznie wykonuje sesja, i jaka jest pełna lista luk z liniami web i port, przypisana do pozycji D4 2-20.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela modułów: zakres web (plik:linie) | port (plik:linie) | przełączone w sesji T/N z łańcuchem wywołań od startu sesji | test i źródło wektorów | luka. Obejmuje generator.ts, gen-helpers.ts, startScoring.ts, clusters.ts, cluster-spawn.ts, villages.ts, wonder-placement.ts, newGameMapDefaults.ts, riverGenSwitch.ts, mapGenAsync.ts, genWorker.ts.
2. Każda funkcja eksportowana lub wywoływana w ścieżce generateMap ma wiersz albo jawne „nie dotyczy” z powodem; kompletność sprawdzona skryptem (liczba funkcji w pinie = liczba ujętych).
3. Każda pozycja D4 2-20 ma stan: DOMKNIĘTA (z SHA integracji będącym przodkiem bazy, git merge-base --is-ancestor) / OTWARTA / CZĘŚCIOWA, z konkretną resztą i liniami.
4. Lista pozostałych użyć starej ścieżki (generate_map_opts, SESSION_MAP_GENERATOR_LEGACY itd.) z liniami i powodem.
5. Znaleziska spoza rejestru są w osobnej sekcji „Kandydaci”, bez rozpoczynania prac.
6. Diff nie zmienia kodu.

## ALLOWLISTA
dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/**

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-stan-mapgen, gałąź claude-wip/d4-stan-mapgen, baza 5aa0efdb94417e67f092d17a29505f7cdf74b92e. Klon jest płytki: gdy brak historii do merge-base, dociągnij ją po nazwie gałęzi (git fetch --deepen); braku historii nie zapisuj jako „nie jest przodkiem”.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Raport PASS, komentarz w kodzie („port 1:1”, „luka”) ani stara tabela nie są dowodem. Stan przełączenia dowodzi się łańcuchem wywołań w obecnym kodzie, a wierność istnieniem testu porównującego z wektorami wygenerowanymi z uruchomionego webu; gdy takiego testu nie ma, pisz „wierność niezmierzona”.

## BRAMKI
git diff --check; diff wobec bazy = wyłącznie allowlista. Bez cargo (temat tylko do odczytu).

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator podaje ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona odpowiada na każdy PRZYJMUJĘ/ODRZUCAM z dowodem i poprawia na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9; ponadto: bez merge do wip, bez PR, bez parity-v2, bez deployu, bez zmian gra/. Push wyniku FC wykonuje kierownik działu na rust-port-wip/claude-d4-stan-mapgen-fc.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → meldunek do orkiestratora.

## DOPISEK 2026-12-23 (przed wynikiem rundy 1)
Pierwsze uruchomienie Operatora rundy 1 (ścieżka B, osobny subagent) zatrzymał kierownik działu po ok. 8 minutach, po zgodzie właściciela na Workflow. Nie zostawiło commita ani zmian w worktree. Runda 1 startuje od nowa przez Workflow. GOAL, kryteria i allowlista bez zmian.
Raporty etapów powstają poza worktree; kierownik działu dodaje je do runs/<ID>/ po werdykcie Final Control.
