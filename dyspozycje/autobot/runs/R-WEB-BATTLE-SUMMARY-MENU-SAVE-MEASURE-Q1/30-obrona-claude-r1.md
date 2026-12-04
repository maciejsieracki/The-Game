# R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1
GOAL: zmierzyć na żywo, co widzi gracz, gdy po bitwie zostaje otwarte podsumowanie i próbuje zapisać grę (Ctrl+S, Menu→Zapisz), oraz w oknie ataku AI; rozstrzygnąć, czy komunikat „Zapis niedostępny w trakcie bitwy” jest dla gracza mylący.
ZMIANY/COMMIT: `gra/tools/battle-summary-save-measure.cjs` (poprawiony pomiar, bez Escape przy podsumowaniu, z S4b przez hak testowy), raport r1 `10-operator-claude.md` bez zmian, nowy `30-obrona-claude.md`, nowe dowody `evidence-r2/` (result.json + 7 zrzutów). Zero zmian w `gra/src` i `gra/data`.
TESTY: pomiar live, Chromium headless, `?civTest=1`, viewport 1440x900, deviceScaleFactor 1, bundle esbuild poza repo (`scratchpad/bss/bundle/Gra-LIVE.html`, zbudowany `gra/tools/test-hook-setcitylimit-live-bundle.cjs`). Wynik: `outcome: MEASURED`, `pageErrors: 0`, zapis `[Save]` odczytany z konsoli. Surowe wyniki: `evidence-r2/result.json`.
BLOKADY: brak. Ograniczenia pomiaru wypisane w sekcji „Ograniczenia”.
RUNDY: 2/5
NASTĘPNY KROK: orkiestrator/Evaluator ocenia r2 względem zarzutów 1–4; wniosek o zmianę komunikatu (wpis #284) pozostaje decyzją właściciela wg zasad ABC. Operator nie zmienia gry.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedź na zarzuty Evaluatora

| Nr | Zarzut | Odpowiedź | Dowód |
|---|---|---|---|
| 1 | Werdykt S1 oparty na DOM, nie na widoku gracza | PRZYJMUJĘ. Zrzut 150 ms potwierdza: dymek NIE jest widoczny. | `evidence-r2/S1-summary-open-ctrl-s-150ms.png` (na zrzucie: „Wynik bitwy”, KONTYNUUJ, pill „Czasy ostatniej mapy”; brak dymka w rejonie x 608–831, y 841–876). DOM w tym samym czasie: `display: block`, `opacity: 1`, `z-index: 10030`, ale najwyższy element pod środkiem dymka to przycisk KONTYNUUJ (`hintAt150ms.topText`). Dymek jest więc zasłonięty przez warstwę podsumowania. |
| 2 | S2 bez zrzutu; „Menu zasłonięte” tylko z elementFromPoint | PRZYJMUJĘ. Dodano zrzuty przed i po kliku prawdziwą myszą oraz klik bez Escape. Menu na zrzucie nie ma; klik nie otwiera menu. | `evidence-r2/S2-summary-open-menu-before-click.png`, `...-after-click.png`; `menuProbe`: `reachable: false`, element pod przyciskiem to DIV bez tekstu; `menuOpenedByRealClick: false`; `saveDialogOpened: false`. |
| 3 | S3 nie jest kontrolą po KONTYNUUJ (Escape zamknął podsumowanie) | PRZYJMUJĘ. Usunięto Escape z S2. Podsumowanie zamknięte prawdziwym klikiem KONTYNUUJ, potem Ctrl+S. | `measures[S3-kontynuuj-click].summaryClosedByKontynuuj: true`; S3 Ctrl+S: `savedToSlot: true`, `[Save] autosave tura=23`, dymek „Szybki zapis (tura 23)” — `evidence-r2/S3-after-kontynuuj-ctrl-s-150ms.png`. |
| 4 | S4 nie jest kontrolą okna ataku AI | PRZYJMUJĘ i mierzę. Dodano S4b: hak `__hotSeatTestDebug.forceAiTurnAwaitingBattleForTest(true)` przy zamkniętym podsumowaniu i bez otwartej bitwy; odczyt flagi `aiTurnAwaitingBattle` przez `__truceTestDebug.wearDiagForTest(0,1).awaiting`. | `steps[S4b flag on].awaiting: true`; `battleState`: `preBattleOpen/sceneOpen/summaryOpen = false`. Ctrl+S: komunikat „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy” (WIDOCZNY, `evidence-r2/S4b-ai-attack-window-ctrl-s-150ms.png`), `savedToSlot: false`. Kontrola (flaga wyłączona): `savedToSlot: true`, `[Save] autosave tura=23`. |

## Wyniki (r2), dosłownie

| Scenariusz | Stan przed | Akcja | Komunikat (DOM, dosłownie) | Widoczny na ekranie | Zapis zapisał slot |
|---|---|---|---|---|---|
| S4 — okno przedbitewne (kontrola) | preBattleOpen=true | Ctrl+S | „Szybki zapis (tura 23)” | tak | TAK (`autosave tura=23`) |
| S1 — podsumowanie otwarte + Ctrl+S | summaryOpen=true | Ctrl+S | „Zapis niedostępny w trakcie bitwy” | NIE (zasłonięty przez KONTYNUUJ, zrzut 150 ms i 700 ms) | NIE |
| S2 — podsumowanie otwarte + Menu→Zapisz | summaryOpen=true | prawdziwy klik w Menu (1381,101) | brak (menu się nie otwiera) | Menu niewidoczne i nieklikalne | NIE (ścieżka niewykonalna) |
| S3 — po prawdziwym KONTYNUUJ | summaryOpen=false | Ctrl+S | „Szybki zapis (tura 23)” | tak | TAK |
| S4b — okno ataku AI (flaga aiTurnAwaitingBattle) | bez bitwy, flaga=true | Ctrl+S | „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy” | TAK | NIE |
| S4b-kontrola — flaga wyłączona | bez bitwy | Ctrl+S | „Szybki zapis (tura 23)” | tak | TAK |

## Werdykty

- **S1 (podsumowanie + Ctrl+S): NIE WIDAĆ** — zapis jest odrzucony, a komunikat „Zapis niedostępny w trakcie bitwy” nie jest widoczny na ekranie podsumowania. Poprzedni werdykt „MYLĄCY” opierał się na DOM i jest wycofany. Gdyby dymek był widoczny, jego treść („w trakcie bitwy”) nie pasuje do ekranu „Wynik bitwy”, bo bitwa jest już rozstrzygnięta. To jest fakt z kodu i DOM, nie z obrazu gracza.
- **S2 (podsumowanie + Menu→Zapisz): NIEWYKONALNE** — przycisk Menu nie jest widoczny ani klikalny przy otwartym podsumowaniu, więc komunikat w tej ścieżce nie wystąpił.
- **S3 (po KONTYNUUJ): OK** — zapis przechodzi.
- **S4b (okno ataku AI): OK** — komunikat „w trakcie ataku — zapisz po rozstrzygnięciu bitwy” jest widoczny i poprawny dla tej sytuacji; zapis odrzucony; kontrola przechodzi.

Wniosek w słowach gry: po wygranej bitwie podsumowanie zasłania dymek, więc gracz naciska Ctrl+S i nie widzi nic (zapis nie przechodzi, brak sygnału). Menu jest w tym czasie niedostępne. Komunikat „w trakcie ataku” w oknie ataku AI jest widoczny i zgodny z sytuacją. Czy zmienić treść lub dodać sygnał nad podsumowaniem — decyzja właściciela (wpis #284), nie Operatora.

## Ograniczenia

1. S4b używa testowego haka, który ustawia `aiTurnAwaitingBattle` i `battleUiResolving` (stan `resolving: true` w `battleState`). To ten sam hak co `hotseat-drugi-fotel-tura-test.cjs`. Stan jest sztuczny: w realnej grze okno ataku występuje między fazami tury AI.
2. `aiCmdResume` nie jest odczytywany (brak hooka); warunek sprawdzony tylko przez flagę `aiTurnAwaitingBattle`.
3. Widoczność dymka oceniono ze zrzutów 150 ms i 700 ms (screenshot), nie z animacji ani nagrania.
4. Poziom maksymalny: zestaw z harnessu battle-window (Trudny; koszty jednostek Wysoki; kultura trudna; dyplomacja trudna; barbarzyńcy trudni; rzeki Dużo; civTypes 14; jakość mapy Wysoka). Suwak puli Pracy nie był zmieniany; NIE ZMIERZONO, czy ma wpływ na tę ścieżkę (blokada zapisu nie zależy od ekonomii w sposób, który tu sprawdzono).
5. Zmiana w harnessie: Escape usunięto z S2, bo przy podsumowaniu zamykał je (r1). Menu→Zapisz przy podsumowaniu z Escape nie było mierzone osobno.

## Pliki

- `gra/tools/battle-summary-save-measure.cjs` — poprawiony pomiar (allowlista).
- `dyspozycje/autobot/runs/R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1/30-obrona-claude.md` — ten raport.
- `dyspozycje/autobot/runs/R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1/evidence-r2/` — `result.json` i zrzuty r2.
