# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Obrona Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar/diagnoza; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalić mechanizm przewagi obrońcy w scenie 1 na 1 i czy jest zamierzony. Skutek dla gracza: czy atakujący w tym układzie ma wbudowaną wadę pierwszego ciosu.
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da (origin/main); kandydat do obrony: fc05007dac3dfec6dc2bf693b532984bffd6630e.
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/30-obrona-claude.md`. Kod i dane pomiarowe bez zmian.
TESTY: nie uruchamiano nowych pomiarów w tej rundzie (obrona = korekta raportu i dowodów). Sprawdzono ręcznie cytowane linie `gra/src/battle/battleScene.ts` oraz zawartość `pomiary/dane-surowe.json.gz` (pola `ctrlInit`/`setLog`, `startHp`). Kontrole K1–K5 NIE ZMIERZONO.
BLOKADY: K1–K5 (wymuszona kolejność, symetria, zerowy teren, morale/pościg, fort) nadal NIE ZMIERZONO; ślad `_strikeOnArrival` nie zmierzony; składy poza 1 na 1 bez przedziałów ufności.
RUNDY: 2/5 (obrona)
NASTĘPNY KROK: pomiar K1 z działającym wymuszeniem kolejności i kontrola 4 kratek (Operator, kolejna runda); pytanie zamierzoności do właściciela dopiero po wyniku K1 i skutku w rozstawieniach innych niż 5 kratek.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

| Nr | Zarzut (skrót) | Decyzja | Dowód / zmiana |
|---|---|---|---|
| 1 | Błędny cytat linii 6185 i pominięty komentarz zamierzenia | PRZYJMUJĘ | Linia 6185 leży w `_resumeFullMoveLive` (`battleScene.ts:6174`), czyli po zatrzasku. Przed zatrzaskiem działa `_advanceStep`. Tam: `battleScene.ts:8765–8769` zawiera komentarz „Przed pierwszym zderzeniem wrecz: stop -- cios pada w nastepnej turze", a `battleScene.ts:8773–8774` zatrzymuje ruch przy `moveLeft` = 0. Cytat zamierzenia został dodany do §1 niniejszego raportu. |
| 2 | K1–K5 niewykonane, nagłówek „Mechanizm: USTALONY” | PRZYJMUJĘ | Nagłówek zmieniony na „Mechanizm: WNIOSEK Z KODU I ŚLADU (nie potwierdzony eksperymentem)”. Kontrole pozostają NIE ZMIERZONO. |
| 3 | K1 bez dowodu w danych (setter „6×”) | PRZYJMUJĘ | W `dane-surowe.json.gz` pola `ctrlInit` i `setLog` są `null` we wszystkich 48 rekordach `ctrl:"swap"` i `ctrl:"none"`. Twierdzenie „setter wywołany 6×” nie ma pokrycia w danych i zostaje wycofane. Wynik K1 traktuję jako NIEZWERYFIKOWANY (nie jako dowód braku efektu). |
| 4 | Błędne `startHp` (sumowanie `u.hp` zamiast `u.bu.hp`) | PRZYJMUJĘ | Błąd potwierdzony w `pomiary/instrumentacja.patch` (linia dodająca `startHp` sumuje `u.hp`). Pole `startHp` w `dane-surowe.json.gz` (np. `{a:0,d:16}`) jest NIEPOPRAWNE i nie wchodzi do żadnej tabeli ani wniosku. Nie przeliczano danych: pole oznaczone jako nieużywane. |
| 5 | Wniosek „wada atakującego” szerszy niż dane | PRZYJMUJĘ | Zakres zawężony (patrz §5). Dane 3v3 pokazują obrońcę wygrywającego 8/8 w piechocie wręcz, ale 4/8 w mieszanym i atakującego 5/8 w dystansowym: związek pierwszego ciosu z wygraną NIE jest ustalony. |
| 6 | Efektywne N = 8 w składach, bez przedziałów ufności | PRZYJMUJĘ | Orientacje barb i player mają identyczne ziarna, listy rund i wyniki (np. P3v3wrecz: `[15,15,16,16,16,17,17,19]`). Tabela §4 pokazuje jedną serię N=8 na komórkę, nie dwie próby. |

## 1. Wniosek (klasyfikacja)

**Mechanizm: WNIOSEK Z KODU I ŚLADU, nie potwierdzony eksperymentem.** **Zamierzenie: NIEUSTALONE.** Klasyfikacja: **NIEUSTALONE** (zamierzenie); mechanizm wskazany w kodzie jako hipoteza najbardziej zgodna ze śladem.

- Ślad rundy 1 (12/12 przebiegów, obie orientacje, seedy 1–6, tryb pewny = n=1): atakujący startuje 5 kratek od obrońcy z MP 4. W swojej aktywacji (n=1) przechodzi 4 kratki, staje przy wrogu z MP 0, **bez ciosu**. Obrońca (n=2) jest już przy nim (odległość 1) i zadaje pierwszy cios (`d1`). Wynik: obrońca wygrywa 12/12 w tym układzie.
- Hipoteza mechanizmu (z kodu): (a) ruch w `_advanceStep` zatrzymuje się przy wyczerpaniu MP (`battleScene.ts:8773–8774`), a przed pierwszym zderzeniem wręcz komentarz w `battleScene.ts:8765–8769` każe stanąć („cios pada w następnej turze”); (b) cios na dojściu (`_strikeOnArrival`, `battleScene.ts:9335–9337`) działa tylko przy `_fullMoveRuleActive`, czyli po zatrzasku wzwarcia (`battleScene.ts:9329`). W rundzie 1 przed pierwszym ciosem zatrzasku nie ma, więc dochodzący nie uderza.
- Hipoteza NIE jest potwierdzona: kontrola K1 nie została zmierzona poprawnie (§3), a K2–K5 nie wykonano. Nie wiadomo, czy samo wyczerpanie MP (bez zatrzasku) wystarcza do przewagi, bo nie zmierzono układu z 4 kratkami.
- Skutek dla gracza (bez rekomendacji): w scenie 1 na 1, gdy strony startują 5 kratek od siebie, atakujący w zmierzonym układzie oddaje pierwszy cios w rundzie 1 dopiero po tym, jak obrońca już uderzył.
- Czy zamierzone: **NIEUSTALONE**. Komentarz w kodzie (`battleScene.ts:8767–8768`) opisuje zatrzymanie przed zderzeniem jako zamierzone dla ścieżki przed zatrzaskiem, ale nie mówi wprost o przewadze obrońcy. Grep na gałęzi dispatchów (`runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/`) z poprzedniej rundy nie wskazał zapisu o pierwszym ciosie w rundzie 1.

## 2. Tabela: ślad rundy 1 per seed

Pełna tabela: `pomiary/trace-1v1.md`. Skrót (identyczny dla seedów 1–6 i obu orientacji, bo tryb pewny i pozycje startu są stałe):

| Seed | Orientacja | Akt. 1 | Ruch | Akt. 2 | Pierwszy cios | Zwycięzca |
|---|---|---|---|---|---|---|
| 1–6 | barb / player | atk (31,77), odl. 5, MP 4 | 5 → 1, MP 0, bez ciosu | def (36,77), odl. 1 | def (dmg 5) | obrońca 12/12 |

Morale i HP przed pierwszym ciosem: 50/22 obie strony. Sekwencja ciosów rundy 1: `d1 a1 a2 d2 d2 d3 d4 d5 d6`.

## 3. Tabela kontroli

| Kontrola | Wynik | Status |
|---|---|---|
| K1 — wymuszona kolejność (zamiana par w `turnOrder`) | ślad bez zmian: atk przed def, pierwszy cios def, 12/12 obrona | NIEZWERYFIKOWANA. Sonda nie zmieniła kolejności (efekt zerowy, przyczyna nieustalona). Pola `ctrlInit` i `setLog` w danych są `null`, więc nie potwierdzają zadziałania setera. |
| K2 — symetryczne rozstawienie (odl. 4 lub zamiana ról pozycji) | NIE ZMIERZONO | |
| K3 — zerowy teren / teren pola | NIE ZMIERZONO (scena w `Rownina`) | |
| K4 — wyłączone morale i pościg | NIE ZMIERZONO | |
| K5 — fort w scenie | NIE ZMIERZONO | |

Wniosek z kontroli: przyczyna nie jest rozdzielona eksperymentalnie. Kontrola K1 nie dała wiarygodnego wyniku, więc mechanizm z §1 pozostaje hipotezą z kodu i śladu.

## 4. Tabela składów (poza 1 na 1)

Pełna tabela: `pomiary/comp-3v3.md`. Scena, tryb losowy, seedy 1–8, Równina, bez fortu. Obie orientacje dały identyczne listy rund i wyniki, więc efektywne N = 8 na komórkę.

| Skład | Obrońca wygrywa % | Atakujący wygrywa % | Mediana rund |
|---|---|---|---|
| 3 Wojownik vs 3 Wojownik | 100 (8/8) | 0 | 16 |
| 2 Wojownik + 1 Łucznik vs to samo | 50 | 50 | 15 |
| 3 Łucznik + 3 Oszczepnik vs to samo | 37,5 | 62,5 | 15 |

Wniosek ograniczony: przewaga obrońcy w czystej piechocie wręcz utrzymuje się w tej próbie (8/8), w składzie mieszanym zanika (50%), w dystansowym odwraca się (atakujący 62,5%). N=8 na komórkę to mała próba, bez przedziałów ufności. Nie zmierzono, czy odwrócenie wynika z pierwszego ciosu, czy ze strzałów.

## 5. Odpowiedź na pytanie właściciela (zakres)

Zmierzono wyłącznie: 1 na 1, Wojownik vs Wojownik, start 5 kratek, MP 4, Równina, bez fortu, tryb pewny (n=1). W tym układzie atakujący nie zadał pierwszego ciosu w 12/12 przebiegów. Nie zmierzono innych rozstawień, MP ani składów wpływu pierwszego ciosu na wynik. Nie formułujemy rekomendacji decyzji. Pytanie do właściciela dopiero po wyniku K1 i pomiarze 4 kratek.

## 6. Pliki

- `pomiary/trace-1v1.md` — ślad rundy 1 per seed + kontrola K1 (NIEZWERYFIKOWANA).
- `pomiary/comp-3v3.md` — składy poza 1 na 1 (N=8 na komórkę).
- `pomiary/dane-surowe.json.gz` — surowe wyniki. UWAGA: pole `startHp` błędne, `ctrlInit` i `setLog` = `null`; nie używać tych pól.
- `pomiary/instrumentacja.patch` — patch sondy (błąd `startHp` w linii sumującej `u.hp`).
- `pomiary/trace-driver.cjs` — driver uruchamiający sondę.

## 7. Uwagi dla orkiestratora

- Wniosek z `R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1` (cios obrońcy w rundzie 1, 12/12) jest zgodny z tym pomiarem tylko dla układu 5 kratek, MP 4, n=1.
- Zachowanie przy 4 kratkach i w składach po zatrzasku nie zostało zmierzone; nie wnioskować poza zmierzony układ.
- Pole `startHp` w danych surowych należy uznać za błędne; ewentualne przeliczenie wymaga ponownego pomiaru z poprawioną instrumentacją.
- Decyzje o grze (czy dochodzący ma uderzać w rundzie 1) są pytaniem do właściciela wg ZASAD ABC; nie wpisywałem ich jako decyzji.
