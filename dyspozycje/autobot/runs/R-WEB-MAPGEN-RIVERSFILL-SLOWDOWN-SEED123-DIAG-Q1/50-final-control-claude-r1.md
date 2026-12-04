# R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1 - Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: ustalic A/B przyczyny spowolnienia riversFill (ziarno 123, rzeki medium) na kandydacie 86932f8fd; poprawka tylko gdy jednoznaczna i lokalna.
ZMIANY/COMMIT: kandydat 8642e105b; `git merge-base --is-ancestor 86932f8fd 8642e105b` = OK; `git diff --stat 86932f8fd 8642e105b -- gra` = 0 plikow (zero zmian gra/src i gra/data); zmiany wylacznie w runs/<ID>/ (raporty 10 i 30, evidence/), zgodne z allowlista.
TESTY: bramki kodu (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, seed-world-sort-test, sekcje) NIE URUCHOMIONE - brak zmian w gra/, wynik identyczny z baza; nie dotyczy. Zweryfikowano wlasnym skryptem z surowych jsonl (po 20 ziaren x 2 typy, baza i kandydat): mediany riversFill ziemia baza 13117 / kandydat 17185,5; kontynenty baza 29346 / kandydat 29288; max baza ziemia 177754 (ziarno 9, 13,5x mediany => B); max kandydat ziemia 271228 i kontynenty 525167 (ziarno 123). Zgodne z tabela obrony; mediana 13590 z raportu 10 byla bledna, korekta obrony poprawna.

OCENA ZARZUTOW (bez etykiet rol):
- 1 tabela: ODDAL - tabela dodana (evidence/tabela-ziarna-baza-kandydat.txt), zgodna z jsonl. Kryterium binarne (tabela, A/B z dowodem, profil z goracym miejscem) spelnione.
- 2 brak poprawki: ODDAL - przyczyna jednoznaczna, ale poprawka zmienia swiat kazdego ziarna (skutek nielokalny, Q59); teza o strumieniu rand jawnie oznaczona jako niezmierzona. Kryteria kodowe (<=3x, A=B, rzeki +-10%) NIE ZMIERZONE - nie dotycza, kod niezmieniony.
- 3 ziarna 6/9/15 (3,4-3,9x): ODDAL - ponizej progu 5x; mechanizm tych ziaren NIE ZMIERZONY (uwaga).
- 4 pojedynczy przebieg: ODDAL - rozrzut ~7% nie zmienia kategorii; powtorzenia kandydata NIE ZMIERZONE.
- 5 rzeki high / pangea / male mapy: ODDAL - NIE ZMIERZONE; mierzono medium zgodnie z dispatchem; zasada poziomu maksymalnego spelniona tylko czesciowo (uwaga jawna).
- 6 brak narzedzia sekcji: ODDAL - brak skutku na wniosek (zgodnosc hashu bazy ziemia@6 z jsonl).
- 7 sformulowanie: ODDAL - poprawione w obronie.
Zaden zarzut nie wymaga NAPRAW.

WNIOSEK: B z wyzwalaczem A. Patologia w enforceMaxDryLowlandPatches (ponawianie nieudanych prob na nierozwiazywalnej lacie, ~40 pelnych BFS na probe) wystepuje tez na bazie (ziemia@9, 13,5x); poprawka determinizmu przesuwa, ktore ziarna w nia wpadaja. Dowody: liczniki (tryPlaceGridSource 643 vs 14810), profil (collectRiverHexKeys 36,5%), slady rund.

BLOKADY: Q59 (decyzja wlasciciela o zmianie swiata kazdego ziarna) przed jakakolwiek poprawka kodu; osobny temat naprawczy po Q59 z pelnym skanem >=20 ziaren (czas <=3x mediany, A=B, ksztalt ladu bez zmian, rzeki +-10%). Ryzyko regresji czasu generowania (do ~20x na wybranych ziarnach kandydata) jest realne i znane.
RUNDY: 2/5 (Evaluator FAIL -> obrona -> FC PASS-WITH-NOTES)
NASTEPNY KROK: integracja orkiestratora (sama dokumentacja runs, bez zmian gry); temat naprawczy riversFill po Q59.
UWAGI-DLA-ORKIESTRATORA: proponowana lata (sygnatura nieudanej proby / limit prob na lacie w enforceMaxDryLowlandPatches) do osobnego tematu; nie tworzono sesji ani zadan.
DEPLOY/PUSH: NIE WYKONANO
