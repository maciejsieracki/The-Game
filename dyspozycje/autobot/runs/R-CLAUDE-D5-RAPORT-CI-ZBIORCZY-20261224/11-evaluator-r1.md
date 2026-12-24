STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224
GOAL: Jeden dokument stanu CI portu Rust, w którym każda liczba pochodzi z odczytanego przebiegu, oraz narzędzie, które odświeża liczby jednym poleceniem.
ZMIANY/COMMIT: Oceniany commit b449620adc81abed00f60af2a210674d818aae7c (gałąź claude-wip/d5-raport-ci). Ewaluator nie zmieniał kodu i nie commitował. Zapisany jest tylko ten raport (plik nieśledzony w worktree wt-raport-ci). Diff względem bazy a622add18: 8 plików, wszystkie w allowliście (00-dispatch.md, 10-operator-r1.md, ci-raport-wynik-337.md, STAN-CI.md, tools/ci-raport.mjs, tools/ci-raport.test.mjs, tools/ci-raport-fixtures/runs.json, tools/ci-raport-fixtures/jobs.json). Fixtures nie zawierają e-maili, loginów, aktorów ani nazw runnerów (sprawdzone po zbiorze kluczy JSON). `git diff --check` rc 0.
TESTY:
- `node --test tools/ci-raport.test.mjs` w świeżym worktree eval-ORT-CI-ZBIORCZY-20261224-r1 na b449620ad: 20 zielonych, 0 czerwonych.
- Mutacja 1 (anulowane joby w TIMED_CONCLUSIONS): 2 testy czerwone. Mutacja 2 (brak filtra czasu joba): 2 testy czerwone. Plik przywrócony z kopii, cmp identyczny. Zgodne z raportem Operatora.
- Odczyt live (tylko GET, bez zapisu): `node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337`, rc 0, real 2 min 33 s, user 13.7 s, sys 6.0 s. Wynik identyczny z runs/.../ci-raport-wynik-337.md poza linią „Odczyt” (inny znacznik czasu). `total_count` gałęzi = 337 (sprawdzone przy ocenie).
- Tabela STAN-CI (a) (linie 29-50) jest identyczna z tabelą narzędzia.
- Lista 112 czerwonych przebiegów w STAN-CI (c) jest identyczna (zbiór ID) z listą 112 wpisów „- run” w ci-raport-wynik-337.md. Brak duplikatów.
- Kody przyczyn sprawdzone w logach jobów: C1 (job 156732634664, run 50788541317): panika w tests/text_upper.rs:96, różnice U+0277 i U+027C. C2 (job 158241816640, run 51230284889): error[E0063] missing field `sort_center` in initializer of `MeshBatch`. C11: cztery logi jobów (156438121271, 156429039523, 156424719993, 156360558191) zwracają HTTP 404, zgodnie z raportem.
- Kolumna „Naprawiona?”: w cytowanych przebiegach joby są zielone (916: Native Windows i Public parity; 232: Format, clippy and tests; 142: MSRV, mimo czerwonego przebiegu; 257: Format, MSRV, Web compare; 949; 50: Straznik pokrycia). Commity 7ecb8c18f (sort_center) i 7848400e9 (Disable autocrlf) są przodkami cytowanych przebiegów. Przy „kolejny zielony” nie ma wcześniejszego zielonego przebiegu tego samego workflow między czerwonym a cytowanym.
- Koszt (d): 90.8 min Linux i 71.6 min Windows zgodne z wynikiem narzędzia.
- Bramka i18n: `node tools/i18n/check-new-code-en.mjs --base a622add18bbcbc5e5ff925ee5d8f6b949bfe4869` rc 0, mode=warn, 19 trafień (patrz Uwagi).
- Zgodność wyzwalaczy (b) sprawdzona z plikami yml w origin/rust-port-wip/civ3-claude-20261220 (11 plików).

KRYTERIA KOŃCA:
- K1 SPEŁNIONE. Narzędzie czyta przez `gh api -X GET`, paginacja runów per_page=100&page=N, bez zależności npm. Tabela zawiera workflow, job, liczbę przebiegów, zielone/czerwone/anulowane, medianę i rozrzut, najdłuższy krok, SHA i numer ostatniego przebiegu. Uwaga nit: jobów nie paginuje (ustalenie 5).
- K2 SPEŁNIONE. Testy obejmują medianę, przebieg w toku z liczbą pominiętych, brak danych słowami (nie zerem) i brak przebiegów.
- K3(a) SPEŁNIONE. Tabela = wynik narzędzia z datą odczytu.
- K3(b) CZĘŚCIOWO. Dwa opisy wyzwalaczy są błędne lub niepełne (ustalenia 1 i 2). Pozostałe 9 opisów zgadza się z plikami yml.
- K3(c) CZĘŚCIOWO. Lista 112 przebiegów jest kompletna, a przyczyny i naprawy są poprawne. Brakuje jednego kroku w trzech wierszach (ustalenie 3). Zawężenie pokrycia jest błędnie opisane (ustalenie 4).
- K3(d) SPEŁNIONE (z uwagą ustalenie 6).
- K3(e) SPEŁNIONE (z uwagą ustalenie 7).
- K4 SPEŁNIONE. Wszystkie wybrane liczby i ID zgadzają się z API lub z wynikiem narzędzia.
- K5 SPEŁNIONE. Jedno polecenie jest na górze STAN-CI.md (linia 8).
- K6 SPEŁNIONE. Brak rerunów, komentarzy i pushy; STAN podaje NIE WYKONANO.

USTALENIA (do naprawy przez Obronę; ta sama gałąź i ID):
1. dyspozycje/autobot/workflow/STAN-CI.md:65 — opis wyzwalaczy Tauri Windows check jest niepełny. Plik tauri-windows-check.yml uruchamia się też przy `rust-port/engine/src/**`, `rust-port/engine/data/**`, `rust-port/engine/Cargo.toml`, `rust-port/renderer/{src,assets,Cargo.toml}`, `rust-port/view-model/**`, `rust-port/i18n/**`, `locales/**`, lockfile'ach crate'ów, `tools/cargo-lock-wersje*.mjs` oraz przy zmianie własnego pliku workflow. Poprawka: wpisać pełną listę albo zdanie w rodzaju „src-tauri/**, rust-port/{client,engine,renderer,view-model,i18n} (kod, Cargo, dane), locales/**, lockfile, tools/cargo-lock-wersje*.mjs”.
2. dyspozycje/autobot/workflow/STAN-CI.md:60 — opis Frontend v2 pomija `rust-port/engine/data/terrain-improvements.json` (frontend-v2.yml, paths). Poprawka: dopisać tę ścieżkę.
3. dyspozycje/autobot/workflow/STAN-CI.md:203, 204, 205 (runy 51230284889 nr 249, 51232625860 nr 251, 51237238197 nr 255) — w kolumnie „Job / krok” brakuje kroku „Web compare at quality high (MSAA, …)”, który narzędzie podaje jako czerwony. Przyczyna C2 dotyczy też tego kroku: w logu joba 158241816640 błąd E0063 kończy build przed porównaniem. Poprawka: dopisać ten krok do trzech wierszy.
4. dyspozycje/autobot/workflow/STAN-CI.md:70 oraz dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/10-operator-r1.md:27 (BLOKADY) — zdanie „Próba obejmuje tylko 4 dni… Starszych dni nie czytano” / „nie 7… starsze dni nie były czytane” sugeruje lukę, której nie ma. `total_count` gałęzi = 337 = liczba przebiegów w próbie, więc gałąź nie ma starszych przebiegów (pierwszy przebieg 2026-12-20T09:40:49Z). Okno 7 dni jest pokryte w całości, a lista 112 czerwonych jest kompletna dla gałęzi. Poprawka: napisać to wprost (total_count = 337 = cała historia gałęzi) i usunąć sugestię nieczytanych starszych dni, także w BLOKADY Operatora.
5. tools/ci-raport.mjs:66-74 (nit) — `collectJobs` pobiera jedną stronę jobów (per_page=100) bez pętli po stronach. Przebieg z ponad 100 jobami zostanie cicho obcięty. Nie sprawdzono, czy w próbie taki przebieg jest. Poprawka: pętla po stronach jak w `collectRuns` albo ostrzeżenie, gdy liczba jobów przekracza zebrane.
6. dyspozycje/autobot/workflow/STAN-CI.md:212-215 (nit) — „koszt minut” to czas ścienny jobów (sekundy z started_at/completed_at zsumowane po workflow i zamienione na minuty), bez przeliczenia na minuty rozliczeniowe GitHub, które zależą od systemu runnera. Poprawka: napisać to jednym zdaniem obok słowa „SZACUNEK”.
7. dyspozycje/autobot/workflow/STAN-CI.md:221 (nit) — w punkcie 3 „Tests (feature gpu, lavapipe) mediana 9:11” to mediana kroku wewnątrz joba „Format, clippy and tests (no GPU)”, a nie mediana joba, a obok stoją mediany jobów (8:04, 5:22). Poprawka: dopisać „mediana kroku” przy 9:11.

UWAGI BEZ WYMOGU POPRAWKI:
- Bramka i18n zwraca rc 0 w trybie warn, z 19 trafieniami. Wszystkie dotyczą polskich literałów wyniku narzędzia w ci-raport.mjs i ci-raport.test.mjs, co Operator zgłosił. Dispatch wymaga angielskiego kodu, a napisy wynikowe są po polsku z założenia. Ewaluator nie traktuje tego jako wady, ale Final Control może rozstrzygnąć, czy polskie napisy w kodzie są dopuszczalne.
- 36 przebiegów rust-renderer.yml bez jobów i bez logu (kod C10) pozostaje „nieustalone”, co dispatch dopuszcza. Obrona może sprawdzić, czy przyczyną jest błąd parsowania pliku workflow w tych SHA (`git show <sha>:.github/workflows/rust-renderer.yml`).
- Przebieg w toku (51510160188) jest pominięty i policzony osobno, zgodnie z regułą.

RUNDY: 1/5 (ocena). Brak decyzji wymaganej od właściciela.
NASTĘPNY KROK: Obrona (12-obrona-r1.md) naprawia ustalenia 1-4 przed Final Control. Ustalenia 5-7 są zalecane. Po naprawie Final Control z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO
