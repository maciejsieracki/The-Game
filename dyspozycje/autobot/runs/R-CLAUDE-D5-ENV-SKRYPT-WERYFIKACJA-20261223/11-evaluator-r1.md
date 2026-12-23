# 11-evaluator-r1 — R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223
GOAL: Krótki, sprawdzony skrypt startowy środowiska (tools/cloud-setup.sh), po którym narzędzia native-harness są w PATH; zmianę środowiska zatwierdza właściciel.
ZMIANY/COMMIT: Oceniany commit d73a839dcc60c8a4a4c45beb91d5a55224de2c3e (gałąź claude-wip/d5-env-skrypt). Diff względem bazy 0dc16a102 = 4 pliki, wszystkie w allowliście: `tools/cloud-setup.sh` (nowy, 20 linii, tryb 755), `runs/R-CLAUDE-D5-ENV-SKRYPT-WERYFIKACJA-20261223/00-dispatch.md` (dodany commitem dispatchu 03d25b5), `10-operator-r1.md`, `RAPORT.md`. Brak zmian w gra/, .claude/, hookach, .github/ ani w ustawieniach środowiska. Evaluator nie zmienił kodu i nie commitował.
TESTY: Pomiary w świeżym worktree evaluatora (`--detach d73a839`, usunięty po ocenie), CARGO_TARGET_DIR poza repo, bez budowania aplikacji.
- Zakres/higiena: `git diff --check 0dc16a102 d73a839` czysto. `RAPORT.md` i `10-operator-r1.md` są bajtowo identyczne (cmp). Treść skryptu w RAPORT §3 jest identyczna z `tools/cloud-setup.sh` (diff pusty).
- K1: `bash -n` OK. 20 linii (limit 100), maks. 178 bajtów w linii (limit 200), 0 CR, 0 znaków spoza ASCII, bez sekretów. Pakiety: wszystkie z dispatchu + webkit2gtk-driver. Pin: `cargo install --locked --version 2.2.0 tauri-driver --root /usr/local` (cel: /usr/local/bin, który jest w PATH tego kontenera). Na hoście `/usr/local/bin` jest w PATH; PATH sesji chmurowej NIE zweryfikowany (patrz finding 3).
- K2a (brak cargo, tauri-driver nieobecny; wariant skryptu bez `export PATH`, PATH=/usr/bin:/bin:/usr/local/bin): komunikat „UWAGA: brak cargo, pomijam tauri-driver 2.2.0”, rc 0.
- K2b (nieudana instalacja, wariant z wersją 9.9.9, pominięty test obecności): „UWAGA: instalacja ... nie powiodla sie; sesja startuje dalej”, rc 0, 3,8 s.
- K2c (cwd = pusty katalog, bez repo The-Game): rc 0.
- K2d (błąd apt, wariant z nieistniejącym pakietem w tej samej linii apt): „E: Unable to locate package ...”, rc 100.
- K3 (host, PATH sesji kontenera): uruchomienie właściwego skryptu w stanie zainstalowanym, rc 0, real 4,7 s, komunikat „tauri-driver: juz jest w PATH”. `command -v`: WebKitWebDriver /usr/bin, tauri-driver /usr/local/bin, Xvfb /usr/bin, xauth /usr/bin, node /opt/node22/bin (22.x), cargo /root/.cargo/bin. `tauri-driver --version` nie działa (zgłasza błąd argumentów), `tauri-driver --help` zwraca USAGE.
- K4 (świeży rootfs: `debootstrap --variant=minbase noble`, źródła apt skopiowane z obrazu hosta, toolchain Rust skopiowany z hosta, CARGO_HTTP_CAINFO wskazuje na bundle CA proxy — bez wyłączania TLS; cold registry cargo):
  - debootstrap: 56 s, rc 0.
  - Przebieg 1 (pierwszy po świeżym rootfs): rc 0, real 1m30s, user 61 s, sys 11 s. Kompilacja tauri-driver v2.2.0 w 18,7 s, „Installed package tauri-driver v2.2.0”.
  - Przebieg 2 (idempotencja): rc 0, real 2,05 s, „juz jest w PATH”.
  - W chroot obecne: WebKitWebDriver /usr/bin, Xvfb /usr/bin, xauth /usr/bin, tauri-driver (po dodaniu /usr/local/bin do PATH, `--help` = USAGE). node: brak w rootfs (oczekiwane, skrypt go nie instaluje; dostarcza obraz).
  - Sprzątanie: 0 montowań pozostało, chroot usunięty.
  - Uwaga metodologiczna: rootfs nie jest czystym obrazem chmury (Rust z hosta, CA proxy przez zmienną). Zapis „zweryfikowany na czystym systemie” można stosować tylko z tą adnotacją (zgodnie z RAPORT §6 pkt 1).
- K5: świeży rootfs ~90 s całości (operator: ~121 s w swoim przebiegu; różnica wynika z sieci). Przebieg idempotentny 2–5 s. Szacunek 2–2,5 min z RAPORT jest w tym przedziale; limit platformy nieznany (ryzyko opisane w RAPORT).
- K6 (native-harness/run.sh, bez budowania aplikacji): bez NATIVE_APP → „brak binarki: ustaw NATIVE_APP=...”, rc 2. NATIVE_APP=/nonexistent/app → „brak binarki: ... (nie istnieje lub nie jest wykonywalna)”, rc 2. NATIVE_APP = wykonywalny skrypt zastępczy (`exit 0`, nie aplikacja Tauri) → kontrola narzędzi przeszła (powstały xvfb.log i tauri-driver.log), proces ubity `timeout 25` (rc 124). Po teście brak pozostałych procesów Xvfb/tauri-driver/run-newgame.
- K7: RAPORT.md zawiera pełną treść skryptu, różnicę względem obecnego, czasy, ryzyka, wycofanie i kontrolę po starcie. Spełnione.
- K8: poza rundą agentów (zgodnie z dispatchem). Nie oceniane.
BLOKADY: brak blokad technicznych. Niezweryfikowane: PATH sesji na prawdziwej platformie chmurowej (tylko kontener i standardowy PATH Ubuntu); prawdziwy mechanizm startu sesji; limit czasu platformy; K8.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (poprawka findings 1–3 w tym samym ID i gałęzi), następnie Evaluator r2 na nowym commicie i Final Control. Decyzja właściciela o wklejeniu skryptu w ustawieniach środowiska (K8) — poza rundą agentów.
DEPLOY/PUSH: NIE WYKONANO

---

## Ustalenia (findings)

1. `tools/cloud-setup.sh:10` — `webkit2gtk-driver` dołożony do jednej transakcji `apt-get install` z dotychczasową listą. Brak tego pakietu w danym obrazie/mirrorze (lub błąd jego instalacji) kończy skrypt rc 100 i blokuje start każdej sesji w tym wspólnym środowisku, a dispatch K2 wymaga, by skrypt nie blokował startu innych projektów. Zmierzone: nieistniejący pakiet w tej linii daje rc 100 i „E: Unable to locate package” (wariant K2d). Poprawka: osobne wywołanie `apt-get install -y -qq webkit2gtk-driver || echo "UWAGA: webkit2gtk-driver niedostepny; native-harness nie wystartuje"` (bez wpływu na błąd dotychczasowej listy w linii 10), zaktualizować komentarz w linii 4 (obecnie mówi, że każdy błąd apt kończy skrypt) oraz RAPORT §3/§4/K2 i kontrolę §7. Po poprawce powtórzyć K2d (bazowa lista nadal rc 100) i K2 dla webkit (rc 0).

2. `tools/cloud-setup.sh:15` — `cargo install` bez limitu czasu. Przy zawieszonym połączeniu do crates.io start sesji czeka bez ograniczenia, a K5 wymaga opisanego ryzyka czasu startu. Poprawka (nit, opcjonalna): `timeout 900 cargo install --locked --version 2.2.0 tauri-driver --root /usr/local`; kod 124 trafia w gałąź `else` i nie zmienia kodu wyjścia 0. Nie blokuje PASS, jeśli zostanie świadomie pominięte i odnotowane w RAPORT §6.

3. `RAPORT.md` §3 (uzasadnienie „--root /usr/local”) i §5 K3 — zdanie „sprawdzone: /usr/local/bin w PATH tego kontenera i standardowym PATH Linuksa” jest zbyt mocne. Sprawdzono PATH kontenera operatora i standardowy PATH Ubuntu, a nie PATH sesji chmurowej, o którą pyta dispatch („sprawdź faktyczny PATH i użytkownika, nie zakładaj”). Z chroot widać, że bez /usr/local/bin w PATH sesji `tauri-driver` jest niewidoczny, bo `export PATH` w skrypcie działa tylko w procesie skryptu. Poprawka (dokumentacyjna, nit): doprecyzować w RAPORT, że PATH sesji na platformie jest niezweryfikowany i że dowodem będzie kontrola po starcie (§7 pkt 1).

## Zakres poza oceną

- Nie uruchamiano natywnej aplikacji Tauri ani `npm run build`/`dev`; nie dotykano gra/.
- Nie wykonywano push, merge, PR ani zmian ustawień środowiska.
- Sprzątanie: usunięto worktree ewaluatora (`eval-YPT-WERYFIKACJA-20261223-r1`), katalog chroot i pliki robocze w scratchpad. Nie utworzono `.target` w repo.
