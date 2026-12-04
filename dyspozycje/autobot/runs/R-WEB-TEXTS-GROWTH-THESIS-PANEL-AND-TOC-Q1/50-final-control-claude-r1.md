# R-WEB-TEXTS-GROWTH-THESIS-PANEL-AND-TOC-Q1 — raport Final Control (runda 1/5)

STATUS: PASS
DOMAIN: GAME (tylko teksty)
TEMAT: R-WEB-TEXTS-GROWTH-THESIS-PANEL-AND-TOC-Q1
GOAL: usunąć nieaktualną tezę o wzroście miast ze stopki panelu imperium i ze spisu treści poradnika (brak surowców obywateli obniża Rozwój o 1 pkt % za brakujący surowiec).
ZMIANY/COMMIT: kandydat e2c45b6ab52ad01a288f44250208b0bbd888b63f; baza 51116a7582b791bdddc0f7bfcfcb43b59396d163 jest jego przodkiem (merge-base --is-ancestor OK). Diff (4 pliki, +98/-2): empireDetailPanel.ts (1 string), PORADNIK-GRACZA-SPIS-TRESCI.md (1 linia), wiki-rules-text-guard-test.cjs (+19), raport 10-operator-claude.md. Wszystko w allowliście; zero zmian logiki, WERSJE.md, gra/data, wikiBundle.json.

## Weryfikacja własna
- Tekst zgodny z regułą kodu (citizen-resource-upkeep.ts:257, -1 pkt %) i z 03-pasek-zasobow.md:344.
- Grep tezy w docs/gra/src/gra/data: pozostałe trafienia to PYTANIE-85.md (rekord decyzji, zgodny) oraz sama poprawiona stopka (zdanie zachowane, dopisana kara).
- Strażnik: na bazie 51116a758 obie nowe frazy = 0 trafień (czerwony); na kandydacie GREEN 18 fraz PASS, 0 FAIL.
- Bundle: bundle-wiki-for-game.cjs, cmp IDENTICAL (plik niezmieniony).

## TESTY (surowe wyjścia, mój worktree na e2c45b6ab)
npm ci --ignore-scripts 0; tsc --noEmit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; civpedia-glod-karencja 8/0; civpedia-okno-laski-zapis 10/0; polish-language-audit-q1-guard 7623 ok, 0 fail (UI 5456/0); diplo-trust-war-n6-cleanup 17/0; wiki-rules-text-guard GREEN. git diff --check: nie udało się uruchomić w tym worktree (ograniczenie narzędzia); Operator zgłosił czysto.
Poziom: NIE DOTYCZY (tekst).

ZARZUTY EVALUATORA: brak; obrona: brak.
UWAGA (ODDAL): dłuższa stopka w panelu imperium — układ w przeglądarce NIE ZMIERZONO.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (po FALI 959, na bazie 51116a758) i deploy po zgodzie na FALĘ.
DEPLOY/PUSH: NIE WYKONANO
