# 29 Final Control — runda 5/5 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
RUNDA: 5/5
GOAL: wg dopisku działu z rundy 5 (zastępuje poprzedni GOAL): wolny domyślny serwer Ubuntu nie zużywa limitu czasu joba.

## ZMIANY/COMMIT

- Badany stan: `4fe7fb74a0adfeae4a805483fcda4c9ed4c501a9` (gałąź `claude-wip/d5-ci-cache`), świeży worktree odłączony w `/tmp/claude-0/s/978716030049/scratchpad/fc--CI-CACHE-CARGO-20261224-r5` (usuwany na końcu).
- Baza: `afc919059a30c2ab43c7b0aade2661e4e3af0ca3` = merge-base z HEAD.
- Zakres base..HEAD poza `runs/`: `.github/scripts/apt-install.sh`, `.github/scripts/apt-install.test.sh`, `.github/workflows/{actionlint,bridge-contract,msrv,rust-lint,rust-renderer,tauri-gpu3d}.yml`.
- Allowlista: 0 plików poza dozwolonymi. `gra/`, `tools/`, `rust-port/`, `src-tauri/`, `tests/`: bez zmian.
- Brak przywróconej pamięci podręcznej. `permissions` w workflow bez zmian.

## TESTY

- `bash .github/scripts/apt-install.test.sh` → `apt-install: all tests pass`, exit 0.
- `shellcheck .github/scripts/apt-install.sh .github/scripts/apt-install.test.sh` → exit 0.
- `actionlint -no-color` (1.7.12, wersja przypięta w actionlint.yml) → exit 0.
- `git diff --check` na zakresie base..HEAD (bez runs/) → exit 0.
- Mutanty, na kopiach w scratchpad (worktree nietknięte):
  - A: usunięte przełączenie mirrora (`sudo sed -i`) → test exit 1 (test wykrywa zepsucie przełączania).
  - B: usunięty `timeout` z `apt-get update` (apt-install.sh:27) → test exit 0. Luka: test nie chroni limitu kroku update.
  - C: błąd drugiej próby `install --download-only` ignorowany (`|| true`) → test exit 1 (wykryte przez asercję „no install after a failed download”).
- Playwright: `gra/package-lock.json:1425-1426` → playwright-core 1.61.0. Paczka z npm, tylko odczyt przez grep (bez wykonania): `coreBundle.js:27450-27452` (`apt-get update`, potem `apt-get install -y --no-install-recommends <libs>`), wywołanie `registry.installDeps` w `coreBundle.js:67933`.
- Nie wykonano: przebieg CI na prawdziwym runnerze (N6, robi dział). Brak zmian w kodzie Rust, więc bramki cargo nie dotyczą tej rundy; CARGO_TARGET_DIR nie został utworzony.

## KRYTERIA KOŃCA (N1–N6 wg dopisku rundy 5; K1–K7 zastąpione dopiskiem, nie mierzone jako kryteria)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| N1: najwyżej APT_FAST_SECONDS na krok (update, download), potem przełączenie na drugi serwer; druga próba bez limitu | apt-install.sh:27-28 — `timeout --kill-after=10 "$fast_seconds"` na update i na download; :29-35 — przełączenie i druga próba bez `timeout`. Test „slow” zielony. Mutant B (bez timeoutu na update) — test nadal zielony. Przełączenie w :31-32 działa tylko, gdy istnieje `/etc/apt/apt-mirrors.txt` (w repo brak dowodu, że runner go ma). | spełnione w kodzie. Limit update nie jest chroniony testem (ustalenie 2). Działanie przełączenia na runnerze niezmierzone tutaj (ustalenie 3, N6). |
| N2: nieudane pobranie czerwieni job; dpkg bez limitu; testy nie ponawiane | Test „broken” i „no-packages” → exit 100; mutant C wykryty; apt-install.sh:38 — instalacja bez `timeout`; w `.github/workflows` brak nowych `retry`/`continue-on-error` (trafienia tylko w starych komentarzach frontend-v2.yml). | spełnione |
| N3: każde `apt-get install` w workflow z listy zmian idzie przez skrypt, z tą samą listą pakietów co w bazie | Przez skrypt: rust-renderer.yml:89, :123, :174; msrv.yml:116; rust-lint.yml:163; tauri-gpu3d.yml:82; bridge-contract.yml:83. Listy pakietów bez zmian względem bazy (porównanie linii diffa). **Poza skryptem:** rust-renderer.yml:181 `node …/playwright-core/cli.js install --with-deps chromium` w jobie `web-compare` (rust-renderer.yml:134). Playwright 1.61.0 wykonuje tam `apt-get update` i `apt-get install` na domyślnym serwerze, bez limitu i bez przełączenia (ustalenie 1). | niespełnione |
| N4: test skryptu działa w CI (actionlint.yml) i czerwieni po zepsuciu przełączania | actionlint.yml: wyzwalacz `paths: .github/**` (zmiana skryptu uruchamia job); kroki shellcheck + test (actionlint.yml:80-83); mutant A → exit 1. | spełnione |
| N5: nic z pamięci podręcznej (skrypty, strażnik, kroki actions/cache) | `git grep` w HEAD: brak `actions/cache`, `restore-keys`, `rust-cache`, `Swatinem`. Diff base..HEAD nie dotyka `tools/` ani innych katalogów poza `.github/` i `runs/`. Pozostałe `cache: npm` (setup-node) są w bazie i nie należą do zmiany. | spełnione |
| N6: próba na prawdziwej maszynie CI (gałąź diagnostyczna; wykonuje dział): zwykła ścieżka i wymuszone przełączenie zielone | Nie da się zmierzyć w tym środowisku (wymaga przebiegu CI). | NIEZMIERZONE tutaj — wykonuje dział. Nie jest powodem DECISION_REQUIRED (zasada K7 z dispatchu). |

K1–K7 z dispatchu zostały zastąpione dopiskiem rundy 5 i nie są kryteriami końca. Informacyjnie: brak pamięci podręcznej oznacza, że K1, K2, K5 i K6 nie mają przedmiotu; brak zmian w `permissions` (dawne K4) potwierdzony diffem.

## ZARZUTY I ODPOWIEDZI

Zarzuty: brak. Odpowiedzi: brak. Nie ma rozstrzygnięć per numer (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA).

## USTALENIA

1. (N3, realna wada, wymaga poprawki) `.github/workflows/rust-renderer.yml:179-181`: krok „Install Chromium” wywołuje `playwright-core install --with-deps chromium`. Ten krok wykonuje `apt-get update` i `apt-get install` na domyślnym serwerze, bez `apt-install.sh` i bez limitu. Dokładnie ten przypadek opisuje GOAL, więc job web-compare nadal jest narażony na wolny serwer. Poprawka do wyboru przez Operatora. Kierunki: (a) przekazać listę bibliotek Playwrighta do `apt-install.sh` i uruchamiać `install chromium` bez `--with-deps`; (b) zachować `--with-deps`, ale wykluczyć krok z N3 tylko po jawnej decyzji właściciela. Lista pakietów musi zostać taka sama jak obecna (wg `install-deps --dry-run` albo tabeli w coreBundle.js). Zauważ, że w tym samym jobie krok apt-install.sh (rust-renderer.yml:174) mógł już przełączyć serwer, więc ryzyko dotyczy głównie kroku Playwrighta, gdy przełączenie nie nastąpiło.
2. (N1, luka w teście, nie blokuje sama w sobie) `.github/scripts/apt-install.test.sh` (tryb `slow-azure`): `sleep 5` działa na każde wywołanie `apt-get`, więc limit kroku update nie jest sprawdzany osobno. Mutant B przechodzi. Poprawka: osobny przypadek, w którym sleep dotyczy tylko `update`, z asercją na przełączenie i na to, że update zakończył się przez limit.
3. (N1, założenie do potwierdzenia w N6) `apt-install.sh:31`: przełączenie działa tylko, gdy istnieje `/etc/apt/apt-mirrors.txt`. Repo nie ma dowodu, że runner ma ten plik. Jeśli go nie ma, druga próba leci na tym samym serwerze. Wtedy nie ma regresji, ale dokładana jest do 2×APT_FAST_SECONDS (pierwsza próba kończy się limitem i startuje od nowa). GOAL nie jest wtedy osiągnięty. Proponowany krok w N6: zalogować `ls -l /etc/apt/apt-mirrors.txt` i zawartość `/etc/apt/sources.list.d/*.sources`.
4. (integracja, nie kryterium rundy) Gałąź nie jest potomkiem aktualnego `origin/rust-port-wip/civ3-claude-20261220` (ef27e2a50, 122 commity poza bazą afc919059). `git merge-tree` HEAD ↔ origin wip: konflikt w `rust-port/engine/src/bridge.rs`. Plik nie jest zmieniany przez rundę 5, więc konflikt dziedziczy się z bazy. `rust-renderer.yml` łączy się automatycznie. Integrator musi to rozstrzygnąć przy integracji po poz. 24/37/49.
5. (proces, historyczne) Pięć commitów rund 2–4 (`c1175fa01`, `326bf2830`, `b868cce85`, `aa63d81fa`, `62077c6a8`) ma trailer `Co-Authored-By: Claude Haiku 5.5`. Dispatch wymaga wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>`. Commit `4fe7fb74a` jest zgodny. Nie blokuje rundy 5.

## BLOKADY

- N3 niespełnione (ustalenie 1).
- N6 niezmierzone tutaj (wykonuje dział).
- Ryzyko N1 na runnerze (ustalenie 3) do potwierdzenia w N6.

## RUNDY

5/5. Runda 5 kończy się FAIL na N3. Po limicie temat wchodzi w LIMIT-5-EXCEEDED. Ostatni werdykt: FAIL (Final Control R5). Decyzja wymagana: właściciela, czy otworzyć rundę 6 z poprawką z ustaleń 1-3, czy zamknąć temat.

## NASTĘPNY KROK

Orkiestrator: LIMIT-5-EXCEEDED dla tematu, decyzja właściciela (ustalenia 1-3). Integracja i bramka N6 dopiero po ewentualnym READY_FOR_DEPLOY.

## DEPLOY/PUSH

NIE WYKONANO. Brak push, merge, PR i zmian w `gra/`. Final Control nie zmieniał kodu i nie commitował.
