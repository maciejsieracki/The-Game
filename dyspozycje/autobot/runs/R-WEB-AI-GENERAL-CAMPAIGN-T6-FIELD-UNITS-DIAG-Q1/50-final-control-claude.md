# R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1
GOAL: ustalić, czy jednostki polowe AI w 6. turze kampanii z generałem stoją z powodu błędu gry, czy artefaktu testu.
ZMIANY/COMMIT: kandydat 0f21dde6047b5dcbf27f3d11c5255c535a3bcb59; `git merge-base --is-ancestor dc4149b70 0f21dde60` = OK. `git diff --stat`: 4 pliki (2 raporty, gra/tools/ai-general-war-campaign-live-test.cjs, gra/tools/generals-max-level.cjs); zero zmian w gra/src, gra/data. Allowlista zachowana.
WERDYKT: ARTEFAKT TESTU (reguła garnizonu min. 1 w gra/src/game/ai-city-garrison.ts: generał wykluczony, jedna jednostka na miasto zostaje), nie błąd gry.

## OCENA ZARZUTÓW
1. Brak werdyktu: ODDALONY. Werdykt jest, z pomiarem sondy (id garnizonów, marchKeep/reserve puste) i spójny z kodem reguły (potwierdzone czytaniem ai-city-garrison.ts).
2. Tabela tur / przyczyny: ODDALONY w części istotnej dla werdyktu (tabela tur 1-7 + id garnizonów). Tura 8 i tury 7-8 w scenariuszu live NIE ZMIERZONE (harness kończy po lądowaniu); nie zmienia werdyktu.
3. Maksimum ustawień: ODDALONY. Helper z refs/keep/GENTESTDEBT-fc dodany i rozszerzony; test ma asercję poziomu (Trudny, koszt Wysoki x4, kultura/dyplomacja/barbarzyńcy Trudni, rzeki Dużo). 14 cywilizacji niemożliwe (start() wymusza 2): NIE ZMIERZONE.
4. Hipoteza niepotwierdzona: ODDALONY. Potwierdzona pomiarem i kodem.
5. Identyczność na 63eb95cce / mutacja: NIE ZMIERZONE; brak zmiany gry, więc czerwony→zielony i mutacja nie dotyczą. Poprawka outDir (--outDir DIST w teście) jest trwałą zmianą testu, nie obejściem lokalnym.

## WŁASNE BRAMKI (surowe wyjście)
- `node tools/ai-general-war-campaign-live-test.cjs` (maksimum, asercja poziomu w teście): "69 pass, 0 fail", EXIT 0 (własny przebieg, 83 s).
- `npx tsc --noEmit` w gra/: exit 0.
- logic/tech-tree/research/unit-replace/combat/unit-power/ai-test: NIE URUCHAMIANE (brak zmian w gra/src, tylko narzędzia testu).
- Przegląd diffu testu: oczekiwania zaostrzone, nie osłabione (dokładnie 1 jednostka bez rozkazu i stoi w miejscu, reszta rozkaz i ruch); inkluzja trace zgodna z etykietą.

BLOKADY: brak. NIE ZMIERZONE: tura 8; 14 cywilizacji; 63eb95cce; plans/eligible.
RUNDY: 2/5

## UWAGI-DLA-ORKIESTRATORA
- Wybór najsłabszej jednostki jako garnizonu stolicy (świeży Oszczepnik zastępuje Wojownika) to kwestia balansu; ewentualne pytanie ABC wg zasad, nie poprawka testu.
- W /tmp zostają katalogi civ-ai-general-war-campaign-live-* z przebiegów (do sprzątania).
- Integracja: wyłącznie gra/tools; bez deployu (nie dotyka gra/src).

NASTĘPNY KROK: integracja orkiestratora (0f21dde60 + ten raport), deploy niepotrzebny.
DEPLOY/PUSH: NIE WYKONANO
