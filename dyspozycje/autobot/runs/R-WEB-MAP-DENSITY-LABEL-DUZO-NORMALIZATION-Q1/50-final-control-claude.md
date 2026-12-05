# R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1
GOAL: normalizacja etykiet PL w normQualityLabel ("Dużo" -> high; ż/ź/ś/ć/ń), bez zmian generatora, danych i balansu.
ZMIANY/COMMIT: kandydat 1601dd9b8218233a27361bc92acecc67b0767086 (baza a806667b2 jest jego przodkiem: merge-base --is-ancestor = tak). UWAGA: SHA podany w dispatchu (1601dd9b8e0f0a2d3c4b5a6f7e8d9c0b1a2f3e4d) NIE istnieje w repo; to skrót 1601dd9b8 dopełniony. Oceniono rzeczywisty commit 1601dd9b8218233a27361bc92acecc67b0767086. Diff --stat vs baza: 4 pliki, +274: gra/src/map/newGameMapDefaults.ts (+4, tylko normQualityLabel), gra/tools/map-density-label-normalization-test.cjs (nowy), 10-operator-claude.md, 30-obrona-claude.md. Allowlista zachowana; zero zmian generatora/danych/WERSJE.md.
TESTY (własne uruchomienia, surowe wyjście):
- tsc --noEmit: exit 0, brak wyjścia
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; newgame-defaults 62/0; wiki-rules-text-guard 18+3 PASS, 0 FAIL
- map-density-label-normalization-test: kandydat 23 PASS / 0 FAIL; baza (plik z a806667b2) 15 PASS / 8 FAIL (czerwono -> zielono)
- Mutacje (plik przywracany, cmp OK): [żź]->[ż] 22/1 wykryta; [żź]->[ź] 18/5 wykryta; usuń ś 22/1 wykryta; usuń ń 22/1 wykryta; usuń ć 23/0 NIE wykryta (brak etykiety publicznego API z ć; luka nieblokująca)
- Wpływ na gracza: kreator woła worldGenerationPresetFromLabels (newGameFlow.ts:2219-2226) -> densityTierFromLabel; przed poprawką "Dużo" dawało medium (błąd gry dla 5 suwaków gęstości); potwierdzono statycznie, wpływ na żywo NIE ZMIERZONO.
- NIE ZMIERZONO: newgame-adv-apply-btn-test (brak Playwright), map-continents-rivers-test (timeout w rundzie Operatora, nie odtwarzano), world-density-test (2 FAIL przedistniejące wg Operatora; nie odtwarzano, nie dotyczy etykiet).
Ocena zarzutów: 1 (opis mutacji nieścisły) słuszny, poprawiony w obronie, ODDAL (uwaga). 2 (brak pokrycia ś/ć/ń/ź) obrona dodała asercje; ś, ń, ź pokryte, ć nie (zmierzone), ODDAL (uwaga, nieblokujące). 3 (bramki niepełne) nota, nie wada kandydata, ODDAL. Brak zarzutów do NAPRAW.
BLOKADY: brak blokujących. Notatki: gałąź ć bez asercji; latentna luka normPlMenuLabel bez ś/ć/ń (poza allowlistą, brak wpływu przy obecnych etykietach); trzy bramki NIE ZMIERZONO j.w.
RUNDY: FC 1/1 (temat: runda 1 Operatora + obrona 2/5)
NASTĘPNY KROK: integracja orkiestratora (FF kandydata na main), potem decyzja o FALI na ROBOCZĄ wg zgody właściciela.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: dispatch zawierał nieistniejący pełny SHA kandydata (poprawny: 1601dd9b8218233a27361bc92acecc67b0767086). Dług: zmierzyć na żywo wybór "Dużo" w kreatorze po wdrożeniu.
