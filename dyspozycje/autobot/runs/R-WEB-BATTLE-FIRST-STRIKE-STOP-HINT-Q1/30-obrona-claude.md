STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: zatrzymana przy wrogu jednostka wrecz (zasada pierwszego zblizenia, bez zatrzasku) pokazuje "Cios w nastepnej turze" do pierwszego ciosu/zatrzasku. Tylko warstwa wyswietlania (Q113=B).
ZMIANY/COMMIT: baza kandydata f6f067372 (runda 2) + poprawki obrony (commit w polu sha). Pliki: gra/src/battle/battleScene.ts, gra/tools/battle-first-strike-stop-hint-test.cjs, ten raport.

ODPOWIEDZI NA ZARZUTY EVALUATORA (41d2f83da542a386d83cf26352eeac3e104aea56):
1. (test tylko strukturalny, brak behawioralnego i przypadkow negatywnych) -- PRZYJMUJE w zakresie strukturalnym: test rozszerzony o kazdy warunek strazy (H2b, 9 tokenow) i o brak zapisu do logu (H4b). Test behawioralny w silniku NIE ZMIERZONO (wymaga zywej sceny, patrz pkt 3). Przypadki negatywne (routed/dead/removed, struckRound, brak celu, siegeWallCol) sa pokryte straza w kodzie, nie wykonane w silniku.
2. (mutacja strazy nie wykryta) -- PRZYJMUJE i NAPRAWIAM. Mutacje na kopii sceny (--scene), kazda daje FAIL (exit 1): usuniecie ru.routed; ru.dead; ru.removed; ru.struckRound===roundNo; siegeWallCol>=0; !pick(). Kandydat po poprawce: 17 pass / 0 fail, exit 0.
3. (brak zrzutow Chromium 1920x1080 dpr 2) -- NIE ZMIERZONO. Zrzuty wymagaja zywej sceny (build/dev), a build/dev w gra/ jest zakazany przez dispatch. Krok 5 (TWARDY) NIE WYKONANY.
4. (brak tabeli IDENTYCZNE, 12 testow battle-* baza vs kandydat, >=20 ziaren) -- NIE ZMIERZONO. Testy battle-* wymagaja Chromium i zywej sceny; nie uruchomiono. Poprawka nie zmienia logu bitwy ani logiki walki (pkt 5), ale to nie jest dowod IDENTYCZNY.
5. (dodatkowy this.log.push moze zmieniac log/hashe) -- PRZYJMUJE i NAPRAWIAM: wpis "zatrzymuje sie przy wrogu" usuniety z this.log. Napis nad jednostka (overlay) zostaje. this.log jest zwracany w wyniku bitwy (~l.11517) i asertowany przez testy; hook go juz nie dotyka (H4b PASS).
6. (symetria gracz/AI, tryb reczny niezweryfikowane) -- CZESCIOWO. Straz nie zawiera sprawdzenia strony: ten sam warunek dla atk i def, 4 wywolania _noteStrikeNextTurn w sciezkach AUTO. Tryb reczny: _fullMoveRuleActive wylacza regule dla jednostek gracza sterowanych recznie, wiec hook tam nie wystapi. Zywy test symetrii i trybu recznego: NIE ZMIERZONO.
7. (hook nie sprawdza _fullMoveRuleActive/siegeWallCol) -- PRZYJMUJE CZESCIOWO i NAPRAWIAM: dodano warunek siegeWallCol>=0 (brak oznaczenia pod murem oblezenia). Pelnego _fullMoveRuleActive NIE dodano: przed zatrzaskiem (_meleeLatched=false) ta funkcja zawsze zwraca false, wiec warunek bylby zawsze falszywy i zabilby cala funkcje.

ZMIANY W KODZIE (battleScene.ts, _noteStrikeNextTurn):
- straz rozszerzona o: this.siegeWallCol >= 0, ru.routed, ru.dead, ru.removed, ru.struckRound === this.roundNo, !pick().
- usunieto this.log.push(...) (KROK 2).
Nie dotyka reguly walki, celowania ani balansu.

TESTY:
- node tools/battle-first-strike-stop-hint-test.cjs -> 17 pass / 0 fail, exit 0.
- Mutacje (--scene na kopii): 6 z 6 wykrytych (FAIL, exit 1). Re-dodanie log.push nie uruchomione osobno (H4b sprawdza brak this.log.push w ciele hooka).
- Battle w Chromium (tabela 12 testow x baza x kandydat, >=20 ziaren, AUTO/instant/reczny): NIE ZMIERZONO.
- Zrzuty 1920x1080 dpr 2 (PRZED / PO zatrzymaniu / PO ciosie): NIE ZMIERZONO.
- Maksymalny poziom ustawien (zasada testowania): nie uzyty, bo pomiar nie zostal wykonany.

BLOKADY:
- Krok 5 (zrzuty z zywego Chromium) i krok 3 (tabela IDENTYCZNE) wymagaja zywej sceny; bez builda/dev w gra/ (zakaz) nie da sie ich wykonac w tej rundzie.
- Test behawioralny sekwencji zatrzymania w silniku nie istnieje w repo dla tej funkcji.

RUNDY: 2/5 (obrona). Ostatni werdykt Evaluatora: FAIL z 7 zarzutami. Po tej rundzie: 2, 5, 7 (czesciowo) i 1 (strukturalnie) przyjete i naprawione; 3, 4 oraz zywa czesc 6 nie zmierzone.
NASTEPNY KROK: Evaluator/orkiestrator decyduje, czy dopuscic brak zrzutow i tabeli (TWARDE w dispatchu) czy wymusic srodowisko z buildem; bez tego nie ma READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
