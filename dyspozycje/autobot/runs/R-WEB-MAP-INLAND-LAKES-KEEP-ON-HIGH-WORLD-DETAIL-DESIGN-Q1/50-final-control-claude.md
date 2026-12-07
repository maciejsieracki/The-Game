# R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (projekt + pomiar; bez zmian kodu gry)
TEMAT: R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1
GOAL: raport projektowy dla właściciela o zostawianiu małych jezior w głębi lądu na wysokiej szczegółowości świata (Q102=B). Bez implementacji.
ZMIANY/COMMIT: kandydat c3a84560a7585e7f780695683676bb512297172b; baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 jest jego przodkiem (git merge-base --is-ancestor: OK). git diff --stat: 16 plików, +608, wszystkie w dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1/ (raporty 10, 30, pomiary/*). Zmian w gra/ brak, allowlista zachowana. Ten raport: tylko 50-final-control-claude.md.

## Werdykt zarzutów (ocena treści, nie ról)

Wszystkie 11 zarzutów są zasadne co do faktów; odpowiedzi obrony wystarczają dla raportu projektowego bez implementacji, z uwagami niżej.

- 1 (tabela reguł bez pokrycia): zasadny; obrona poprawnie wycofała R2. Zweryfikowane: wariant nodel ma 7 wierszy, jeziora = 0 (diff.md, analiza.md). Zamknięte.
- 2 (które przejście zamienia jeziora): obrona dała pomiar śledzący. Surowy plik trace-s1-kontynenty-nodel.json: jeziora 0 -> 14 (P4 fill4, purge przy l.373) -> 14 -> 2 (etykieta L393) -> 0 (L395) -> 2 (P3 trim w purge #2) -> 0 (P4 fill4). Zgadza się z tabelą §2 obrony. Numery linii sprawdzone w źródle bazy gra/src/map/generator.ts: purge l.373, rebalance l.390 (dla kontynentów), applyJaggedCoastNoise l.393, removeSmallInlandWaterPools(14) l.395, purge l.396. Zgodne. Zamknięte, ale dla 1 mapy.
- 3 (l.299 alternatywą): zasadny, zweryfikowane w źródle (l.295-301: if kontynenty / else if !pangea / else). Obrona poprawiła. Zamknięte.
- 4, 5, 6, 7, 8, 9: zasadne; obrona oznaczyła NIE ZMIERZONO tam, gdzie nie ma pomiaru, i usunęła mocne tezy (R2, RNG, szacunek dostępu do wody). Wystarcza dla raportu; samych pomiarów nie ma (patrz BLOKADY). Oddane do osobnego tematu pomiarowego.
- 10 (odtwarzalność): częściowo. Hak i surowe wyniki są w repo, ale build.cjs, run.sh, patch*.cjs nadal mają ścieżki scratchpadu, a odtworzenie to opis słowny (§6 obrony). Uwaga, nie wada blokująca.
- 11 (język skutku): obrona dodała §0 bez nazw funkcji; orkiestrator nadal musi przeredagować przed pytaniem do właściciela (zasady ABC, §10a).

## Uwagi własne Final Control (nie zgłoszone wcześniej)

1. Konfuzja determinizmem: w kolejce jest temat SEED1ND (to samo ziarno daje różne mapy zależnie od JIT; komparator z rand w sortowaniu), którego poprawki nie ma w bazie 032cc1cc5. Różnice map rec vs nodel (2 989-5 779 heksów na 5 ziarnach, 0 na ziarnie 2) mogą więc częściowo pochodzić z niedeterminizmu, a nie ze zmiany reguły. Zdanie obrony "każda zmiana zmienia mapę dla każdego ziarna z kałużą" to hipoteza, nie wynik. Brak pomiaru powtórzenia tego samego wariantu.
2. W §0 obrony nawias "(z ok. 14 112 wodnych)" jest mylący: kolumna w diff.md liczy heksy różne w terenie/rzece na całej mapie, nie tylko wodne. Poprawić przy redagowaniu pytania.
3. Wniosek poprawny i wystarczający: zostawienie jezior to nie jedna reguła, tylko zmiana kilku etapów kształtowania lądu (zamknięcie zatoki, udział lądu, wygładzanie brzegu, próg 14); na zmierzonej mapie nie ma dziś jeziora, które reguła mogłaby zostawić.
4. Zasada testowania: pomiary na worldDensity high (maksimum), opisane w obronie. Zgodne.

## Własne bramki

Brak zmian w gra/ (git diff --stat), więc tsc, 5 bramek referencyjnych i testy gry nie były uruchamiane (nie dotyczy). Nowych testów nie ma. Weryfikacja ograniczona do: przodek bazy, diff i allowlista, zgodność surowego JSON śladu z tabelą obrony, zgodność numerów linii ze źródłem bazy, zgodność diff.md/analiza.md z liczbami w raporcie.

TESTY: nie uruchamiano testów gry (brak zmian w gra/). Dane pomiarowe zweryfikowane ręcznie z surowych plików.
BLOKADY: brak blokad technicznych. NIE ZMIERZONO (przeniesione): ziarna 2-6 i Pangea w śledzeniu; powtórzenie tego samego wariantu (odsiew niedeterminizmu SEED1ND); czas generowania z >=6 powtórkami; dostęp do wody i ujścia rzek w wariancie z jeziorami; testy freshwater-*/river-*; kolizja progu 14 po przesunięciu etapu.
RUNDY: 2/5 (FC po obronie)
NASTĘPNY KROK: orkiestrator zamyka temat jako raport projektowy; pytania ABC o próg nie zadawać, dopiero po osobnym pomiarze (odsiew niedeterminizmu, 6 ziaren, dostęp do wody, rzeki). Przy przeredagowaniu usunąć język mechanizmu.
UWAGI-DLA-ORKIESTRATORA: tani pomiar wstępny: powtórzyć ten sam wariant 3x na ziarnie 1, by oddzielić niedeterminizm od skutku zmiany reguły, przed jakąkolwiek implementacją jezior.
DEPLOY/PUSH: NIE WYKONANO
