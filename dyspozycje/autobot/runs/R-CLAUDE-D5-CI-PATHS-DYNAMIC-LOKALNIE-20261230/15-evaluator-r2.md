# 15-evaluator-r2 — R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230
GOAL: Brak ścieżki w paths daje czerwoną bramkę lokalnie, przed pushem.
ZMIANY/COMMIT: Oceniany commit 0ad6da069e4c066b0488b3b6a51776a69a96989a (claude-wip/d5-ci-paths). Ewaluator nie zmieniał kodu i nie commitował. Diff od bazy 71d046e13083278fadfc99db270205dfd1a17260 (bez dyspozycje/): `tools/bramki-przed-push.map.json` (+2/-2 w bramce `frontend-v2-testy-node`: opis i polecenia) oraz `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs` (+5/-1: `urlAsHash: true` i komentarz po angielsku; zmiana z merge a798de1 poz. 101). Reszta diffu to raporty runów. Zakres względem allowlisty: map jest na liście; viewRefresh.fixture.mjs nie figuruje w allowliście z dispatchu r1, a dopisek r2 wskazuje ją jako rozstrzygnięcie (wariant B, merge poz. 101). Zob. uwagę 1.
TESTY (wykonane przez ewaluatora w świeżym worktree eval-YNAMIC-LOKALNIE-20261230-r2, npm ci w src-tauri/frontend-v2 exit 0, node v22.24.0):
- K1: polecenie z mapy `frontend-v2-testy-node` wyciągnięte z JSON i uruchomione dosłownie: `# tests 820`, `# pass 814`, `# fail 0`, `# skipped 6`; sonda 85 441 wpisów; strażnik `repo files read outside frontend-v2: 113; not covered by paths: 0`, `ok`, exit 0. Czas real 2m41s (user 4m55s). Domyślny limit sterty, bez zmian.
- K2: usunięto dwa wystąpienia `      - "src-tauri/src/lib.rs"` z `.github/workflows/frontend-v2.yml`; bramka czerwona, exit 1: `not covered by paths: 1`, `read outside paths: src-tauri/src/lib.rs (read by src/controller/saveSlots.test.mjs)`. Testy w tym przebiegu: 814 pass, 0 fail. Plik przywrócony z kopii (`git status` czysty, diff pusty). Czas real 2m45s.
- K3: pełna bramka w `--pelne` (`szybka: false`); łączny czas K1 2m41s. Nie znaleziono drugiej bramki w mapie uruchamiającej te same testy node w `--pelne` (jedyne dopasowania `node --test` to wzorzec w linii 585 i opis CI w linii 644).
- K4: pusty log (0 bajtów) → `no reads outside frontend-v2 recorded: the probe or its log is broken (an empty result is not a pass)`, exit 1; brak pliku logu → `probe log missing, the read log step did not run`, exit 1. Obie ścieżki czerwone.
- K5:
  - `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → tests 706, pass 706, fail 0, exit 0.
  - `node --test tools/bramki-przed-push.test.mjs` → tests 66, pass 66, fail 0.
  - `node --test tools/check-frontend-ci-paths.test.mjs` (w src-tauri/frontend-v2) → tests 11, pass 11, fail 0.
  - `node tools/i18n/check-new-code-en.mjs --mode error --base 71d046e13083278fadfc99db270205dfd1a17260` → 0 trafień, 0 ostrzeżeń, exit 0 (4 dodane linie w zakresie, 1 plik).
  - `git diff --check 71d046e13083278fadfc99db270205dfd1a17260` → czysto.
  - `actionlint .github/workflows/frontend-v2.yml` → ok.
- Cargo: nie uruchamiano (zgodnie z planem testów). Natywna aplikacja Tauri nie uruchamiana. Nie tworzono CARGO_TARGET_DIR.
BLOKADY: Brak. Nie pushowano, nie mergowano, nie tworzono PR, `gra/` nietknięte.
RUNDY: 2/10
NASTĘPNY KROK: Final Control (runda 2), ta sama gałąź claude-wip/d5-ci-paths, ten sam zestaw K1–K5. Uwagi 1–3 do rozstrzygnięcia przez Final Control lub orkiestratora; żadna nie blokuje celu tematu.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (uwagi, nie wady blokujące)

1. dyspozycje/… (zakres): `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs` nie jest w allowliście z dispatchu r1. Dopisek r2 rozstrzyga problem OOM przez merge poz. 101 (a798de1) i zmiana jest przez to uzasadniona, ale orkiestrator powinien potwierdzić ją w allowliście tematu albo wydzielić do poz. 101. Oczekiwana decyzja: potwierdzić w dopisku albo zaktualizować allowlistę.
2. tools/bramki-przed-push.map.json (opis `frontend-v2-testy-node`, linia 206): opis mówi, że lista plików jest „ta sama co w frontend-v2.yml, bez tools/check-frontend-ci-paths.test.mjs”. Krok CI (`.github/workflows/frontend-v2.yml`, linie 132–145) tego wykluczenia nie ma, więc lista lokalna i CI różnią się o ten plik. Różnica istnieje przed tym commitem (wykluczenie w `grep -v` jest w bazie 71d046e13), a plik jest uruchamiany w bramce `frontend-ci-sciezki-testy`. Nie blokuje K1–K5. Oczekiwana poprawka (osobny temat, nie ten): doprecyzować opis.
3. Bramka lokalna ustawia tylko READ_PROBE (`CI_PATHS_PROBE_LOG`), a krok CI ustawia też WEB_PINS_PROBE (`tools/check-web-pins-ci.probe.mjs`). K1 wymaga sondy odczytów frontendu, więc to spełnia. Różnica jest odnotowana, bo opis mówi „jak krok CI”. Oczekiwana poprawka (nice to have): albo dopisać zdanie w opisie, że sonda pinów jest poza tą bramką.
4. `NODE_OPTIONS="--import=$(pwd)/tools/..."` w poleceniu mapy: ścieżka z pustą spacją w katalogu repo zepsuje parsowanie NODE_OPTIONS. Nie dotyczy obecnej ścieżki `/home/user/...` ani CI. Nit.
