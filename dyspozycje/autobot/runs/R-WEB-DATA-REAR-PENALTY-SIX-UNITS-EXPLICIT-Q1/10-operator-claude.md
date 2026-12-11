STATUS: PASS
DOMAIN: GAME (dane jednostek; zachowanie bitwy BEZ ZMIAN)
TEMAT: R-WEB-DATA-REAR-PENALTY-SIX-UNITS-EXPLICIT-Q1 (decyzja Q105=A, 2026-12-07)
GOAL: Sześć jednostek (Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza) ma w gra/data/units.json jawnie wpisaną karę obrony z tyłu równą wartości, której gra używa dziś (80%). Wyniki bitew bez zmian.

USTALENIE (kod, nie założenie):
- gra/src/game/combat.ts, combatUnitFromDef (ok. l. 89-93): dla pola "Kara obrony z tyłu (%)" równego "—" (także null/'---'/'') używany jest fallback 80. Efektywna kara z tyłu dziś = 80% (0,8).
- flankRearDefensePenalty (ok. l. 614) czyta już znormalizowane pole CombatUnit, więc surowe "—" nie trafia do obliczeń walki przez combatUnitFromDef.
- Pozostałe konsumpcje surowego pola: gra/src/ui/entityCards/unitAdapter.ts:264 (hasValue ukrywa "—") i gra/src/ui/cityPanel.ts:8327 (pokazuje surowo). Dla tych sześciu panel jednostki dotąd nie pokazywał wiersza „Kara od tyłu”; po zmianie pokaże „80%”. To jedyna zmiana widoczna dla gracza.
- Wartość 80 zgodna z fallbackiem i z gra/src/game/siegeDefenders.ts:162 (hardcode 80).
- Pozostałe jednostki: 69 wpisów liczbowych bez zmian (30x32, 35x5, 40x14, 50x6, 80x12). Po zmianie 75/75 wartości liczbowych.

ZMIANY/COMMIT:
- gra/data/units.json: dokładnie 6 zmienionych pól (diff JSON baza 8038beef4 vs kandydat = 6 pól, każdy "—" -> 80). fieldPower i pozostałe pola bez zmian. git diff --check czysty.
- gra/tools/rear-penalty-explicit-six-units-test.cjs (nowy test, wzór: flank-penalty-explicit-six-units-test.cjs).
- dyspozycje/autobot/runs/R-WEB-DATA-REAR-PENALTY-SIX-UNITS-EXPLICIT-Q1/10-operator-claude.md (ten raport).
- wikiBundle: NIE regenerowany. Pole kary z tyłu nie występuje w danych wiki (bundle-wiki-for-game.cjs czyta poradnik/encyklopedię, nie units.json).
- gra/src: nie zmieniany. battleScene.ts: nie zmieniany.

TESTY (surowe wyniki, worktree od 8038beef4 + zmiany):
- node tools/rear-penalty-explicit-six-units-test.cjs -> "8 passed, 0 failed" (75 jednostek; 6 jednostek ma 80; strażnik 75/75 liczbowe; mutacja kopii "—" wykryta; efektywna kara z tyłu 0,8 dla 6 jednostek w wierszu jawnym i w starym wierszu "—" (ten sam wynik); mutacja kopii 80->50 zmienia wynik (test nie jest pusty); jednostki porównawcze z 30/80 bez zmian; front = 0).
- npx tsc --noEmit -> exit 0
- logic-test.cjs -> "LOGIC OK (213/213)"
- tech-tree-test.cjs -> "20 pass, 0 fail"
- research-test.cjs -> "ALL GREEN"
- unit-replace-test.cjs -> "WSZYSTKIE TESTY ZIELONE (21/21)"
- combat-test.cjs -> "All sanity checks passed."
- unit-power-test.cjs -> "6 pass, 0 fail"
- wiki-rules-text-guard-test.cjs -> "18 fraz PASS, 3 zakazanych nieobecnych PASS, 0 FAIL"
- NIE URUCHOMIONO: npm run build/dev/export-data (zakaz). Pomiar bitew live: NIE ZMIERZONO. Wizualna weryfikacja panelu w przeglądarce: NIE ZMIERZONO.

BLOKADY: brak.
UWAGI-DLA-ORKIESTRATORA:
- Plik 00-dispatch-DODATEK-claude.md NIE istnieje na origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 ani w 8038beef4 ("does not exist"). Zadanie wykonano wg 00-dispatch.md (GOAL, ALLOWLISTA, BAZA, ZAKAZY). Proszę o potwierdzenie, czy dodatek ma być dostarczony.
- Zmiana widoczna w panelu jednostki: wiersz „Kara od tyłu” pojawi się jako „80%” dla sześciu jednostek. Skutek zamierzony danych, do decyzji przy deployu.
- Nowe pliki poza allowlistą: brak. npm ci --ignore-scripts wykonano w worktree (node_modules, git-ignored).

RUNDY: 1/5 (Operator)
NASTĘPNY KROK: Evaluator (SONNET) - weryfikacja diffu (6 pól), testu i bramek; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
