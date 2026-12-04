# R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1
GOAL: zmierzyć na żywo, co widzi gracz, gdy po bitwie zostaje otwarte podsumowanie i próbuje zapisać grę (skrót Ctrl+S, Menu→Zapisz); ustalić, czy komunikat „Zapis niedostępny w trakcie bitwy” jest myląca dla podsumowania.
ZMIANY/COMMIT: tylko narzędzie pomiarowe `gra/tools/battle-summary-save-measure.cjs`, ten raport i dowody w `evidence/`. Zero zmian w `gra/src` i `gra/data`. Baza: dc4149b7037d5f6e1d639f82aeb4b228c5def46c.
TESTY: pomiar live, Chromium (google-chrome, headless), bundle esbuild poza repo (`gra/tools/test-hook-setcitylimit-live-bundle.cjs`), `?civTest=1`, viewport 1440x900, deviceScaleFactor 1. Wynik: `evidence/result.json` (outcome MEASURED, pageErrors: 0, kod wyjścia 0 w przebiegu 6).
BLOKADY: S2 (Menu→Zapisz) nie dało się wykonać przy podsumowaniu, patrz niżej; S4 nie jest czystą kontrolą bramki ataku AI.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator decyduje, czy komunikat zmienić (wpis #284, pytanie ABC wg zasad); Operator nie zmienia gry.
DEPLOY/PUSH: NIE WYKONANO

## Scenariusz

Rzymianie, mała mapa Kontynenty, seed 4242, zestaw „poziom maksymalny” z harnessu battle-window-save-menu-measure (Trudny; koszty jednostek Wysoki; kultura trudna; dyplomacja trudna; barbarzyńcy trudni; rzeki Dużo; civTypes 14), jakość mapy Wysoka. Po założeniu stolicy 40 jednostek AI podstawionych pod miasto. Bitwa z barbarzyńcami (obrona miasta Rzym) w turze 23, rozstrzygnięta AUTO, ekran „Wynik bitwy” otwarty.

## Punkty blokady zapisu (kod, dosłowne komunikaty, gra/src/main.ts)

| Warunek | Komunikat (dosłownie) | Miejsce |
|---|---|---|
| `isBattleSceneOpen() \|\| isPostBattleSummaryOpen()` | „Zapis niedostępny w trakcie bitwy” | predykat `isSaveBlockedByBattle` ok. l. 43278; komunikat `notifySaveBlockedByBattle` ok. l. 43281; bramki: `persistSaveToSlot` (ok. l. 29244), `openSaveGameDialog` (ok. l. 43363), dialog zapisu (`else if` ok. l. 43510), `doQuickSave` (Ctrl+S), autozapis |
| `humanSeats` — fotel bez stolicy | „Zapis niedostępny przed założeniem pierwszego miasta” | `isSaveBlockedByFirstCity` ok. l. 43287; komunikat ok. l. 43290 |
| `aiTurnAwaitingBattle \|\| aiCmdResume != null` | „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy” | `isSaveBlockedByAiAttackWindow` ok. l. 43302; stała `AI_ATTACK_SAVE_NOTE` l. 43305; przycisk okna przedbitewnego `preBattleSaveBlockedNote` l. 43309 |
| Zapis po porażce | „Zapis po porażce jest wyłączony.” | `doQuickSave`, ok. l. 43460 |

Kolejność w `openSaveGameDialog` i `doQuickSave`: bitwa → stolica → okno ataku AI. Przy podsumowaniu zawsze wygrywa gałąź „w trakcie bitwy”.

## Wyniki pomiaru (tekst z DOM `#civ-hint-toast`; zapis = wpis `[Save] slot=` lub `[Save] autosave` w konsoli)

| Scenariusz | Stan przed akcją | Akcja | Komunikat (dosłownie) | Zapis zapisał slot | Zrzut |
|---|---|---|---|---|---|
| S1 — podsumowanie otwarte + skrót | summaryOpen=true | Ctrl+S | „Zapis niedostępny w trakcie bitwy” | NIE | `evidence/S1-summary-open-ctrl-s.png` |
| S2 — podsumowanie otwarte + Menu→Zapisz | summaryOpen=true | klik w przycisk Menu (1381,101) | brak (menu nie otwarte) | NIE | brak |
| S3 — po zamknięciu podsumowania (kontrola) | summaryOpen=false | Ctrl+S | „Szybki zapis (tura 23)” | TAK (`[Save] autosave tura=23`) | `evidence/S3-after-kontynuuj-ctrl-s.png` |
| S4 — okno przedbitewne otwarte | preBattleOpen=true | Ctrl+S | „Szybki zapis (tura 23)” | TAK (`[Save] autosave tura=23`) | `evidence/S4-prebattle-window-ctrl-s.png` |

Uwagi:
- S1: komunikat pojawia się w DOM w chwili odrzucenia zapisu. Na zrzucie (700 ms po Ctrl+S) dymek NIE jest widoczny; widać „Wynik bitwy” i przycisk KONTYNUUJ. Czy dymek jest zasłonięty przez nakładkę, nie zmierzono.
- S2: `elementFromPoint` w środku przycisku Menu zwraca element nakładki podsumowania (klasa i tekst puste), więc przycisk nie jest osiągalny prawdziwym kliknięciem. Escape przy otwartym podsumowaniu NIE otwiera menu: zamyka podsumowanie (`summaryOpen` przechodzi na false). Menu→Zapisz przy podsumowaniu nie da się wykonać.
- S3: podsumowanie zostało zamknięte przez Escape z S2, więc S3 mierzy stan „po zamknięciu”, a nie ściśle „po KONTYNUUJ” (klik KONTYNUUJ trafił już w zamknięty ekran). Zapis działa zgodnie z kodem.
- S4: harness nie wystawia odczytu `aiTurnAwaitingBattle`/`aiCmdResume`, więc nie wiadomo, czy to okno było oknem ataku AI. Zapis przeszedł. Bramka ataku AI NIE ZMIERZONA (wymaga tury AI czekającej na bitwę).

## Wniosek opisowy

Bitwa jest już rozstrzygnięta, a ekran „Wynik bitwy” czeka na KONTYNUUJ. Gracz naciska Ctrl+S i widzi „Zapis niedostępny w trakcie bitwy”. Bitwa się skończyła, a komunikat mówi, że trwa. Blokada zapisu sama w sobie jest zgodna z kodem (warunek `isPostBattleSummaryOpen`), ale słowa są mylące. Menu→Zapisz przy podsumowaniu nie da się wykonać: przycisk Menu jest zasłonięty, a Escape zamyka podsumowanie.

## Werdykt

- S1 (podsumowanie + Ctrl+S): **MYLĄCY** — tekst mówi „w trakcie bitwy”, a bitwa jest rozstrzygnięta.
- S2 (podsumowanie + Menu→Zapisz): **NIE ZMIERZONO jako komunikat** — po realnej próbie menu nie otwiera się (zasłonięte), Escape zamyka podsumowanie. Komunikat w tej ścieżce nie wystąpił.
- S3, S4: zapis przechodzi (OK), z zastrzeżeniami wyżej.

## Ograniczenia pomiaru

1. Widoczność dymka nad nakładką podsumowania nie zmierzona (brak pomiaru z-index).
2. Menu→Zapisz nie zmierzone wizualnie; zasłonięcie potwierdzone `elementFromPoint`.
3. S3 po zamknięciu przez Escape, nie przez KONTYNUUJ.
4. S4 nie mierzy bramki ataku AI (brak hooka na `aiTurnAwaitingBattle`).
5. Poziom maksymalny: przyjęto zestaw z harnessu battle-window (Trudny, koszty Wysoki, kultura i dyplomacja trudne, barbarzyńcy trudni, rzeki Dużo). Pula Pracy i liczba rywali nie były zmieniane; w tej ścieżce zapisu nie mają znaczenia.

## Zmiany w repo (ta runda)

- `gra/tools/battle-summary-save-measure.cjs` — pomiar (nowy plik, allowlista).
- `dyspozycje/autobot/runs/R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1/10-operator-claude.md` — ten raport.
- `dyspozycje/autobot/runs/R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1/evidence/` — `result.json` i cztery zrzuty PNG.

Nie zmieniono `gra/src`, `gra/data`, `WERSJE.md`, `gra-robocza/`, `rust-port/`. Nie uruchamiano `npm run build`/`dev` w `gra/`; bundle zbudowany esbuildem poza repo (scratchpad).
