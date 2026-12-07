STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat planistyczny; kandydat nie zmienia gra/src, gra/data, gra/tools, WERSJE.md)
TEMAT: R-WEB-BATTLE-RANGED-ENGAGEMENT-LOCK-UNIFIED-MODEL-PLAN-Q1
GOAL: jednolity model walki: zwarte jednostki walcza do smierci lub rozbicia (bez odskoku po ciosie); odskok tylko Hastati/jednostki rzymskie; dystansowi strzelaja do pierwszego ciosu wrecz; piechota z oszczepami jak Hastati.
ZMIANY/COMMIT: kandydat 1cb65c9f0 (integration_sha). merge-base --is-ancestor f3239c6ea 1cb65c9f0 = TAK. git diff --stat baza..kandydat: 5 plikow, +471, wszystkie pod dyspozycje/autobot/runs/R-WEB-BATTLE-RANGED-ENGAGEMENT-LOCK-UNIFIED-MODEL-PLAN-Q1/ (10-operator, 30-obrona, pomiary/NIE-ZMIERZONO.md, afterstrike-base-m0-agregat.md, afterstrike-base-m0.json). Allowlista zachowana; zero zmian w gra/ i WERSJE.md. Ten raport: 50-final-control-claude.md.
TESTY: Bramki kodowe (tsc, 5 bramek referencyjnych) NIE URUCHOMIONE: diff nie dotyka zadnego pliku kodu ani danych, wiec wynik bylby identyczny z baza; brak node_modules w worktree. Zamiast tego odczyt kodu bazy f3239c6ea: _doAttack wybiera canShoot -> _doRangedAttack, inaczej _doMeleeAttack (l. 9332-9335) POTWIERDZONE; _cavalryAction krok 1 wola _doAttack dla przylegajacego (l. 6703-6704) POTWIERDZONE; canShoot = rangedBase && ammoLeft>0, isPrimaryRanged wyklucza konnice i rydwan POTWIERDZONE; ammoCount: pusta wartosc = Infinity (l. 1462-1479) POTWIERDZONE; markery ONE_STRIKE i FULLMOVE_LATCH istnieja; testy z sekcji 6 (after-strike, neverrout-hold, pursuit-ally-claim, pursuit-move-behavior) istnieja w gra/tools. Pomiar battle-after-strike (9/9 bitew OK, atk 2791 / def 3724 kontynuacji) spojny z agregatem w pomiary/.
BLOKADY: brak techniczny. W galezi brak 00-dispatch.md i DODATEK w katalogu tematu (nie wplywa na werdykt).
RUNDY: 2/5 (kandydat = runda 2)

OCENA ZARZUTOW (bez etykiet rol)
1. Pomiar nie wykonany: ODDAL. Harness uruchomiony; reakcja strzelca zaatakowanego wrecz wymaga nowej sondy (zadna istniejaca tego nie rejestruje); uczciwie NIE ZMIERZONO z planem sondy.
2. Za duzo NIE USTALONO: ODDAL. Rydwany/konnica, pliki z dispatchu i morale opisane z liniami i zweryfikowane. Zostaja dwie uczciwe luki (pelny _cavalryAction po ataku wrecz; lucznicy na murach/wiezach) - do P2 i decyzji 9.
3. Blad Medzaj/pociski: ODDAL (naprawione). Tabela 1.4 i sekcja 1.4a zgodne z kodem; znalezisko o nieskonczonych pociskach czterech jednostek trafne.
4. Sprzecznosc 3.1 vs 3.2: ODDAL (naprawione) regula 3.1a (przelacznik = pierwszy cios wrecz wroga).
5. Dopisek (i): ODDAL. Sekcja 3.5 pokrywa ONE_STRIKE, _strikeOnArrival, _resumeFullMoveAfterPlan, PURSUIT_REPLAN, engaged vs engagedWith, globalny _meleeLatched, liczbe wiazacych (decyzja 11). Detal dla P2: potwierdzic, ze globalny _meleeLatched nie blokuje rozwiazania zwarcia.
6. Dopisek (ii)-(iv): ODDAL. Sekcje 3.6-3.8: zmiana celu, flankowanie, tryby, lista rzymska, INTEG967 (fragmenty z liniami, kolejnosc).
7. Decyzje do wlasciciela: ODDAL z uwaga procesowa (nie FAIL). Dodane decyzje 11-13 i propozycja pomiaru dlugosci bitew. Pole "Konsekwencja" zawiera nazwy funkcji; przed pokazaniem wlascicielowi turniej C-018 musi je przeredagowac do jezyka gry (par. 10a ZASAD ABC). Decyzja 1: wariant B (ucieczka przy rozbiciu) jest zgodny z wola wlasciciela ("zginie albo zrautuje"), A ja zaweza - turniej ma to jawnie rozroznic.
8. Testy/HYBRIDPLAN: ODDAL. Istniejace testy zweryfikowane; dodane S1-S6 i mutacje M1-M4 z markerami obecnymi w kodzie. Brak 30-obrony HYBRIDPLAN w galezi odnotowany uczciwie.

ZGODNOSC Z POLECENIEM WLASCICIELA: plan obejmuje wszystkie zwarte jednostki (3.2), anuluje odskok po ciosie dla nie-wyjatkow (3.5 pkt 2, 3.8) i zostawia go Hastati/rzymskim (3.7); lista rzymska po nazwie (Hastati, Triari, Wojownik tyrrenski, Evocati) do zatwierdzenia w decyzji 13.

UWAGI-DLA-ORKIESTRATORA:
- Turniej C-018 dla decyzji 1-13: jezyk gry, bez nazw funkcji w pytaniach.
- Potrzebna osobna sonda (reakcja strzelca zaatakowanego wrecz, dlugosc bitew przed/po) przed P2.
- Nieskonczone pociski Thorakites/Druzynnik/Evocati/Gwardzista z champi to osobna decyzja balansowa.
- INTEG967 w obecnym ksztalcie nie wchodzi bez P2 (wg planu).
NASTEPNY KROK: orkiestrator: integracja dokumentacyjna, turniej C-018, potem dispatch P1/P2.
DEPLOY/PUSH: NIE WYKONANO
