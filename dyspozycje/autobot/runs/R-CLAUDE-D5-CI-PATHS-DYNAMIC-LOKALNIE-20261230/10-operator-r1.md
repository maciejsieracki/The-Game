# 10-operator-r1 — R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230
GOAL: Brak ścieżki w paths daje czerwoną bramkę lokalnie, przed pushem.
ZMIANY/COMMIT: tools/bramki-przed-push.map.json (2 pola: opis i polecenie bramki `frontend-v2-testy-node`). Commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-paths, gałąź claude-wip/d5-ci-paths, SHA: patrz wiadomość końcowa operatora (commit tej rundy). Bez zmian w gra/, bez zmian w frontend-v2.yml (mutacja K2 przywrócona, `git status` czysty poza mapą).
TESTY:
- PRZED (pomiar): sama mutacja `src-tauri/src/lib.rs` usunięta z paths frontend-v2.yml (2 wystąpienia) → `node --test tools/check-frontend-ci-paths.test.mjs` ZIELONE (11/11). Luka potwierdzona: lokalna bramka strażnika nie widzi odczytów, a bramka `frontend-v2-testy-node` nie miała sondy.
- PO, K1: bramka `frontend-v2-testy-node` biegnie z `NODE_OPTIONS=--import=<probe>` i `CI_PATHS_PROBE_LOG`, potem `node tools/check-frontend-ci-paths.mjs --dynamic <log>`. Kod wyjścia: wynik testów, a gdy testy zielone, wynik strażnika. Jedno uruchomienie testów (bez drugiego biegu w --pelne).
- PO, K2 (strażnik na prawdziwym logu): `src/controller/saveSlots.test.mjs` pod sondą czyta `src-tauri/src/lib.rs`. Log → strażnik ZIELONY (exit 0). Usunięcie `lib.rs` z paths (w obu miejscach) → CZERWONO, exit 1: `read outside paths: src-tauri/src/lib.rs (read by src/controller/saveSlots.test.mjs)`. Przywrócenie → ZIELONO (exit 0).
- PO, K2 na pełnej bramce: NIE ZROBIONO (bramka pełna jest czerwona z innego powodu, patrz niżej).
- PO, K3 (czas): pełna bramka `frontend-v2-testy-node` z sondą: 3 min 58 s real (testy ok. 238 s w sumie node --test, 85 367 wpisów sondy). Nie dublowana: strażnik jest w tej samej bramce, nie jako drugi bieg. Bramka pozostaje długa (`szybka: false`, tylko --pelne).
- PO, K4: pusty log → strażnik exit 1 (`no reads outside frontend-v2 recorded`); brak logu → exit 1 (`probe log missing`). Zweryfikowane na prawdziwych skryptach.
- PO, K1/K3 — PROBLEM (blokada): pełna bramka z sondą kończy się CZERWONO: wynik testów 809 pass / 1 fail. Padł `src/main.newgame-error.test.mjs` (SIGABRT, `FATAL ERROR: Ineffective mark-compacts near heap limit ... JavaScript heap out of memory`, po ok. 136 s). Strażnik sam w sobie: `checkLog` 113 odczytów, 0 niepokrytych, ok.
  Diagnoza (pomiary, wszystkie na tym samym pliku testu):
  - bez sondy: ZIELONO (21/21, 79 s), 1 próba;
  - z pełną sondą: CZERWONO (OOM), 2 próby (w tym w pełnej bramce);
  - z sondą, ale z wyłączonym zapisem logu (same owijki fs): CZERWONO (OOM), 1 próba;
  - z sondą, bez owijki Module._extensions (tylko fs): CZERWONO (OOM), 1 próba;
  - z sondą, `--max-old-space-size=6144`: ZIELONO (21/21), 1 próba.
  Wniosek: owijki funkcji fs z probe.mjs (nie zapis logu) same podnoszą zużycie sterty w tym jednym pliku testu, który już jest na granicy domyślnego limitu (~8 GB). Probe jest tak samo w CI, więc CI może być na granicy; nie ustalono, czy CI jest czerwone. Nie zmieniano probe ani testu (poza allowlistą tematu).
- Pozostałe bramki K5: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 706/706 pass; `node --test tools/bramki-przed-push.test.mjs` → 66/66 pass (po zmianie mapy); `tools/i18n/check-new-code-en.mjs --mode error --base 71d046e13…` → 0 trafień, exit 0; `git diff --check 71d046e13…` → czysto; `actionlint .github/workflows/frontend-v2.yml` → ok (plik niezmieniony).
- Artefakt pomocniczy poza repo: pomiary z probe-*.mjs w scratchpad (nie commitowane).

BLOKADY:
1. Pełna bramka `frontend-v2-testy-node` jest czerwona lokalnie: OOM `src/main.newgame-error.test.mjs` pod owijkami sondy. To nie jest błąd ścieżek. Bez tej decyzji nie da się uzyskać zielonej pełnej bramki z sondą i nie da się domknąć K2 na pełnej bramce ani K5 po stronie "zielono".
2. Pole `narzedzia` nie zmienione; `mktemp`, `wc`, `find` to standard coreutils.
3. Gałąź nie jest pushowana, PR nie tworzony, deploy nie wykonany.

RUNDY: 1/10 (BLOCK, wymaga decyzji właściciela, nie wyczerpano limitu)
DECISION_REQUIRED (propozycje, wybór należy do właściciela):
- A: w poleceniu bramki dodać `NODE_OPTIONS` z `--max-old-space-size=6144` przed sondą. Zielone lokalnie, ale odbiega od kroku CI (CI nie ma limitu). Odchylenie trzeba opisać w `opis`.
- B: naprawić przyczynę OOM pod sondą (owijki fs w check-frontend-ci-paths.probe.mjs albo zużycie sterty w src/main.newgame-error.test.mjs). To osobny temat: w planie jest już D5-101 FRONT-TEST-OOM. Wtedy K1 i K2 na pełnej bramce domykają się bez zmian w mapie.
- C: zostawić bramkę jak jest (czerwona przy OOM) i zaakceptować fałszywą czerwień do czasu B.
Rekomendacja operatora: B, z A jako doraźnym obejściem, jeśli B nie wejdzie w tym temacie.

NASTĘPNY KROK: Decyzja właściciela A/B/C. Po wyborze: Evaluator (ten sam temat, ta sama mapa), potem pełny pomiar K2 na bramce i ponowny pomiar czasu.
DEPLOY/PUSH: NIE WYKONANO
