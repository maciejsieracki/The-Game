# R-WEB-FULL-GAME-SMOKE-60T-MAX - Final Control (runda 3/5)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: 8 partii po 60 tur (ziarna 4242/1337/7/2026 x kandydat vs baza) na MAKSYMALNYCH ustawieniach, z domknieciami (a)-(e).
ZMIANY/COMMIT: kandydat 06f03b6474816e558cafcb2aaa898536a56452d0, baza ebffc61b00f729e5cd8116d6b97bf7d0da02986b. merge-base --is-ancestor: TAK. git diff --stat: 153 plikow, tylko dyspozycje/.../runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/ (raporty, evidence) oraz gra/tools/smoke-maxsettings-driver.cjs, gra/tools/smoke-r3-summary.cjs (allowlista gra/tools/smoke-*.cjs OK). Zmian gra/src i gra/data: 0 (sprawdzone diffem).
TESTY: wlasne bramki tsc i 5 referencyjnych NIE URUCHOMIONO - brak gra/node_modules w worktree, a diff kodu gry wzgledem bazy jest pusty, wiec wynik bylby tozsamy z baza. Zweryfikowane wprost: grep w smoke-maxsettings-driver.cjs daje jedyne wystapienie "administratorsEnabled: false" (linia 82) i zero wystapien pracaAuto/setPolicy; raport Operatora, wiersz "Suwak automat ulepszen": "NIE USTAWIONO ... NIE ZMIERZONO".
BLOKADY: patrz ocena zarzutow.
RUNDY: 3/5 zuzyte (r1 FAIL, r2 FAIL, r3 FAIL); do dyspozycji 2.
NASTEPNY KROK: runda 4 Operatora (ten sam ID) - nowy przebieg 8 partii z administratorsEnabled=true, zatrudnionym administratorem i automatem ulepszen = 100% (hook civ-test-hooks.ts:220/:228 wskazany przez obrone), potem Evaluator.
DEPLOY/PUSH: NIE WYKONANO

## Ocena zarzutow
1. NAPRAW (FAIL). Stala zasada wlasciciela wymaga maksimum; suwak automatu ulepszen 100% i Administratorzy wlaczeni nie zostali ustawieni, nie ma proby - tylko deklaracja "brak sciezki". Obrona sama przyjela zarzut i wskazala sciezke (administratorsEnabled to zwykly parametr kreatora). Ta sama klasa luki byla powodem FAIL w r1 i r2. Wszystkie 8 partii zmierzono bez tego maksimum, wiec kryterium binarne dispatchu nie jest spelnione.
2. ODDAL (uwaga). Miasta-panstwa 2, mapa Standardowa, typ swiata - opisane przez Operatora; maksimum wzrostu ludnosci niejednoznaczne. W r4 zapisac, jaki poziom uznano za maksymalny i dlaczego, oraz dodac odczyt stanu dla trudnosci miast-panstw/limitu miast.
3. ODDAL jako uwaga, do domkniecia w r4: T32 ziarna 2026 nie wyjasnione; na maksimach z Administratorami powtorzyc i wyjasnic zdarzeniem.
4. ODDAL (uwaga): brak partii scenariuszowych Q57=C; dispatch dopuszcza liczby + test jednostkowy 14/0. Skutek w pelnej partii pozostaje jawnie NIE ZMIERZONY.
5. ODDAL (drobne): smoke-r3-summary.cjs wymaga gunzip; obrona dodala notke. Nie blokuje.
6. Status PASS-WITH-NOTES Operatora odrzucony - luka z zarzutu 1 wymusza FAIL.

## Co zostaje poprawne
Zero zmian kodu gry; driver kreatora i 8 partii do T60 z rownym mapHash udokumentowane; brak regresji kandydat vs baza w zmierzonej konfiguracji.
