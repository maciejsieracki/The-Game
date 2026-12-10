STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-B5-AND-SWEEP-B7-Q1
GOAL: (1) merge B5 (5c924c699) do B7 (ebfb05805) na kandydacie; (2) bramki headless; (3) sweep battle-* baza vs zintegrowany; (4) build testowy poza repo.
ZMIANY/COMMIT: merge --no-ff 5c924c699 w ebfb05805 -> HEAD fb72ee0f0 (merge-tree: 0 konfliktow; diff vs ebfb05805: 5 plikow, +201/-3, w tym gra/src/battle/battleScene.ts oraz gra/tools/battle-manual-q90-player-no-doctrine-test.cjs). Commit tego raportu nad fb72ee0f0. Praca w detached HEAD worktree wf_2c7a0731-0c3-1; galezi autobot-wip/INTEG-B7B5-r1 NIE utworzono; brak push, brak deployu.
TESTY:
- npx tsc --noEmit (gra/): rc=2, 1 blad: src/ui/eventViewport.ts(38,24) TS2488 (znany dlug bazy, dozwolony przez dispatch).
- Headless, node tools/<t>.cjs, rc (timeout 120 s, chyba ze zaznaczono):
  logic-test 0; tech-tree-test 0; research-test 0; unit-replace-test 0; unit-replace-archer-slinger-test 0; unit-replace-army-multi-select-test 0; unit-replace-full-cost-test 0; unit-replace-multitype-walk-test 0; unit-replace-promotion-table-test 0; combat-test 0; unit-power-test 0; unit-power-sort-test 0; units-battle-rules-data-test 0; battle-engagement-lock-test 0; battle-engagement-lock-mutation-test 0; battle-cavalry-melee-exception-test 0; battle-cavalry-melee-exception-mutation-test 0 (przy 120 s rc=124; ponowiono z limitem 580 s: rc=0, "OK ... 5 mutacji wykrytych"); battle-hybrid-salvo-test 0; battle-hybrid-salvo-mutation-test 0; battle-siege-machines-walls-test 0; battle-siege-machines-walls-mutation-test 0; battle-first-strike-stop-hint-test 0; battle-skip-equals-auto-resolve-test 0 (przy 120 s rc=124; ponowiono z limitem 580 s: rc=0, "42 ok, 0 fail; CZESC B: DONE", ok. 221 s); flank-penalty-explicit-six-units-test 0; rear-penalty-explicit-six-units-test 0; wiki-rules-text-guard-test 0; wiki-no-dev-keys-guard-test 0; battle-manual-q90-player-no-doctrine-test 0 ("passed").
- Natural (rc=0, bez linii PASS/FAIL, wypisuja JSON FINAL):
  battle-natural-chariot-r5-test: FINAL finished=false, round 5. Rydwan: runda 3 zwarcie z Horseman hp 48->40; runda 4 zwarcie hp 32->32 (zero obrazen); runda 5 start kolejnego zwarcia (hpBefore 32). Kryterium werdyktu nie jest drukowane przez skrypt: NIE ZMIERZONO werdykt PASS/FAIL.
  battle-natural-near-range-r6-test: FINAL round 4; strzelec pos [31,75] ammo 11 range 3; cel pos [34,75] hp 38; busy=false. Kryterium werdyktu nie jest drukowane: NIE ZMIERZONO werdykt PASS/FAIL.
  Oba zglaszaja 3x "Unexpected token '<'" w polu errors (prawdopodobnie odpowiedzi HTML; w logu proxy wpisy android.clients.google.com 403). Przyczyna NIE ZBADANA w tej rundzie.
- PELNY SWEEP battle-* (~88 plikow, w tym *-live i *-browser) na obu drzewach: NIE ZMIERZONO. Ta runda wykonala 27 gate headless; sweep przegladarkowy nie byl uruchomiony. Tabela plik | rc baza | rc zintegrowany: nieuzupelniona.
- Build testowy vite do /home/user/vb-b7-out: NIE ZMIERZONO (nie uruchomiony).
Logi: /tmp/claude-0/b7sweep/ (wlasny katalog).
BLOKADY: (a) pelny sweep przegladarkowy i tabela baza vs zintegrowany — NIE ZMIERZONO; (b) build vite — NIE ZMIERZONO; (c) werdykty natural-chariot-r5 i natural-near-range-r6 — skrypty nie wypisuja PASS/FAIL, kryterium do ustalenia przez orkiestratora; (d) brak galezi autobot-wip/INTEG-B7B5-r1.
RUNDY: 1/5 (brak FAIL; sweep do zrobienia w kolejnej rundzie).
NASTEPNY KROK: runda 2 (Operator): sweep battle-* przegladarkowy na obu drzewach (CHROME_PATH=/usr/bin/google-chrome, szeregowo, timeout 120 s, nohup dla przebiegow >590 s), build vite do poza repo, ustalenie kryterium natural-*, zbadanie "Unexpected token '<'".
DEPLOY/PUSH: NIE WYKONANO
