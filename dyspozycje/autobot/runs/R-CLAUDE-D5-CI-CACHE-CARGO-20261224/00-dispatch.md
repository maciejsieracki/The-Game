# 00-dispatch — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: afc919059a30c2ab43c7b0aade2661e4e3af0ca3
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-cache, gałąź claude-wip/d5-ci-cache

## WYZWALACZ
Rejestr D5 poz. 5. Każdy job CI kompiluje zależności od zera, a pakiety apt pobiera z archiwum Ubuntu: tauri-gpu3d 51445199290 przekroczył limit 30 min, bo 28 min trwało samo pobieranie. BAZA = wip + poz. 49, 37, 24 (te same workflow); integracja po nich.

## NAJPIERW — stan PRZED (pomiar z logów CI, `gh api …/actions/jobs/<id>/logs`)
1. Tabela job → czas całości, pobieranie apt, pobieranie crate'ów, kompilacja zależności, kompilacja własnego kodu, testy; po 3 ostatnie zielone przebiegi, mediana i rozrzut (maszyny różnią się szybkością do ok. 40%).
2. Limity GitHuba: rozmiar pamięci podręcznej repozytorium, widoczność między gałęziami (gałąź widzi własną i domyślnej gałęzi; praca idzie na wip, który nie jest gałęzią domyślną), bieżące użycie (`gh api repos/{o}/{r}/actions/cache/usage`).
3. Z tego wynik: co opłaca się przechowywać i dla których jobów, z szacunkiem zysku i rozmiaru.

## GOAL
Powtórny przebieg CI jest wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test.

## KRYTERIA KOŃCA (binarne)
- K1: decyzja per job (przechowywać / nie) z liczbą z pomiaru; suma rozmiarów poniżej limitu repozytorium z zapasem 30%, także przy kilku działach pracujących na osobnych gałęziach (opisz politykę wypierania).
- K2: klucze zawierają system, wersję Rust, hash Cargo.lock i nazwę joba; własny kod crate'ów nie jest brany z pamięci (tylko zależności i rejestr); pokaż to na zawartości katalogu.
- K3: apt: pobranie odporne na wolny serwer (krótki limit czasu na próbę i ponowienie, ewentualnie pamięć pakietów), z zachowaniem obecnej listy pakietów i wersji z archiwum; błąd pobrania nadal czerwieni job. Bez ponawiania testów.
- K4: akcje zewnętrzne tylko oficjalne actions/* albo przypięte pełnym SHA z uzasadnieniem; permissions contents: read bez zmian; pull_request nie zapisuje pamięci używanej przez inne gałęzie.
- K5: brak trafienia lub uszkodzona pamięć = normalna kompilacja, nie błąd.
- K6: plan pomiaru w CI dla działu: które przebiegi porównać i jaki próg uznać za zysk (co najmniej 25% czasu joba albo usunięcie pobierania apt); jeśli dla joba zysk jest mniejszy, nie włączaj.
- K7: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie podawaj szacunku jako pomiaru. Każda liczba z logu ma numer joba. Podaj, które pliki przeczytano.

## ALLOWLISTA
.github/workflows/*.yml, .github/scripts/*, nowy strażnik w tools/ z testem (jeśli potrzebny), raporty w runs/<ID>/. Bez zmian progów timeout-minutes (chyba że pomiar wykaże potrzebę; wtedy opisz), bez zmian w kodzie, gra/, wyzwalaczach paths i zestawie testów.

## BRAMKI
actionlint wszystkich workflow, tools/cargo-locked-check.mjs, rust-lint-coverage.mjs, msrv-spojnosc.mjs, cargo-lock-wersje.mjs z testami, tools/i18n/check-new-code-en.mjs, git diff --check. Komentarze w nowym kodzie po angielsku. Trailer commitu wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU — zmiana kierunku przed rundą 5 (2026-12-24)
Po rundzie 4 dział wycofał pamięć podręczną cargo i apt. Powód: błędny był kierunek w zleceniu, nie wykonanie.
- Pamięć GitHuba jest osobna dla gałęzi, a praca idzie na wiele krótkich gałęzi i wip, który nie jest gałęzią domyślną: większość przebiegów i tak nie miałaby trafienia.
- Pobranie pakietów trwa zwykle kilka sekund; problemem jest tylko sporadycznie wolny serwer (job 158972462317: 28 z 30 minut).
- Sztywny limit czasu pobierania z rundy 4 (4,75 min) czerwieniłby przebiegi, które dziś kończą się zielono.

Nowy GOAL: wolny domyślny serwer Ubuntu nie zużywa limitu czasu joba. Zastępuje poprzedni GOAL.

Nowe kryteria (zastępują K1–K7):
- N1: `.github/scripts/apt-install.sh` pobiera z domyślnego serwera najwyżej APT_FAST_SECONDS na krok, potem przełącza się na drugi serwer; druga próba nie ma własnego limitu, więc wolny, ale działający serwer kończy się zielono.
- N2: nieudane pobranie czerwieni job; instalacja (dpkg) nie jest przerywana limitem; testy nie są ponawiane.
- N3: każde `apt-get install` w workflow z listy zmian idzie przez skrypt, z tą samą listą pakietów co w bazie; zmiana skryptu uruchamia te workflow.
- N4: test skryptu działa w CI (actionlint.yml) i czerwienieje po zepsuciu przełączania.
- N5: nie zostaje nic z pamięci podręcznej (skrypty, strażnik, kroki actions/cache).
- N6: próba na prawdziwej maszynie CI (gałąź diagnostyczna, wykonuje dział): zwykła ścieżka i wymuszone przełączenie zielone.

Allowlista: `.github/workflows/*.yml`, `.github/scripts/apt-install*`, raporty. Odstępstwo od zapisu „bez zmian w paths”: dopisana wyłącznie ścieżka skryptu (N3).
Runda 5 = przepisanie przez dział (rola Operatora) + Evaluator + Final Control. Limit rund się nie zeruje.

## RUNDA 6 (2026-12-24) — dodatkowa, ponad limit 5
Powód: LIMIT-5-EXCEEDED po Final Control rundy 5. Zgoda właściciela wpisana w sesji D5 (formularz, wariant A); orkiestrator też wybrał A. Zakres WYŁĄCZNIE:
- P1: krok „Install Chromium” w rust-renderer.yml instaluje pakiety systemowe przez apt-install.sh. Nowy `.github/scripts/playwright-deps.sh` pyta Playwright o brakujące pakiety (`install-deps --dry-run`) i instaluje dokładnie je; nieznany format odpowiedzi czerwieni job. Potem `install chromium` bez `--with-deps`.
- P2: test sprawdza osobno limit na `update` i na pobieranie; usunięcie któregokolwiek `timeout` czerwieni test.
Skutek uboczny dołączenia wip: strażnik mapy z poz. 50 wymagał wpisu dla skryptów (bramka apt-install-test w tools/bramki-przed-push.map.json).
Ustalenie 3 z rundy 5 (czy maszyna ma /etc/apt/apt-mirrors.txt) zamknięte dowodem: przebieg 51492850613, plik istnieje z dwoma serwerami.
Poza zakresem: ten sam krok w frontend-v2.yml (poz. 52).
Rolę Operatora wykonał dział; dalej Evaluator i Final Control. Po tej rundzie nie ma kolejnych bez zgody właściciela.

## DOPISEK DZIAŁU D5 — RUNDA 6, po Obronie (24.12, rozstrzygnięcia techniczne)

1. Trailery: obie linie (`Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: …`) są prawidłowe we wszystkich commitach tematu; zapis „wyłącznie” w BRAMKI jest nieaktualny. Nazwę modelu z trailera commitu Obrony dział usunął (nowy SHA, treść plików bez zmian).
2. N1: limit etapu to APT_FAST_SECONDS + 10 s (SIGTERM, potem SIGKILL). `--kill-after` zostaje; udokumentowanie w nagłówku wystarcza.
3. Brak 28-operator-r6.md jest prawidłowy: opis pracy działu jest w sekcji „RUNDA 6” tego pliku.
4. frontend-v2.yml:131 zostaje w poz. 52.
5. Dowód CI (N6) zbiera dział po kontroli końcowej, przed zgłoszeniem do integracji; nie jest powodem DECISION_REQUIRED.
