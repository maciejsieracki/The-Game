# 00-dispatch — R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223

TEMAT: R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 0dc16a102b70aebffe4d7c96aebf0cf86de12958
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-env-skrypt, gałąź claude-wip/d5-env-skrypt

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 7 (Q6); zwolnione miejsce po WF-SCIEZKI-2. Przebieg jest zarazem dowodem K8 tematu R-CLAUDE-D5-WF-SCIEZKI-2-20261223.

## STAN PRZED
Skrypt startowy środowiska chmurowego (odczyt działu, 2026-12-23):
```bash
#!/bin/bash
set -e
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq libwebkit2gtk-4.1-0 libwebkit2gtk-4.1-dev xvfb xauth build-essential libssl-dev librsvg2-dev libayatana-appindicator3-dev libxdo-dev file
```
Brakuje webkit2gtk-driver (WebKitWebDriver) i tauri-driver 2.2.0, których wymaga src-tauri/frontend-v2/tools/native-harness (README, run.sh). W bieżącym kontenerze nie ma ich w PATH. Sieć: tylko rejestry pakietów (apt, crates.io, npm). Środowisko jest osobiste i wspólne dla różnych projektów właściciela.

## GOAL
Istnieje krótki, sprawdzony skrypt startowy, po którym narzędzia wymagane przez native-harness są w PATH, a zmianę środowiska może zatwierdzić właściciel jednym kliknięciem.

## KRYTERIA KOŃCA — binarne
K1. tools/cloud-setup.sh: bash, idempotentny, nieinteraktywny, do 100 linii po najwyżej 200 bajtów, UTF-8 bez CR, bez sekretów; zawiera wszystkie dotychczasowe pakiety plus webkit2gtk-driver i tauri-driver w przypiętej wersji 2.2.0 (cargo install --locked albo inny sposób z rejestru, z uzasadnieniem). tauri-driver trafia do katalogu, który jest w PATH sesji (sprawdź faktyczny PATH i użytkownika, nie zakładaj).
K2. Skrypt nie może zablokować startu sesji innych projektów: brak cargo, brak repozytorium The-Game lub nieudana instalacja samego tauri-driver → komunikat i kod 0; brak pakietów podstawowych z dotychczasowej listy nadal kończy się błędem jak dziś. Każdy z tych przypadków przećwiczony.
K3. Uruchomiony w całości w tym kontenerze: WebKitWebDriver, tauri-driver --version (lub --help), Xvfb, xauth, node, cargo w PATH; czas pełnego uruchomienia i drugiego (idempotencja) zmierzony.
K4. Próba na czystym systemie: chroot Ubuntu 24.04 z debootstrap (lub równoważny czysty rootfs z rejestru apt) w katalogu tematu; wynik i czas. Jeśli niemożliwa w kontenerze: opisany błąd i jawne „niezweryfikowane na czystym systemie”. Sprzątnięcie po próbie (odmontowanie, usunięcie).
K5. Czas startu: ile skrypt dodaje do uruchomienia sesji; porównanie z limitem lub ryzykiem opisane.
K6. native-harness bez budowania aplikacji: run.sh z nieistniejącą binarką → „brak binarki” (rc=2); z dowolnym plikiem wykonywalnym zamiast aplikacji przechodzi kontrolę narzędzi. Natywnej aplikacji Tauri NIE uruchamiać.
K7. RAPORT.md w katalogu runs/ tematu: dokładna treść skryptu do wklejenia w ustawieniach środowiska, różnica względem obecnego, czasy, ryzyka, procedura wycofania i kontrola po starcie nowej sesji.
K8. (dział) propozycja zmiany środowiska do zatwierdzenia przez właściciela i kontrola w nowej sesji — poza rundą agentów.

## ALLOWLISTA
tools/cloud-setup.sh, katalog runs/ tematu. Nie zmieniać ustawień środowiska, .claude/, hooków, .github/.

## BRAMKI
bash -n, K2–K4, K6, git diff --check, zakres = allowlista. Instalacja pakietów w tym kontenerze dozwolona. Nie wyłączać weryfikacji TLS.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Kontener ma już zainstalowaną większość pakietów, więc zielony przebieg tutaj nie dowodzi działania na świeżym. Zakaz pisania „zweryfikowany na świeżym kontenerze” bez K4 lub K8.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
