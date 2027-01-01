# 20-obrona-r3 — R-CLAUDE-D5-TEKSTY-K04CD-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b (orkiestrator): harnessy run-k04c-units i run-k04d-units zielone przez tabelę odstępstw z rejestru (poz. 44, REJESTR-RUST.md:4233), wpięte w CI. Runda 3: obrona względem zarzutów Evaluatora r3 (pkt 1–4); korekta liczb i komentarza pinu, bez zmian w logice harnessów.
ZMIANY/COMMIT: worktree tematu `claude-wip/d5-k04cd`, baza 4c80747fd643c0177cc89a264a89115cd578ce25. Zmienione pliki (allowlista, `git add` konkretnych plików, bez `git add -A`):
- `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs` (linia 4: pin w komentarzu 9b019a7d8 → 07d2fbd72; zarzut 2);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-TEKSTY-K04CD-20261231/16-obrona-r2.md` (dopisek korekty liczb w pkt 4; zarzut 1);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-TEKSTY-K04CD-20261231/18-operator-r3.md` (korekta liczb w TESTY; zarzut 1);
- `dyspozycje/autobot/runs/R-CLAUDE-D5-TEKSTY-K04CD-20261231/20-obrona-r3.md` (ten raport).
Nie zmieniano: kod harnessów i logika tabeli, `i18n-web-divergence.json`, `gra/`, WERSJE.md, workflowy CI. Pełny SHA commita: patrz pole `commit` w StructuredOutput.

## Odpowiedzi na zarzuty Evaluatora r3

1. PRZYJMUJĘ — liczby w 16 i 18 były nieaktualne dla commita 4c80747. Naprawa: dopisek korekty w `16-obrona-r2.md` (pkt 4) i w `18-operator-r3.md` (TESTY), z podaniem stanu przed dopisaniem pliku 18 i stanu bieżącego. Dowód (pomiar w worktree, HEAD = 4c80747):
   - `git diff --name-only 41ff601ac5 HEAD | wc -l` = 16 (w katalogu runu 9: 00, 10, 11, 12, 13, 14, 15, 16, 18; poza runem 7: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json`, `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs`, `.../run-k04c-units.mjs`, `.../run-k04d-units.mjs`, `src-tauri/frontend-v2/tools/i18n-web-divergence.json`, `tools/bramki-przed-push.map.json`). Wszystkie w allowliście.
   - `git diff --name-only 606850b355 HEAD | wc -l` = 391 (przed dopisaniem pliku 18 było 390).
   - Cytat po poprawce, `16-obrona-r2.md` pkt 4: „Korekta r3 (zarzut Evaluatora r2, pkt 1): liczby „15 plików (8 w katalogu runu)” i „390” dotyczą stanu przed dopisaniem pliku `18-operator-r3.md` (commit 07a2d80a81). … = 16 plików (9 w katalogu runu, 7 poza nim); … = 391 plików.”
   - `git diff --check` w worktree: rc=0.

2. PRZYJMUJĘ — komentarz w `k-odstepstwa.mjs:4` podawał pin 9b019a7d8. Naprawa: ujednolicono do 07d2fbd72, zgodnie z dispatchem (K1) i raportem 15-evaluator-r2. Dowód:
   - `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs:4`: „Harness porównuje wyjście pinu (`gra/src/ui/cityPanel.ts`, pin 07d2fbd72) z portem.”
   - `git grep 9b019a7d8` w pliku `k-odstepstwa.mjs` zwraca 0 trafień (grep rc=1 dla tego pliku po poprawce).
   - `git show 07d2fbd72:gra/src/ui/cityPanel.ts` istnieje (pin rozwiązuje się lokalnie).
   - `node --check src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs`: syntax ok (zmiana tylko w komentarzu).
   - Uwaga zakresu: `git show 9b019a7d8:gra/src/ui/cityPanel.ts` różni się od `07d2fbd72`, więc zmiana pinu w komentarzu jest merytorycznie potrzebna, nie kosmetyczna. Poza tym plikiem `9b019a7d8` występuje w `tools/i18n-web-divergence.json:1562` (`reason` wpisu z 2026-12-25 o „hex”, historyczne odwołanie do pinu tego wpisu). Nie jest to komentarz harnessu K-series, nie zmieniano go; ewentualna zmiana wymagałaby decyzji nad wpisem rejestru (patrz pkt 3).

3. DO DECYZJI CZŁOWIEKA — zarzut dotyczy intencji co do brzmienia 90 wpisów `reason` w `src-tauri/frontend-v2/tools/i18n-web-divergence.json`, których klucze nie należą do k04c/k04d, a które zmienił merge hkbm-fc. Wytwór nie rozstrzyga, czy zmiany mają zostać cofnięte, bo dispatch r2 (pkt 2) nakazuje przywrócić do stanu sprzed r1 tylko wpisy i liczniki k04c/k04d, a nie cały plik. Pomiar: `git diff --numstat 606850b355 HEAD -- src-tauri/frontend-v2/tools/i18n-web-divergence.json` = 186 dodanych / 97 usuniętych linii; `git diff 606850b355 HEAD` zawiera 99 linii `+ "reason"`. Nie zmieniano pliku w tej rundzie (zgodnie z pkt 4 FC r2 i 18-operator-r3.md, pkt 4). Decyzja: Final Control albo właściciel, czy przywrócić brzmienie sprzed merge dla kluczy spoza k04c/k04d. Nie blokuje K1–K4 tematu.

4. PRZYJMUJĘ (jako blokadę integracji, nie jako wadę tej rundy) — 45 plików `.rs`/`Cargo*` z merge hkbm-fc nie ma bramki cargo na scalonym SHA ani dowodu z gałęzi hkbm-fc. Nie naprawiono tego w tej rundzie: runda dotyczy dokumentów i komentarza, a bramka cargo wymaga scalonego SHA, czyli kroku integracji, oraz prywatnego CARGO_TARGET_DIR, którego nie utworzono. Blokada pozostaje otwarta i jest zapisana w `18-operator-r3.md` (BLOKADY) i `16-obrona-r2.md` (pkt 5). Dowód zakresu: `git diff --name-only 781a92dcba 2fa49e36d7 | grep -E '\.rs$|Cargo' | wc -l` = 45 (z raportu 18-operator-r3.md, TESTY). Przed READY_FOR_DEPLOY: bramki cargo na scalonym SHA albo dowód z hkbm-fc dla tych 45 plików.

## TESTY

- Pomiary liczb po korekcie: patrz odpowiedź 1 (16 / 9 / 7 / 391).
- `node --check` zmienionego `k-odstepstwa.mjs`: syntax ok.
- `git diff --check` (worktree): rc=0.
- Harnessy run-k04c-units, run-k04d-units, mutacje i testy CI NIE były ponownie uruchamiane w tej rundzie: zmiana w kodzie to wyłącznie komentarz (plus dokumenty). Ostatnie wyniki z rundy 2 (16-obrona-r2.md, pkt 3): run-k04c 85/85, run-k04d 81/81, mutacje k04c 37/37 i k04d 24/24 wykryte, check-dom-harness-ci ok (61 plików z CI), testy tools 84 i 34 pass.
- Cargo: NIE uruchomiono; nie utworzono CARGO_TARGET_DIR, nic do usunięcia.

## BLOKADY

- Blokada integracji (odpowiedź 4): bramki cargo na scalonym SHA dla 45 plików `.rs`/`Cargo*` z hkbm-fc. Otwarta.
- Decyzja człowieka (odpowiedź 3): brzmienie 90 wpisów `reason` spoza k04c/k04d w `i18n-web-divergence.json`. Nieblokująca dla K1–K4.
- Brak blokad technicznych w zakresie tematu.

## RUNDY

3/10 (r1: FAIL; r2: obrona; r3: obrona względem zarzutów Evaluatora r3, korekty dokumentów i komentarza).

## NASTĘPNY KROK

Evaluator r3 weryfikuje commit tej rundy (pkt 1 i 2: dowody liczb i pinu; pkt 3: status DO DECYZJI CZŁOWIEKA; pkt 4: otwarta blokada integracji). Po PASS: Final Control r3. Integracja orkiestratora dopiero po Final Control; przed READY_FOR_DEPLOY bramki cargo na scalonym SHA.

## DEPLOY/PUSH: NIE WYKONANO
