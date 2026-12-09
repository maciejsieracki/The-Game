STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-NEW-GAMES-Q1 (decyzja Q110=A)
GOAL: nowa gra startuje z włączonym „Korzystaj z zapasów" (AI bez zmian); wczytanie zapisu nie zmienia zapisanej wartości.
BAZA: 3e81324e83d727dd4bacedaf045f3d95b5def0e5 (origin/main)

ZMIANY/COMMIT:
- gra/src/main.ts (initOwnerDefaultCityFields, ok. l. 6683): autoRationsStockpileOwners.clear() oraz dodanie każdego humanOwnerIds (AI nie dodawane). Jedyne miejsce inicjalizacji nowej gry (dotychczas clear() = wyłączone).
- gra/tools/stockpile-default-on-test.cjs (nowy): test źródłowy domyślnej, czyszczenia, wczytania (pole z zapisu; brak pola = pusty zbiór jak dotąd) i mutacji.
- Teksty: brak zmian. Tooltip (empireDetailPanel.ts:284) i opis (:289) nie mówią o wartości domyślnej; poradnik, encyklopedia i wikiBundle nie zawierają twierdzenia „domyślnie wyłączone"; wikiBundle nie regenerowany.
- Testy zaktualizowane: brak. autowyzywienie-stan-przycisku-test.cjs i empire-stockpile-toggle-style-test.cjs testują mockowany harness (własny Set startowy), nie stan gry; bez zmian.
- Zapis: brak zmian formatu. Zapis zawsze serializuje zbiór (meta.autoRationsStockpileOwners). Zapis bez pola daje pusty zbiór = wyłączone (zachowanie jak dotąd).

TESTY (surowe wyniki, node, w gra/):
- tsc --noEmit: tylko znany błąd src/ui/eventViewport.ts(38,24) TS2488.
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: ALL GREEN
- unit-replace-test: WSZYSTKIE TESTY ZIELONE (21/21)
- combat-test: All sanity checks passed.
- stockpile-default-on-test (nowy): pass 10, fail 0; na bazie (HEAD:gra/src/main.ts) fail 1 (check 1), co dowodzi, że test wykrywa brak zmiany.
- newgame-defaults-test: 62 pass, 0 fail
- building-resource-visibility-test: NIE URUCHOMIONO (do zrobienia przed integracją)
- resource-ledger-engine-test: 20 passed, 0 failed
- resource-ledger-hook-gate-test: 6 passed, 0 failed
- resource-ledger-save-history-test: 15 passed, 0 failed
- wiki-rules-text-guard-test: GREEN 18 fraz, 0 FAIL

NIE ZMIERZONO:
- Uruchomienie nowej gry w przeglądarce (checkbox startowo zaznaczony): brak testu live w tej rundzie.
- Pomiar 1 ziarno (42) x 40 tur, Egipt, normal (wzrost/zapas żywności przed/po): nie wykonano (nie blokuje).
- Round-trip zapisu w przeglądarce (zapis z false zostaje false): pokryte tylko sondą źródła.

BLOKADY: brak. Zmiana wejdzie do stanu gry dopiero po integracji; wymaga przebiegu live przed deployem.
RUNDY: 1/5 (ostatni werdykt: brak; decyzja nie wymagana)
NASTĘPNY KROK: FC (allowlista, test live w przeglądarce); orkiestrator decyduje o integracji.
UWAGI-DLA-ORKIESTRATORA: Wiadomość relayowana „Pytania ABC zadaj mi ponownie" jest adresowana do orkiestratora; operator nie zadaje pytań ABC (brak narzędzia pytań, zasada subagentów = DECISION_REQUIRED). Temat nie został zmieniony.
DEPLOY/PUSH: NIE WYKONANO
