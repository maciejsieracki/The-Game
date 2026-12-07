STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat planistyczny; zero zmian kodu, danych i narzędzi)
TEMAT: R-WEB-BATTLE-RANGED-ENGAGEMENT-LOCK-UNIFIED-MODEL-PLAN-Q1
GOAL: plan jednolitego modelu: dystansowi strzelają do momentu ataku wręcz, zwarcie wiąże do śmierci lub rozbicia, odskok po ciosie tylko dla Hastati i Rzymian; piechota z oszczepami jak Hastati.
BAZA: f3239c6ea1af3acd271f3b07b4a454f13c18e458 (origin/main, refs/keep/INTEG967-r1-cand)
ZMIANY/COMMIT: tylko ten plik raportu (allowlista runs/R-WEB-BATTLE-RANGED-ENGAGEMENT-LOCK-UNIFIED-MODEL-PLAN-Q1/**). Zero zmian w gra/src, gra/data, gra/tools, WERSJE.md.
TESTY: pomiar bitew NIE ZMIERZONO w tej rundzie (sekcja 2). Walidacja faktów danych: odczyt gra/data/units.json (75 jednostek) skryptem node, bez zapisu.
BLOKADY: brak techniczny; pomiary bitew AUTO wymagają osobnej rundy. Commit z podpisem: patrz sekcja 7.
RUNDY: 1/5
NASTĘPNY KROK: runda pomiarowa (sekcja 2) + turniej pytań C-018 dla decyzji z sekcji 4.
DEPLOY/PUSH: NIE WYKONANO

Uwaga o źródle: w 00-dispatch.md nie ma osobnego pliku DODATEK (ścieżka z zadania nie istnieje w gałęzi). Treść DOPISKU jest na końcu 00-dispatch.md i została uwzględniona.

---

## 1. Stan obecny (plik:linia, gra/src/battle/battleScene.ts, 21876 linii)

### 1.1 Wybór akcji dystansowej
- `_rangedAction` (l. 6996). Kolejność: (1) KITE, gdy wróg wręcz jest w odległości <= MELEE_SAFE_GAP (l. 989 = 2) i `ru.primaryRanged && ru.rangedKite !== false` (l. 7017-7019). Krok wstecz wybiera `_bestKiteShotStep` (l. 7307); gdy takiego kroku nie ma, strzela z miejsca. (2) SHOOT, gdy cel jest w zasięgu (`_rangedTargetInRange`, l. 7389; dystans >= 1, więc strzał do przylegającego wroga jest dozwolony bez kary i bez osobnego minimum). (3) APPROACH (l. 7134-7153).
- `primaryRanged` = `isPrimaryRanged` (l. 1508-1516): kategorie lucznik, procarz, oszczepnik. Rydwan i konnica są wykluczone (l. 1512-1514), więc NIE kitują i idą przez `_cavalryAction` (l. 6694).
- `canShoot` = `rangedBase && ammoLeft > 0` (l. 1491). Bez pocisków wraca do ścieżki wręcz (komentarz l. 7646).

### 1.2 Zwarcie i „związanie”
- Zatrzask wzwarcia `_meleeLatched`: deklaracja l. 2781; ustawienie l. 8561 i l. 8572; reset l. 3660 i l. 11392. Ustawiany przy pierwszym kontakcie wręcz (`_meleeContactNow`, l. 8550). Po zatrzasku tempo jest nieograniczone (`_paceCapFor`, l. 8574, 8607).
- Zatrzask NIE jest blokadą ruchu. Nie ma pojęcia strefy kontroli (ZOC) ani statusu „związany”, który wiąże jednostkę z konkretnym wrogiem. Zbiór `engaged` (l. 2791, 9592-9594, 9829-9835) służy do pierwszego ciosu, nie do ruchu.
- Reguła po ciosie: `_continueAfterStrike` (l. 9363; komentarze l. 9320-9321 i l. 6199-6201; decyzja Q64=A z 2026-12-05). Obowiązuje, gdy `_fullMoveRuleActive` (l. 9337-9344): zatrzask, brak oblężenia, brak routed, brak ręcznego rozkazu gracza.
- Jeden cios na turę: `struckRound` / `ONE_STRIKE` (l. 9323-9325). Po ciosie `done` jest opakowany w `_continueAfterStrike` (l. 9330).
- Pościg za rozbitym wrogiem: `PURSUIT_REPLAN` (l. 5930) dotyczy celu ze statusem `routed` (pole l. 2066; ustawienie l. 10500).

### 1.3 Strzelec zaatakowany wręcz
- NIE USTALONO jako pełna lista ograniczeń. Z odczytu kodu wynika, że KITE (l. 7008-7040) uruchamia się przy `dist <= 2` i wybiera krok WSTECZ. Strzelec zaatakowany wręcz MOŻE więc się cofnąć, jeśli istnieje kafel wsteczny z zasięgiem (`_bestKiteShotStep`). Zakazu odskoku dla strzelca nie ma.
- Morale i ucieczka: `routed` (l. 2066, 10477-10500). Reguła ręcznej bitwy z Q70 (tylko ruchy gracza i ucieczka) NIE jest wyodrębniona jako osobna reguła; szczegóły NIE USTALONO.

### 1.4 Parametry wręcz jednostek dystansowych (units.json: meleeAttack, weaponDamage, „Atak dystansowy”, „Ilość pocisków”)

| Jednostka | Kultura | Typ | dyst | zasięg | pociski | melee | wd |
|---|---|---|---|---|---|---|---|
| Procarz | — | Slinger | 4 | 4 | 15 | 1 | 0 |
| Oszczepnik | — | Distance | 4 | 2 | 6 | 1 | 0 |
| Łucznik | — | Distance | 4 | 3 | 12 | 2 | 2 |
| Oszczepnik Zulu | Zulusi | Distance | 5 | 2 | 10 | 1 | 0 |
| Procarz (Huaracoc) | Inkowie | Slinger | 4 | 5 | 15 | 1 | 0 |
| Oszczepnik (Estólica) | Inkowie | Distance | 5 | 2 | 6 | 1 | 0 |
| Łucznik egipski | Egipt | Distance | 5 | 4 | 12 | 1 | 0 |
| Łucznik nubijski | Egipt | Distance | 6 | 5 | 16 | 1 | 0 |
| Łucznik sumeryjski | Sumerowie | Distance | 4 | 4 | 14 | 1 | 0 |
| Łucznik akadyjski | Sumerowie | Distance | 5 | 4 | 14 | 1 | 0 |
| Łucznik asyryjski | Asyria | Distance | 4 | 4 | 14 | 2 | 2 |
| Rydwan egipski | Egipt | Mount | 10 | 3 | 14 | 12 | 10 |
| Konnica łucznicza asyryjska | Asyria | Mount | 12 | 2 | 20 | 8 | 6 |
| Jeździec z oszczepami | Słowianie | Mount | 14 | 2 | 5 | 12 | 10 |
| Katapulta | — | Siege | 4 | 6 | 10 | 0 | 0 |
| Hastati | Rzymska | Swordsman | 4 | 2 | 2 | 7 | 7 |
| Wojownik germański | Germanie | Swordsman | 4 | 2 | 4 | 6 | 5 |
| Thorakites | Grecja | Spearman | 6 | 2 | — | 5 | 4 |
| Drużynnik | Słowianie | Swordsman | 7 | 2 | — | 7 | 6 |
| Evocati | Rzymianie | Swordsman | 6 | 2 | — | 8 | 8 |
| Medżaj | Egipt | Swordsman | 3 | 2 | 6 | 10 | 10 |
| Gwardzista z champi | Inkowie | Offensive | 5 | 2 | — | 7 | 6 |

Wnioski z danych:
- Łucznicy, procarze i oszczepnicy (wszystkie kultury) mają melee 1-2 i wd 0-2. W zwarciu są praktycznie bezbronni, więc ich walka wręcz wymaga nowych parametrów.
- Rydwan, Konnica asyryjska i Jeździec z oszczepami mają parametry wręcz (melee 8-12, wd 6-10) i rolę Flanka.
- Medżaj ma w danych kategorię Swordsman i rolę „Wręcz”, ale pociski 6 i dystans 3. Dispatch klasyfikuje go jako dystansowego; wymaga decyzji (sekcja 4).
- Hastati: pociski 2, zasięg 2 (oszczep), wd 7 w zwarciu. Wojownik germański: pociski 4. Thorakites: w danych brak pocisków (pole „—”), choć dispatch zakłada rzuty; do potwierdzenia.
- Rzymskie jednostki w danych: Hastati, Triari, Wojownik tyrreński, Evocati (wyszukanie po Nacja/Kultura). Triari i Wojownik tyrreński nie mają pocisków w tej tabeli.

### 1.5 Rydwany i konnica łucznicza (Flanka)
- `_cavalryAction` (l. 6694) dla jednostek `mounted`. Rydwan i konnica nie są `primaryRanged` (l. 1512-1514), więc nie używają KITE z `_rangedAction`. NIE USTALONO pełne zachowanie strzału konnego po ataku wręcz (wymaga czytania `_cavalryAction` i `_doRangedAttack`).

### 1.6 AI i tryb ręczny
- Jednostki bez rozkazu / tryb auto: `_rangedAction` z `ru.rangedKite` (domyślnie true, l. 4679, 4827) oraz `shootingEnabled`.
- Tryb ręczny: `_fullMoveRuleActive` wyłącza regułę po ciosie dla jednostek sterowanych ręcznie (l. 9340-9341). Zachowanie komputera w trybie ręcznym to osobny temat Q71=B (TaskList #375).

---

## 2. Pomiar stanu obecnego
NIE ZMIERZONO. Powód i plan pomiaru: `pomiary/NIE-ZMIERZONO.md`. Nie podano żadnej liczby o odskokach ani o wyniku bitew.

---

## 3. Plan zmiany (model jednolity)

### 3.1 Definicje
- ZWARCIE (związanie): dwie wrogie jednostki, z których jedna zadała cios wręcz lub została zaatakowana wręcz, są związane wzajemnie. Związanie trwa do śmierci lub rozbicia jednego z nich. Związana jednostka nie wykonuje ruchu poza polami sąsiadującymi z tym wrogiem; jej akcją jest walka wręcz z wiążącym (dla dystansowych patrz 3.1 pkt 3).
- Dystansowy strzela z zasięgu 1..range, także z pola przylegającego. Strzał do przylegającego wroga bez kary (do decyzji, sekcja 4 pkt 3).
- Dystansowy zaatakowany wręcz przechodzi na parametry wręcz (meleeAttack/weaponDamage) i nie zużywa pocisków. Po wyczerpaniu pocisków to samo.

### 3.2 Zmiany w battleScene.ts (sekwencja: po integracji bitwy, przed HYBRIDPLAN; nie równolegle z Q71=B)
1. Pole związania (`engagedWith`, zbiór par) na RuntimeBattleUnit; ustawiane w `_doAttack` (l. 9311) i w obronie przy kontakcie.
2. `_continueAfterStrike` (l. 9363): wyjątek tylko dla Hastati i rzymskich jednostek (lista z danych, sekcja 1.4). Dla pozostałych: po ciosie stój.
3. `_rangedAction` (l. 6996): gdy `engagedWith` jest niepuste i wróg żyje, nie wybieraj KITE (l. 7008-7040); strzał tylko do przylegającego wroga, jeśli są pociski, w przeciwnym razie walka wręcz.
4. `_bestKiteShotStep` (l. 7307) wyłączony dla związanych.
5. Pościg `PURSUIT_REPLAN` (l. 5930) bez zmian (dotyczy tylko routed).

### 3.3 Dane (units.json)
- Łucznicy, procarze, oszczepnicy: podniesienie melee i wd do wartości z planu HYBRIDPLAN. Konkretne wartości NIE USTALONE w tym planie; wymagają decyzji balansu.
- Piechota z oszczepami (Hastati, Wojownik germański, Thorakites; Evocati, Drużynnik, Gaesatae, Gwardzista z champi do potwierdzenia): salwa z zasięgu 1 do wyczerpania pocisków, potem wręcz.
- Medżaj: wyjaśnić klasyfikację (sekcja 4 pkt 6).

### 3.4 Integracja z HYBRIDPLAN
Ten plan wchłania R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1 (30-obrona-claude.md). Zasada „zwarcie aż do śmierci” zastępuje część Q64 (odskok pod lepszy kąt) dla nie-wyjątków. Zakres HYBRIDPLAN (salwa, przejście na wręcz) zostaje, ale bez osobnej logiki odskoku.

### 3.5 Kolejność paczek
- P1: dane units.json (tylko melee/wd, bez kodu). Test: istniejące testy danych.
- P2: zwarcie i blokada odskoku (battleScene.ts). Konflikt z Q71=B i INTEG967: wykonywać SEKWENCYJNIE.
- P3: piechota z oszczepami (salwa, potem wręcz).
- P4: UI i teksty (podpowiedzi zasięgu, encyklopedia), wiki/poradnik zgodnie z TXTFIX.
- Kandydat bitewnej fali INTEG967: NIE wdrażać w obecnym kształcie; przed wdrożeniem wycofać fragment „odskok pod lepszy kąt” dla nie-wyjątków.

### 3.6 Balans (kierunek, bez liczb)
- Łucznicy tracą kiting: spodziewane, że łatwiej je dopaść. Kierunek do zmierzenia przed/po (po wykonaniu sekcji 2).
- Rzymianie (wyjątek odskoku) zyskują przewagę manewrową. Kierunek do zmierzenia.

### 3.7 Testy
- Do zmiany: testy odskoku po ciosie (battle-pursuit-move-behavior-test.cjs; marker ONE_STRIKE, RESUME_AFTER_PLAN). Nazwy do potwierdzenia w gra/tools przed startem implementacji.
- Do dodania: „związany nie odskakuje” (czerwony→zielony), „dystansowy zaatakowany wręcz nie zużywa pocisków”, „wyjątek rzymski”.

### 3.8 Ryzyka i NIE ZMIERZONO
- Długość bitew, zachowanie AI (KITE w AI), tryb ręczny (Q70=A, Q71=B): NIE ZMIERZONO.
- Łucznicy na murach i w wieżach (city-towers.ts): wpływ NIE USTALONO.

---

## 4. Decyzje do właściciela (język gry)
1. Czy związana jednostka może uciec przy niskim morale? A: nie (zwarcie kończy tylko śmierć lub rozbicie). B: tak, przy rozbiciu.
2. Czy zwarcie ustaje, gdy atakujący zginie lub ucieknie? A: tak. B: nie (zwarcie trwa z następnym wrogiem).
3. Czy strzał do przylegającego wroga ma karę? A: bez kary. B: kara trafienia.
4. Czy jednostka zaatakowana strzałem (nie wręcz) też jest związana? A: nie. B: tak.
5. Czy rydwany i konnica mogą się oderwać po ataku wręcz? A: nie (jak piechota). B: tak (jako jedyne).
6. Czy Medżaj jest dystansowy (pociski 6, zasięg 3) czy wręcz (rola Wręcz)?
7. Które jednostki z oszczepami są „jak Hastati”? (Thorakites ma brak pocisków w danych.)
8. Czy związanie obejmuje oblężnicze i katapulty? (Katapulta ma melee 0.)
9. Wpływ na łuczników na murach i w wieżach: A zwarcie nie dotyczy murów; B dotyczy.
10. Czy jednostka zaatakowana przez drugiego wroga może zmienić cel? A: nie. B: tak.

Szczegóły techniczne (nie do pytania): odpowiedzi wyznaczają zmiany w `_continueAfterStrike`, `_rangedAction`, `_bestKiteShotStep` i units.json.

---

## 5. Testy do zaplanowania
- Pomiar bazowy istniejących testów: NIE ZMIERZONO w tej rundzie.
- Zielone bramki w bazie: NIE ZMIERZONO w tej rundzie.

---

## 6. NIE ZMIERZONO (zbiorczo)
- Pomiary bitew AUTO (kroki po zwarciu, udział czasu w zwarciu, skutek na wynik): NIE ZMIERZONO (pomiary/NIE-ZMIERZONO.md).
- Pełne zachowanie `_cavalryAction` po ataku wręcz: NIE USTALONO.
- Zachowanie łuczników na murach i w wieżach: NIE USTALONO.

---

## 7. Commit
Raport zapisany; commit wykonywany standardową ścieżką git (bez pomijania hooków ani podpisu). Jeśli commit został odrzucony przez uprawnienia, SHA poniżej jest brakujący i orkiestrator musi wykonać commit ręcznie z tego pliku.
