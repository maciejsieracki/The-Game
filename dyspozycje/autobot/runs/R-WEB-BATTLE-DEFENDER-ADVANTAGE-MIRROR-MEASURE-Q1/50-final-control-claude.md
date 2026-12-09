# R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1
GOAL: ustalić, co daje obrońcy przewagę w lustrzanych bitwach AUTO i czy jest zamierzona.
ZMIANY/COMMIT: kandydat dffd32d6a4806f0dbed2605072d83a443f146878 (potomek 3e81324e8: `git merge-base --is-ancestor` = tak). `git diff --name-only 3e81324e8 dffd32d6a`: 9 plików, wszystkie w dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/**; gra/ bez zmian (allowlista spełniona).

## Własne bramki (gra/, `npm ci --ignore-scripts`, na dffd32d6a)
- tsc --noEmit (5.9.3): 1 błąd TS2488 w gra/src/ui/eventViewport.ts:38 (referencja w R-PROC-AUTOBOT §6: 0). Przedistniejący: kandydat nie zmienia gra/. Odchylenie bazy, nie regresja.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- Odtworzenie power-mirror.cjs (200 ziaren): wynik identyczny z power-mirror.json (struct 0: remis 100%; 10 i 20: obrona 78,5% / atak 21,5%; 40: obrona 100%; dla trzech składów A/B/C). Pliki po odtworzeniu przywrócone (git checkout).
- Sceny w Chromium (probe 1v1) nie odtwarzałem; polegam na JSON-ach Operatora (spójność wewnętrzna sprawdzona: 12 przebiegów, ten sam sampleSeq, startPos w odległości 5 heksów).

## Ocena zarzutów Evaluatora i obrony
1 (mechanizm niewyjaśniony): zasadny; battleScene.ts:5764–5776 faktycznie stawia atakującego pierwszego (zweryfikowane). Obrona przyjęła i wycofała wniosek KANDYDAT BŁĘDU -> NIEUSTALONE. Rozstrzygnięte uczciwie.
2 (scena tylko 1v1): zasadny, nieusunięty; obrona poprawnie oznacza NIE ZMIERZONO.
3 (brak kontroli a–d): zasadny, nieusunięty; NIE ZMIERZONO.
4 (mirror mocy bez terenu/fortu/weterana): zasadny; zakres wniosku zawężony do terrain=1, bez fortu (zweryfikowane w power-mirror.cjs). Wniosek „lustro = remis" nie dotyczy bitwy w polu z terenem i fortyfikacją.
5 (brak rozstępu, tryb pewny deterministyczny): zasadny; obrona przyznaje efektywne n=1. Kryterium n>=12 z rozstępem niespełnione dla trybu pewnego.
6 (przyczynowość pierwszego ciosu): zasadny; hipoteza rozbicia/pościgu niesprawdzona. Wycofane określenie „zmierzony mechanizm".
7 (brak .log): zasadny; odniesienia usunięte w 30-obrona, ale 10-operator §8 nadal je wymienia (patrz uwagi).
8 (grep ustaleń): obrona uzupełniła; mój grep PYTANIA-OTWARTE.md na „pierwsz.*cios|inicjatyw” dał 1 trafienie niezwiązane z bitwą. „Zamierzenia nie znaleziono" poparte.
9 (drift cytatów): zasadny. Korekta FC: effectiveDefenderM bitwy w polu jest w gra/src/battle/mapFieldBattle.ts:244 (kopia w gra/src/main.ts:39178), a NIE w gra/src/game/mapFieldBattle.ts, jak podano w 30-obrona (zarzut 9 i §8). cityGatedTerrainMultiplier: opis w komentarzach city-defense.ts od l.145; numeru definicji nie weryfikowałem (pomijalne).
10 (tsc): odtworzone przeze mnie (jw.); odchylenie bazy.

## Ocena merytoryczna
Temat jest pomiarowy; dopuszczalny wniosek końcowy to NIEUSTALONE z listą braków. Dostarczono: (1) zmierzone, że ścieżka mocy (przycisk Auto) w lustrze bez fortu i terenu daje remis, a przewaga obrony pochodzi z bonusu strukturalnego (C-COMBAT-Q1, zamierzony wg komentarza w kodzie); (2) w scenie 1v1 Wojownik vs Wojownik obrońca wygrywa 67% (losowe, N=12) i 100% (pewne, efektywnie n=1) w obu rolach; (3) źródło przewagi sceny NIEUSTALONE.
Kryteria dispatchu (>=3 składy w scenie, kontrole teren/inicjatywa/symetria/fort, rozstęp, ślad rundy 1) NIE są spełnione, ale braki są jawnie wymienione, nie ukryte. Zgłoszone „9 z 10" nie zostało odtworzone w pomiarze lustra z mapy.

## BLOKADY / NIE ZMIERZONO
Składy mieszane i dystansowe w scenie; teren zerowy/pola; ta sama inicjatywa; fort w scenie; flanka/tył; ślad aktywacji rundy 1 (_activateUnit); realne effectiveDefenderM z terenem i fortyfikacją; rozstęp w trybie pewnym.

## UWAGI-DLA-ORKIESTRATORA
- Obowiązujący wniosek to 30-obrona-claude.md §2 (NIEUSTALONE dla sceny; ZAMIERZONE dla bonusu strukturalnego). 10-operator-claude.md nadal zawiera wycofany wniosek „KANDYDAT BŁĘDU GRY", pytanie o pierwszy cios (§6) i odniesienia do nieistniejących .log (§8): nie traktować go jako wniosku.
- Nie zadawać właścicielowi pytania ABC o pierwszy cios na tej podstawie: przyczyna nieustalona, a pytanie byłoby o mechanizm (zasady §1–2 ABC).
- Pożądane osobne tematy: ślad aktywacji rundy 1 w scenie; kontrole (teren zerowy, symetria, składy mieszane i dystansowe) przy maksimum poziomów.
- tsc na main ma 1 przedistniejący błąd TS2488 (eventViewport.ts:38), rozbieżny z referencją 0 w R-PROC-AUTOBOT §6.

RUNDY: 3/5 (FC po Operatorze, Evaluatorze i obronie)
NASTĘPNY KROK: integracja orkiestratora (tylko dokumentacja/pomiary); ewentualne tematy pomiarowe z listy braków
DEPLOY/PUSH: NIE WYKONANO
