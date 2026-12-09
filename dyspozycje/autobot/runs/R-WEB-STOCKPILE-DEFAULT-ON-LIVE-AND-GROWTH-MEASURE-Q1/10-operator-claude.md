# R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar + weryfikacja na żywo; zero zmian kodu gry)
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1
GOAL: zweryfikować w żywej przeglądarce i pomiarem, że „Korzystaj z zapasów” domyślnie włączone (FALA 979) działa i jaki ma skutek dla gracza.
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da (origin/main = FALA 979, ROBOCZA 9c76a93a)

## ZMIANY/COMMIT
- Zmian w `gra/` NIE wykonano (zakaz tematu; patche pomiarowe nie były potrzebne do LIVE).
- Dodane w allowliście: `runs/.../10-operator-claude.md` (ten plik), `runs/.../pomiary/live-wynik.json`, 4 zrzuty `runs/.../pomiary/*.png`.
- Build tylko do katalogu roboczego poza repo (scratchpad), bez `npm run build/dev/export-data`.

## (1) LIVE — przełącznik „Korzystaj z zapasów” (WYKONANO, PASS)
Środowisko: headless Google Chrome 1920x1080, bundle `vite build` z d16e1d044 (poza repo), start `?civTest=1`, `__cityStateStartUnitsTestDebug.startNewGame('hard',3,'hard',false)` (ta sama ścieżka co harness), realne `foundPlayerStartCity()` (stolica), panel imperium otwarty realnym `openEmpireDetailFromHud('spichlerz')` przez `__ledgerTestDebug.openEmpirePanel`. Odczyt z DOM: `input[data-autofeed-stockpile]`.

| Krok | Scenariusz | checked (DOM) | Wynik |
|---|---|---|---|
| A1 | nowa gra, po założeniu stolicy (domyślnie) | true | WŁĄCZONE — zgodnie z Q110=A |
| A2 | zapis→wczytanie (`__aiBuildingsTestDebug.saveLoadRoundTrip`) | true | zachowane |
| B1 | nowa gra, po założeniu stolicy (domyślnie) | true | WŁĄCZONE |
| B2 | ręczne kliknięcie → WYŁĄCZ (klik Playwright na `.civ-emp-stock`) | false | wyłączone |
| B3 | zapis→wczytanie po ręcznym wyłączeniu | false | wyłączone — zachowane |

Konsola: 0 błędów `pageerror` w obu przebiegach.
Zrzuty (wycinek panelu, mały): `pomiary/01-A-domyslnie-wlaczone-panel-domyslnie.png`, `pomiary/01-B-przed-recznym-wylaczeniem-panel-domyslnie.png`, `pomiary/02-A-domyslnie-wlaczone-po-wczytaniu.png`, `pomiary/02-B-wylaczone-recznie-po-wczytaniu.png`. Uwaga: wycinki są bardzo małe i przy ciemnym motywie stan wizualny ON/OFF słabo widać; źródłem dowodu jest odczyt DOM w `live-wynik.json`.

NOTA (ograniczenie kroku): „zapis→wczytanie” to `saveLoadRoundTrip` (realna `buildSaveGameSnapshot` + `restoreGameFromSave`, bez przebudowy mapy i bez zapisu do slotu UI). Nie testowano zapisu przez okno Zapisz/Wczytaj ani wczytania pliku z dysku.

## (2) POMIAR 40 tur — baza 3e81324e8 vs kandydat d16e1d044 (NIE ZMIERZONO)
Powód: pomiar wymaga odtworzenia łańcucha poprawek harnessu (`egypt-growth-audit-patch.cjs` → `patch-dump.py` → `patch-extra.py` → `patch-active.py` → `patch-clean.py`, wariant C = gracz aktywny) na DWÓCH bazach. Migawka `main.ts.post2` z katalogu scratchpad poprzedniej rundy nie istnieje; łańcuch nie został odtworzony i zweryfikowany na bazie 3e81324e8. Pełny przebieg to 8 serii × 40 tur (4 ziarna × 2 wersje) na 4 współdzielonych rdzeniach — nie mieści się w tej rundzie. Nic nie zostało zmierzone, więc poniższe liczby NIE są podane.
Do wykonania w następnej rundzie: odtworzyć patch-chain na 3e81324e8 i d16e1d044 z zachowaniem sumy kontrolnej kopii, uruchomić ziarna 7, 123, 42, 4242 (Egipt, hard, pace normalny, active=1), zebrać: wzrost %/turę per miasto, zapas żywności co turę, luka AI−gracz w parach tej samej wielkości miasta (w serii B: +12,93 na bazie).

## (3) TEKSTY — przegląd wiki/poradnika/tooltipów/samouczka (WYKONANO)
Lista do poprawy: PUSTA — żaden tekst nie mówi, że „Korzystaj z zapasów” jest domyślnie wyłączone, ani nie każe go „włączyć”.
Sprawdzone miejsca (grep):
- `gra/src/ui/empireDetailPanel.ts:284` (tooltip): „Auto-Żywienie może pokryć niedobór tej tury z zapasów Spichlerza.” — bez informacji o stanie domyślnym, do zostawienia.
- `gra/src/ui/empireDetailPanel.ts:289` (opis): „Pokrywa niedobór tej tury z zapasów Spichlerza.” — OK.
- `gra/src/ui/empireDetailPanel.ts:269–274` (Auto-Żywienie dla wszystkich miast) — brak wzmianki o zapasach.
- `gra/src/data/wikiBundle.json` (poradnik + encyklopedia, wpisy o Spichlerzu i suwaku żywności, §21 „Spichlerz”, §21.5 „Wiki”): brak zdania o domyślnym stanie przełącznika; wpisy są zgodne z obecnym zachowaniem (suwak 70/30, Spichlerz zasila zapasy).
- `docs/PORADNIK-GRACZA/*.md` oraz `docs/encyklopedia/**`: `grep` na „korzystaj z zapas”, „zapas … domyśl/włącz/wyłącz” nie dał trafień dotyczących przełącznika.
Wniosek: nie ma tekstu wymagającego poprawki po FALI 979. Jedyna uwaga poza tematem: nie sprawdzano, czy wpis wiki o Spichlerzu powinien wspominać o przełączniku (to decyzja treściowa, nie błąd).

## Inne obserwacje (poza zakresem)
- `npx tsc --noEmit` w `gra/` na d16e1d044: 1 błąd TS2488 w `src/ui/eventViewport.ts:38` (NodeListOf bez iteratora). Pliku nie ruszano — dotyczy stanu bazy; warto zgłosić osobno.
- `npm ci --ignore-scripts` w worktree wykonane (katalog `gra/node_modules` jest poza śledzeniem git).

## BLOKADY
- Pomiar (2): NIE ZMIERZONO — patrz wyżej.

## RUNDY
1/5 (runda 1, bez FAIL/BLOCK).

## NASTĘPNY KROK
Orkiestrator decyduje: osobny temat pomiaru (2) z odtworzeniem patch-chain na obu bazach (wymaga wolnego CPU i ~1,4 GB kopii, usuwanej po pomiarze), albo zamknięcie STOCKMEAS na samym LIVE (1)+(3) za zgodą właściciela.

DEPLOY/PUSH: NIE WYKONANO
