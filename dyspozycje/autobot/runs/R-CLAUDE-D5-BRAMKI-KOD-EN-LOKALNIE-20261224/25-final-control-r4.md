# 25-final-control-r4: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: wynik kroku i18n-kod-en przed pushem jest prawdziwy (kryteria L1–L7 i dopisek działu rundy 3).
ZMIANY/COMMIT: FC nic nie zmienił i nie commitował. Badany stan: c981cff76c2439025ce3fd44e1ab45325bc8c3d8 (claude-wip/d5-kod-en-lokalnie), baza 0e5c01ce764775fc58ace92d04a7aae163a3a126 jest przodkiem HEAD. Zakres diff względem bazy: tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, tools/bramki-przed-push.map.json, .github/workflows/code-language.yml (wyłącznie linie komentarza, zob. D3), katalog runu. Plików w gra/: 0. Zakres = allowlista. Worktree FC (świeży, detached c981cff76) i worktree pomiarowe L5 usunięte; tymczasowa gałąź l5-trial usunięta.
TESTY: zob. tabela K1 niżej. Najważniejsze: node --test tools/*.test.mjs tools/i18n/*.test.mjs → 263/263 zielone; actionlint .github/workflows/*.yml → rc 0; checker L7 → 0 trafień, rc 0; git diff --check → rc 0.
BLOKADY: jedna pozycja wymaga decyzji działu: wyjątek od kryterium L4 (zarzut 1). FC nie może go zatwierdzić jako kryterium końca. Zarzuty 2, 3 i 4 są naprawione i zmierzone przez FC.
RUNDY: 4/5 (zużyte 4 rundy). Ostatni werdykt: Obrona r4 (DO DECYZJI przy zarzucie 1). Decyzja wymagana: dział, czy przyjąć wyjątek od L4 dla zachowania lokalnej bramki na zwykłym HEAD (scenariusz N1).
NASTĘPNY KROK: decyzja działu w sprawie zarzutu 1 (warianty niżej). Potem Obrona poprawia dwa punkty: opis wyjątku w mapie (słowo „Final Control” zamiast decyzji działu) i zgodność tabeli L5 w raporcie Operatora z pomiarami tego raportu. Następnie FC ponownie tylko dla zmienionych punktów. Integracja dopiero po decyzji i po FC; READY_FOR_DEPLOY nie wystawiam.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

Status DECISION_REQUIRED, nie PASS i nie FAIL. Powód: wszystkie punkty techniczne (L1–L3, L5–L7, zarzuty 2–4, D1–D6) są zielone i zmierzone. Jedyne otwarte ustalenie to zmiana wyniku lokalnej bramki dla zwykłego HEAD (L4 literalnie niespełnione). Naprawa tego nie jest możliwa bez usunięcia testów regresji rund 3–4, a wyjątek ma według dispatchu zostać zapisany jako decyzja działu, nie FC.

## Zarzuty

1. [important, L4] DO DECYZJI CZŁOWIEKA.
   Teza odpowiedzi (N1 na bazie rc 1, na c981cff76 rc 0): PRAWDZIWA. Odtworzone w repo tymczasowym (zwykły commit na gałęzi rust-port-wip/civ3-own, poprzedni tip wypchnięty z linią z polskim komentarzem). Baza 0e5c01ce7 uruchomiona lokalnie (bieżąca gałąź jako własna): rc 1, 1 trafienie, own commits 2. c981cff76: rc 0, 0 trafień, own commits 1. Baza sama opisuje ten efekt w mapie („lokalnie ... może czerwienić za stare linie”), więc zmiana usuwa znaną fałszywą czerwień.
   Teza „odrzucona opcja (a) cofa poprawkę pilnowaną przez test 'zero base is the default branch'”: PRAWDZIWA dla wariantu pełnego (przywrócenie pominięcia własnej gałęzi zarówno w wyborze bazy, jak i w wykluczeniach). Mutacja pełna: 4 testy niezaliczone (R6-2 „candidate named like the own branch” [81], „zero base is the default branch” [83], N1 [84], B7 [86]). Wariant ograniczony do wyboru bazy dla zwykłego HEAD: 3 niezaliczone (81, 84, 86); test 83 przechodzi. Zatem literalne L4 (zwykły HEAD bez zmiany wyniku) jest sprzeczne z testami regresji rund 3–4 i nie da się go utrzymać bez ich usunięcia.
   Poprawka wymagana przez dispatch (opcja b) to jawny wyjątek „jako decyzję działu”. Obecny zapis (mapa, rozbieznosci, powód; test N1) mówi „do potwierdzenia przez Final Control”. To nie jest decyzja działu, a FC nie zwalnia z kryterium końca. Uwaga redakcyjna: wpis jest w tools/bramki-przed-push.map.json (rozbieznosci), nie w code-language.yml.
   Warianty dla działu:
   (A) Przyjąć wyjątek jako decyzję działu: zapisać w dispatchu i mapie datę, powód i zakres (lokalna bramka, zwykły HEAD, własna gałąź z wypchniętym tipem). CI w praktyce bez zmiany (zob. L4 w tabeli K1).
   (B) Odrzucić wyjątek: lokalna bramka wraca do fałszywej czerwieni za linie już wypchnięte, a testy 81, 83, 84 i 86 trzeba świadomie usunąć lub przepisać.
   Rekomendacja techniczna FC: wariant (A), bo zakres jest ograniczony do lokalnej, już opisanej fałszywej czerwieni. Decyzja należy do działu.

2. [nit] NAPRAW (zweryfikowane). Kod: tools/i18n/check-new-code-en.mjs:1075–1076 (headCountedByMergePass liczy HEAD-scalenie tylko, gdy jest na liście). Mutacja „mergesListed.length - headIsMerge”: niezaliczony tylko test M3 (check-new-code-en.test.mjs:1123), co potwierdza, że test pilnuje poprawki. Wynik bez poprawki na scenariuszu M3 to „merges not linted -1”, po poprawce 0.

3. [nit] NAPRAW (zweryfikowane). runCli (tools/i18n/check-new-code-en.mjs, okolice wiersza 1420–1430): w trybie error trafienia dają 1; w pozostałych przypadkach niesprawdzone strony dają 3 w obu trybach. Mutacja „kod 3 tylko w error”: niezaliczony tylko test M3. Nagłówek skryptu jest zgodny z kodem.

4. [important, dowód L5] NAPRAW (dowód po stronie FC). Przeprowadziłem L5 niezależnie: wip origin/rust-port-wip/civ3-claude-20261220 (0af8922ab) z próbnymi scaleniami w tymczasowym worktree, tryb error, --check-merged-side, bez --own-branch (gałąź lokalna jako własna). Wyniki:
   - R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc (3ad431966; merge 168d280cd): flaga rc 1, 29 trafień; bez flagi rc 0 = baza rc 0. Potwierdza korektę z zarzutu (rc 1, nie „rc 0 tryb warn”).
   - UNIT-REPLACE-L1-fc (a5790433d; merge 4780f6eab): flaga rc 1, 11 trafień; bez flagi rc 0 = baza.
   - claude-d5-dlugosc-tekstu-fc (cb0da7a0a; merge 5c6e60384): flaga rc 1, 2 trafienia; bez flagi rc 0 = baza.
   - claude-d5-klucze-nieuzywane-fc (merge 50399f5bb): flaga rc 0, 0 trafień; bez flagi rc 0 = baza.
   - Pominięte z powodu konfliktu z wip: R-RUSTPORT-P6-COMBAT-MELEE-VEKTORY-Q1-fc (rust-port/engine/tests/p6_combat_melee.rs), claude-d3-zloza-era-dto-fc.
   Weryfikacja trafień (42 razem): commit blame każdego trafienia nie jest osiągalny z wip (42/42); dokładny tekst linii nie występuje w tym samym pliku na wip (42/42); fragmenty przeczytane ręcznie: to polski tekst w komentarzach i literałach (np. „Wiersze brazu per epoka…”, „Pieniądz (koszt)”, „Zastąp specjalnie” jako klucze danych gry w literałach, „Miasta” w komentarzu). Zgodnie z regułą bloku są to trafienia, a nie błędy checkera. Porównanie bez flagi z bazą 0e5c01ce7: pola JSON (exitCode, hits, warnings, ownCommits, mergesSkipped, mergeBase, mergedInSkipped, inScopeAddedLines, scannedFiles, movedSkipped, notes) identyczne na 4/4 scaleniach.
   Zastrzeżenie: FC nie czytał katalogu raportów (poza zakresem FC). Nie zweryfikowałem więc, czy tabela w raporcie Operatora ma te liczby. Obrona musi to uzgodnić.

## Tabela K1 (kryteria końca z dispatchu i z dopisku rundy 3, pomiar na c981cff76)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| L1: brak origin/main daje NIE SPRAWDZONO z poleceniem naprawy, nie czerwona | `node tools/i18n/check-new-code-en.mjs --mode error --base 000… --fallback-base origin/nie-ma-takiej-galezi --repo <FC>` → rc 3, komunikat „…nie jest commitem w tym klonie… gotowe polecenie: git fetch --no-tags origin nie-ma-takiej-galezi:refs/remotes/origin/nie-ma-takiej-galezi”. Test „L1 real” (bramki) zielony. Mutacja zamieniająca NIE SPRAWDZONO na CZERWONA: niezaliczone runner i L1 real. | spełnione |
| L1: brak wspólnej historii w płytkim klonie | Testy K4 shallow clone (brak bazy: rc 3; rozłączna historia: rc 3, „brak wspólnej bazy”) zielone. | spełnione |
| L2: błąd autora (trafienie, dopuszczenie bez powodu) nadal CZERWONA | Checker: trafienie → rc 1 (test „hit: error mode exits 1”); dopuszczenie bez powodu → rc 2 (test). Bramka: kody 1 i 2 → CZERWONA (bramki-przed-push.test.mjs:1057–1058). | spełnione |
| L3: scalenie HEAD, druga strona względem wip, oba kierunki; nieustalona strona = NIE SPRAWDZONO, nigdy zielona | Testy „merge head …” (99–111) zielone. Mutacja usuwająca drugi przebieg (--check-merged-side bez efektu): 9 testów niezaliczonych. Scalenie głębsze niż HEAD: opisane w notes, test 109. | spełnione (granica głębi opisana) |
| L4: zwykły HEAD bez zmiany wyniku i czasu; CI bez zmiany zachowania | N1 (zwykły commit, własna gałąź z wypchniętym tipem): baza 0e5c01ce7 rc 1 (1 trafienie, own commits 2); c981cff76 rc 0 (0 trafień, own commits 1). Czas nie mierzony. CI: code-language.yml zmieniony tylko w komentarzach (diff nie zawiera linii niekomentarzowych), wywołanie kroku bez zmian. Zachowanie CI oceniam rozumowaniem, nie pomiarem: CI ma fetch-depth 0, a przy push i pull_request ref własnej gałęzi jest równy HEAD i jest pominięty, więc ścieżka N1 nie występuje. | NIESPEŁNIONE literalnie (zmiana wyniku lokalnej bramki dla zwykłego HEAD), wyjątek → zarzut 1, DO DECYZJI |
| L5: ≥3 gałęzie -fc różnych działów, tryb error, każde trafienie sprawdzone ręcznie, 0 fałszywych czerwieni | 4 scalenia (wiersz zarzutu 4): rc 1, 1, 1, 0; 42 trafienia zweryfikowane (42/42 poza wip, 42/42 tekst nieobecny w pliku na wip). | spełnione (zob. uwagę 2 w sekcji Uwagi) |
| L6: testy na prawdziwych małych repo dla L1–L4; mutacje usuwająca drugi przebieg i zamieniająca NIE SPRAWDZONO na CZERWONA czerwienią testy | Testy z tymczasowymi repo (makeRepo), klony płytkie i klon bez origin/main. Mutacje: drugi przebieg → 9 niezaliczonych; NIE SPRAWDZONO→CZERWONA → 2 niezaliczone (runner, L1 real). Mutacje zarzutów 2 i 3 → po 1 niezaliczonym (M3). | spełnione |
| L7: node --test, actionlint, checker w trybie error, git diff --check zielone | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 263 pass, 0 fail, rc 0. `actionlint .github/workflows/*.yml` → rc 0, bez wyjścia. `node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce…` → rc 0, „0 hit(s)”. `git diff --check 0e5c01ce… HEAD` → rc 0. | spełnione |
| Dopisek D1: z flagą nieustalona strona = NIE SPRAWDZONO (kod 3), nigdy zielone; trafienie = czerwone | runCli: error z trafieniami → 1; bez trafień, niesprawdzone → 3 w obu trybach (zarzut 3). Bramka: kodNieSprawdzono 3 → NIE SPRAWDZONO. | spełnione |
| Dopisek D2: bez flagi dla scaleń jak na bazie 0e5c01ce7 (wynik i kod) | 4/4 scalenia z wiersza zarzutu 4: pola JSON identyczne z bazą. | spełnione |
| Dopisek D3: komentarz code-language.yml poprawiony; allowlista tylko dla komentarza | diff .github/workflows/code-language.yml: wszystkie zmienione linie to komentarze; krok bez zmian. | spełnione |
| Dopisek D4: test B7 mapy dopuszcza jedną różnicę jawnie, z powodem w rozbieznosci | Wpis rozbieznosci w tools/bramki-przed-push.map.json (flaga --check-merged-side i powód); test B7 zielony. | spełnione |
| Dopisek D5: naprawa F1 z testem regresji; L5 powtórzone na aktualnym wip z ≥3 gałęziami -fc | Testy regresji N1 (84), M3 (85) i „zero base is the default branch” (83) zielone; L5 powtórzone (wiersz L5). „F1” nie jest zdefiniowane w dispatchu (zob. sekcję „Nie da się zmierzyć”). | spełnione (bez F1) |
| Dopisek D6: porównanie „bez flagi = baza” na ≥3 prawdziwych scaleniach z historii wip | 4 scalenia (wiersz zarzutu 4), identyczne. | spełnione |
| Reguła przeciw samooszukiwaniu: linia z polskim komentarzem na scalanej gałęzi czerwieni się po scaleniu; ta sama linia już na wip nie | Testy „merge head: a Polish line the other side adds is a hit…” i „…that is already on wip is not reported” zielone. Na realnych scaleniach 42 trafienia to linie nieobecne na wip (L5). | spełnione |
| Granice: zakres = allowlista, bez zmian w gra/, bez push/merge/PR, bez Cargo i npm | `git diff --name-only 0e5c01ce…HEAD` → 6 plików kodu/CI/mapy i katalog runu; w gra/: 0. Nie wykonano push, merge ani PR. | spełnione |
| Komentarze i nazwy testów po angielsku | Blokujących trafień w zmianie: 0. Ostrzeżenia (nieblokujące, 25) dotyczą polskich komunikatów wyjścia (zamierzone) i identyfikatorów z członem „Sprawdz”. | spełnione (ostrzeżenia nie blokują) |

### Nie da się zmierzyć (osobno, z powodem)
- F1 (dopisek rundy 3): kryterium nie jest zdefiniowane w dispatchu, więc nie da się go zmierzyć jako pozycji. Zmierzono skutki: testy regresji N1, M3 i „zero base is the default branch” są zielone.
- Czas wykonania (L4 „bez zmiany czasu”): nie mierzono.
- Zgodność tabeli L5 w raporcie Operatora z pomiarami: FC nie czyta katalogu raportów, więc nie zmierzono. Patrz zarzut 4.
- Zachowanie CI (L4 „bez zmiany zachowania CI”): nie uruchomiono CI. Ocena opiera się na strukturze zmiany w workflow i na rozumowaniu o fetch-depth 0 (zob. wiersz L4).

## Uwagi (nie są zarzutami)
1. Mapa: opis wyjątku w tools/bramki-przed-push.map.json (rozbieznosci) i komentarz testu N1 mówią o potwierdzeniu przez Final Control. Należy zmienić na wskazanie decyzji działu (zob. zarzut 1).
2. Premisa dopisku („linie scalonej gałęzi sprawdził już push tej gałęzi”) nie zawsze zachodzi. 42 trafienia z L5 pochodzą z commitów gałęzi z datami 2026-11 (R-RUSTPORT-P6-EKONOMIA, UNIT-REPLACE-L1) i z gałęzi D5. Lokalna bramka pokaże więc polskie linie, które nigdy nie były bramkowane. To zgodne z L3 (linie nieobecne na wip) i nie jest błędem checkera, ale dział powinien to uwzględnić, bo będzie to czerwień przy każdym takim scaleniu.
3. Brak zmian zachowania bazy poza scaleniami i poza N1: nie znaleziono innych różnic w pomiarach L5 i D2.

## Ustalenia do naprawy (dla Obrony, po decyzji działu)
1. Zarzut 1: po decyzji działu zapisać wyjątek od L4 jako decyzję działu (data, powód, zakres) w mapie i w raporcie, zamiast „do potwierdzenia przez Final Control”. Jeśli dział wybierze wariant (B), usunąć lub przepisać testy 81, 83, 84 i 86 i ponowić L7.
2. Zarzut 4: uzgodnić tabelę L5 w raporcie Operatora z liczbami z tego raportu (EKONOMIA rc 1 / 29 trafień w trybie error; UNIT-REPLACE-L1 rc 1 / 11; claude-d5-dlugosc-tekstu rc 1 / 2; claude-d5-klucze-nieuzywane rc 0 / 0; bez flagi = baza na wszystkich).

Wszystkie wykonane polecenia i pomiary: worktree FC i worktree L5 usunięte; wyniki pomiarów zostały w scratchpad fc-r4-l5 (JSON, tabela trafień, tabela obecności na wip).
