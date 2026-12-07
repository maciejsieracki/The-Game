# R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat planistyczny, zero zmian kodu i danych gry)
TEMAT: R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1
GOAL: plan zmiany hybryd (zwarcie + rzut pociskami), porównanie W1/W2, rekomendacja zgodna ze słowami właściciela (W2)
ZMIANY-COMMIT: kandydat a601bb924; baza f3239c6ea1af3acd271f3b07b4a454f13c18e458 jest jego przodkiem (git merge-base --is-ancestor: OK). git diff --name-only baza..a601bb924 = wyłącznie 10-operator-claude.md, 30-obrona-claude.md, evidence/measure-gaps-5seeds-current.json w runs/<ID>/ (allowlista spełniona; zero zmian gra/, WERSJE.md, rust-port/).
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONE — powód: kandydat nie zmienia żadnego pliku kodu ani danych (diff tylko dokumenty i JSON dowodowy), więc wynik bramek byłby identyczny jak dla bazy. Własna weryfikacja twierdzeń z kodu bazy (git show baza:plik): attackRange 1444-1452, ammoCount 1476-1481 (puste pole = Infinity), canShoot 1491 (komentarz: po ammoLeft=0 jednostka jest czystym wręcz), _meleeContactNow 8551-8552 (!u.rangedBase), _refreshMeleeLatch 8561, _doAttack/ONE_STRIKE 9311-9335, _fullMoveRuleActive 9336-9341 (bez sprawdzania rangedBase), dekrement ammoLeft 9889-9891, _unitCanRangedAttack 12177-12183 (bez ammoLeft) — wszystkie zgodne z raportem. units.json: 75 wpisów; Rydwan egipski, Medżaj, Wojownik germański zgodne z tabelą 1a. combat.ts:210-226 czyta meleeAttack/missileAttack/weaponDamage. evidence JSON totals: runs 25, runsWithContact 20, shooterActs 2909, wastedSharePct 63.2, skład 1 withContact 0 — zgodne z §3 obrony.
BLOKADY: brak blokujących.
RUNDY: FC 1/1 po 2 rundach Operator/Obrona (limit 5).

## Ocena zarzutów Evaluatora (bez etykiet ról)
1. Brak pomiaru — OBALONE przez wykonany pomiar (25 przebiegów, exit 0, JSON zgodny). Luka resztkowa: poziomy suwaków NIE USTALONO (domyślne harnessu) i brak pomiaru rzutów na jednostkę. Dla tematu planistycznego to ODDAL (uwaga), nie FAIL; jawnie wpisane w §7 obrony.
2. Mechanizm zatrzasku — słuszny zarzut, poprawka zgodna z kodem (_fullMoveRuleActive nie czyta rangedBase). Naprawione.
3. Rodzina pól siły — słuszny, naprawione (tabela 1a z czterema rodzinami; decyzja nr 4 do właściciela).
4. Sprzeczność W1/W2 — słuszny, rekomendacja zmieniona na W2 zgodnie ze słowami właściciela; analiza KITE/primaryRanged dodana i zgodna z kodem.
5. Grep użyć — uzupełniony w §2g z numerami linii; wpływ oceniony.
6. Amunicja/UI ręczne — odnowienia w bitwie nie ma (potwierdzone: jedyny dekrement 9890); kursor bez ammoLeft potwierdzony. Ścieżka rozkazu ręcznego NIE USTALONO — uczciwie oznaczone.
7. Drobne — poprawione (75 wpisów, rozbieżności w §5).

## NOTES (nie blokują)
- N1: 10-operator-claude.md NIE został zaktualizowany: nadal zawiera rekomendację W1 (l. 183) i opis "najbardziej inwazyjny" W2. Wiążący jest 30-obrona-claude.md (rekomendacja W2, §0-§7). Orkiestrator ma traktować 30 jako obowiązujący plan; 10 jest wersją historyczną. Przy integracji dokumentacji warto dopisać nagłówek "ZASTĄPIONE przez 30".
- N2: Zasada testowania (poziom maksymalny) niespełniona w pomiarze — jawnie zadeklarowana; przed decyzją o balansie wymagany nowy pomiar rzutów na jednostkę przy maksymalnych ustawieniach (osobny temat).
- N3: Wniosek "0/5 zderzeń w składzie 1" opiera się na sondzie firstContact, nie na bezpośrednim odczycie _meleeLatched; mechanizm jest jednak potwierdzony czytaniem kodu.
- N4: Kilka jednostek z zasięgiem 2 bez pocisków (Drużynnik, Thorakites, Evocati, Gwardzista z champi) strzela bez limitu — wpisane jako decyzja 7.

UWAGI-DLA-ORKIESTRATORA: decyzje 1-7 z §6 obrony wymagają redakcji ABC po turnieju C-018 (język gry, bez nazw plików); decyzja 1 (W1/W2) praktycznie rozstrzygnięta słowami właściciela, ale wymaga ECHO literą. Paczki B i C w battleScene.ts sekwencyjnie po Q71=B.
NASTĘPNY KROK: integracja dokumentacji (tylko runs/<ID>/**), potem pytania ABC, potem paczki A-D.
DEPLOY/PUSH: NIE WYKONANO
