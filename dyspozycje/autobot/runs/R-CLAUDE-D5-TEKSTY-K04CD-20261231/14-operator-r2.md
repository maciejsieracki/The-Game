# 14-operator-r2 — R-CLAUDE-D5-TEKSTY-K04CD-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b — harnessy run-k04c-units i run-k04d-units zielone; zmiany tekstu z rundy 1, które odwracały zatwierdzone odstępstwa (REJESTR-RUST.md:4233, pozycja 4 D5-41 → D5-44, wariant B; odmiana liczebników), cofnięte. Odstępstwa obsłużone przez tabelę odstępstw z rejestru (k-odstepstwa.mjs), jak K-B.

ZMIANY/COMMIT: 2fa49e36d7a4d74dd4766b876a44a5a2a9ebd2f5 (gałąź claude-wip/d5-k04cd, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04cd; baza r1 781a92dcba).
- Krok 1: `git merge --no-ff origin/rust-port-wip/claude-d5-hkbm-fc` wykonany. Konflikty w 3 plikach rozwiązane: `.github/workflows/frontend-v2.yml` (strona hkbm + dwa wiersze k04c/k04d w formie run-logged.sh), `tools/dom-harness-ci-exceptions.json` (strona hkbm: usunięte k05a, bez wpisów k04c/k04d), `tools/i18n-web-divergence.json` (strona hkbm: trzy wpisy k04c przywrócone). Zmiany z merge obejmują też pliki spoza tematu (gpu3d, tools/**, bramki); wchodzą w ramach kroku 1 dispatchu.
- Krok 2: przywrócone do stanu sprzed r1 (`git checkout 606850b355 --`; hkbm tych plików nie dotykał): `locales/en/ui-city.ftl`, `locales/pl/ui-city.ftl`, `src-tauri/frontend-v2/src/ui/cityPanel/k04c-kultura.ts`, `k04d-kultura.ts`, `tools/i18n-plural-call.test.mjs`, `tools/i18n-plural-odmiana.test.mjs`, `tools/i18n-plural.test.mjs`, `tools/i18n-nazwy-z-kodu.exceptions.json`. Przywrócone dwa wpisy rejestru `k04c-kultura-borderradius-pierscieni` i `k04d-kultura-borderradius-pierscieni-wokol` (kind plural), usunięte w r1.
- Krok 3: w `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs` dodano tabelę `run-k04c-units` (4 wpisy: borderradius-pierscieni, brak-danych-silnika-hak, zamoznosc-rownowaga-w-utrzymaniebaza-w, zamoznosc-w-0-karazero-dalej) i `run-k04d-units` (1 wpis: borderradius-pierscieni-wokol). Oba harnessy: oczekiwany tekst pinu przechodzi przez `applyOdstepstwa` (tekst portu z rejestru) przed porównaniem; dodano kontrolę martwych wpisów (`ods.noDead`). Expectation `kult:brak-religii` zmieniono na pełny tekst pinu (`… — wartości z parametów powyżej.`), bo podciąg nie trafia we wpis rejestru. Wpięte w `.github/workflows/frontend-v2.yml` przez `run-logged.sh` (wcześniej zwykłe wywołanie). Usunięte wpisy k04c/k04d z `dom-harness-ci-exceptions.json` (guard `check-dom-harness-ci` zgłaszał je jako stale exception). Dopisane polecenia w bramce `frontend-v2-harnesy-kb` i wzorce CI w `tools/bramki-przed-push.map.json`.
- Zmiany poza merge w commicie 2fa49e36: `k-odstepstwa.mjs`, `run-k04c-units.mjs`, `run-k04d-units.mjs`, `i18n-web-divergence.json` (przywrócenie 2 wpisów), `dom-harness-ci-exceptions.json`, `bramki-przed-push.map.json`, plus rozwiązane pliki merge i przywrócone pliki tekstowe.
- Poprawki r1 spoza rejestru: brak. Wszystkie zmiany r1 (kult:zasieg, kult:granice, kult:brak-religii, zam:wzor-rownowaga, zam:szczescie-mechanika, en „Radius +N”) dotyczyły wpisów rejestru odstępstw, więc zostały cofnięte do stanu sprzed r1.
- Brak zmian w `gra/` (git diff HEAD -- gra: 0 plików). Brak zmian w `WERSJE.md`. Pliki dodane przez `git add` konkretnych ścieżek, bez `git add -A`.

PRZED/PO (wektory, exit, czas CPU `user`, ta sama maszyna):
- PRZED (781a92dcba, stan r1): run-k04c-units EXIT 0, wektory=84 zielone=84; run-k04d-units EXIT 0, wektory=80 zielone=80; user ok. 1,04 s i 1,07 s.
- PO (2fa49e36d7): run-k04c-units EXIT 0, wektory=85 zielone=85 bledne=0 jsdomErrors=0 (user 1,12 s); run-k04d-units EXIT 0, wektory=81 zielone=81 bledne=0 jsdomErrors=0 (user 1,05 s). Wzrost o 1 wektor na harness to wpis `ods.noDead`.

TESTY (na 2fa49e36d7, lokalnie, bez cargo):
- `npm ci` w src-tauri/frontend-v2 (własny worktree): EXIT 0.
- `node tools/dom-harness/mutate-k04c-units.mjs`: mutacje=37 wykryte=37 niewykryte=0.
- `node tools/dom-harness/mutate-k04d-units.mjs`: mutacje=24 wykryte=24 niewykryte=0.
- `npm run typecheck` (tsc --noEmit): EXIT 0.
- `npm run check`: EXIT 0 (w tym verify-pin-copies, verify-repin-ui3-copies, verify-port-completeness).
- `npm run test:i18n`: EXIT 0.
- `node tools/check-dom-harness-ci.mjs`: EXIT 0 (61 harnessów z CI; 20 poza CI z wpisem). Test `check-dom-harness-ci.test.mjs`: 22/22.
- `node --test` (frontend-v2 tools/*.test.mjs + tools/dom-harness/*.test.mjs): pass 323, fail 0.
- `node --test tools/*.test.mjs` (root tools): pass 769, fail 0. W tym `bramki-przed-push.test.mjs` i `bramki-dlugie.test.mjs` (pass 84, fail 0 dla pary).
- actionlint `.github/workflows/frontend-v2.yml`: EXIT 0.
- `git diff --check` (indeks): czysty.
- Nie uruchamiano: cargo (brak bramek cargo w tym temacie; CARGO_TARGET_DIR nie utworzony), natywnej aplikacji Tauri, push, merge do wip, PR, rerun CI na GitHub.

BLOKADY: brak blokad technicznych.
Uwagi:
1. Dispatch (krok 2) każe przywrócić wyjątki `dom-harness-ci-exceptions.json` do stanu sprzed r1, a krok 3 każe wpiąć harnessy w CI. Guard `check-dom-harness-ci` nie przechodzi, gdy wpis wyjątku dotyczy harnessu wpiętego w CI (stale exception). Wybrano wpięcie (krok 3) i usunięcie dwóch wpisów k04c/k04d z wyjątków. Wpisy rejestru i tabela odstępstw są przywrócone.
2. Zarzut 2 FC r1 (potwierdzenie właściciela dla poz. 44, wariant B, trzy klucze k04c): rozstrzygnięte przez przywrócenie wpisów rejestru zgodnie z decyzją z 2026-12-23 (REJESTR-RUST.md:4233). Nie wymaga nowej decyzji właściciela.
3. Merge wprowadził ok. 380 plików z gałęzi hkbm-fc (m.in. gpu3d, tools/**, bramki). Zgodnie z krokiem 1 dispatchu. Zielone testy powyżej obejmują tools/** i frontend-v2; testów Rust (cargo) nie uruchamiano.
4. Zielony job CI na GitHub nie był sprawdzany (poza zakresem lokalnym).
5. Trailery commita: wg dispatchu `Co-Authored-By: Claude <noreply@anthropic.com>` (nie wariant „Claude Haiku 5.5” z reguł sesji), dosłownie w kolejności z dispatchu.
6. Raport zapisany w worktree jako plik nieśledzony (nie wchodzi do commita, bo commit nie może zawierać własnego SHA).

RUNDY: 2/10 (kolejna runda nie jest potrzebna, jeśli Evaluator zaakceptuje r2).
NASTĘPNY KROK: Evaluator r2 (ten sam ID, ta sama gałąź claude-wip/d5-k04cd, commit 2fa49e36d7); następnie Final Control. Integracja orkiestratora dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO
