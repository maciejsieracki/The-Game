# Final Control — R-WEB-INTEG-NONBATTLE-CANDIDATES-FALA990-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-WEB-INTEG-NONBATTLE-CANDIDATES-FALA990-Q1
GOAL: niezależny werdykt dla kandydata 11ce0df38 (baza f9d97307d) po rundzie obrony.
ZMIANY-COMMIT: kandydat 11ce0df38 jest potomkiem f9d97307d (git merge-base --is-ancestor: TAK). Diff 760dbcb38..11ce0df38 = wyłącznie gra/tools/diplo-shared-war-engine-test.cjs, gra/tools/hotseat-veil-load-test.cjs i raport obrony (test-only; kod gry bez zmian). Diff f9d97307d..11ce0df38: 71 plików, +3427/-49.

## Ocena zarzutów Evaluatora i obrony
1. W6e kruchy test — NAPRAWIONE: okno = treść funkcji do następnej deklaracji; diplo-shared-war-engine-test 36/0 (baza 36/0).
2. Luka pokrycia showHotSeatVeilOnLoad — ZAMKNIĘTA: własna mutacja main.ts:15908 `< 2` -> `< 99` oraz fromLine -> 'X' (każda osobno, main.ts przywrócony) => hotseat-veil-load-test 10 PASS / 2 FAIL (wykryte); bez mutacji 12/0.
3. Ścieżka wikiBundle.json — informacja, bez wpływu.
4. Luka pomiarowa — uzupełniona (poniżej).

## TESTY (własne, surowe wyjście, na 11ce0df38; npm ci --ignore-scripts)
- tsc --noEmit: 1 błąd, src/ui/eventViewport.ts(38,24) TS2488 — znany, plik nietknięty w diffie (ostatnia zmiana 3e85f88af, F975), rc=2 (zgodnie z dispatchem).
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- Testy tematu: diplo-shared-war-engine 36/0; diplomacy-coalition 28/0; hotseat-veil-load 12/0; hotseat-handoff-veil-production 17/0; hotseat-drugi-fotel-tura PASS (live); improvement-card-terrain-label 53/0; resource-zero-mark 19/0; salt-horse-iron-quantity-display 17/0; shared-war-memory 674/0; terrain-names-display-guard 14/0; trade-iron-ore-separate-key 18/0; wiki-no-dev-keys-guard GREEN; wiki-rules-text-guard GREEN (23 fraz).
- horse-resource-terrain-test: 53 OK, 63 FAIL na kandydacie — liczba zgodna z raportem Operatora dla bazy (63 FAIL identyczne); przedistniejące. Własny przebieg bazy NIE ZMIERZONO (opieram się na raporcie Operatora).
- vite build: NIE ZMIERZONO własnoręcznie (raport Operatora rc=0).
- Poziom ustawień: testy nie mają suwaków do maksimum; nie dotyczy.

BLOKADY: brak.
RUNDY: FC po 2/5.
NASTĘPNY KROK: integracja orkiestratora (merge-tree/FF), potem READY_FOR_DEPLOY; deploy tylko za zgodą właściciela.
UWAGI-DLA-ORKIESTRATORA: znany błąd tsc eventViewport.ts i 63 czerwone asercje horse-resource-terrain są przedistniejące (kandydat do osobnego tematu długu).
DEPLOY/PUSH: NIE WYKONANO
