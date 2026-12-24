# 10-operator-r1 — R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223
GOAL: Krótki, sprawdzony skrypt startowy środowiska, po którym narzędzia native-harness (Xvfb, WebKitWebDriver, tauri-driver 2.2.0, node) są w PATH; zmianę środowiska zatwierdza właściciel jednym kliknięciem.
ZMIANY/COMMIT: allowlista = `tools/cloud-setup.sh` (nowy plik, 20 linii) + `dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223/` (`10-operator-r1.md`, `RAPORT.md`). Commit: patrz sekcja „Commit” na końcu. Nie zmieniono `gra/`, `.claude/`, hooków, `.github/`, ustawień środowiska chmury.
TESTY: patrz sekcja „Wyniki bramek” (K1–K7; K8 poza rundą).
BLOKADY: brak blokad technicznych. Niezweryfikowane: działanie w prawdziwym mechanizmie startu sesji chmurowej (tylko chroot debootstrap); limit czasu startu platformy (nieznany tutaj); K8 — zmiana ustawień środowiska i kontrola w nowej sesji wymaga decyzji właściciela.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (weryfikacja K1–K7 i raportu), potem Final Control. Decyzja właściciela o wklejeniu skryptu w ustawieniach środowiska (K8) — poza rundą agentów.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Dispatch i izolacja

- `git fetch origin rust-port-wip/civ3-claude-20261220` wykonany; dispatch odczytany z `claude-wip/d5-env-skrypt` (`00-dispatch.md`).
- Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-env-skrypt`, gałąź `claude-wip/d5-env-skrypt`, HEAD przed zmianą `03d25b5bc` (D5 env-skrypt: dispatch). Worktree NIE usunięto.
- Pliki pomocnicze i logi: `/tmp/claude-0/s/978716030049/scratchpad/d5env/` (poza repo). Chroot i `.target` usunięte.

## 2. Pomiar PRZED

| Co | Stan przed |
|---|---|
| WebKitWebDriver | brak w PATH (`command -v` puste) |
| tauri-driver | brak w PATH |
| Xvfb, xauth, node 22.24.0, cargo 1.97.0 | obecne (`/usr/bin/Xvfb`, `/usr/bin/xauth`, `/opt/node22/bin/node`, `/root/.cargo/bin/cargo`) |
| webkit2gtk-driver (apt) | nie zainstalowany (kandydat 2.52.6-0ubuntu0.24.04.2) |
| Stary skrypt (5 linii dispatchu), uruchomiony w tym kontenerze | rc 0, real 4,81 s, user 3,93 s (apt no-op, pakiety już były) |
| Obraz | Ubuntu 24.04.5 LTS, 4 rdzenie, obciążenie ~5 (inne tematy), rustc 1.97.0 (tauri-driver 2.2.0 wymaga rust-version 1.92) |
| tauri-driver 2.2.0 na crates.io | istnieje (`cargo info`), rust-version 1.92 |

## 3. Treść skryptu (`tools/cloud-setup.sh`, 20 linii, ASCII, bez CR, bez sekretów)

```bash
#!/bin/bash
# Skrypt startowy srodowiska: narzedzia native-harness (Xvfb, WebKitWebDriver, tauri-driver 2.2.0).
# Idempotentny, nieinteraktywny, bez sekretow. Nie dotyka repo The-Game (dziala tez bez niego).
# Blad apt z dotychczasowej listy pakietow konczy skrypt kodem != 0, jak dotad.
# Brak cargo albo nieudana instalacja tauri-driver: komunikat i kod 0, sesja startuje dalej.
set -e
export DEBIAN_FRONTEND=noninteractive
export PATH="$PATH:/usr/local/bin:/root/.cargo/bin"
apt-get update -qq
apt-get install -y -qq libwebkit2gtk-4.1-0 libwebkit2gtk-4.1-dev xvfb xauth build-essential libssl-dev librsvg2-dev libayatana-appindicator3-dev libxdo-dev file webkit2gtk-driver
if command -v tauri-driver >/dev/null 2>&1; then
  echo "tauri-driver: juz jest w PATH"
elif ! command -v cargo >/dev/null 2>&1; then
  echo "UWAGA: brak cargo, pomijam tauri-driver 2.2.0"
elif cargo install --locked --version 2.2.0 tauri-driver --root /usr/local; then
  echo "tauri-driver 2.2.0 zainstalowany: /usr/local/bin/tauri-driver"
else
  echo "UWAGA: instalacja tauri-driver 2.2.0 nie powiodla sie; sesja startuje dalej"
fi
exit 0
```

Uzasadnienia:
- **Pin 2.2.0 z `--locked`**: wersja podana przez native-harness/README (tauri-driver 2.2.0); `--locked` używa Cargo.lock opublikowanego z crate'em. Alternatywa z rejestru (3.0.0-alpha.2) odrzucona — inna wersja niż wymaga harness.
- **`--root /usr/local`**: binarka trafia do `/usr/local/bin`, który jest w PATH sesji (sprawdzone: `/usr/local/bin` w PATH tego kontenera i standardowym PATH Linuksa). Skrypt dodatkowo dopisuje `/usr/local/bin` i `/root/.cargo/bin` do PATH, bo przy uruchomieniu jako root PATH może ich nie mieć.
- **`webkit2gtk-driver`** dodany do dotychczasowej listy (dostarcza `/usr/bin/WebKitWebDriver`).
- **Brak `set -e` wokół tauri-driver**: instalacja w `if`/`elif` — jej błąd nie kończy skryptu kodem != 0.

## 4. Różnica względem obecnego skryptu

- Dodano: `export PATH` (dopisanie `/usr/local/bin`, `/root/.cargo/bin`), pakiet `webkit2gtk-driver`, blok idempotentnej instalacji tauri-driver 2.2.0, końcowe `exit 0`.
- Bez zmian: `set -e`, `DEBIAN_FRONTEND`, `apt-get update`, cała dotychczasowa lista pakietów apt. Błąd apt nadal kończy skrypt kodem 100 (K2d).
- Naprawiony defekt pośredni (wykryty w chroot, patrz §5 K4): pierwsza wersja nie dopisywała `/usr/local/bin` do PATH; w przebiegu idempotentnym przy PATH bez `/usr/local/bin` sprawdzenie `command -v` nie widziało zainstalowanej binarki, `cargo install` zgłaszał „already installed” i skrypt drukował mylący komunikat „zainstalowany” (rc nadal 0). Poprawka: `/usr/local/bin` w `export PATH`.

## 5. Wyniki bramek

**bash -n** `tools/cloud-setup.sh`: OK (także finalna wersja). Limity K1: 20 linii (≤100), maks. 178 bajtów/linia (≤200), CR 0, znaki spoza ASCII 0, tabulatory 0. `git diff --check`: czysto.

**K2 — tryby awarii** (wszystkie na finalnej wersji; tauri-driver tymczasowo przeniesiony do kopii zapasowej i przywrócony, `cmp` identyczny):

| Przypadek | Wynik | rc | Czas real |
|---|---|---|---|
| a) brak cargo (PATH bez cargo, kopia bez linii export; tauri-driver nieobecny) | „UWAGA: brak cargo, pomijam tauri-driver 2.2.0” | 0 | 4,2 s |
| b) nieudana instalacja (kopia z wersją 9.9.9, brak w rejestrze) | „UWAGA: instalacja ... nie powiodla sie; sesja startuje dalej” | 0 | 4,0 s |
| c) brak repozytorium The-Game (cwd = pusty katalog; skrypt nie odwołuje się do repo) | przebiegi RUN1/RUN2 na hoście i w chroot | 0 | — |
| d) błąd apt (kopia z nieistniejącym pakietem) | „E: Unable to locate package nonexistent-pkg-d5-xyz” | 100 | — |

**K3 — narzędzia w PATH po pełnym uruchomieniu w kontenerze (host):** WebKitWebDriver `/usr/bin`, tauri-driver `/usr/local/bin`, Xvfb `/usr/bin`, xauth `/usr/bin`, node `/opt/node22/bin`, cargo `/root/.cargo/bin`. Uwaga: `tauri-driver --version` nie istnieje (program zgłasza „unused arguments --version”); sprawdzono `tauri-driver --help` (wypisuje USAGE).

**Pomiar PO (host, finalna wersja / przebiegi pośrednie):**
- Przebieg 1 (pierwsza instalacja, wersja pośrednia bez `/usr/local/bin` w PATH — różnica dotyczy tylko PATH): rc 0, real 53,5 s, user 59,0 s, sys 3,9 s; kompilacja tauri-driver 48 crate'ów: „Finished release in 47,27 s”.
- Przebieg 2 (idempotencja, wersja pośrednia): rc 0, real 4,7 s (tauri-driver obecny).
- Przebieg H1 (finalna wersja, PATH minimalny `/usr/bin:/bin`, tauri-driver obecny): rc 0, real 4,2 s, komunikat „juz jest w PATH”.

**K4 — czysty system (chroot):** `debootstrap --variant=minbase noble` z `http://archive.ubuntu.com/ubuntu/` (58 s, „Base system installed successfully”); w chroot: źródła apt jak w obrazie (`ubuntu.sources`, bez `sources.list`), resolv.conf hosta, proc/dev/sys zamontowane, PATH bez `/usr/local/bin`, bez node. Rust 1.97 skopiowany z hosta (`/root/.cargo`, `/root/.rustup`), bo to nie jest czysty obraz chmury — patrz zastrzeżenia.
- RUN1 (finalna wersja, czysty rootfs): rc 0, real 121,4 s, user 73 s (apt + cargo).
- K5 (cargo osobno: apt już zainstalowany, tauri-driver usunięty, registry ciepły): rc 0, real 24,1 s, user 51,0 s (kompilacja 21,6 s).
- K3 w chroot (standardowy PATH): WebKitWebDriver `/usr/bin`, tauri-driver `/usr/local/bin`, Xvfb `/usr/bin`, xauth `/usr/bin` — OK. `node`: MISSING (czysty rootfs go nie ma; skrypt go nie instaluje, bo dostarcza go obraz sesji). `cargo`: MISSING w tym sprawdzeniu tylko dlatego, że `/root/.cargo/bin` nie było w standardowym PATH użytym do sprawdzenia; sam skrypt go dopisuje.
- RUN2 (idempotencja w chroot): rc 0, real 2,6 s, komunikat „tauri-driver: juz jest w PATH”.
- Sprzątanie: mounty odmontowane (weryfikacja `/proc/mounts`: 0 wpisów), chroot usunięty.

**K5 — czas dodany do startu świeżego kontenera (szacunek):** apt ≈ 97 s (121,4 − 24,1), instalacja tauri-driver ≈ 25 s z ciepłym registry, ≈ 50 s przy zimnym registry (przebieg hosta: kompilacja + pobranie). Razem ≈ 2–2,5 min dla świeżego kontenera. Skrypt uruchamia się tylko przy budowie świeżego kontenera, nie przy każdym wznowieniu; przebiegi idempotentne kończą się w 2–5 s. Limit czasu startu platformy: nieznany w tym środowisku — do potwierdzenia przez właściciela (ryzyko opisane w RAPORT.md).

**K6 — native-harness bez budowania aplikacji** (`src-tauri/frontend-v2/tools/native-harness/run.sh`; NATIVE_APP nie wskazuje aplikacji Tauri, natywnej aplikacji NIE uruchomiono):
- a) bez NATIVE_APP → „brak binarki: ustaw NATIVE_APP=/ścieżka/do/binarki”, rc 2.
- b) NATIVE_APP nieistniejący → „brak binarki: ... (nie istnieje lub nie jest wykonywalna)”, rc 2.
- c) NATIVE_APP = wykonywalny skrypt zastępczy (`d5env/fake-app.sh`, `exit 0`, nie jest aplikacją Tauri) → kontrola narzędzi PRZESZŁA (wystartowały Xvfb i tauri-driver: są `xvfb.log`, `tauri-driver.log`; brak rc 2). Próba nie zakończyła się w 120 s (`timeout` zabił proces, rc 124; węzeł zawisł na POST /session; tauri-driver: „Connection refused”). Po teście brak procesów pozostawionych (pgrep czysty, brak `/tmp/.X99-lock`). Zawieszenie to obserwacja dotycząca harnessu (brak limitu czasu w `run.sh`/`run-newgame.mjs`), nie skryptu startowego; poza zakresem tej rundy.
- `node --check run-newgame.mjs` OK; `bash -n run.sh` OK.

**K7 — raport:** `RAPORT.md` w katalogu runs/ tematu (kopia tej treści, z pełnym skryptem, procedurą wycofania i kontrolą po starcie).

**K8:** poza rundą agentów. Nie zmieniono ustawień środowiska; propozycja i kontrola w nowej sesji to decyzja właściciela.

## 6. Ryzyka i zastrzeżenia

1. **Nie jest to test prawdziwego obrazu chmury.** Chroot debootstrap (noble minbase) + skopiowany toolchain Rust, na tym samym jądrze i sieci co kontener. Mechanizm ustawień środowiska i jego limity nie były testowane. Zapis „zweryfikowany na świeżym kontenerze” NIE jest tu prawdziwy bez K8.
2. **Czas startu** (K5): ≈ 2–2,5 min dla świeżego kontenera; limit platformy nieznany.
3. **node** nie jest instalowany przez skrypt — zależy od obrazu (`/opt/node22/bin/node`, node 22.24.0). Jeśli obraz się zmieni, native-harness wymaga node ≥ 22 osobno.
4. **Sieć:** apt (archive.ubuntu.com, security.ubuntu.com) i crates.io (index) są dostępne przez proxy. Gdy crates.io jest zablokowane: skrypt kończy się kodem 0, tauri-driver brak (K2b). Gdy apt jest zablokowane: rc != 0 jak dotąd.
5. **Pin tauri-driver 2.2.0** wymaga rustc ≥ 1.92; obraz ma 1.97. Zmiana wersji rustc w obrazie może to zepsuć — wtedy komunikat z K2b, nie błąd startu.
6. **Harness bez limitu czasu** (K6c) — pre-existing, poza zakresem.
7. **Zmiany na hoście poza repo (kontener roboczy):** doinstalowane apt: webkit2gtk-driver, debootstrap; `/usr/local/bin/tauri-driver` (2.2.0, przywrócony po testach); cache registry cargo w `/root/.cargo`. Chroot i `.target` usunięte.

## 7. Wycofanie i kontrola (dla właściciela, po K8)

- **Wycofanie:** w ustawieniach środowiska przywrócić poprzednią treść skryptu startowego (5 linii z `00-dispatch.md`, sekcja STAN PRZED); repo nie wymaga zmian. Nie ma stanu do cofnięcia w repo — plik `tools/cloud-setup.sh` jest tylko kopią do przeglądu.
- **Wariant z repo (nie rekomendowany tu):** w środowisku zamiast treści wpisać `bash The-Game/tools/cloud-setup.sh` — wymaga, by repo było dodane do środowiska; wtedy o treści decyduje commit repo.
- **Kontrola w nowej sesji:** (1) `command -v WebKitWebDriver tauri-driver Xvfb xauth node cargo` — wszystkie w PATH; (2) `tauri-driver --help | head -1` — USAGE; (3) `NATIVE_APP=/nonexistent src-tauri/frontend-v2/tools/native-harness/run.sh` — „brak binarki”, rc 2; (4) w logu startu: „tauri-driver 2.2.0 zainstalowany” albo „juz jest w PATH”.

## 8. Commit

Zmiany: `tools/cloud-setup.sh`, `dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223/10-operator-r1.md`, `.../RAPORT.md`. Dodawane konkretnymi ścieżkami (bez `git add -A`). Autor: `Claude <noreply@anthropic.com>`; stopka commita: linie Co-Authored-By i Claude-Session z przydziału harnessu (Claude Haiku 5.5). Push, merge, PR i deploy: NIE WYKONANO.
