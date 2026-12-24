# 17 Final Control, runda 2 — R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224
GOAL: Jeden dokument stanu CI portu Rust, w którym każda liczba pochodzi z odczytanego przebiegu, oraz narzędzie odświeżające liczby jednym poleceniem (zgodnie z dispatchem, K1–K6).
ZMIANY/COMMIT: Final Control nie zmieniał kodu ani dokumentów i nie commitował. Stan oceniany: debd0091216902cfa24303d6da736d103806c04e (gałąź claude-wip/d5-raport-ci), baza a622add18bbcbc5e5ff925ee5d8f6b949bfe4869, merge-base zgodny. Zakres diffu = 13 plików, wszystkie w allowliście. Jedyny zapisany plik: ten raport (untracked, w worktree tematu). Worktree pomiarowy fc-ORT-CI-ZBIORCZY-20261224-r2 został usunięty.
TESTY: patrz tabela kryteriów poniżej. Skrót: `node --test tools/ci-raport.test.mjs` 24/24 pass, bez sieci; `git diff --check` czysto; `tools/i18n/check-new-code-en.mjs --base a622add…` rc 0 (mode=warn, 19 ostrzeżeń, patrz N1); smoke na żywo `node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 3` (tylko GET) działa.
BLOKADY: brak. Brak odpowiedzi na zarzuty, więc każdy zarzut liczony jako PRZYJMUJĘ (§3c pkt 2). Wszystkie pięć jest już załatwionych w debd00912 (patrz orzeczenia).
RUNDY: 2/5
NASTĘPNY KROK: brak blokad dla integracji. Uwagi N1–N4 są nieblokujące. Decyzja o N1 (język literałów wyjściowych) należy do właściciela.
DEPLOY/PUSH: NIE WYKONANO

## 1. Źródła i zakres

- Dispatch pobrany z `git show claude-wip/d5-raport-ci:dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/00-dispatch.md` po `git fetch origin rust-port-wip/civ3-claude-20261220`. Plik dispatchu nagłówkowo ma `RUNDA: 1/5` i nie zawiera dopisków rund. Kryteria przyjęto z treści dispatchu i z zadania rundy 2 (K1–K6, bramki, allowlista, reguła przeciw samooszukiwaniu).
- Nie czytałem narracji raportów etapów (katalog runs). Wyjątek: sprawdzałem istnienie i konkretne liczby wskazane w zarzutach (grep/ls-tree), co opisano przy zarzutach 2 i 3.

## 2. Orzeczenia per zarzut

1. **NAPRAW** (już wykonane w debd00912). Koszt liczony tylko z przebiegów `event === 'push'` z jobami: `tools/ci-raport.mjs:190` (`FULL_RUN_CONCLUSIONS` + `run.event === 'push'` + `jobs.length > 0`). Testy na to: `tools/ci-raport.test.mjs:195` (ręczny przebieg pominięty) i `:202` (kontrola). Sekcja (d) STAN-CI.md opisuje regułę „pełny push" i pokazuje Tauri Windows x64 osobno (poza sumą). Liczby sum przeliczone z `ci-raport-koszt-push-odczyt-2.json`: linux 5669 s = 94,48 min, windows 3207 s = 53,45 min, zgodnie z tabelą. Potwierdzone na żywo (`gh api -X GET`): run 50624195667 ma `event: workflow_dispatch`, `run_number: 3`. Wyzwalacz push `tauri-windows.yml` jest ograniczony do `autobot/real24-staging`. Definicja „pełnego pusha" jest estymacją opisaną wprost jako szacunek, więc nie wymaga DECISION_REQUIRED.
2. **NAPRAW** (już wykonane). Liczba „total_count 337" zniknęła z dokumentu (`grep total_count` w STAN-CI.md: tylko linia 70, ze źródłem). Odczyt 2026-12-24T06:36:23Z jest zapisany w `ci-odczyt-kontrolny-historia-2026-12-24.md` (linie 9–27): komenda `gh api`, czas, surowe `total_count` (347, 0 dla `created=<2026-12-20T09:40:49Z`, 347 dla `created=>=2026-12-17`), liczby success 178 / failure 114. Linia 70 odwołuje się do tego pliku. „06:11Z: 113 czerwonych" nie występuje. Na żywo o 06:41Z: `total_count` 347, `created=<…` 0 (zgodne). Uwaga N2.
3. **NAPRAW** (już wykonane). „2 min 59 s" nie występuje w STAN-CI.md (grep: 0 trafień). Zostaje „3 min 42,7 s" z `10-operator-r1.md` (plik w commicie 959438a84, `ls-tree` potwierdza; treści linii 22 nie otwierałem). `13-final-control-r1.md` nie jest w commicie, jest untracked w worktree tematu. Dokument nie zależy od niego.
4. **NAPRAW** (już wykonane). Sekcja (b): 11 punktów = 11 plików yml. Żaden punkt nie ma więcej niż jednego zdania (sprawdzone regexem na `. [A-ZĄĆĘŁŃÓŚŹŻ]`: 0 trafień). Każdy punkt wymienia własny plik w wyzwalaczu. Pozycja Frontend v2 ma `.github/workflows/frontend-v2.yml` w `paths:` (potwierdzone w commicie: linie 13 i 23).
5. **NAPRAW** (już wykonane). Przebiegi bez jobów nie wchodzą do kosztu: `tools/ci-raport.mjs:190` (`jobs.length > 0`). Test `tools/ci-raport.test.mjs:209` („a red run without job data is not a sample") realnie wymusza ten filtr. Bez filtra powstałby wiersz „Ghost workflow" z zerem i test by padł. Live: wiersz „Rust renderer" ma 64 przebiegi push z jobami, bez wiersza z zerem.

## 3. Pomiar kryteriów końca (K1–K6, bramki, allowlista)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| --- | --- | --- |
| K1 | `node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 3` na żywo (tylko `gh api -X GET`): tabela z kolumnami workflow, job, przebiegi, zielone, czerwone, anulowane, mediana, rozrzut, najdłuższy krok, ostatni przebieg (id, nr, SHA). Paginacja `per_page=100&page=N` w `runsPath`/`jobsPath`. Importy tylko z `node:` (child_process, url, path). Brak `package.json` w diffie. Pełnego `--runs 337` nie powtarzałem (kosztowne, dane się zmieniają). | spełnione |
| K2 | `node --test tools/ci-raport.test.mjs`: 24 tests, 24 pass, 0 fail, bez sieci (fixtures). Mediana: test „median: odd, even and empty input". Przebieg w toku pominięty i policzony osobno: testy „fixture sample" i „runs still in progress". Brak danych słowami, nie zerem: testy „time format", „empty sample", „job that is only cancelled". | spełnione |
| K3(a) | Tabela (a) z datą odczytu 2026-12-24T05:43:08Z. Wszystkie 20 wierszy (job i mediana) znajduje się w `ci-raport-wynik-337.md`. | spełnione |
| K3(b) | 11 punktów, jedno zdanie każdy, każdy z własnym plikiem yml w wyzwalaczu (patrz zarzut 4). | spełnione |
| K3(c) | Lista czerwonych przebiegów z ostatnich 7 dni: numer, krok, kod przyczyny z opisem, kolumna „Naprawiona?” z przebiegiem i SHA. Przyczyny nieustalone (C10, C11) opisane słowem „nieustalona". | spełnione co do struktury; treści przyczyn z logów nie odtwarzałem (N3) |
| K3(d) | Suma z `ci-raport-koszt-push-odczyt-2.json`: linux 5669 s = 94,48 min, windows 3207 s = 53,45 min (sumy przeliczone). Reguła „pełny push" opisana. Tauri Windows x64 poza sumą (run 50624195667, `workflow_dispatch`, potwierdzone `gh api`). Osobno Linux i Windows. | spełnione |
| K3(e) | 7 propozycji bez wdrażania (linie 240–245 w STAN-CI.md, pozycje 1–7). | spełnione |
| K4 | Próbkowo, nie pełny audyt: 20/20 wierszy tabeli (a) ma źródło w `ci-raport-wynik-337.md`. Sumy (d) zgodne z JSON. Liczby z linii 70 (347 / 178 / 114 / 54 / 1, suma 347) zgodne z `ci-odczyt-kontrolny-historia-2026-12-24.md`. Nieobecne: „2 min 59 s", „total_count 337", „113 czerwonych". | spełnione dla próby (N4) |
| K5 | Polecenie na górze dokumentu (STAN-CI.md linia 8, sekcja „Jak odświeżyć (K5)"). Ten sam CLI przeszedł smoke test. | spełnione |
| K6 | STAN-CI.md linia 249: „NIE WYKONANO". Final Control nie uruchamiał rerunów, komentarzy ani pushów; użyte tylko `gh api -X GET`. | spełnione |
| Bramka `node --test` | 24/24 pass (patrz K2). | spełnione |
| Bramka i18n | `node tools/i18n/check-new-code-en.mjs --base a622add…`: rc 0, `mode=warn`, 19 ostrzeżeń (N1). | spełnione (warn) |
| Bramka `git diff --check` | Czysto, rc 0. | spełnione |
| Allowlista i granice | 13 plików, wszystkie w allowliście (`tools/ci-raport*.mjs`, `tools/ci-raport-fixtures/*`, `STAN-CI.md`, `runs/<ID>/*`). Brak zmian w `gra/`, workflow i rejestrze. Pliki danych: 0 trafień `@`/`"email"`/`"login"`/`"avatar_url"`. Dwa trafienia w raportach 14 i 16 to publiczny adres `noreply@anthropic.com` z atrybucji. | spełnione |

Kryteria niemierzalne (wymienione osobno):
- K3(c), treść przyczyn z logów: wymagałoby pobrania logów jobów. Final Control tego nie robił. Sprawdzono strukturę, kody i oznaczenia „nieustalona".
- K4, pełny audyt każdej liczby w dokumencie: poza zakresem tej rundy. Sprawdzono próbkowo (patrz wiersz K4).

## 4. Uwagi nieblokujące (nie wymagają poprawki przed integracją)

- N1 (nit, język): bramka i18n w trybie warn zgłasza 19 polskich literałów: `tools/ci-raport.mjs:317, 334, 335` i `tools/ci-raport.test.mjs:173, 218, 225, 237`. Są to teksty wyjściowe dla użytkownika i asercje na nich. Komentarze i nazwy testów są po angielsku. Czy tekst wyjściowy ma być po polsku, to decyzja właściciela (DO DECYZJI CZŁOWIEKA, bez wpływu na werdykt).
- N2 (nit, sformułowanie): STAN-CI.md linia 70 pisze „to samo było prawdą w odczycie 05:43:08Z". To wnioskowanie, nie pomiar. Sam `ci-odczyt-kontrolny-historia-2026-12-24.md` (linia 26) stwierdza, że `total_count` z 05:43 nie został zapisany. Sugestia: dopisać „(wnioskowane)".
- N3: treści przyczyn w sekcji (c) nie były odtwarzane z logów (patrz K3(c)).
- N4: zgodność liczb (K4) sprawdzona próbkowo, nie w całości.
- N5: `10-operator-r1.md` linia 22 (3 min 42,7 s) nie była otwierana zgodnie z zakazem czytania katalogu raportów. Plik istnieje w commicie.

## 5. Werdykt

PASS-WITH-NOTES. Wszystkie pięć zarzutów jest załatwionych w stanie debd00912 (NAPRAW) i sprawdzonych na faktach: kod, testy, dane, live `gh api` GET. Kryteria K1–K6 i bramki są spełnione, z zastrzeżeniami opisanymi wyżej (K3(c) treść, K4 próbkowo). Nie ma ustaleń do naprawy przed integracją. defenseNeeded=false.
