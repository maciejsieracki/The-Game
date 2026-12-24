# 13-final-control-r1: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224
GOAL: Jeden dokument stanu CI portu Rust, w którym każda liczba pochodzi z odczytanego przebiegu, oraz narzędzie odświeżające liczby jednym poleceniem (00-dispatch.md).
ZMIANY/COMMIT: FC nie zmieniał repo i nie commitował. Badany stan: 260974e95 (merge-base z bazą a622add18). Zakres względem bazy: 9 plików, 2186 linii dodanych, wszystkie w allowliście: tools/ci-raport.mjs, tools/ci-raport.test.mjs, tools/ci-raport-fixtures/{runs,jobs}.json, dyspozycje/autobot/workflow/STAN-CI.md, dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/{00-dispatch,10-operator-r1,12-obrona-r1,ci-raport-wynik-337}.md. Brak zmian w gra/ i .github/. Ten raport zapisano jako plik nieśledzony w worktree tematu (bez commita): /tmp/claude-0/s/978716030049/scratchpad/wt-raport-ci/dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/13-final-control-r1.md
TESTY:
- node --test tools/ci-raport.test.mjs: 21 pass, 0 fail.
- Mutacja collectJobs (break po pierwszej stronie) w kopii: not ok 2, fail 1. Kopia usunięta, worktree nietknięty.
- node tools/i18n/check-new-code-en.mjs --base a622add18bbcbc5e5ff925ee5d8f6b949bfe4869: exit 0, mode=warn, 19 ostrzeżeń (polskie literały w tekście wyjścia i w asercjach testów), 576 linii sprawdzonych.
- git diff --check a622add18..HEAD: exit 0.
- Odczyt na żywo: node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337: exit 0, 2 min 59 s (czas rzeczywisty), 20 wierszy tabeli.
- Odczyt GitHub tylko GET (gh api -X GET). Bez rerunów, komentarzy i zapisu.
BLOKADY: brak blokad FC. Nie sprawdzono w całości 112 (113 na żywo) czerwonych przebiegów przez logi; sprawdzono próbkę (patrz K3c). Katalog runs/ nie był czytany poza wierszem cytowanym w zarzucie 4 (10-operator-r1.md:27).

## Ocena zarzutów (numer = numer zarzutu)

| # | Werdykt | Pomiar i dowód |
| --- | --- | --- |
| 1 | NAPRAW (zarzut trafny, poprawka wykonana) | STAN-CI.md:65 ma pełną listę. Zgodna z 73626cdcf:.github/workflows/tauri-windows-check.yml (pull_request i push): src-tauri/{src,Cargo.toml,Cargo.lock,build.rs,tauri.conf.json,capabilities}, rust-port/{client,engine,renderer,view-model,i18n}, locales/**, tools/cargo-lock-wersje*.mjs, własny plik. |
| 2 | NAPRAW (zarzut trafny, poprawka wykonana) | STAN-CI.md:60 zawiera rust-port/engine/data/terrain-improvements.json. Zgodne z 73626cdcf:.github/workflows/frontend-v2.yml (paths w pull_request i push). |
| 3 | NAPRAW (zarzut trafny w wersji sprzed 260974e95, poprawka wykonana) | Wiersze 203, 204, 205 STAN-CI.md zawierają krok "Web compare at quality high (MSAA, ...)". API (GET): run 51230284889 job 158241816640 (MSAA, cities + units) = failure; run 51232625860 job 158249479652 (MSAA, 12 scenes) = failure; run 51237238197 job 158264769440 (MSAA, 13 scenes) = failure. Log joba 158241816640 (pobrany, nie zapisany): 4 linie zawierające E0063, diagnostyka "missing field `sort_center` in initializer of `MeshBatch`". Ścieżka C2 jest zgodna z odpowiedzią. Commit 7ecb8c18f jest przodkiem 9a160a6d9 (potwierdzone). Logów 251 i 255 nie sprawdzono, co jest napisane wprost. |
| 4 | NAPRAW (zarzut trafny, poprawka wykonana; patrz uwaga 4 niżej) | total_count gałęzi = 337 = liczba przebiegów w próbie. Najstarszy przebieg 2026-12-20T09:40:49Z (strona 4 z per_page=100 ma 37 pozycji). created=<2026-12-20T09:40:49Z: total_count 0. created>=2026-12-17: total_count 337. Zdanie "nie czytano starszych dni" usunięto z STAN-CI.md:70 i 10-operator-r1.md:27. |
| 5 | NAPRAW (zarzut trafny, poprawka wykonana) | collectJobs ma pętlę po stronach (tools/ci-raport.mjs:68-84). Nowy test "collectJobs follows job pages" (230 jobów, 3 wywołania) przechodzi. Mutacja (break po stronie 1) daje not ok 2. Próba: na 347 przebiegach gałęzi (stan na chwilę tego pomiaru) maksymalnie 5 jobów na przebieg, 0 przebiegów z ponad 100 jobami. |
| 6 | NAPRAW (zarzut trafny, poprawka wykonana) | STAN-CI.md:212 mówi, że SZACUNEK to czas ścienny jobów zsumowany po workflow, a nie minuty rozliczeniowe GitHub (nieprzeliczane). |
| 7 | NAPRAW (zarzut trafny, poprawka wykonana) | STAN-CI.md:221 podaje "mediana kroku" 9:11 dla kroku "Tests (feature gpu, on lavapipe, serial; ...)" w jobie "Format, clippy and tests (no GPU)" (zgodne z wierszem (a), najdłuższy krok 9:11). Mediany jobów MSRV 8:04 i Web compare 5:22 zgodne z tabelą (a). |

## Kryteria końca (K1-K6 z dispatchu) i bramki

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| --- | --- | --- |
| K1: narzędzie czyta przez gh api (REST, tylko odczyt), wypisuje tabelę (workflow, job, przebiegi, zielone/czerwone/anulowane, mediana i rozrzut, najdłuższy krok, SHA i nr ostatniego przebiegu), paginacja per_page=100&page=N, bez zależności npm | node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337: exit 0, tabela 20 wierszy ze wszystkimi kolumnami. Importy tylko node:child_process, node:url, node:path. Pętle stron w collectRuns i collectJobs. Na żywo: 337 przebiegów, 337 zakończonych, 170 zielonych, 113 czerwonych, 54 anulowane. 17 z 20 wierszy tabeli identycznych z (a); 3 wiersze Rust engine różnią się, bo przebieg 51510160188 (w toku w chwili odczytu 05:43Z) zakończył się później (patrz uwaga 4). | spełnione |
| K2: node --test na zapisanych odpowiedziach (bez sieci): mediana, przebieg w toku pominięty z liczbą, brak danych słowami, nie zerem | node --test tools/ci-raport.test.mjs: 21/21. Testy używają fakeApi i fixtures; ghApi nie jest importowane. Mediana: test "mediana: nieparzysta, parzysta, pusta". W toku: testy "przebieg w toku..." i asercja "W toku, pominięte: 1". Brak danych słowami: "brak danych" (czas, zakres, pusta próba). | spełnione |
| K3(a): tabela z K1 dla gałęzi z datą odczytu | STAN-CI.md:17 "Odczyt: 2026-12-24T05:43:08.533Z". Tabela (a) zgodna z wynikiem narzędzia dla tego samego zbioru danych, z zastrzeżeniem z uwagi 4. | spełnione |
| K3(b): dla każdego workflow jedno zdanie (co sprawdza, kiedy się uruchamia, z pliku yml: paths) | Sprawdzono paths wszystkich workflow w 73626cdcf (tip gałęzi). Zgodne: actionlint, Bridge contract, Cargo guard, Code language, Frontend v2, Rust engine, Rust renderer, Tauri Windows check, Tauri gpu3d (poza własnym plikiem). Niepełne: Rust lint (STAN-CI.md:62 brak tools/rust-lint-coverage*.mjs i własnego pliku), Tauri gpu3d (:64 brak własnego pliku), Tauri Windows x64 (:66 push ma też filtr paths src-tauri/** i własny plik). | częściowo: 3 wiersze niepełne (finding 2) |
| K3(c): lista czerwonych z 7 dni: numer, krok, przyczyna z logu, naprawiona i czym | Lista (112 wierszy, 112 unikalnych ID) równa listingowi czerwonych przebiegów narzędzia w chwili odczytu 05:43Z. Na żywo 113: dodatkowo 51510160188 (nr 1010, Rust engine), który był w toku (finding 4). Kody C1-C11 z jednozdaniowymi przyczynami. C10 (37 wierszy): sprawdzono 51134812701 (nazwa = ścieżka pliku, 0 jobów, zgodnie z opisem). "Czym naprawiono": podane dla C1, C2, C6; dla pozostałych kodów podano zielony przebieg i SHA, co dokument sam nazywa stwierdzeniem faktu, nie dowodem. Przyjęte. | spełnione na dzień odczytu (finding 4) |
| K3(d): koszt minut na jeden pełny push, osobno Linux i Windows | STAN-CI.md:212: Linux 90.8 min, Windows 71.6 min, opisane jako SZACUNEK. Narzędzie na żywo: 91.1 i 72.0 (różnica wynika z przebiegu dodanego po odczycie). Podział na systemy jest. | spełnione (szacunek oznaczony jako szacunek) |
| K3(e): co zajmuje najwięcej czasu i co można skrócić, jako propozycje bez wdrażania | Sekcja (e), punkty 1-7; liczby z tabeli (a) (np. Public parity mediana 38:56, Tauri gpu3d 13:11, Bridge contract 10:51). Zaznaczono "Nie wdrażać". | spełnione |
| K4: każda liczba ma numer przebiegu albo pochodzi z wyniku narzędzia zapisanego w runs/<ID>/ | Wiersze (a) mają id runu. Liczby z (c) mają numery przebiegów. Liczba "Trwa około 4 minut" (STAN-CI.md:11) nie ma źródła; pomiar FC: 2 min 59 s (finding 3). Zgodności z plikiem ci-raport-wynik-337.md nie zmierzono, bo katalog runs/ nie był czytany (instrukcja FC). Zmierzono zgodność z wynikiem narzędzia na żywo. | częściowo (finding 3); część niezmierzona z powodu ograniczenia |
| K5: jak odświeżyć, jedno polecenie na górze dokumentu | STAN-CI.md:8 (sekcja "Jak odświeżyć (K5)"): node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337. Polecenie uruchomione: działa. | spełnione |
| K6: przebieg CI po pushu przez dział; NIE WYKONANO | STAN-CI.md:231 (sekcja "Granice i status") mówi NIE WYKONANO. FC wykonał tylko odczyty GET. | spełnione |
| Bramka: node --test nowego testu | 21/21 pass | spełnione |
| Bramka: tools/i18n/check-new-code-en.mjs --base a622add18 | exit 0, mode=warn, 19 ostrzeżeń (polskie literały w wyjściu i asercjach) | spełnione (tryb warn, bez blokady) |
| Bramka: git diff --check | exit 0 | spełnione |
| Granice: allowlista, brak zmian w gra/ i .github/, brak PII w fixtures (grep email/login/avatar/actor: 0) | git diff --name-only: tylko pliki z allowlisty | spełnione |

Nie zmierzono (wymienione osobno): zgodność liczb (d) i (a) z plikiem runs/.../ci-raport-wynik-337.md. Powód: instrukcja FC nakazuje nie czytać katalogu raportów. Zmierzono zgodność z ponownym odczytem narzędzia, a nie z zapisanym plikiem.

## Ustalenia do naprawy przez Obronę (defenseNeeded)

1. tools/ci-raport.test.mjs:100, :112, :134, :176, :192, :199: sześć nazw testów jest po polsku ("mediana: nieparzysta, parzysta, pusta", "system operacyjny z etykiet joba", "przebieg w toku nie wchodzi do wierszy tabeli", "koszt minut jest oznaczony jako szacunek...", "same przebiegi w toku...", "w tabeli znak | w nazwie jest escapowany"). Dispatch wymaga kodu po angielsku, a commit 5528435a6 deklaruje angielskie nazwy testów. Gate i18n tego nie łapie, bo nazwy nie mają polskich znaków. Poprawka: przetłumaczyć te sześć nazw na angielski.
2. dyspozycje/autobot/workflow/STAN-CI.md:62 (Rust lint): dopisać tools/rust-lint-coverage*.mjs i własny plik .github/workflows/rust-lint.yml (oba w pull_request paths). Linia :64 (Tauri gpu3d): dopisać własny plik .github/workflows/tauri-gpu3d.yml. Linia :66 (Tauri Windows x64): zdanie o push musi też mówić o filtrze paths (src-tauri/** i własny plik), nie tylko o gałęzi autobot/real24-staging.
3. dyspozycje/autobot/workflow/STAN-CI.md:11: "Trwa około 4 minut dla 337 przebiegów" nie ma źródła. Pomiar FC 2026-12-24: 2 min 59 s (czas rzeczywisty). Poprawka: podać pomiar z datą albo usunąć liczbę.
4. STAN-CI.md:70 i dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/10-operator-r1.md:27: zdanie "lista (112) jest kompletna" i "wszystkie czerwone przebiegi tej gałęzi" są prawdziwe tylko na chwilę odczytu. Na żywo (FC, 06:11Z): 347 przebiegów gałęzi, 113 czerwonych, bo przebieg 51510160188 (nr 1010, Rust engine), który w odczycie był w toku, zakończył się czerwono. Poprawka: dopisać "na chwilę odczytu 2026-12-24T05:43:08Z" i przy tym zdaniu wskazać, że ostatni przebieg w toku był pominięty. Nie zmieniać liczb (a) bez odświeżenia narzędziem.
5. dyspozycje/autobot/workflow/STAN-CI.md:58-66 (sekcja b): podać commit, z którego odczytano paths (tip gałęzi rust-port-wip/civ3-claude-20261220 w chwili FC to 73626cdcf). Nit, bez tego nie da się odtworzyć źródła.

## Uwagi bez wymogu poprawki

- Gate i18n: 19 ostrzeżeń w trybie warn to polskie literały w tekście wyjścia i w asercjach. Zgodne z polskim raportem, nie blokuje.
- Zakres "czym naprawiono" w (c) jest węższy niż nagłówek kryterium. Dokument to przyznaje. Przyjęte.
- Odczyt live: branch ma 347 przebiegów (stan FC 06:11Z+), czyli rośnie. Liczby w dokumencie są zamrożone na 05:43:08Z. Oznaczenie daty wystarcza, o ile zdanie z uwagi 4 zostanie dopisane.

## Werdykt

PASS-WITH-NOTES. Wszystkie siedem zarzutów ma trafną tezę i zostało naprawionych w 260974e95; poprawki zweryfikowano na stanie repo i w API. Pozostają pięć drobnych ustaleń (1-5) dotyczących zgodności z regułą języka kodu, kompletności list wyzwalaczy w K3(b), źródła jednej liczby i oznaczenia daty w (c). Obrona powinna je naprawić przed kolejną bramką. Po poprawce wymagany jest ponowny przebieg FC, zanim temat przejdzie dalej.

NASTĘPNY KROK: Obrona R1 wprowadza ustalenia 1-5 (ten sam TEMAT i gałąź claude-wip/d5-raport-ci), potem ponowna weryfikacja FC.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO
