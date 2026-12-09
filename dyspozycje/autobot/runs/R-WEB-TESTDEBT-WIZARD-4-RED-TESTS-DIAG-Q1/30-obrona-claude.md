STATUS: PASS-WITH-NOTES
DOMAIN: GAME/TESTY (diagnoza; bez zmian w gra/src; bez zmian w testach w tej rundzie)
TEMAT: R-WEB-TESTDEBT-WIZARD-4-RED-TESTS-DIAG-Q1
GOAL: obrona r1 — odpowiedź na 3 zarzuty Evaluatora (commit e5a49639a) dla kandydata bc241c7df; zachowanie W/G/E bez zmian.
BAZA: 19084dc2bd27850eaa9ff0e5312c98910f141292 (origin/main), kandydat bc241c7dfa768d73b1f2e01abcc9c7003b24c2c1.

## Odpowiedzi na zarzuty

### Zarzut 1 (twarde 19 wierszy w newgame-menu-reorder-layout-test.cjs): ODRZUCAM z dowodem
- Stała 19 nie jest jedyną: `gra/tools/newgame-settings-layout-reposition-test.cjs:122` ma `assert.deepStrictEqual(advLabels, ADV_ORDER, 'advanced window lists 19 options in the agreed order')`, czyli lista 19 pozycji w ustalonej kolejności jest przypięta niezależnie w drugim teście.
- Asercja `advCount === 19` w menu-reorder jest tym samym rodzajem przypięcia (moc: usunięcie wiersza lub dodanie bez aktualizacji czerwieni test). Zmiana na "wykryj liczbę z DOM" osłabiłaby moc, a dispatch wymaga zachowania mocy.
- Dług utrzymaniowy (każdy nowy wiersz = aktualizacja w dwóch testach) jest realny, ale to osobna decyzja o konwencji testów, nie wada tej diagnozy. Zapisuję jako uwagę w sekcji UWAGI-DLA-ORKIESTRATORA, bez zmiany kodu.

### Zarzut 2 (newgame-sett-grid-layout-test czerwony: G-1 i G-2): PRZYJMUJĘ jako stan faktyczny, bez zmiany testu
- Czerwień 10 asercji wynika z kandydatów błędu gry G-1 i G-2 (opisanych w 10-operator-claude.md), nie z wady testu. Dispatch zakazuje poprawiania gry w tym temacie i zakazuje osłabiania asercji bez dowodu wady testu. Brak dowodu wady testu dla tych asercji, więc test pozostaje czerwony.
- Decyzja (G-1 layout dwóch kart; G-2 odstęp 36,98 px) należy do orkiestratora.
- Uzupełnienie G-2 (źródło nieustalone w r1): nie zmierzono w tej rundzie; NIE_ZMIERZONO.

### Zarzut 3 (brak pełnego sweepu *wizard*/*sett*/*adv*): PRZYJMUJĘ — sweep wykonany
Uruchomiono każdy plik `gra/tools/*wizard*-test.cjs`, `*sett*-test.cjs`, `*adv*-test.cjs` (14 plików) na kandydacie bc241c7df, potem cztery czerwone pliki na bazie 19084dc2b:

| Test | Kandydat bc241c7df | Baza 19084dc2b | Werdykt |
|---|---|---|---|
| administrators-wizard-test | 57 pass / 1 fail: "[FAIL] newGameFlow: opcja w GŁÓWNEJ siatce ustawień kreatora" | ta sama asercja FAIL | przedistniejący, bez regresji |
| world-detail-wizard-live-test | 0 OK / 1 FAIL | 0 OK / 1 FAIL | przedistniejący, bez regresji |
| newgame-adv-apply-btn-test | 0 OK / 1 FAIL (name: 'Error') | 0 OK / 1 FAIL (name: 'Error') | przedistniejący, bez regresji |
| newgame-sett-grid-layout-test | 64 pass / 10 fail | 6 pass / 8 fail | czerwony w obu; liczba asercji zmieniona przez 4 pliki W |
| newgame-settings-layout-reposition-test | exit 0, PASS | - | zielony |
| newgame-adv-tooltip-test | 30 pass / 0 fail | - | zielony (poprawka W) |
| ai-plus10-wizard-ui-test | 6 pass / 0 fail | - | zielony |
| world-detail-save-wizard-test | 17 OK / 0 FAIL | - | zielony |
| territory-border-dense-settlement-test | 15 pass / 0 fail | - | zielony |
| truce-end-settle-exec-test | 30 PASS / 0 FAIL | - | zielony |
| battle-line-advance-uniform-test | 17 PASS | - | zielony |
| battle-line-advance-uniform-browser-test | exit 0 | - | zielony |
| newgame-bottom-navigation-test | nie w sweepie (plik nie pasuje do glob); wynik r1: 270 pass / 0 fail | - | zielony wg r1 |

Uwaga do tabeli: `newgame-bottom-navigation-test` nie pasuje do wzorców *wizard*/*sett*/*adv*, ale był w zakresie tematu; wynik r1 nie został ponownie zmierzony w obronie (NIE_ZMIERZONO w tej rundzie).
Wszystkie 3 czerwone testy poza sett-grid mają tę samą czerwień na bazie, więc nie są regresją kandydata. Sett-grid: wzrost liczby FAIL (8 -> 10) jest prawdopodobnie efektem poprawki liczby kart (13 -> 14) i sprawdzenia rytmu, ale NIE ZMIERZONO (nie rozdzielono asercji per poprawka); gra/src jest identyczne z bazą, więc nie jest to regresja gry.

## ZMIANY/COMMIT
Obrona nie zmienia kodu testów w tej rundzie: odpowiedzi na zarzuty 1 i 2 to ODRZUCAM/PRZYJMUJĘ bez zmian w pliku, zarzut 3 to uzupełnienie dowodem. Commit obejmuje tylko ten raport (30-obrona-claude.md).

## TESTY
- Sweep kandydata i bazy: patrz tabela. Logi w scratchpadzie sesji: .../scratchpad/sweep/ (pliki `<nazwa>.log` i `base-<nazwa>.log`).
- tsc: nie uruchomiono w obronie (r1: 1 błąd przedistniejący w src/ui/eventViewport.ts:38, poza allowlistą).
- "5 bramek referencyjnych": lista nie była podana w dispatchu; NIE_ZMIERZONO.

## BLOKADY
- Decyzja orkiestratora o G-1 (layout dwóch kart siatki) i G-2 (odstęp 36,98 px); sett-grid pozostaje czerwony do tej decyzji.
- Brak `node_modules` w worktree: użyto dowiązania do node_modules z worktree wf_2fba34c3-b82-1 (tylko odczyt, nie w commicie).
- Dysk: przy starcie 930 MB wolnego (poniżej progu 4 GB dla web); nie tworzono nowych worktree ani instalacji.

## UWAGI-DLA-ORKIESTRATORA
- Dług utrzymaniowy liczb wierszy (menu-reorder: 19; reposition: ADV_ORDER 19) — konwencja do rozstrzygnięcia osobno.
- Tryb testowy klawisza F ("Odkrywanie mapy klawiszem F (tryb testowy)") w głównej siatce kroku 4 — do potwierdzenia, czy zamierzone (z r1).
- Testy zapisują screenshoty i logi do `dyspozycje/autobot/runs/R-WEB-BATTLE-LINE-ADVANCE-UNIFORM-Q1/evidence` oraz tworzą `gra/tools/.truce-end-settle-exec.cjs`; oba przywrócono/usunięto przed commitem (nie są częścią zmiany).

## RUNDY
2/5 (obrona r1). Ostatni werdykt Evaluatora: zarzuty 1–3 (poprawki wymagane: brak; decyzja: G-1/G-2). Decyzja wymagana: G-1, G-2 (orkiestrator).

## NASTĘPNY KROK
Evaluator: ponowna ocena odpowiedzi na zarzuty 1–3 i kompletności sweepu. Orkiestrator: decyzja G-1/G-2 i konwencji liczb wierszy.

## DEPLOY/PUSH: NIE WYKONANO
