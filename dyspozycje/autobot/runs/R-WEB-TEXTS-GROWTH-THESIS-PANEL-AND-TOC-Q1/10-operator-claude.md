# R-WEB-TEXTS-GROWTH-THESIS-PANEL-AND-TOC-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (tylko teksty; zero zmian logiki)
TEMAT: R-WEB-TEXTS-GROWTH-THESIS-PANEL-AND-TOC-Q1
GOAL: usunąć z dwóch miejsc nieaktualną tezę o wzroście miast (stopka panelu imperium, spis treści poradnika) i dopisać brak surowców obywateli w magazynie centralnym, który obniża Rozwój.
BAZA: 51116a7582b791bdddc0f7bfcfcb43b59396d163 (origin/main, kandydat INTEG1)

## Reguła z kodu (zweryfikowana ponownie)

- `gra/src/game/citizen-resource-upkeep.ts:257`: `growthPctDelta = missing.length × CITIZEN_UPKEEP_GROWTH_PCT_PER_MISSING`.
- `gra/src/game/citizen-resource-upkeep.ts:127`: `CITIZEN_UPKEEP_GROWTH_PCT_PER_MISSING = TABLE._kara?.rozwojPctZaBrakujacy ?? -1`.
- `gra/data/citizen-resource-upkeep.json` (`_kara.rozwojPctZaBrakujacy = -1`); opis w `_opis`: drenaż z magazynu CENTRALNEGO imperium (ownerResourceStockAll), kara binarna per surowiec.
- Wniosek: wzrost miasta idzie z lokalnego bufora (nie z centrali), a brak surowca obywateli w magazynie centralnym obniża Rozwój tego miasta o 1 pkt % za każdy brakujący surowiec.
- Poprawny akapit referencyjny: `docs/PORADNIK-GRACZA/03-pasek-zasobow.md:344` (bez zmian w tym temacie): „Osobno brak surowców budowlanych obywateli (…) w magazynie państwa obniża Rozwój każdego miasta imperium o 1 pkt % za każdy brakujący surowiec.”

## Tabela trafień tezy (przed → po)

| # | Plik:linia | Przed | Po | Werdykt |
|---|---|---|---|---|
| 1 | `gra/src/ui/empireDetailPanel.ts:3465` (stopka `civ-emp-foot`) | „Wzrost ludności zależy od racji i bonusów lokalnych — nie z nadwyżki centralnej.” (pomija karę) | dopisane zdanie: „Brak surowców budowlanych obywateli w magazynie centralnym obniża Rozwój każdego miasta imperium o 1 pkt % za każdy brakujący surowiec.” | POPRAWIONO (tylko string) |
| 2 | `docs/PORADNIK-GRACZA-SPIS-TRESCI.md:657` | „Wzrost miast — z bufora lokalnego, nie z magazynu państwa” (pomija karę) | dopisane: „; osobno brak surowców budowlanych obywateli w magazynie państwa obniża Rozwój każdego miasta imperium o 1 pkt % za każdy brakujący surowiec” | POPRAWIONO (spójne z 03:344) |
| 3 | `docs/PORADNIK-GRACZA/03-pasek-zasobow.md:344` | poprawne (TXTFIX2) | bez zmian | ZGODNE |
| 4 | `gra/src/data/wikiBundle.json` | zawiera 03:344 (poprawne), nie zawiera wpisu TOC (spis nie jest w bundle) | regeneracja `bundle-wiki-for-game.cjs` → cmp IDENTICAL | ZGODNE, bez zmiany pliku |
| 5 | `docs/decyzje/PYTANIE-85.md:17-19` | decyzja „bez % wzrostu z nadwyżki centralnej” | bez zmian (rekord decyzji, poza allowlistą, zgodny z regułą) | ZGODNE |
| 6 | `dyspozycje/autobot/runs/R-WEB-TEXTS-UI-HINTS-*`, `R-WEB-TEXTS-WIKI-TUTORIAL-*` | raporty historyczne cytujące stary tekst | bez zmian (runs poza zakresem; historia) | HISTORYCZNE |
| 7 | `gra-robocza/**` | kopia z wikiBundle rev-E | bez zmian (poza allowlistą, ZAKAZ) | POZA ZAKRESEM |
| 8 | `gra/data/ui-params.json`, `gra/src/ui/*.ts`, `docs/encyklopedia/**` | grep po frazach „nie z nadwyżki”, „lokalnego bufora”, „z bufora lokalnego”, „nie z magazynu”: 0 trafień tezy | — | CZYSTE |

Grep użyty: `grep -rn "nie z nadwyżki\|lokalnego bufora\|z bufora lokalnego\|nie z nadwyżki centralnej\|nie z magazynu"` po `docs gra/src gra/data gra/tools` (wynik powyżej).

## Strażnik

- `gra/tools/wiki-rules-text-guard-test.cjs`: dodano (a) `EMPIRE_WYMAGANE` — frazę nowej stopki w `gra/src/ui/empireDetailPanel.ts`, (b) `TOC_WYMAGANE` — frazę nowego akapitu w `docs/PORADNIK-GRACZA-SPIS-TRESCI.md`.
- Na bazie (HEAD przed zmianą): obie frazy = 0 trafień (`grep -c` na `git show HEAD:…`) → strażnik RED.
- Po zmianie: `GREEN: wiki-rules-text-guard-test: 18 fraz PASS, 2 zakazanych nieobecnych PASS, 0 FAIL` (exit 0). Uwaga: stara 18-frazowa lista była zielona już na bazie (fraza R16 była w bundle od TXTFIX2), stąd nowe sprawdzenia dla stopki i spisu są właściwym czerwono→zielono.

## Bundle

- `node gra/tools/bundle-wiki-for-game.cjs` → `wikiBundle.json: 22 rozdz. + 185 haseł`; porównanie z kopią sprzed regeneracji: IDENTICAL. Plik `gra/src/data/wikiBundle.json` NIE zmieniony.

## ZERO zmian logiki

Zmienione pliki (`git diff --stat` przed commitem): `gra/src/ui/empireDetailPanel.ts` (1 linia stringu), `docs/PORADNIK-GRACZA-SPIS-TRESCI.md` (1 linia), `gra/tools/wiki-rules-text-guard-test.cjs` (nowe stałe i sprawdzenia). Brak zmian w `gra/src/game/**`, `gra/data/**`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.

## TESTY (surowe wyniki z tego worktree, po zmianach)

- `npm ci --ignore-scripts` w `gra/`: exit 0 (komunikat audytu npm pominięty, bez wpływu na bramki).
- `npx tsc --noEmit`: exit 0.
- `tools/logic-test.cjs`: `LOGIC OK (213/213)`.
- `tools/tech-tree-test.cjs`: `20 pass, 0 fail`.
- `tools/research-test.cjs`: `PASSED: 33 / FAILED: 0 / TOTAL: 33`.
- `tools/unit-replace-test.cjs`: `WSZYSTKIE TESTY ZIELONE (21/21)`.
- `tools/combat-test.cjs`: `COMBAT TEST: 6/6 pass`.
- `tools/unit-power-test.cjs`: `6 pass, 0 fail`.
- `tools/civpedia-glod-karencja-tekst-guard-test.cjs`: `GREEN: 8 PASS, 0 FAIL`.
- `tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs`: `GREEN: 10 PASS, 0 FAIL`.
- `tools/polish-language-audit-q1-guard-test.cjs`: `7623 ok, 0 fail` (oraz runda UI `5456 ok, 0 fail`).
- `tools/diplo-trust-war-n6-cleanup-test.cjs`: `17 pass / 0 fail`.
- `tools/wiki-rules-text-guard-test.cjs`: GREEN (jak wyżej).
- `git diff --check`: bez uwag (wykonane przed commitem; wynik czysty).

Poziom testów: NIE DOTYCZY (zmiana tekstu, bez suwaków, trudności ani ustawień; brak pomiaru gry).
Weryfikacja wizualna w przeglądarce: NIE ZMIERZONO. Dłuższa stopka może zawinąć się w panelu; układu nie sprawdzono.

## BLOKADY

Brak.

## UWAGI-DLA-ORKIESTRATORA

- Stopka 3465 w `gra/src/ui/empireDetailPanel.ts` jest teraz dłuższa. Jeśli panel ma stały limit wysokości, warto to zobaczyć w przeglądarce przed deployem (NIE ZMIERZONO).
- Tekst w `docs/decyzje/PYTANIE-85.md` i raportach w `dyspozycje/autobot/runs/R-WEB-TEXTS-*` nie został zmieniony (poza zakresem). Są to rekordy historyczne.

NASTĘPNY KROK: Evaluator (SONNET) → Obrona (HAIKU, jeśli FAIL) → Final Control (SONNET) → integracja orkiestratora (po FC, po zgodzie na FALĘ).
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO
