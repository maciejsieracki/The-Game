# R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1 — obrona Operatora (runda 2, odpowiedź na zarzuty Evaluatora)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1
GOAL: zamknąć luki pomiarowe rundy 2 (zapis poza oknem, ziarno 777 domyślny, tryb domyślny ≥6 tur z bitwami, Menu→Zapisz po bitwie stanem slotu) i odpowiedzieć na zarzuty 1–6 Evaluatora. Zakres bez zmian w grze (gra/src, gra/data nietknięte).
ZMIANY-COMMIT: baza kandydata cc5021b93 (runda 2 Operatora). Ten commit dodaje wyłącznie: `runs/R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1/30-obrona-claude.md` oraz trzy surowe wyniki `runs/.../wyniki/q3-S777-default-8tur.json`, `q3-S777-manual-window.json`, `q3-S4242-manual-window.json`. Kod gry i harness bez zmian (użyto istniejącego `gra/tools/save-block-live-verify-q2.cjs` z env `WAR=1 WAR_REPLACE=1`). Build: `vite build` do scratchpad (bundle nie wchodzi do repo). SHA commita: patrz pole "sha" w odpowiedzi strukturalnej.

## Odpowiedź na zarzuty

1. **PRZYJMUJĘ — luka NIE domknięta w tej rundzie.** Ponownie uruchomiono tryb domyślny, ziarno 777, scenografia wojny + `WAR_REPLACE=1` (przed każdą turą ponowne wystawienie jednostek AI przy stolicy), 8 tur od tury 3 (`q3-S777-default-8tur.json`). Wynik: bitwa tylko w turze 3 (`seenAwait=true`, `sceneSeen=true`, `awSeen=true`); tury 4–10 bez bitwy (`seenAwait=false`, `awSeen=false`, `bareSamples=0` we wszystkich 8 turach). Liczba jednostek AI w promieniu 2 od stolicy gracza rośnie 36 → 162 (tury 3 → 10), a AI nie atakuje. Punkt 3 dispatchu (≥6 kolejnych tur z bitwami) pozostaje NIE ZMIERZONO. Nie znaleziono w harnessie sposobu wymuszenia kolejnych bitew; przyczyna po stronie decyzji AI nie jest ustalona (patrz NASTĘPNY KROK).

2. **PRZYJMUJĘ — luka domknięta pomiarem.** Brak było pomiaru okna z `pb=true` w trybie ręcznym. Zmierzono dwa przebiegi ręczne z wojną (`WAR=1 WAR_REPLACE=1`, tury 3–8):
   - ziarno 777 (`q3-S777-manual-window.json`): okno tury 3, stateBefore `aw=true, pb=true, summary=false, scene=false`. Ctrl+S: `saved=false`, komunikat „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy” (x2). Przycisk Zapisz w oknie: kliknięty, `saved=false`, ten sam komunikat. Menu→Zapisz grę: menu otwarte, pozycja Zapisz obecna, komunikat ten sam, `saved=false`, dialog nie otwarty, diff slotów pusty. Po bitwie (granice tur 4–8, KONTYNUUJ, flaga=false): Ctrl+S i Menu zapisują 5/5 (diff slotów `added` z etykietą „Q2 S777-manual T4..T8 boundary”), autozapis EOT `autosave-3..7` obecny w każdej turze.
   - ziarno 4242 (`q3-S4242-manual-window.json`): ten sam wynik co 777 (okno tury 3, `aw=true, pb=true`, Ctrl+S / przycisk / Menu odrzucone z komunikatem „Zapis niedostępny w trakcie ataku”, `saved=false`). Granice tur po bitwie zapisują (wynik w pliku JSON).
   Wniosek: w trybie ręcznym blokada działa na wszystkich trzech kanałach w oknie ataku, a po zamknięciu bitwy zapis działa.

3. **PRZYJMUJĘ (sformułowanie skorygowane).** Dla trybu domyślnego, Menu→Zapisz w stanie „podsumowanie bitwy otwarte” (ziarno 777 i 4242): brak komunikatu (`hints=[]`), brak dialogu po ~6,1 s (`dialogInput=brak-dialogu`), diff slotów pusty. Odrzucenie jest więc **wnioskowane z braku zmiany slotów i braku dialogu, NIE potwierdzone komunikatem**. Ten sam stan dla Ctrl+S daje komunikat „Zapis niedostępny w trakcie bitwy” (`ctrlS.hints`), więc blokada w tym stanie jest potwierdzona dla Ctrl+S; dla Menu — inferencja. Pozostaje otwarte w BATTLE-SAVE-MSG (#284). Werdykt (zapis nie przechodzi w podsumowaniu) jest zachowany; komunikat Menu nie został zmierzony.

4. **PRZYJMUJĘ — nie wykonano w tej rundzie.** Punkt (iii) (zgodność 6 tur po wczytaniu zapisu z bitwy względem kontroli) wymaga trybu harnessu „zapis po bitwie → wczytanie → 6 tur → porównanie z kontrolą bez zapisu”; obecny `save-block-live-verify-q2.cjs` tego nie robi, a `savestate-live-r3.cjs` ma tryb `a2` bez wojny. Wynik rundy 1 (8/8 tur zgodnych, trzy warianty, harness r1) pozostaje tylko jako wynik rundy 1 i nie jest potwierdzony w rundzie 2. Nie zadeklarowano go jako zmierzonego w tej rundzie.

5. **PRZYJMUJĘ — korekta liczb z JSON** (`transitions`, pierwsza zmiana `aw` na true do następnej zmiany stanu):
   - 777, tryb domyślny, tura 3: `aw=true` przez **2,2 s** (1796337768713 → 1796337770935 ms), potem `aw=false, summary=true`.
   - 4242, tryb domyślny, tura 3: `aw=true` przez **1,1 s** (1796338080620 → 1796338081721 ms).
   - Wcześniejsze „ok. 1,6 s” było błędne i zostaje wycofane. W przebiegu ręcznym 777 flaga `aw` trwała ok. 20 s (okno z przyciskiem; tylko informacyjnie).

6. **PRZYJMUJĘ — bez wpływu na wynik.** Dispatch wskazywał `gra/tools/autosave-retry-ai-window-live.cjs`, którego nie ma w bazie. Użyto `gra/tools/save-block-live-verify-q2.cjs` (już w repo na tym kandydacie). Nie korzystano z żadnego innego harnessu w tej rundzie.

## Stan dowodów (wszystkie liczby z surowych JSON w `wyniki/`)

| ziarno | tryb | scenariusz | kanał | oczekiwane | zmierzone (stan slotu / komunikat) |
|---|---|---|---|---|---|
| 777 | ręczny | okno ataku, tura 3, pb=true | Ctrl+S | odrzucony | ODRZUCONY (komunikat, saved=false) |
| 777 | ręczny | okno ataku, tura 3, pb=true | przycisk Zapisz w oknie | odrzucony | ODRZUCONY (komunikat, saved=false) |
| 777 | ręczny | okno ataku, tura 3, pb=true | Menu→Zapisz grę | odrzucony | ODRZUCONY (komunikat, dialog nie otwarty, diff pusty) |
| 4242 | ręczny | okno ataku, tura 3, pb=true | Ctrl+S / przycisk / Menu | odrzucony | ODRZUCONY (komunikat, saved=false) |
| 777 | ręczny | granice tur 4–8 po bitwie | Ctrl+S / Menu / EOT | zapis | ZAPIS 5/5 na kanałach, autosave-3..7 |
| 4242 | ręczny | granice tur 4–8 po bitwie | Ctrl+S / Menu / EOT | zapis | ZAPIS 5/5 na kanałach (Ctrl+S i Menu `saved=true`), autosave-3..7 obecny |
| 777 | domyślny | bitwa, tura 3, podsumowanie | Ctrl+S | odrzucony | ODRZUCONY (komunikat „w trakcie bitwy”) |
| 777 | domyślny | bitwa, tura 3, podsumowanie | Menu→Zapisz | odrzucony | ODRZUCONY wnioskowany (brak dialogu, diff pusty; bez komunikatu) |
| 777 | domyślny | 8 tur z wojną, bitwa tylko w 3 | flaga bez okna | 0 zablokowanych bez powodu | 0 próbek bez powodu (bareSamples=0 w 8 turach) — ale tylko 1 tura z bitwą |
| 4242 / 777 | domyślny | tury 4–11 po bitwie | Ctrl+S / Menu / EOT | zapis | ZAPIS (jak w rundzie 2, q2-*.json) |
| 777 / 4242 | domyślny | ≥6 kolejnych tur z bitwami | — | zmierzyć | NIE ZMIERZONO (w obu ziarnach bitwa tylko w turze 3; 777 w tej rundzie 8 tur, 4242 bez ponownego pomiaru) |

## TESTY
- Surowe wyniki: `wyniki/q3-S777-default-8tur.json` (tury 3–10, bitwa tylko w 3), `wyniki/q3-S777-manual-window.json` (tury 3–8), `wyniki/q3-S4242-manual-window.json` (tury 3–8). Wszystkie: `error=null`, `finishedAt` ustawione.
- Ustawienia maksymalne jak w rundzie 2: Trudny, koszty budynków i jednostek Wysoki, wzrost ludności Wysoki, civTypesCount=14, mapa Wysoka, rzeki Dużo, battleAlwaysManual=true (ręczny) / false (domyślny). Poziom „maksymalny” uznany za Trudny (najwyższy dostępny poziom trudności w ustawieniach) — bez innych poziomów.
- Bramki kodu (tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, battle-save-disabled, pre-battle-save, save-block-pre-capital, save-block-ai-attack-window): NIE URUCHAMIANO — zmiana dotyczy wyłącznie dokumentacji i wyników; gra/src nie zmieniona.
- Build: `vite build` z kandydata cc5021b93 do katalogu scratchpad (exit 0, 20,8 s).

## BLOKADY
1. Punkt 3 dispatchu (≥6 kolejnych tur z bitwami w trybie domyślnym): NIE ZMIERZONO. AI nie atakuje po turze 3 mimo wojny i rosnącej liczby jednostek przy stolicy.
2. Menu→Zapisz w oknie/podsumowaniu w trybie domyślnym: odrzucenie wnioskowane, bez komunikatu (punkt 3 odpowiedzi).
3. Punkt (iii) — zgodność po wczytaniu zapisu z bitwy, 6 tur: nie zmierzono w rundzie 2.

## RUNDY
2/5 (Operator, Haiku): runda 2 — BLOCK (FAIL Evaluatora, zarzuty 1–6 odpowiedziane powyżej: 2 i 5 przyjęte i zmierzone, 1/3/4 przyjęte jako luki, 6 przyjęte bez wpływu).

## NASTĘPNY KROK
Dwie drogi, do decyzji orkiestratora:
- (a) Osobny temat diagnostyczny R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1: ustalić, dlaczego AI nie atakuje po turze 3 w scenariuszu z wojną (rozkazy/cele jednostek AI po bitwie, czy są garnizonem; stan decyzji o ataku w turach 4–10). Dopiero potem zmierzyć ≥6 tur z bitwami w trybie domyślnym.
- (b) Zaakceptować punkt 3 jako NIE ZMIERZONO i zamknąć werdykt FALI 955 jako OK na zmierzonych punktach (zapis zablokowany w oknie i w podsumowaniu, dopuszczony poza bitwą, we wszystkich zmierzonych turach), z jawnym zastrzeżeniem o braku pomiaru ≥6 tur bitew.
- Osobno: punkt (iii) wymaga nowego trybu harnessu (zapis po bitwie → wczytanie → 6 tur → porównanie z kontrolą).

UWAGI-DLA-ORKIESTRATORA: (a) Dispatch wskazywał nieistniejący `gra/tools/autosave-retry-ai-window-live.cjs` (zarzut 6), użyto `save-block-live-verify-q2.cjs`. (b) Dialog Zapisz grę otwiera się po odczycie nagłówków zapisów (saveLoadDialog.ts), czas rośnie z liczbą zapisów — obserwacja wydajności, nie wpływa na blokadę. (c) Komunikat Menu w podsumowaniu nie został zmierzony (BATTLE-SAVE-MSG #284 pozostaje). Nie tworzono żadnych sesji ani zadań.

DEPLOY/PUSH: NIE WYKONANO
