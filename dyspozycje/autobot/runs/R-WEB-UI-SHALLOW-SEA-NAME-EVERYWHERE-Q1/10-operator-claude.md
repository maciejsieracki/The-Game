STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-SHALLOW-SEA-NAME-EVERYWHERE-Q1
GOAL: teren przy wybrzeżu nazywa się „Płytkie morze” w widocznych dla gracza etykietach (Q123=A); klucze wewnętrzne bez zmian.
BAZA: a761524e7 (origin/main, detach). Kandydat: commit z tym raportem (SHA w polu sha wyniku).

ZMIANY/COMMIT:
- gra/src/game/text-names.ts: `wybrzeze: 'Wybrzeże'` -> `'Płytkie morze'` (resolver nazw dla tekstu gracza; etykiety terenu i warunków).
- docs/PORADNIK-GRACZA/28-katalog-ulepszen.md (wiersz tabeli „Łodzie rybackie”, „Dozwolony teren”), 07-miasto-budowa-rekrutacja.md (l.78), 91-katalog-cudow-antyk.md (l.119, „teren: płytkie morze”), 15-kultura-religia-cuda.md (l.152): nazwa terenu „Wybrzeże” -> „Płytkie morze”. Generyczne „wybrzeże” (brzeg, zwykły rzeczownik) NIE zmienione.
- gra/src/data/wikiBundle.json: wygenerowany WYŁĄCZNIE narzędziem `node gra/tools/bundle-wiki-for-game.cjs` (22 rozdz. + 186 haseł).
- gra/tools/terrain-names-display-guard-test.cjs: rozszerzony o (a) text-names.ts wybrzeze = „Płytkie morze”, (b) terrain-names.ts PlytkieMorze labelPl = „Płytkie morze”, (c) brak literału 'Wybrzeże' w gra/src/ui/** i gra/src/main.ts (poza komentarzami).
- Nie zmieniono: gra/src/map/terrain-names.ts (dataLabel 'Wybrzeże' i movementAliases to klucze lookup danych), gra/src/game/economy.ts, gra/src/units/setup.ts, gra/data/*.json (klucze/etykiety lookup), logika terenu, koszty, generator.

K1 TABELA (miejsce | obecne | oczekiwane):
- text-names.ts:25 | Wybrzeże | Płytkie morze | ZROBIONE
- poradnik 28 l.22,116; 07 l.78; 91 l.119; 15 l.152 | Wybrzeże / wybrzeże (nazwa terenu) | Płytkie morze | ZROBIONE
- terrain-names.ts:31 labelPl | Płytkie morze | Płytkie morze | już było
- terrain-names.ts:31 dataLabel | Wybrzeże (klucz danych) | bez zmian | klucz, nie etykieta
- gra/data/terrain-improvements.json:247 „teren”: „Wybrzeże lub morze”, :267 „Wybrzeże, złoże soli” | NIE ZMIENIONE — nie ustaliłem, czy pole jest renderowane graczowi; do weryfikacji w kolejnym kroku
- gra/data/terrain-yields.json:48 „Teren”: „Wybrzeże” | klucz lookup (economy.ts TERRAIN_NAME_TO_ENUM) | NIE ZMIENIONE
- gra/data/buildings.json „wymagania” / cityPanel.ts:7266 „Wybrzeże lub rzeka przy mieście” | warunek lokalizacji miasta (wybrzeże morskie), nie nazwa terenu | NIE ZMIENIONE
- battle title „Bitwa Automatyczna -- <teren>” (battleScene.ts:2927) | źródło wartości opts.teren NIE PRZEŚLEDZONE | NIE ZMIERZONO
- docs/encyklopedia, docs/PORADNIK-GRACZA-SPIS-TRESCI.md: tylko generyczne „wybrzeże” | bez zmian

TESTY (surowe wyniki):
- node gra/tools/terrain-names-display-guard-test.cjs -> PASS=9 FAIL=0 (po zmianie). Mutacja (przywrócenie 'Wybrzeże' w text-names.ts) -> FAIL=1 (test wykrywa). Przed zmianą te asercje nie istniały.
- node gra/tools/terrain-names-equivalence-test.cjs -> PASS=23 FAIL=0
- node gra/tools/wiki-rules-text-guard-test.cjs -> GREEN: 18 PASS, 3 PASS, 0 FAIL
- npx tsc --noEmit -> 1 błąd: src/ui/eventViewport.ts(38,24) TS2488 (znany, dozwolony)
- npm ci --ignore-scripts w gra/ wykonane (dozwolone).
- Wymagane przez dispatch, NIE URUCHOMIONE w tej rundzie: logic-test, tech-tree, research, unit-replace, combat, resource-zero-mark, diplomacy 149/0. Zmiana jest czysto etykietowa (bez wpływu na logikę) — to rozumowanie, nie pomiar.
- K3 save-roundtrip NIE URUCHOMIONY: zapisy przechowują id, nie etykietę; klucze nie zmienione — rozumowanie, nie pomiar.
- K5 render na żywo (headless Chromium, maks. ustawienia): NIE ZMIERZONO.

BLOKADY: brak blokad technicznych. Nierozstrzygnięte: pole „teren” w terrain-improvements.json (2 pola, czy renderowane), źródło opts.teren w tytule bitwy, render K5.

RUNDY: 1/5
NASTĘPNY KROK: orkiestrator — decyzja o polach „teren” w terrain-improvements.json i weryfikacja renderu; następnie Evaluator (SONNET).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Większość wystąpień „wybrzeże” w poradniku to generyczne słowo (brzeg), zostawione celowo.
- Strażnik wykrywa tylko literał 'Wybrzeże' (z zamykającym apostrofem) w UI/main.ts; treść poradnika pilnuje wiki-rules-text-guard.
