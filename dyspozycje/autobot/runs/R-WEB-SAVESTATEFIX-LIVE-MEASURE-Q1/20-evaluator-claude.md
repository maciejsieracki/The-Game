# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — raport Evaluatora (Claude, runda 2/5)

STATUS: FAIL
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: Zmierzyć na żywo (A) wczytanie zapisu z aktywnym licznikiem cudu AI i 6 tur po wczytaniu; (B) zapis w oknie przedbitewnym tury AI i wznowienie tury AI.
ZMIANY/COMMIT: oceniany kandydat 6b2160da8092be5c423ac00154a4e62cd6b421e7 (baza 554a62e45). Allowlista: OK (gra/tools/savestate-live-measure.cjs + 10-operator-claude.md + 4 pliki evidence; zero zmian gra/src, gra/data, testów, WERSJE.md).

## Odtworzone sprawdzenia
- tsc --noEmit (gra/): kod 0. Kandydat nie zmienia gra/src, więc 5 bramek referencyjnych jest bez zmian względem bazy (NIE uruchamiane osobno, brak zmian produktu).
- Build vite do /tmp: PASS (22,25 s).
- Niezależne odtworzenie A: tryb `ab` seed 4242, T=2, N=3 (krótszy niż 5/6 — przebieg 5/6 seed 777 przekroczył 570 s przy obciążonej maszynie, bez wyniku, NIE liczony): 4/4 tur zgodnych, liczby jednostek 43/50/58 identyczne z JSON-em Operatora dla tych tur. Czyli wynik A Operatora jest wiarygodny w zakresie, który obejmuje.
- Mutacja własna: NIE_ZMIERZONO (kandydat nie dodaje testów dowodowych; harness nie ma asercji, którą dałoby się zmutować — porównanie to JSON.stringify).

## Zarzuty
1. Część B niezmierzona, a kryterium dispatchu wymagało min. 3 seedów. Próbowano 1 seed (4242), 19 tur; seedy 2 i 3 nie próbowane (raport sam to przyznaje). Powód „blokada tury 19” to wada harnessu (nie obsłużył panelu decyzji), nie wynik o grze; nie uzasadnia zaniechania pozostałych seedów. Dowód: 10-operator-claude.md sekcja B; evidence/battle-kontrola-seed4242-log.txt.
2. Tryb battle-save nigdy nie uruchomiony; brak jakiegokolwiek zrzutu ani próby wymuszenia okna przedbitewnego (np. scenariusz wojny / atak AI na gracza), wyłącznie bierne czekanie na `awaiting` w zwykłej rozgrywce 2 AI. Dispatch pkt (B) wymagał „sceneria z wojną”.
3. Porównanie A zbyt słabe względem celu tematu: kompare tylko id/owner/q/r miast oraz id/owner/typeId/q/r jednostek (gra/tools/savestate-live-measure.cjs, `snap`). Nie obejmuje skarbu AI, licznika cudu AI, produkcji/kolejek, HP jednostek ani celu rozkazów — czyli dokładnie tego, co dispatch kazał porównać („miasta, jednostki, skarb AI, licznik cudu z meta zapisu”). Raport przyznaje to, lecz wynik „7/7 ZGODNE” nie dowodzi, że pola cudu/garnizonu są zachowane. Tytułowa sytuacja A („aktywny licznik cudu AI”) nie została sprawdzona jako aktywna: brak dowodu, że w turze 5 licznik cudu w ogóle był niezerowy.
4. Ustawienia maksymalne potwierdzone odczytem tylko dla 6 pól (difficulty, kosztJednostekPace, kultura x2, dyplomacja, wzrostSurowcow…); barbarzyńcy trudny, rivers, civTypesCount=14, cityStates nie zostały zweryfikowane odczytem (raport w sekcji „potwierdzone” sugeruje więcej, niż dowodzi settingsAfterStart). Twierdzenie, że „rivers=9 nie istnieje jako liczba”, nie poparte cytatem z kodu (moje grepy po settings-live/main.ts nie wskazały wartości; NIE rozstrzygnięte).
5. Nie przeczytano runnera pary i adaptera HTTP z runów Codexa (przyznane w raporcie), choć DODATEK nakazywał to w pkt (1) i FAKTY rundy 2 powtórnie.
6. Tylko jeden seed i jeden punkt zapisu (T=5) dla A; brak serii 3 seedów przyjętej dla części B; wynik A to pojedyncza próba.
7. Brak zrzutów ekranu OBEJRZANYCH (dispatch: „surowe JSON i zrzuty OBEJRZANE”); w evidence są wyłącznie JSON/log.
8. Raport deklaruje „STATUS: PASS-WITH-NOTES”, mimo że połowa kryterium binarnego (tabela B) to NIE_ZMIERZONO po 1 próbie; uczciwy wynik wg dispatchu wymagał min. 3 prób przed NIE_ZMIERZONO.

## Mocne strony (informacyjnie)
Brak zmian poza allowlistą; honest NIE_ZMIERZONO tam, gdzie nie zmierzono; A odtwarzalne; harness poprawnie reseeduje RNG po punkcie zapisu w obu przebiegach.

## UWAGI-DLA-ORKIESTRATORA
- Panel „Ważne” z decyzją ekonomiczną blokujący koniec tury 19 (max ustawienia, seed 4242): rozstrzygnąć, czy to bramka (harness ma wybrać odpowiedni przycisk) czy błąd UI. Kandydat na osobny temat.
- Dla rundy 3: wymusić okno przedbitewne scenerią (wojna z graczem + jednostki AI przy graczu), min. 3 seedy; rozszerzyć snapshot o skarb AI i liczniki cudu (jeśli brak haka, opisać jako brak haka, bez zmiany gra/src — albo osobny temat haka).
- Maszyna obciążona innymi runnerami: przebieg ab 5/6 trwa >570 s.

BLOKADY: brak (infra OK; podpis commita zob. SHA)
RUNDY: 2/5 (ocena)
NASTĘPNY KROK: Final Control / decyzja orkiestratora o rundzie 3
DEPLOY/PUSH: NIE WYKONANO
