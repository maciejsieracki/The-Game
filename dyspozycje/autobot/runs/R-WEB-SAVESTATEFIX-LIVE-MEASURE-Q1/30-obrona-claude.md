# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — obrona Operatora (Haiku, runda 2/5, po zarzutach Evaluatora 5a1806a7)

STATUS: PASS-WITH-NOTES (część A: 2 seedy zmierzone, 7/7 tur zgodnych; część B: NIE_ZMIERZONO z podaniem prób i blokad)
DOMAIN: GAME (pomiar, bez zmian gra/src i gra/data)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: Na żywo sprawdzić, czy wznowienie tury AI po wczytaniu zachowuje przebieg: (A) zapis z aktywnym licznikiem cudu AI i 6 tur po wczytaniu względem przebiegu bez zapisu; (B) zapis w oknie przedbitewnym w trakcie tury AI i wczytanie.
BAZA: origin/main 554a62e45d8f2d41fdd8ac4fc901e5391205a88b; kandydat 6b2160da8092be5c423ac00154a4e62cd6b421e7 (checkout --detach).

## Odpowiedzi na zarzuty Evaluatora

1. **Część B niezmierzona, dispatch wymagał min. 3 seedów — PRZYJMUJĘ.** Wykonano próby battle-control na czterech seedach (4242, 1, 2, 3), każda do tury 20 lub do blokady. Żaden przebieg nie wszedł w okno przedbitewne (`seenAwait` = false w każdej turze, które przeszło). Wyniki: seed 4242 (dwa przebiegi: stall T20 przed poprawką; probe do T20 bez okna), seed 2 (do T20, bez okna), seed 1 (stall T19, 41 prób), seed 3 (stall T17, 41 prób, również po poprawce z modalem cywilizacji). Dowody: `evidence/r3-battle-control-seed*.json`, `r3-battle-control-seed*-log.txt`, `r3-probe-seed4242*`.

2. **Tryb battle-save nigdy nie uruchomiony — PRZYJMUJĘ.** Bez okna przedbitewnego nie ma punktu zapisu. Tryb wymaga scenerii wojny wymuszającej atak AI; w harnessie brak takiego haka (żaden z istniejących haków w `gra/src/game/civ-test-hooks.ts` nie wymusza ataku AI na miasto gracza w tej rundzie, a zmiana gra/src jest poza allowlistą). Zapisuję jako blokadę, nie jako wynik.

3. **Porównanie A zbyt słabe (miasta/jednostki, brak skarbu, licznika cudu, HP, rozkazów) — PRZYJMUJĘ.** Funkcja `snap` w `gra/tools/savestate-live-measure.cjs` zwraca `turn`, `cities`, `units` i `awaiting`; porównanie `modeAb` używa `JSON.stringify({c: cities, u: units})`. Skarbu AI, licznika cudu i aiCmdResume nie odczytano. Odczyt skarbu/cudu wymaga rozszerzenia dumpState w grze (poza allowlistą tej rundy). Licznik cudu w T=5 nie został wykazany jako aktywny.

4. **Poziom maksymalny zweryfikowany tylko dla 6 pól — CZĘŚCIOWO PRZYJMUJĘ, CZĘŚCIOWO ODRZUCAM.**
   - PRZYJMUJĘ: `__settingsLive.getSettings()` (gra/src/main.ts ok. L34710) zwraca tylko sześć pól: `diplomacyWarLevel`, `kulturaReligiaLevel`, `kulturaReligiaLevelAI`, `wzrostSurowcowZEpoka`, `kosztJednostekPace`, `difficulty` (dowód: `ab-A-seed4242-T5-kontrola-vs-zapis.json`, klucz `settingsAfterStart`). Barbarzyńcy, rzeki, civTypesCount i cityStates NIE są odczytywane po starcie — NIE_ZMIERZONO.
   - ODRZUCAM tezę „rivers=9 nie istnieje” w formie, w jakiej była w raporcie rundy 1: dowód z kodu — `gra/src/map/newGameMapDefaults.ts:195`: `DENSITY_MENU_LABELS = ['Mało', 'Normalnie', 'Dużo']`, a `:206` mapuje tier `high` na `'Dużo'`. Gęstość rzek w UI ma trzy poziomy nazwane; najwyższy to `Dużo`. Harness ustawia `rivers: 'Dużo'` (MAX_PARAMS). Liczba 9 nie pojawia się w kodzie tego menu, więc maksimum zmierzono jako `Dużo` (nie jako liczbę).
   - Maksimum przyjęte: difficulty `Trudny`, kosztJednostekPace `wysoki` (x4), kulturaReligiaLevel i AI `trudny`, diplomacyWarLevel `trudna`, barbariansLevel `trudny`, rivers `Dużo` (najwyższy poziom menu), civTypesCount 14, cityStatesCount 2. Pięć z nich odczytano po starcie; trzy (barbarzyńcy, civTypesCount, cityStates) tylko podano w parametrach startu — NIE_ZMIERZONE jako odczyt.

5. **Nie przeczytano runnera pary i adaptera HTTP Codexa — PRZYJMUJĘ, z uzupełnieniem.** W tej obronie przeczytano: wpisy SAVESTATEFIX w `dyspozycje/autobot/KOLEJKA-PRZEJECIA-20261130.md` na `origin/codex/auto-infra-roads-frontier-intake` (wiersz 8, linie 260, 272, 284–298) oraz dispatch `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1/00-dispatch.md`. Runner pary i adapter HTTP: `git ls-tree -r --name-only origin/codex/auto-infra-roads-frontier-intake | grep -i savestate` zwraca tylko ten jeden plik dispatchu; `grep -ci "runner\|adapter"` nie wskazuje plików o takich nazwach w obrębie SAVESTATEFIX. Runnera pary i adaptera HTTP nie ma w tej gałęzi pod nazwami z DODATKU — NIE_ZNALEZIONO, dlatego nie były czytane.
   Dodatkowo w `gra/src/game/save.ts` (1164 linie) nie występuje `aiCmdResume` (grep bez trafień), co potwierdza tezę Codexa, że snapshot nie zapisuje tego pola. Nie jest to pomiar zachowania.

6. **Część A: jeden seed i jeden punkt zapisu — CZĘŚCIOWO PRZYJMUJĘ.** Dodano drugi seed: `ab 1 5 6` → `r3-ab-seed1-T5.json`, porównanie 7/7 zgodne (tury 5–11, miasta 42→58, jednostki 54→96, identyczne w obu przebiegach). Seed 4242 (`ab-A-seed4242-T5-kontrola-vs-zapis.json`) też 7/7. Nadal jeden punkt zapisu (T=5); więcej punktów nie zmierzono — NIE_ZMIERZONE.

7. **Brak zrzutów ekranu obejrzanych — CZĘŚCIOWO PRZYJMUJĘ.** Zrzut końca przebiegu `r3-battle-control-seed2-koniec.png` został odczytany (narzędzie Read). Pokazuje na turze 20 otwarty modal „Odkryłeś nową cywilizację” (przyciski AUDIENCJA / ZAMKNIJ) nad mapą, z panelem „Produkcja: Rzym — WYMAGA DECYZJI” i przyciskiem „WYKONAJ 1”. Zrzutów z części A nie wykonano (harness A nie robi zrzutów) — NIE_ZMIERZONE.

8. **Status PASS-WITH-NOTES przy niezmierzonej połowie — PRZYJMUJĘ jako niespójność nagłówka.** W tej obronie status opisuje stan faktyczny: A zmierzone na 2 seedach, B NIE_ZMIERZONE z podaniem prób i blokad. Dispatch dopuszcza uczciwe NIE_ZMIERZONO z powodem; nie uznaję tego za zamknięcie tematu SAVESTATEFIX.

## Co zmieniono w tej obronie

- `gra/tools/savestate-live-measure.cjs` (allowlista `gra/tools/savestate-live-*.cjs`):
  - recovery w pętli battle-control rotuje decyzje (`Zwiększ podatek do 50%`, `Zmienię sam`, `WYKONAJ`, `OTWÓRZ`, `ZAMKNIJ`) zamiast zawsze klikać WYKONAJ;
  - modal „Odkryłeś nową cywilizację” jest zamykany ZAMKNIJ przed resztą;
  - logowanie blokad końca tury (`[EndTurn]`) z konsoli do `errors`; zrzut DOM w NO-PROGRESS;
  - zrzut `-koniec.png` przy zakończeniu battle-control.
- Brak zmian w gra/src i gra/data. Brak zmian w WERSJE.md, gra-robocza/, rust-port/.

## Część A — wynik (2 seedy, T=5, N=6, maksymalne ustawienia)

| Seed | Punkt zapisu | Tury po wczytaniu | Zgodność stanu (miasta + jednostki) | Dowód |
|---|---|---|---|---|
| 4242 | T=5 | 5–11 | 7/7 ZGODNE | `ab-A-seed4242-T5-kontrola-vs-zapis.json` |
| 1 | T=5 | 5–11 | 7/7 ZGODNE | `r3-ab-seed1-T5.json` |

Nie porównywano: skarbu AI, licznika cudu AI, HP, rozkazów, aiCmdResume (brak haka odczytu).

## Część B — NIE_ZMIERZONE (battle-control, zapis w oknie: nie wykonano)

| Seed | Osiągnięta tura | Okno przedbitewne (seenAwait) | Blokada | Dowód |
|---|---|---|---|---|
| 4242 | 20 (probe) | nie wystąpiło (19 zakończonych tur, `seenAwait` false) | stall T20 w pierwszym przebiegu, przejście w probe | `r3-probe-seed4242*`, `r3-battle-control-seed4242*` |
| 2 | 20 | nie wystąpiło | modal „Odkryłeś nową cywilizację” na końcu (zrzut) | `r3-battle-control-seed2*` |
| 1 | 18 (stall T19) | nie wystąpiło | 41 prób zakończenia tury; panel „Ważne 2 / Zmienię sam” + ZAMKNIJ | `r3-battle-control-seed1*` |
| 3 | 16 (stall T17) | nie wystąpiło | 41 prób; „Ważne 2 / Zmienię sam” + ZAMKNIJ, także po poprawce | `r3-battle-control-seed3*` |

Battle-save: nie uruchomiono (brak okna). Liczba prób B: 4 seedy, łącznie 5 uruchomień battle-control.

## Interpretacja (nie wniosek o błędzie gry)

- Wynik A (2 seedy, 14/14 tur zgodnych) nie dowodzi braku błędu wznowienia: nie objęto skarbu, licznika cudu ani aiCmdResume, a okno B nie zostało osiągnięte.
- Blokada końca tury przy ustawieniach maksymalnych ma co najmniej dwa źródła widoczne w zrzutach i logu: modal „Odkryłeś nową cywilizację” (zamykany ZAMKNIJ) oraz decyzje w panelu „Ważne”/„Wymaga decyzji” (tax / Zmienię sam). Harness nie rozstrzyga ich w 100% przypadków. Czy to zamierzona bramka czy błąd UI — NIE_ZMIERZONE.
- Nie stwierdzono BŁĘDU GRY w tej rundzie (brak różnicy w porównaniu A).

## BLOKADY

1. Część B: okno przedbitewne nie wystąpiło w 20 turach na seedach 4242 i 2 oraz nie dało się dojść do tury >18 na seedach 1 i 3 (blokada końca tury). Brak haka wymuszającego atak AI (sceneria wojny).
2. Brak odczytu skarbu AI, licznika cudu i aiCmdResume (brak haka; zmiana gra/src poza allowlistą).
3. Barbarzyńcy, civTypesCount i cityStates ustawione w parametrach startu, nieodczytane po starcie.
4. Runner pary i adapter HTTP Codexa: nie znaleziono na gałęzi pod nazwami z DODATKU.
5. Zrzuty z części A: brak.

## RUNDY

2/5 (ta obrona). Poprzednia runda 2 bez zmian w produkcie; ta obrona dodała pomiary A (seed 1) i próby B (seedy 1, 2, 3).

## UWAGI-DLA-ORKIESTRATORA

- Kandydat na osobny temat (NIE integrować w tym temacie): blokada końca tury przy ustawieniach maksymalnych — modal „Odkryłeś nową cywilizację” (ZAMKNIJ) i panel „Ważne” z decyzją (tax / Zmienię sam) nie zwalniają końca tury w harnessie; ustalić, czy to bramka zamierzona (wtedy harness musi obsłużyć właściwym przyciskiem) czy błąd UI.
- Dla pomiaru B potrzebny hak wymuszający atak AI na miasto gracza w turze (scenaria wojny), albo tryb z ustawioną wojną w `?playtest` — poza tą obroną.
- Dla pomiaru A potrzebny odczyt skarbu AI, licznika cudu i aiCmdResume z haka testowego (nowy hak, wymaga gra/src).
- Zasoby: `/tmp/ssl-q1-r3` (dist ~100 MB) i dowiązanie `gra/node_modules` do usunięcia po zapisie raportu.

NASTĘPNY KROK: orkiestrator decyduje o rundzie 3 (B wymaga haka scenerii wojny albo rozstrzygnięcia blokady końca tury; A wymaga haka odczytu). Nie zamykać SAVESTATEFIX na podstawie tej obrony.
DEPLOY/PUSH: NIE WYKONANO
