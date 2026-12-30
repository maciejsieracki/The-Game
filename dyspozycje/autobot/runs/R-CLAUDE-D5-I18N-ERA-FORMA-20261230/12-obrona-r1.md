STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ERA-FORMA-20261230
GOAL: W EN i PL numer epoki bez nazwy ma jedną formę zgodną z PL („Epoka 3”), bez podwójnej etykiety (E1-E4 z dispatchu).
ZMIANY/COMMIT: commit 01e4d28867 (branch claude-wip/d5-era-forma, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-era-forma). Allowlista zachowana. Zmieniony tylko plik: src-tauri/frontend-v2/tools/dom-harness/i18n-era-forma.test.mjs. Bez zmian w gra/ i locales/. Brak zmian w k06b-kolejki.ts, locales i i18n-resztki-46 (próba naprawy zarzutu 2 została cofnięta, patrz niżej). Ten raport nie zmienia produkcyjnego kodu.
TESTY:
- KOD-EN (`node tools/i18n/check-new-code-en.mjs --base 1382b18a67cc95356b895a59ea1ba06e91f236c4`): przed poprawką EXIT 1 (3 trafienia), po poprawce EXIT 0, „0 hit(s)”, 159 linii w zakresie.
- i18n-era-forma.test.mjs: 5/5 zielone (po rewrite, na zcommitowanym drzewie).
- Pełny node --test (glob tools/dom-harness/*.test.mjs + src/*/*.test.mjs): 475/475, EXIT 0. Uwaga: to nie jest dokładnie „105 plików” z dispatchu, tylko mój glob.
- typecheck, typecheck:harness, test:i18n, harness:i18n, harness:i18n:mutate, harness:newgame: EXIT 0.
- check (wszystkie podkomendy, w tym verify-repin-r4-exclusions: 2304 wyłączeń, niezgodnych=0, verify-port-completeness): EXIT 0.
- harness:repin-ui2c, ui2e, ui3b, ui3c, ui3d: EXIT 0. Uruchomione z --web-dir = archiwum `git archive 9b019a7d8 gra` (pin web z dispatchu; ui2c w usage podaje origin/main, użyłem pinu 9b019a7d8 dla wszystkich pięciu).
- git diff --check (HEAD~1..HEAD) i git diff --check: EXIT 0.
- Mutacja E3: buildingAdapter.ts:92 fallback zmieniony z `k01a-fundament-epoka` na `bar-epoka` → 2 testy czerwone, 3 zielone; plik przywrócony (git status czysty dla pliku źródłowego).
- Cargo nie było użyte w tej rundzie (brak bramek cargo), katalog .target nie powstał.
BLOKADY: zarzut 2 (k06b-kolejki) wymaga decyzji właściciela/działu, patrz odpowiedź 2. Nie ma innych blokad.
RUNDY: 1/10. Dispatch: rundy 1–5 haiku medium, 6–10 sonnet medium.
NASTĘPNY KROK: decyzja działu w sprawie k06b-kolejki.ts:419 i :460 (patrz odpowiedź 2). Po decyzji Evaluator r2 albo Operator r2 z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY
1. PRZYJMUJĘ — Zarzut trafny. Trzy polskie znaki w nowym pliku src-tauri/frontend-v2/tools/dom-harness/i18n-era-forma.test.mjs (komentarz linia 3, komentarz linia 21, nazwa testu linia 55) przepisane po angielsku w commicie 01e4d28867. Dowód: `check-new-code-en.mjs --base 1382b18a67cc95356b895a59ea1ba06e91f236c4` daje „new-code-en: 0 hit(s)” i EXIT 0. Raport operatora (EXIT 0, 0 trafień) był zgodny z tym, co pokazywała bramka na poziomie working tree; committed diff dawał 3 trafienia, co potwierdziłem.
2. DO DECYZJI CZŁOWIEKA — Usterka jest realna, ale naprawa koliduje z zamrożoną kopią weba, a dispatch nie daje na to wyjątku.
   Dowód usterki (kod działa, bez zmian): k06b-kolejki.ts:419 `const eraName = EPOCH_NUMBER_TO_NAME[epoch] ?? \`${t('k06b-kolejki-epoka')} ${epoch}\`;` i :460 `t('k06b-kolejki-jeszcze-zablokowane-epoka-eran', { eraName: ... })`. PL: „Jeszcze zablokowane (epoka Epoka 4)”, EN: „Still locked (Era 4 era)”.
   Dowód, dlaczego nie naprawiłem: (a) blok k06b (9020-9162) jest bajtowo sprawdzany względem pinu 9b019a7d8. Gdy zmieniłem linię 419 na `EPOCH_NUMBER_TO_NAME[epoch];`, `npm run check` padł: „KBLOK CONTENT k06b EXIT 1 … pin='  const eraName = EPOCH_NUMBER_TO_NAME[epoch] ?? `Epoka ${epoch}`;' port='  const eraName = EPOCH_NUMBER_TO_NAME[epoch];'”. (b) Web ma tę samą formę: gra/src/ui/cityPanel.ts:6237 i :8768 `?? \`Epoka ${epoch}\``, gra/src/ui/cityPanel.ts:8804 `Jeszcze zablokowane (epoka ${eraName})`. Dlatego zmiana wymaga albo rozszerzenia listy transformacji pinu (decyzja o odstępstwie od weba), albo wyjątku działu. Dispatch wymienia tylko dwa wyjątki (k05b-karty:176 i techDiscoveryNotice), a k06b tam nie ma.
   Zrobione: próba cofnięta (git checkout k06b-kolejki.ts, obu locales i i18n-resztki-46.test.mjs); nic z tej próby nie jest w commicie.
   Opcje dla działu: (A) wyjątek jak k05b: forma zostaje zgodna z webem, do odnotowania w dopisku; (B) zmiana portu z rozszerzeniem listy transformacji pinu i nowymi kluczami num-form (propozycja: k06b-kolejki-jeszcze-zablokowane-epoka-num = „Jeszcze zablokowane (epoka { $n })” / „Still locked (era { $n })”, analogicznie podgląd). Rekomendacja Operatora: (B), bo GOAL mówi o każdym miejscu, a E2 nie przewiduje wyjątku dla k06b.
   Dodatkowo do decyzji: test k05b (`k05bNum`) pinuje obecną formę „Era: era 4” / „Epoka epoka 4” jako udokumentowany wyjątek. Po decyzji działu trzeba go zaktualizować.
3. PRZYJMUJĘ — Test przepisany. Napisy nie są już składane ręcznie. Funkcje declOf / stmtOf / run wycinają kod z plików źródłowych i uruchamiają go (transpilacja typescript) na prawdziwych locales/:
   - buildingAdapter.ts:88-97 (EPOCH_LABEL, epochLabelNum, epochChipLabel) i k01a-fundament.ts:721-726,
   - k04b-stock.ts:94-100 (blok eraName / eraTag.textContent),
   - k07a-fundament.ts:254 (szablon wycięty z linii),
   - k05b-karty.ts:176 (szablon wycięty z linii),
   - i18nValues.ts (KEYS + valueLabel).
   Ręcznie wpisane są tylko oczekiwane wartości w asercjach. Dowód: mutacja z odpowiedzi 4 (2 czerwone testy).
4. PRZYJMUJĘ — Uruchomiłem: pełny node --test (475/475), repin-ui2c/2e/3b/3c/3d (EXIT 0, web-dir z 9b019a7d8), check (EXIT 0), ręczną mutację testu E3 (2 czerwone). Zastrzeżenie: liczba 105 plików z dispatchu nie została przeze mnie zweryfikowana; mój glob dał 475 testów.
5. Potwierdzam zielone pozycje po poprawkach (ten sam commit 01e4d28867): typecheck, typecheck:harness, check, test:i18n, harness:i18n, harness:i18n:mutate, harness:newgame — EXIT 0; git diff --check — EXIT 0; repin-r4-exclusions 2304 (zgodne z diffem, niezmienione w tej rundzie).
