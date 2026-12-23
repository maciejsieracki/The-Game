# 13-final-control-r1 — R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223
GOAL: Krótki, sprawdzony skrypt startowy środowiska; po nim narzędzia native-harness (Xvfb, xauth, WebKitWebDriver, tauri-driver 2.2.0, node, cargo) w PATH; zmianę środowiska zatwierdza właściciel (K8, poza rundą agentów).
ZMIANY/COMMIT: Final Control nie zmienia repo i nie commituje. Ocenione: 2676a2e759e1afa924e6570d51e06b1edafab85c (gałąź claude-wip/d5-env-skrypt). Merge-base z bazą 0dc16a102b70aebffe4d7c96aebf0cf86de12958 potwierdzony. Zakres względem bazy: 5 plików, wszystkie w allowlist (tools/cloud-setup.sh oraz katalog runs/ tematu). gra/, .claude/, .github/ nietknięte. git diff --check: czysto. Worktree FC usunięty. Ten plik zapisany jest nieskomitowany w worktree wt-env-skrypt; obok leży tam nieskomitowany 11-evaluator-r1.md (nie należy do HEAD, poza oceną FC).
TESTY: patrz sekcja 2 (K1–K8, bramki, zarzuty). Wszystkie pomiary wykonane na 2676a2e759e1afa924e6570d51e06b1edafab85c; kopie skryptu do mutacji w katalogu scratchpad/d5env-fc, poza repo.
BLOKADY: brak blokad technicznych. Niezmierzone na platformie: PATH świeżo startowanej sesji chmurowej (tylko PATH tej sesji FC); limit czasu startu platformy (brak danych); K8 (zmiana ustawień środowiska i kontrola w nowej sesji) — decyzja właściciela.
RUNDY: 1/5
NASTĘPNY KROK: Integracja orkiestratora (tylko sam raport i skrypt, bez deployu). Przed K8 właściciel może dopisać uwagi z sekcji 4. Wklejenie skryptu w ustawieniach środowiska i kontrola §7 w nowej sesji — poza rundą agentów.
DEPLOY/PUSH: NIE WYKONANO

## 1. Rozstrzygnięcie zarzutów

1. NAPRAW (zrobione w 2676a2e). Linia 10 `tools/cloud-setup.sh` jest identyczna z dotychczasową listą pakietów z dispatchu (STAN PRZED), bez webkit2gtk-driver. Linia 11 to osobne `apt-get install -y -qq webkit2gtk-driver || echo "UWAGA: ..."`. Komentarz w linii 4 jest zgodny z zachowaniem. Pomiary: K2d (nieistniejący pakiet w linii 10) — „E: Unable to locate package nonexistent-pkg-d5-xyz”, rc 100. K2e (nieistniejący pakiet w linii 11) — komunikat UWAGA, „tauri-driver: juz jest w PATH”, rc 0. RAPORT §3, §4, §5, §6, §7 zaktualizowane (zweryfikowane treścią).

2. NAPRAW (zrobione). Linia 16: `elif timeout 900 cargo install --locked --version 2.2.0 tauri-driver --root /usr/local; then`. Kod 124 trafia w gałąź else (linia 19), `exit 0` w linii 21. FC zmierzył czas ścienny dokładnie tą linią 900 s (kopia skryptu bez linii export, PATH=fakebin:/usr/bin:/bin, fałszywy cargo = `exec sleep 1000`): rc 0, komunikat „UWAGA: instalacja tauri-driver 2.2.0 nie powiodla sie (lub przekroczyla 900 s); sesja startuje dalej”, real 15m06s (906 s, w tym ok. 6 s apt). RAPORT §6 pkt 8 („nie była mierzona wall-clock”) jest nieaktualny — nit dokumentacyjny, patrz sekcja 4.

3. NAPRAW (dokumentacja, zrobione). RAPORT §3 oznacza PATH sesji jako NIE ZWERYFIKOWANO (1 trafienie w pliku), §3 i §5 K3 opisują PATH kontenera operatora (2 trafienia), §6 pkt 9 zawiera procedurę dowodu. Teza zarzutu jest prawdziwa co do istoty: `export PATH` działa tylko w procesie skryptu. FC potwierdził to w chroot z czystym PATH: po uruchomieniu skryptu `tauri-driver` jest w `/usr/local/bin`, ale przy PATH bez `/usr/local/bin` wynik `command -v tauri-driver` brzmi MISSING. Pomiar częściowy: PATH tej sesji FC (`echo $PATH`) zawiera `/usr/local/bin` i `/root/.cargo/bin`. To nie jest dowód PATH świeżo startowanej sesji chmurowej; dowodem pozostaje kontrola po starcie (RAPORT §7 pkt 1) w ramach K8. DO DECYZJI CZŁOWIEKA (opcjonalnie, nie wymagane do PASS-WITH-NOTES): zamiast polegać na PATH, dodać `ln -sf /usr/local/bin/tauri-driver /usr/bin/tauri-driver` (katalog /usr/bin jest w PATH każdej sesji).

## 2. Kryteria końca (K1–K8) — pomiar na 2676a2e759e1afa924e6570d51e06b1edafab85c

| Kryterium | Pomiar (polecenie → wynik) | Wynik |
|---|---|---|
| K1 bash, idempotentny, nieinteraktywny | `bash -n` → OK; przebieg 2 (idempotentny) rc 0; apt z `-y`, cargo bez promptów | spełnione |
| K1 ≤100 linii | `wc -l` → 21 | spełnione |
| K1 ≤200 bajtów/linia | `awk` max długość linii → 160 | spełnione |
| K1 bez CR, UTF-8 (ASCII) | `grep -c $'\r'` → 0; znaki non-ASCII → 0; tabulatory → 0 | spełnione |
| K1 bez sekretów | przegląd treści: brak tokenów, haseł, adresów | spełnione |
| K1 pakiety bazowe zachowane | linia 10 porównana z listą STAN PRZED z dispatchu: identyczna | spełnione |
| K1 webkit2gtk-driver i tauri-driver 2.2.0 | linia 11 (webkit, osobno), linia 16 (`--locked --version 2.2.0`) | spełnione |
| K1 tauri-driver w katalogu z PATH sesji | `echo $PATH` w sesji FC: zawiera `/usr/local/bin`; PATH świeżej sesji chmurowej niezmierzony | niespełnione w pełni — niezmierzone na platformie (K8) |
| K2a brak cargo | `env -i PATH=/usr/bin:/bin bash` na kopii bez linii export → „UWAGA: brak cargo, pomijam tauri-driver 2.2.0”, rc 0, 6,6 s | spełnione |
| K2b nieudana instalacja | kopia z `--version 9.9.9`, PATH=/root/.cargo/bin:/usr/bin:/bin → „could not find `tauri-driver` ... =9.9.9”, „UWAGA: instalacja ... nie powiodla sie”, rc 0, 7,0 s | spełnione |
| K2 brak repozytorium The-Game | `grep` na skrypcie: brak `cd` i odwołań do repo; uruchomienie z pustego katalogu → rc 0 | spełnione (przypadek trywialny, skrypt nie zależy od repo) |
| K2 błąd apt z dotychczasowej listy | kopia z nieistniejącym pakietem w linii 10 → „E: Unable to locate package nonexistent-pkg-d5-xyz”, rc 100 | spełnione |
| K2 webkit niedostępny | kopia z nieistniejącym pakietem w linii 11 → UWAGA webkit, „tauri-driver: juz jest w PATH”, rc 0, 6,7 s | spełnione |
| K2 cargo zawieszony / limit 900 s | kopia z dokładną linią `timeout 900`, fałszywy cargo `sleep 1000` → rc 0, UWAGA „...przekroczyla 900 s...”, real 15m06s | spełnione (czas ścienny zmierzony) |
| K3 narzędzia w PATH (host, sesja FC) | `command -v`: WebKitWebDriver `/usr/bin`, tauri-driver `/usr/local/bin`, Xvfb `/usr/bin`, xauth `/usr/bin`, node v22.24.0 `/opt/node22/bin/node`, cargo `/root/.cargo/bin/cargo`; `tauri-driver --help` → USAGE (`--version` nie istnieje) | spełnione |
| K3 czas przebiegu idempotentnego (host) | `time bash tools/cloud-setup.sh` na HEAD → rc 0, real 6,3 s, „tauri-driver: juz jest w PATH” | spełnione |
| K3 czas pełnego uruchomienia od zera (host) | nie powtórzone na HEAD: usunięcie wspólnej binarki `/usr/local/bin/tauri-driver` byłoby mutacją współdzielonego hosta; pomiar sprzed obrony 53,5 s (RAPORT §5) | niespełnione na HEAD — zastąpione przez K4 |
| K4 czysty system (chroot) | chroot 3: `debootstrap --variant=minbase noble` (rc 0), ca-certificates i CA proxy dodane do zaufania (patrz sekcja 3), skopiowany toolchain. Pełny przebieg od zera: rc 0, real 81 s, kompilacja tauri-driver 21,5 s, tauri-driver 2.2.0 w `/usr/local/bin`. Przebieg 2: rc 0, real 2 s, „juz jest w PATH”. W PATH z `/usr/local/bin`: WebKitWebDriver, tauri-driver, Xvfb, xauth, cargo obecne; node BRAK (skrypt go nie instaluje, RAPORT §6 pkt 3). PATH bez `/usr/local/bin`: tauri-driver MISSING | spełnione z zastrzeżeniami (sekcja 3) |
| K5 czas dodany do startu | świeży przebieg w chroot 81 s; idempotentny 2 s w chroot, 6,3 s na hoście; limit platformy nieznany | częściowo — czas zmierzony; limit niezmierzalny (brak danych, wymienione osobno w sekcji 3) |
| K6a native-harness bez NATIVE_APP | `env -u NATIVE_APP bash run.sh` → „brak binarki: ustaw NATIVE_APP=/ścieżka/do/binarki”, rc 2 | spełnione |
| K6b nieistniejąca binarka | `NATIVE_APP=/nonexistent/app` → „brak binarki: ... (nie istnieje lub nie jest wykonywalna)”, rc 2 | spełnione |
| K6c wykonywalny plik zastępczy | `NATIVE_APP=fake-app.sh` (`exit 0`, nie aplikacja Tauri), `NATIVE_DISPLAY=:98`, `timeout 60`: powstały `xvfb.log` i `tauri-driver.log` (kontrola narzędzi przeszła, brak rc 2); harness zawisł na POST /session i został zabity (rc 124); po teście brak procesów Xvfb :98 i tauri-driver | spełnione (kontrola narzędzi); natywnej aplikacji nie uruchamiano |
| K7 RAPORT.md | plik obecny; blok §3 bajtowo identyczny z `tools/cloud-setup.sh` (awk + cmp); §4 różnica, §5 czasy, §6 ryzyka, §7 wycofanie i kontrola po starcie | spełnione |
| K8 zmiana środowiska i kontrola w nowej sesji | poza rundą agentów; nie mierzone | nie mierzone (poza zakresem rundy; decyzja właściciela) |

Bramki: `bash -n` OK; `git diff --check` rc 0; zakres = allowlista; `wt-env-skrypt/.target` nie istnieje.

## 3. Zastrzeżenia do pomiarów

- K4 nie jest prawdziwym obrazem chmury. Rootfs jest z debootstrap (noble minbase). Do zaufania dodano ca-certificates i CA proxy z hosta. Toolchain Rust skopiowano z hosta.
- Obserwacja ważna dla oceny ryzyka: chroot 1 (bez CA proxy w systemowym zaufaniu, `env -i`) zakończył się tak, że cargo zgłosił „self-signed certificate in certificate chain”. Skrypt wypisał UWAGA i zakończył się rc 0 bez tauri-driver. Zachowanie zgodne z K2b, ale skrypt zakłada, że obraz ufa CA proxy. Skrypt nie ustawia `CARGO_HTTP_CAINFO`. Platforma tego nie potwierdziła.
- K3: pełne uruchomienie od zera na hoście nie zostało powtórzone na HEAD (sekcja 2). Zastąpił je pomiar K4.
- K5: limit czasu startu platformy nie jest dostępny w tym środowisku. Jest to niezmierzalne z tej rundy i wymaga danych właściciela.
- Pomiar K4 chroot 1 (przed usunięciem) i chroot 2 (przerwany) nie są podstawą werdyktu. Podstawą jest chroot 3. Wszystkie chroot usunięte, mounty odmontowane.

## 4. Ustalenia do uwzględnienia przed K8 (nie blokują PASS-WITH-NOTES, nie wymagają obrony)

1. RAPORT §6: dopisać ryzyko zaufania CA. Skrypt zakłada, że obraz ufa CA proxy (sekcja 3). Brak zaufania daje rc 0 bez tauri-driver, wykrywalne kontrolą §7 pkt 6.
2. RAPORT §5 K2 f i §6 pkt 8: zaktualizować. 900 s zmierzono na czas ścienny (906 s z apt), zob. sekcja 2.
3. RAPORT §5 K4 i §6 pkt 1: wynik K4 na HEAD (chroot 3, rc 0, 81 s) pochodzi z tej oceny. RAPORT dotąd mówi, że powtórzenia nie było.
4. Opcjonalnie (zarzut 3): symlink do `/usr/bin` zamiast polegania na PATH sesji (DO DECYZJI CZŁOWIEKA).
5. Nieskomitowany 11-evaluator-r1.md w wt-env-skrypt nie jest w HEAD. Przed integracją należy zdecydować, czy wchodzi do runs/.

## 5. Werdykt

PASS-WITH-NOTES. Wszystkie trzy zarzuty rozstrzygnięte i zweryfikowane w kodzie i w pomiarach. Wszystkie mierzalne kryteria K1–K7 spełnione, z zastrzeżeniami K1 (PATH świeżej sesji), K3 (pełny przebieg od zera na HEAD) i K5 (limit platformy). K8 poza rundą. Raport nie pisze „zweryfikowany na świeżym kontenerze”, co jest zgodne z regułą przeciw samooszukiwaniu i z RAPORT §6 pkt 1. FC też tego nie pisze.
