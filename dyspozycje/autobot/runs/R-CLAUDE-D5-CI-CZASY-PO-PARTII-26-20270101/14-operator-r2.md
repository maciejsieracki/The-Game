STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-26-20270101
GOAL: Poz. 247: po partii 26 zmierzyć czasy jobów CI z 10 zakończonych przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt) i porównać z poz. 211. Tylko raport, bez rerunów i zmian kodu.
ZMIANY/COMMIT: allowlista = katalog runu. Nowy plik: dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PARTII-26-20270101/14-operator-r2.md. Brak zmian w gra/, workflowach, tools/ i w innych dokumentach. Oceniany commit: 9f100424b7e242286fb8949ae95c50855169da7b (gałąź claude-wip/d5-czp26, baza 079d297445). SHA commita zawierającego ten plik jest poza plikiem (commit nie może zawierać własnego SHA; podaje go wynik orkiestratora). Poprzedni commit na gałęzi claude-wip/d5-czp26: 8a62af0437 (dopisek dispatchu, runda 2). Stan FETCH_HEAD rust-port-wip/civ3-claude-20261220 w chwili pomiaru: f94577c20f (86c5e1fc99 jest jego przodkiem).

## Pomiar PRZED (2027-01-02 ok. 00:13 UTC, gh run list --limit 100 + gh api .../actions/runs/<id>/jobs)

Filtr zakresu: przebieg należy do zbioru po partii 26, jeśli headSha jest potomkiem 86c5e1fc99 (git merge-base --is-ancestor). Zbiór K1: 10 NAJNOWSZYCH ZAKOŃCZONYCH przebiegów z tego zbioru (przebieg = jeden run workflow, identyfikator databaseId). W zbiorze 100 ostatnich przebiegów po partii 26 jest 21 zakończonych i 1 w toku (53221333391, f94577c20f, Tools tests, in_progress; poza zbiorem K1).

Zbiór K1 jest MIGAWKĄ z ok. 00:13 UTC (PRZED; potwierdzoną w pomiarze PO ok. 00:15 UTC; aktualny zbiór na 00:21 UTC w sekcji „Aktualizacja zbioru K1 na 00:21 UTC” niżej) (10 zakończonych, wszystkie workflow „Tools tests (node --test, every tools/**/*.test.mjs)”, plik .github/workflows/tools-testy.yml):

| # | Run ID | SHA | Data startu (UTC) | Wynik przebiegu | Job Tools tests | Job Fixture generators |
|---|---|---|---|---|---|---|
| 1 | 53220144083 | 427d3807ac | 2027-01-02 00:02 | failure | 138 s, success | 172 s, failure |
| 2 | 53219744230 | 27649e3a0f | 2027-01-01 23:59 | failure | 135 s, success | 124 s, failure |
| 3 | 53218710277 | 6ff112c652 | 2027-01-01 23:49 | failure | 146 s, success | 154 s, failure |
| 4 | 53217917132 | 38f59befa5 | 2027-01-01 23:42 | failure | 150 s, success | 149 s, failure |
| 5 | 53217854386 | e94263e007 | 2027-01-01 23:41 | failure | 148 s, success | 161 s, failure |
| 6 | 53217512592 | 1f323d3932 | 2027-01-01 23:38 | failure | 143 s, success | 117 s, failure |
| 7 | 53216509342 | ed43cf5ce1 | 2027-01-01 23:30 | failure | 138 s, success | 161 s, failure |
| 8 | 53214977581 | b2830a7fef | 2027-01-01 23:16 | failure | 142 s, success | 134 s, failure |
| 9 | 53212446937 | bc23093983 | 2027-01-01 22:54 | failure | 141 s, success | 156 s, failure |
| 10 | 53212329633 | ac5363bd7b | 2027-01-01 22:53 | failure | 147 s, success | 115 s, failure |

Czasy: completed_at − started_at z API, w sekundach (wall-clock). Nie zawierają czasu CPU, bo API go nie podaje.

Pominięte świadomie (nie wchodzą do K1): 53212311527 (Tools tests, 079d297445, 11. w kolejności, ten sam wynik failure); 53212311451, 53212311513, 53212311486, 53212311434, 53212311469, 53212311480, 53212311461, 53212311499, 53212311466, 53212311425 (inne workflow, head 079d297445, ta sama partia).

## K1. Liczba przebiegów po partii 26

- Zakończonych przebiegów po partii 26 jest 21 (w tym 10 w zbiorze Tools tests z tabeli). Warunek „co najmniej 10 zakończonych” jest spełniony.
- Żaden przebieg z K1 nie jest dopełniony starszymi przebiegami ani przebiegiem w toku.

## K2. Tabela mediany i maksimum, porównanie z poz. 211

Źródło porównania: dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101/10-operator-r1.md (na gałęzi claude-wip/d5-czp26, tabela linie 28–31; bridge linia 34; dane Tools tests n=8, Fixture generators n=8). Pełna ścieżka w worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-czp26/dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101/10-operator-r1.md

| Job | Poz. 211 (przed partią 26), n=8 | Po partii 26, n=10 (K1) | Różnica mediany | Różnica maksimum |
|---|---|---|---|---|
| Tools tests | min 115 s, mediana 129 s, max 141 s | min 135 s, mediana 142,5 s, max 150 s | +13,5 s (+10,5 %) | +9 s (+6,4 %) |
| Fixture generators | min 202 s, mediana 218,5 s, max 450 s (outlier 53132027561) | min 115 s, mediana 151,5 s, max 172 s | −67 s (−31 %) | −278 s (outlier nieobecny) |

Uwagi do porównania:
- Tools tests po partii 26 jest we wszystkich 10 przebiegach zielony (success) w samym jobie. Różnica +13,5 s mediany mieści się w rozrzucie poz. 211 (min 115, max 141 s) tylko częściowo: mediana jest powyżej max z 211 o 1,5 s. Wniosek ostrożny: wzrost mały, n=10 vs n=8, różne godziny pracy runnera.
- Fixture generators po partii 26 jest czerwony we wszystkich 10 przebiegach (patrz niżej). Czas joba jest mierzony do miejsca wyłożenia się kroku, a log pokazuje, że krok przeszedł wszystkie receptury i wypisał podsumowanie przed exit 1, więc czasy są porównywalne wg wall-clock. Spadek mediany może jednak wynikać z trafienia w cache pinów, które pomija git fetch (patrz przyczyna), a nie z samej zmiany CI. Nie wyciągam z tego wniosku o wydajności.
- Bridge contract: w poz. 211 jeden przebieg 53128574614, job „bridge contract (handler list, engine test, Tauri shell probe)” = 993 s, krok „Bridge contract (node tests/bridge_contract.cjs)” = 905 s (ten sam przebieg, potwierdzone z API: krok jest częścią joba 993 s; to nie jest sprzeczność z linią 42 i 62 pliku 211, 905 s to krok, 993 s to job). Po partii 26 ten sam zakres rozdzielono na dwa joby w przebiegu 53212311480 (head 079d297445), n=1 każdy: „bridge contract (handler list, engine test, frontend contract)” = 281 s (krok --contract-only 220 s) oraz „bridge contract (handler list, Tauri shell probe)” = 501 s (krok --probe-only 420 s). Suma kroków 640 s wobec 905 s w poz. 211 (−265 s, −29 %), ale n=1 i zmieniony podział jobów, więc bez mediany; porównanie orientacyjne.
- Poz. 211 miała przebiegi 10:56–12:06 UTC, obecne 22:53 UTC 2027-01-01 – 00:05 UTC 2027-01-02. Obciążenie czterech rdzeni przez inne tematy nie jest mierzalne z API, więc warunki nie są w pełni identyczne.

## Przebiegi czerwone i anulowane

- Czerwone (failure), 10 z 10 w zbiorze K1. Workflow: „Tools tests (node --test, every tools/**/*.test.mjs)” (.github/workflows/tools-testy.yml). Job: „Fixture generators (byte for byte, CI + LOCAL + REPIN)”. Krok z błędem: „Reproduce every fixture generator” (.github/workflows/tools-testy.yml:280–286, krok od nazwy w linii 280 do `run:` w linii 286 — polecenie `node tools/fixtures-generatory.mjs`; sprawdzone `git show 9f100424b7:.github/workflows/tools-testy.yml`). Job Tools tests w tych przebiegach jest zielony.
- Błąd w logu (przebiegi 53220144083 i 53212329633, job 164808552634 i 164783860930): recepty BROWSER labels, text, image kończą się `fatal: invalid object name 'edb8fb56'` przy `git show edb8fb56:gra/src/main.ts`, `git show edb8fb56:gra/data/city-names-pools.json` i `git show edb8fb56:gra/src/render/unitOwnerEmblem.ts`. Podsumowanie: `BROWSER: 2 reproduced, 3 failed, 0 not checked, 11 open (no recipe)`, potem `Process completed with exit code 1`.
- Przyczyna (prawdopodobna, oparta na kodzie i logu; bez rerunu nie potwierdzona): w obu logach krok „Cache the pinned web sources” trafia (`Cache hit for: fixtures-pins-67bd1467…`) i przywraca tarball pinów. W tools/fixtures-repro.mjs ścieżka trafienia cache (linie 415–419, w kodzie z 427d3807ac, 27649e3a0f i f94577c20f, ta sama treść) kopiuje tar i `continue`, więc pomija `git fetch` i `cat-file` w pinRepo (linie 422–426). Recepty BROWSER czytają pliki przez `git show` w pinRepo (komentarz linia 640, runIn 'pin'), a obiekt edb8fb56 nie istnieje w tym repozytorium. Uwaga: wpis „D5 PILNE: Fixture generators czerwone przy trafieniu cache pinów (claude-d5-fcfx)” nie został znaleziony w drzewie dyspozycje/ na 9f100424b7: `git grep -i fcfx 9f100424b7 -- dyspozycje` zwraca tylko linie 54 i 83 tego raportu operatora. Status wpisu w rejestrze nie jest więc zweryfikowany; weryfikacja wymaga wskazania właściwego pliku rejestru przez orkiestratora. Ta sama ścieżka trafienia cache występuje na głowach 427d3807ac, 27649e3a0f i f94577c20f. Nie wskazuję poprawki w kodzie (poza zakresem tego tematu, bez zmian kodu).
- Anulowane (cancelled), poza zbiorem K1: 53212311425 (Rust renderer, 079d297445), job „Web vs Rust screenshot comparison (lavapipe + Chromium)” anulowany po 2725 s; job „Format, clippy and tests (no GPU)” i „MSRV 1.88 compile” zielone. Przebieg 53201636093 (213753954c) jest sprzed partii 26.
- Przed partią 26 są czerwone Tools tests (np. 53209400166, 53208759089); nie wchodzą do pomiaru.

## Pomiar PO (2027-01-02 ok. 00:15 UTC, ponowny gh run list --limit 100)

- Zbiór K1 bez zmian: te same 10 identyfikatorów, te same wyniki (failure na poziomie przebiegu, job Tools tests zielony, Fixture generators czerwony). Przebieg 53221333391 (f94577c20f, Tools tests) nadal in_progress i poza zbiorem.
- Nie uruchamiano rerunów ani dispatchy, zgodnie z dispatchem. Pomiar PO potwierdza stabilność wyników w ciągu ok. 2 minut, nie zmianę czasów.
- Zakończonych po partii 26 nadal 21.
- Migawka zbioru K1: zbiór K1 zbudowano w pomiarze PRZED (ok. 00:13 UTC); pomiar PO (ok. 00:15 UTC) potwierdził te same 10 identyfikatorów. Przebieg 53221333391 (f94577c20f, Tools tests, start 00:13:18 UTC) zakończył się 00:16:00 UTC (wynik failure; job Tools tests success, completed 00:15:41, 140 s; job Fixture generators failure, completed 00:15:59, 158 s; źródło: gh api repos/maciejsieracki/The-Game/actions/runs/53221333391 i .../jobs). Gdyby reguła „10 ostatnich zakończonych” zastosować po tej zmianie, przebieg ten zastąpiłby 53212329633 (start 22:53:32 UTC, Tools tests 147 s, Fixture generators 115 s).
- Wariant po zmianie zbioru (n=10, bez 53212329633, z 53221333391): Tools tests mediana 141,5 s, max 150 s (wartości 135,138,138,140,141,142,143,146,148,150); Fixture generators mediana 155 s, max 172 s (wartości 117,124,134,149,154,156,158,161,161,172). Wariant ten nie zastępuje tabeli K2 w tym pliku; tabela w sekcji K2 pochodzi z migawki 00:15 UTC (10 przebiegów z tabeli K1, bez 53221333391), a wariant jest podany jako alternatywa dla reguły „10 ostatnich zakończonych po chwili pomiaru”.

## Aktualizacja zbioru K1 na 00:21 UTC

Pomiar ponowiony na ok. 00:21 UTC (gh run list --limit 100 + gh api .../actions/runs/<id>/jobs, tylko odczyt). Zmiana względem migawki 00:13/00:15: wszedł 53221830318 (c9b33756fd, start 00:17:50, zakończony 00:20:23, failure; job Tools tests success 141 s, job Fixture generators failure 149 s); wypadły 53212446937 (start 22:54:34) i 53212329633 (start 22:53:32), bo są najstarszymi z dziesięciu. Wszedł też 53221333391 (f94577c20f, zakończony 00:16:00; Tools 140 s, Fixture 158 s), który w migawce 00:15 był jeszcze in_progress w części raportu „Pomiar PO”; w tabeli K1 migawki 00:13 go nie ma. Zbiór na 00:21 UTC (10 przebiegów): 53221830318, 53221333391, 53220144083, 53219744230, 53218710277, 53217917132, 53217854386, 53217512592, 53216509342, 53214977581. Wszystkie: failure na poziomie przebiegu, job Tools tests zielony, job Fixture generators czerwony.

Wynik na 00:21 UTC:
- Tools tests: wartości 135, 138, 138, 140, 141, 142, 143, 146, 148, 150 s; mediana 141,5 s; max 150 s.
- Fixture generators: wartości 117, 124, 134, 149, 149, 154, 158, 161, 161, 172 s; mediana 151,5 s; max 172 s.

Wariant z 53221333391 bez 53221830318 (Tools 141,5/150; Fixture 155/172) jest poprawny arytmetycznie, ale nie odzwierciedla bieżącego zbioru i nie jest używany w wnioskach.

Uwaga poza migawką (po 00:21:00 UTC): przebieg 53221978199 (a9ef152328, start 00:19:15, zakończony 00:21:46, failure; Tools 149 s, Fixture 94 s) nie jest uwzględniony w zbiorze na 00:21 UTC. Gdyby zbiór wziąć po jego zakończeniu, najstarszy (53214977581) wypadłby: Tools mediana 142 s, max 150 s; Fixture mediana 151,5 s, min 94 s. Ponadto HEAD gałęzi to w chwili pomiaru 1dd1d335bc (ok. 00:23 UTC) z przebiegiem 53222456876 in_progress; nie wchodzi do pomiaru.

## K3 i testy lokalne

- git diff --check (worktree, zmiany w katalogu runu): rc=0, bez wyjścia.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 079d297445 --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s); mode=error` (zakres przed tym commitem; nowy plik .md poza zakresem kodu, wynik 0 trafień).
- Cargo: nie uruchamiano (brak zmian kodu, brak bramek cargo). Prywatny CARGO_TARGET_DIR nie powstał. npm ci: nie wykonywano.
- Czas CPU (user): niedostępny z API gh; nie mierzono lokalnie, bo pomiar dotyczy joba w CI.

## RUNDY

2/10 (runda 1: BLOCK z Evaluatora, uwagi 1–4 uwzględnione: status, SHA, stan CI z 13 przebiegami, rozbieżność 905/993 s wyjaśniona jako krok vs job)

## BLOKADY

- Brak blokad wykonania pomiaru. Brak danych CPU user (API nie podaje).
- Kryterium dispatchu „podaj też czas CPU (user)” NIE jest spełnione: czas CPU nie jest dostępny z API gh, nie mierzono go lokalnie ani w CI. Raport nie przedstawia poz. 247 jako w pełni spełnionej dispatchem w tej części; decyzja o akceptacji tego braku należy do orkiestratora.
- Porównanie bridge contract jest orientacyjne (n=1, zmieniony podział jobów).
- Przyczyna czerwonych Fixture generators nie jest potwierdzona rerunem (rerun zakazany dispatchem); opiera się na logu i kodzie.

## NASTĘPNY KROK

Orkiestrator: (a) decyzja o zamknięciu poz. 247 na podstawie tej tabeli (K1 spełniony, K2 wykonane); (b) osobna sprawa do sprawdzenia: wpis claude-d5-fcfx (Fixture generators przy trafieniu cache pinów) a kod z tools/fixtures-repro.mjs:415–419 na głowach 427d3807ac, 27649e3a0f i f94577c20f. Naprawa kodu, jeśli zlecona, to nowy temat z własnym ID.

## DEPLOY/PUSH: NIE WYKONANO
