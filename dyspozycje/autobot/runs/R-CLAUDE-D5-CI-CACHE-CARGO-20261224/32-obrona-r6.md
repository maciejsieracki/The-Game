# 32-obrona-r6 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Odpowiedzieć na zarzuty 1–7 Evaluatora rundy 6 (zlecenie obrony) i naprawić zarzuty uznane za trafne (3, 4), bez zmiany kroków, pakietów, progów, `timeout-minutes`, `permissions` i wyzwalaczy. Zarzuty 2, 3 (literalne N1) i 7 wymagają decyzji właściciela lub Final Control i nie są rozstrzygane tutaj.
ZMIANY/COMMIT: allowlista. Zmienione pliki:
- `.github/scripts/apt-install.sh`: nagłówek, punkt 1 (linie 10–12) — opis `timeout --kill-after=10` (SIGTERM po APT_FAST_SECONDS, SIGKILL 10 s później; etap do APT_FAST_SECONDS + 10 s). Kod bez zmian.
- `.github/scripts/apt-install.test.sh`: linia 28 (komentarz) i 29 — limit `APT_FAST_SECONDS` w `run()` z 1 na 2 s.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/32-obrona-r6.md` (ten raport).

Baza: 70fe1549e26e4cba4f6ea20ea50d9279b1d384e3. Nowy commit na gałęzi `claude-wip/d5-ci-cache` w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-cache`; SHA w polu `commit` odpowiedzi strukturalnej (raport nie zawiera własnego SHA). Commit 70fe1549e nie został zmieniony. Nie zmieniono: `gra/`, `WERSJE.md`, workflow, `tools/`, progi, `timeout-minutes`, `permissions`, wyzwalacze. Nie dodano plików innych etapów. Nie użyto `git add -A`.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — brak ustaleń do naprawy w rundzie 6; bez zmiany kodu z tego tytułu. Zarzut 1 sam stwierdza brak ustaleń wymagających poprawki. Uwagi P1, P2, N1–N6 nie wymagają zmian; bramki po zmianach są zielone (sekcja TESTY).

2. DO DECYZJI CZŁOWIEKA — konflikt instrukcji, nie wada kodu. Fakty:
- `git show -s --format=%B 70fe1549e` zawiera dwie linie: `Co-Authored-By: Claude <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`.
- `00-dispatch.md`, sekcja BRAMKI: „Trailer commitu wyłącznie »Co-Authored-By: Claude <noreply@anthropic.com>«”.
- Ta sama sekcja dispatchu dla obrony (ETAP COMMIT) wymaga obu linii: `Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: …`.
- Instrukcje atrybucji sesji tej rundy wymagają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linii `Claude-Session: …`.
- Zmiana trailerów w 70fe1549e wymagałaby przepisania commita (nowy SHA) i decyzji właściciela; nie wykonano jej.
- Nowy commit obrony niesie trailery wg instrukcji atrybucji sesji (Haiku 5.5 + Claude-Session). Różni się to od dosłownego zapisu dispatchu; rozstrzygnięcie do potwierdzenia przez FC.

3. PRZYJMUJĘ (poprawka nagłówka) — `apt-install.sh:10–12` opisuje teraz, że SIGTERM przychodzi po APT_FAST_SECONDS, a `--kill-after=10` wysyła SIGKILL 10 s później, więc etap trwa najwyżej APT_FAST_SECONDS + 10 s (kod: `apt-install.sh:29–30`). Literalne N1 („najwyżej APT_FAST_SECONDS na krok”) pozostaje w tym sensie niespełnione, gdy apt ignoruje SIGTERM. Usunięcie `--kill-after` domknęłoby limit do APT_FAST_SECONDS, ale wtedy apt ignorujący SIGTERM zawiesza job aż do `timeout-minutes` zamiast przełączyć serwer. Wybór między dokumentacją a usunięciem opcji zostawiam FC (BLOKADY).

4. PRZYJMUJĘ — przypadek „fast” w `apt-install.test.sh:29` ma `APT_FAST_SECONDS=2` (było 1; komentarz w linii 28). Stuby kończą się w milisekundach, więc 2 s usuwa ryzyko fałszywego czerwienia na przeciążonym runnerze. Przypadki `slow-update` i `slow-download` (`sleep 5` pod Azure) nadal przekraczają limit, więc nadal wykrywają usunięcie `timeout`. Wynik: `apt-install: all tests pass`, exit 0.

5. ODRZUCAM jako zarzut do tej rundy — stan faktyczny jest prawdziwy, ale poza zakresem rundy 6. `00-dispatch.md`, sekcja RUNDA 6: „Poza zakresem: ten sam krok w frontend-v2.yml (poz. 52).” Sprawdzenie: `grep -rn -- '--with-deps' .github/` daje tylko `.github/workflows/frontend-v2.yml:131` (`npx playwright install --with-deps chromium`) oraz komentarze w `.github/scripts/playwright-deps.sh:6,9`. `.github/workflows/rust-engine.yml:49` ma tylko `sudo apt-get clean || true`, bez instalacji pakietów. Krok web-compare w `rust-renderer.yml` nie ma już `--with-deps` (P1). Objęcie poz. 52 zakresem należy do właściciela.

6. PRZYJMUJĘ — stan faktyczny; poprawki kodu nie ma, a dowodu nie da się wytworzyć bez pushu, który wykonuje dział (K7). Sprawdzenie tylko do odczytu (`gh api repos/maciejsieracki/The-Game/actions/runs?head_sha=70fe1549e26e4cba4f6ea20ea50d9279b1d384e3`, bez rerunów), stan z chwili zapytania: actionlint 51581401319 — success; Rust renderer 51581401192 — in_progress (krok „Install Chromium”, P1, jeszcze bez wyniku); Rust engine 51581401167 — in_progress; Tauri gpu3d 51581401152, cargo guard 51581401111, rust lint 51581401161, MSRV 51581401206, code language 51581401218, Tauri Windows 51581401121 — queued; Frontend v2 51581401110 i Bridge contract 51581401108 — in_progress. Nie czekałem na wyniki.

7. DO DECYZJI CZŁOWIEKA — nie utworzyłem `28-operator-r6.md`. `00-dispatch.md`, sekcja RUNDA 6, mówi: „Rolę Operatora wykonał dział”. Plik napisany w imieniu Operatora byłby fabrykacją. Katalog `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/` nie zawiera pliku 28 (ostatni: `27-evaluator-r5.md`). Czy dział dostarcza raport operatora rundy 6, rozstrzyga właściciel lub FC.

TESTY (po zmianach, w worktree, przed commitem i po nim):
- `bash .github/scripts/apt-install.test.sh` → `apt-install: all tests pass`, exit 0.
- `shellcheck .github/scripts/apt-install.sh .github/scripts/playwright-deps.sh .github/scripts/apt-install.test.sh` → exit 0.
- `actionlint -no-color .github/workflows/*.yml` → exit 0.
- `git diff --check` → exit 0.
- `node --test`: cargo-locked-check 18/18; rust-lint-coverage 13/13; msrv-spojnosc 11/11; cargo-lock-wersje 9/9; i18n/check-new-code-en 60/60 (wszystkie pass, 0 fail).
- `git diff | grep '^+' | grep -P '[^\x00-\x7F]'` → brak; nowe komentarze po angielsku.
- `tools/i18n/check-new-code-en.mjs --base 70fe1549e --head <SHA nowego commita> --mode error`: uruchomiony po commicie; wynik podany w polu summary odpowiedzi strukturalnej (raport nie może zawierać własnego SHA).
- Cargo nie uruchamiano: brak zmian w kodzie Rust; `CARGO_TARGET_DIR` nie powstał, nic do usunięcia.
- Nie uruchamiano natywnej aplikacji Tauri ani `npm` (brak zmian we frontendzie).
- Mutacji nie wykonano: zmiana testu to wyłącznie wartość limitu, a przypadki wolnego serwera nadal przekraczają 2 s (`sleep 5`).

BLOKADY:
- Zarzut 2: trailery 70fe1549e wymagają decyzji FC (przepisanie commita zmieniłoby SHA); trailery nowego commita wg instrukcji sesji.
- Zarzut 3: literalne N1 przy `--kill-after` — decyzja FC: dokumentacja (wykonana) albo usunięcie opcji (ryzyko zawieszenia joba przy ignorowanym SIGTERM).
- Zarzut 5: zakres poz. 52 (`frontend-v2.yml:131`) — decyzja właściciela.
- Zarzut 6: dowód CI dla kroku „Install Chromium” wymaga zakończenia runu 51581401192 po pushu przez dział; agenci nie pushują i nie robią rerunów (K7).
- Zarzut 7: raport operatora rundy 6 — decyzja właściciela lub FC.

RUNDY: 6/6. Po tej rundzie nie ma kolejnych bez zgody właściciela (`00-dispatch.md`, sekcja RUNDA 6).
NASTĘPNY KROK: Evaluator (weryfikacja poprawek z zarzutów 3 i 4 oraz trailerów nowego commita), następnie Final Control; decyzje 2, 3, 5, 7 do właściciela lub FC; dowód CI (zarzut 6) po pushu przez dział.
DEPLOY/PUSH: NIE WYKONANO
