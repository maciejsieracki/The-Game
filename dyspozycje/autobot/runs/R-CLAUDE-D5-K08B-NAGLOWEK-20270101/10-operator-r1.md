STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-K08B-NAGLOWEK-20270101
GOAL: Poz. 244: nagłówek skryptu verify-k08b-copies wymienia tylko partie rail|title, a skrypt ma 4 partie (uwaga z poz. 212). Opis w nagłówku i w README narzędzi ma zgadzać się z kodem.

ZMIANY/COMMIT:
- COMMIT: 502d9b375b2dd2f6be4cc9039c79b9e4b7bb9dbe (gałąź claude-wip/d5-k8hd, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8hd, baza 1ac0af7506).
- Plik: src-tauri/frontend-v2/tools/dom-harness/verify-k08b-copies.mjs, 2 wiersze dodane / 1 usunięty, tylko komentarz nagłówka:
  - linia 16: usage `[--batch rail|title]` -> `[--batch rail|title|owned|purchase]`;
  - linia 17 (nowa): mapowanie domyślnej partii i plików (default rail; batches = BATCHES w k08b-subs.mjs).
- Kod skryptu nie zmieniony (diff tylko komentarz).
- Źródło prawdy partii (K1, plik:linia): tools/dom-harness/k08b-subs.mjs:17 BATCH_RAIL file 'k08b-rail.ts'; :35 BATCH_TITLE 'k08b-title.ts'; :49 BATCH_OWNED 'k08b-owned.ts'; :80 BATCH_PURCHASE 'k08b-purchase.ts'; :108 `BATCHES = [BATCH_RAIL, BATCH_TITLE, BATCH_OWNED, BATCH_PURCHASE]`; :111-113 batchByName (`k08b-${name}.ts`, nieznana partia -> throw).
- Inne miejsca sprawdzone: tools/README.md (root) oraz README narzędzi frontend-v2 nie wymieniają partii K08B (brak trafień) — bez zmian. Workflow ZADANIA-DZIALOW.md poz. 244 to opis tematu, nie zmieniany (poza allowlistą). tools/bramki-przed-push.map.json:817-820 już wymienia cztery partie — zgodne.

NIE ZMIENIONE, ZGŁOSZENIE DO DECYZJI ORKIESTRATORA (poza allowlistą tematu):
1. tools/dom-harness/gen-k08b-port.mjs:9 (usage) i :10 (opis `--batch title`) — ta sama nieaktualna lista `rail|title` w komentarzu nagłówka generatora. Generator używa batchByName (:28), więc przyjmuje 4 partie. Do osobnego poprawienia, jeśli allowlista zostanie rozszerzona.
2. verify-k08b-copies.mjs:32 — komunikat usage w console.error nadal mówi `rail|title`. To kod (nie komentarz), zmiana stderr byłaby zmianą zachowania, więc zostawiono zgodnie z K2.

TESTY:
- Pomiar PRZED (baza 1ac0af7506, po npm ci w src-tauri/frontend-v2 własnego worktree, EXIT 0): verify-k08b-copies --pin-dir <git archive 9b019a7d8 gra/src/ui/cityPanel.ts> --batch rail|title|owned|purchase -> EXIT 0 ×4 (rail: TEXT 6, SUBS 7, COVER 6, EXPORT 6, ORPHAN 0, fails 0; owned: blocks 2, ORPHAN 0, fails 0).
- Pomiar PO (commit 502d9b375b): te same 4 polecenia -> EXIT 0 ×4, "verify-k08b-copies: OK". Wynik identyczny (skrypt nie zmienił zachowania).
- Czas: gate tekstowa, nie mierzono czasu CPU (brak różnicy w kodzie; K2 dotyczy wyniku, nie czasu).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 247, pass 242, fail 0, skipped 5, EXIT 0 (korekta w obronie r2: wcześniej podana liczba 955/955 nie potwierdzona; wynik zmierzony ponownie w obronie r2).
- git diff --check: czysty (EXIT 0), przed i po commicie.
- Bramka języka: tools/i18n/check-new-code-en.mjs --base 1ac0af7506 --head HEAD -> EXIT 0, 0 trafień, 2 linie w zakresie, 1 plik, own commits 1. (Pierwsza próba bez --base wymaga podania bazy; to nie błąd kodu.)
- Cargo: nieuruchomiane (zmiana tylko komentarza w .mjs; brak bramek cargo), brak CARGO_TARGET_DIR do usuwania.
- Natywna aplikacja Tauri: nie uruchamiana.

BLOKADY: brak. Poza zakresem tematu: pozycje 1-2 powyżej (gen-k08b-port.mjs, komunikat usage w kodzie).

RUNDY: 1/10 (zużyte 1; ostatni werdykt: brak, runda operatora)
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje commit 502d9b375b względem K1-K3 i allowlisty; następnie Final Control. Decyzja orkiestratora: czy rozszerzyć allowlistę o gen-k08b-port.mjs (pozycja 1).
DEPLOY/PUSH: NIE WYKONANO
