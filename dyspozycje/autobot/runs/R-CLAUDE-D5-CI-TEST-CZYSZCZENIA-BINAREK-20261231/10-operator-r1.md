STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TEST-CZYSZCZENIA-BINAREK-20261231
GOAL: Test tools/clean-test-binaries.test.sh biegnie w CI (i lokalnej bramce); żaden inny *.test.sh w repo nie zostaje bez uruchomienia.
ZMIANY/COMMIT: commit a5211bb814864477710cdce842d3bfe21ef25a0e na gałęzi claude-wip/d5-czysc (baza de3673eb04c4abdf6e799c340f52ddadcf8215ff), niewypchnięty. Allowlista: .github/workflows/tools-testy.yml (+19), tools/bramki-przed-push.map.json (+18), tools/test-sh-uruchomione.test.mjs (nowy, 100 linii). Brak zmian w gra/, brak WERSJE.md, brak zmian w innych workflow. git diff --check bazy: czysto.
TESTY:
- K1 spis *.test.sh (git ls-files) i uruchomienie PRZED:
  - .github/scripts/apt-install.test.sh: actionlint.yml (krok) + bramka apt-install-test. Lokalnie PASS (rc=0).
  - .github/scripts/web-pins.test.sh: frontend-v2.yml (krok) + bramka web-pins-testy. Lokalnie PASS (rc=0).
  - tools/clean-test-binaries.test.sh: NIGDZIE (zadna bramka, zaden workflow). Lokalnie jako root: 85 ok, 0 FAIL, 0 SKIP, rc=0 (11,6 s).
- K1 PO: wszystkie 3 pliki maja uruchomienie w workflow (tools-testy.yml dla clean-test-binaries) i w mapie bramek.
- K2 PO: nowy krok "Test clean-test-binaries.sh (as root; a SKIP fails the step)" w tools-testy.yml: sudo -E env PATH=... bash tools/clean-test-binaries.test.sh | tee; krok czerwony przy jakimkolwiek "  SKIP" w logu. Symulacja kroku lokalnie (jako root, ta sama komenda i grep): zielona, rc=0. actionlint -no-color (cały zbiór workflow): OK.
  - Wymagania runnera (opis): bash, flock i setpriv (util-linux); passwordless sudo (testy T12, T12b, T12c wymagaja roota i uzytkownika nobody przez setpriv); cargo dla T10d (ubuntu-latest ma cargo; bez cargo T10d = SKIP = czerwono). Bez roota trzy testy dawalyby SKIP, wiec krok jest czerwony celowo.
  - Mapa bramek: nowa bramka clean-test-binaries-testy (lokalnie bez roota: root-testy SKIP, wiec ta bramka nie jest pelnym dowodem; pelny dowod = CI) oraz regula "tools/clean-test-binaries*, tools/test-sh-uruchomione*, .github/workflows/**".
- K3 straznik: tools/test-sh-uruchomione.test.mjs (uruchamiany przez tools-testy.yml jako *.test.mjs). Sprawdza, ze kazdy sledzony przez git *.test.sh ma linie uruchamiajaca w .github/workflows/*.yml albo w polecenia bramek mapy; komentarz i wpis paths-filter nie licza sie. Test wbudowany: brak znanych plikow = czerwono (martwe wyszukiwanie nie przechodzi zielono).
  - Testy straznika: 5 pass, 0 fail (w tym: realny stan repo = 0 nieuruchomionych; mutacja w tescie; komentarz/paths-filter nie licza; dluzsza nazwa nie pasuje do krotszej).
  - Mutacja na realnym pliku: dodany nowy tools/zz-mut-brak.test.sh (git add -N), straznik CZERWONY: "shell tests that no gate runs: tools/zz-mut-brak.test.sh" (4 pass, 1 fail). Plik usuniety, indeks i worktree czyste.
- K4: actionlint -no-color: OK. node --test wszystkich tools/*.test.mjs (17 plikow w tools/, petla jak w tools-testy.yml): 0 FAIL. node --test tools/bramki-przed-push.test.mjs: 66 pass, 0 fail (po zmianie mapy). node --test tools/test-sh-uruchomione.test.mjs: 5 pass. shellcheck: nie uruchamiany (zadnego nowego pliku .sh; clean-test-binaries.test.sh nie zmieniany). i18n KOD-EN: node tools/i18n/check-new-code-en.mjs --base de3673eb04c4abdf6e799c340f52ddadcf8215ff: 0 hit, 0 warning, 119 linii w 2 plikach sprawdzone. git diff --check bazy: OK.
- Pozostale sh-testy lokalnie: apt-install.test.sh rc=0 "all tests pass"; web-pins.test.sh rc=0 "web-pins tests: all passed".
- Nie uruchamiane: --mutations clean-test-binaries.test.sh (15 mutacji, ok. 3 min lokalnie; nie wlaczone do CI, bo job ma limit 5 min). Nie uruchamiane: sciezka bez roota (nie ma tu uzytkownika nobody z mozliwoscia testu calego pliku).
BLOKADY: brak blokad technicznych. Notatki: (1) Sciezka CI (sudo -E, uzytkownik runner) NIE zostala uruchomiona na prawdziwym runnerze GitHub; zweryfikowana tylko lokalnie jako root, czyli sama logika kroku, nie srodowisko runnera. (2) Krok wymaga passwordless sudo na runnerze; jesli runner go nie ma, krok bedzie czerwony (zgodnie z regula bez SKIP). (3) Nie pushowane, nie mergowane, bez PR.
RUNDY: 1/10
NASTĘPNY KROK: Final Control (weryfikacja commita a5211bb814 i raportu) przed integracja orkiestratora; po integracji dopiero pierwszy realny przebieg tools-testy.yml na GitHub potwierdzi krok sudo.
DEPLOY/PUSH: NIE WYKONANO
