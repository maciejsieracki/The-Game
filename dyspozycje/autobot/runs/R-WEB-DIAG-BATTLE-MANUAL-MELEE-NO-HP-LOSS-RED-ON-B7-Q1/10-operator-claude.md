STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian gry i testu w repo)
TEMAT: R-WEB-DIAG-BATTLE-MANUAL-MELEE-NO-HP-LOSS-RED-ON-B7-Q1
GOAL: ustalić, czy czerwień gra/tools/battle-manual-melee-browser-test.cjs ("Expected real production infantry HP loss in both doctrines") to błąd gry w bitwie ręcznej, czy artefakt testu.
ZMIANY/COMMIT: brak zmian w gra/ (repo). Raport i dowody w dyspozycje/autobot/runs/R-WEB-DIAG-BATTLE-MANUAL-MELEE-NO-HP-LOSS-RED-ON-B7-Q1/ (pomiary/ + 10-operator-claude.md). Zmiana testowa tylko jako patch do wglądu: pomiary/test-seed-combatrng.patch. Kopie robocze poza repo (/home/user/rdiag-b7) — usuwane po zacommitowaniu raportu.

WYNIK (WNIOSEK): (b) ARTEFAKT TESTU, nie błąd gry.
1. Test nie seeduje rzutów walki. gra/tools/battle-manual-melee-browser-entry.js tworzy BattleScene bez opcji combatRng. Pole BattleScene `_combatRng = Math.random` jest przechwytywane przy konstrukcji (battleScene.ts:2398, nadpisanie z opts.combatRng w :2856). Test podmienia globalne Math.random na LCG, ale ta referencja wskazuje już na oryginalne, niezaseedowane Math.random. Rzut trafienia: battleScene.ts ~9823-9827 (`roll = _combatRng()*100`; `roll >= hitPct` → „chybia”, dmg 0).
2. Test wymaga, by przynajmniej 1 z 3 ciosów piechoty zadał obrażenia (attackInfantryHpLossEvents >= 1). Przy niezaseedowanych rzutach zdarza się 0 trafień — to zgodne z regułami (szansa trafienia < 100%), nie błąd.
3. Dowód po seedowaniu (instrumentacja w KOPII, patch pomiary/test-seed-combatrng.patch, jedna linia combatRng: () => Math.random()): kandydat ebfb05805 6/6 PASS, metryki identyczne w każdym przebiegu (attack: 3 ciosy, 1 zdarzenie HP; charge: 3 ciosy, 2 zdarzenia HP). Baza 886a4736a 3/3 PASS, te same metryki.

POMIARY (surowe logi w pomiary/, liczby z wyjścia testu):
- Baza 886a4736a, niezaseedowana (test w repo bez zmian), serie 6 przebiegów: rc=1 w 2/6 (base-1.log, base-6.log: „Expected real production infantry HP loss”, attackInfantryHpLossEvents=0); 3 pozostałe przebiegi rc=0. Uwaga: pierwsza seria bazy (3 z 6 rc=1) — logi zaginęły przy sprzątaniu katalogów roboczych, przyczyna tych 3 niepotwierdzona.
- Kandydat ebfb05805, niezaseedowana: seria 3 przebiegów: rc=1 w 1/3 (cand-2 — ten sam komunikat, attackInfantryHpLossEvents=0); seria 6: rc=1 w 1/6 (cand-4, ten sam komunikat, 0 zdarzeń w ataku, 1 w szarży); seria 6 (przed zaginięciem katalogu, metryki w pamięci): 4 z 6 rc=1, przyczyny niepotwierdzone (logi zaginęły). Łącznie kandydat niezaseedowany: 6 z 15 rc=1.
- Dla porównania: rozrzut zdarzeń HP-loss w przebiegach rc=0 wynosi 0–3 w ataku i 0–3 w szarży (szum, nie stała liczba).
- Kandydat ebfb05805 z seedowanym combatRng (instrumentacja w kopii): 6/6 rc=0, metryki identyczne.
- Baza 886a4736a z seedowanym combatRng: 3/3 rc=0, metryki identyczne z kandydatem seedowanym.

BISECT (K2): NIE WYKONANO — nie ma regresji do wskazania. Baza 886a4736a jest równie czerwona w niezaseedowanym teście (2/6, ten sam komunikat). Pierwszy zielony/czerwony podział między bazą a kandydatem nie istnieje na poziomie tej asercji.
Różnica przebiegu między bazą a kandydatem (seedowane, ten sam wynik HP): w bazie w turze 2 jednostka atk0 wykonuje „advance-entry” przed ciosem; w ebfb05805 cios następuje bez tego kroku (zmiana w ścieżce zwarcia, spójna z B2/B2b). Wynik HP celu identyczny (22→19 w obu).

K3 (mechanizm cios bez utraty HP): wskazany mechanizm to rzut trafienia (battleScene.ts ~9823-9827), nie błąd w kodzie zadawania obrażeń. Nie zmierzono bezpośrednio liczby „chybia” w logu sceny (log sceny nie jest zapisywany w JSON testu).

K4 (czy gracz w grze widzi ciosy bez obrażeń): częściowo — trafienie jest losowane z szansą hitPct, więc chybione ciosy są zamierzone; NIE ZMIERZONO w grze (bez Chromium live, bez zrzutu; screenshot z testu battle-scene-after.png nie był oceniany).

BLOKADY: brak. Uwaga: zaginęły katalogi robocze /home/user/vb-diag-b7 i /home/user/vb-diag-base w trakcie pracy (usunięte poza moim kontrolą); pierwsza seria bazy i część serii kandydata straciły logi; przebiegi powtórzono w /home/user/rdiag-b7.

PROPOZYCJA (do decyzji orkiestratora, NIE wdrożone): poprawka testu, nie gry — w gra/tools/battle-manual-melee-browser-entry.js dodać combatRng: () => Math.random() (patch: pomiary/test-seed-combatrng.patch). Test czerwony→zielony: po poprawce 6/6 zielone; na niezaseedowanej wersji flaky ok. 33–40% czerwieni w obu wariantach. Poprawka zamyka flakiness; nie zmienia zachowania gry. Osobna runda tego samego ID (zmiana w gra/tools) wymaga zgody orkiestratora.

TESTY: tsc/inne bramki nie uruchamiane (diagnoza testu bitewnego; zmian w kodzie brak). Test browser: patrz pomiary/.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator decyduje o rundzie 2 (poprawka testu: seedowanie combatRng w entry + ponowny pomiar 6×) albo zamyka temat jako artefakt testu bez zmian w repo.
DEPLOY/PUSH: NIE WYKONANO
