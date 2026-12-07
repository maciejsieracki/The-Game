STATUS: FAIL
DOMAIN: GAME (pomiar na kopii generatora; w repo zero zmian kodu gry)
TEMAT: R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1
GOAL: ustalić, czy i jakim kosztem da się zostawić część małych jezior w finalnej mapie (Kontynenty, wysoka szczegółowość), mierząc na kopii generatora.
ZMIANY/COMMIT: kandydat e29a9b3f872b7b20d52368a3ecf8daffbaff6e7c. Sprawdzono: `git merge-base --is-ancestor c3a84560a… e29a9b3f8…` = tak. `git diff --stat` = 23 pliki, 643 wstawień, wyłącznie runs/R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1/** (zgodne z allowlistą; brak zmian w gra/, gra-robocza/, WERSJE.md, rust-port/). Raport FC: ten plik (SHA w odpowiedzi jako report_sha).

## Weryfikacja własna (bez etykiet ról)

Dane surowe `pomiary/wyniki-final-clean.jsonl` przeliczone osobno (parsowanie logu przejść, 15 linii). Wyniki:
- Tabela przejść obrony jest zgodna z surowymi danymi (wszystkie wiersze base i v2 N6/N3, v1 N6-s1).
- Kontynenty, baza: 0 jezior na L395 i na końcu na 6/6 ziarnach; L393 (po rebalance, przed jagged) ma 1,3,4,1,4,6 jezior, L395 (po jagged) 0 na wszystkich. Czyli w bazie jagged zjada wszystkie jeziora, a nie tworzy wody.
- v2 N6: L390 = 1/12, 1/10, 1/101, 1/23, 0, 0 (ziarna 1-6), czyli ochrona coś zachowuje do L390 tylko na 4 ziarnach (nie na 6/6); finalnie 0 jezior na 6/6.
- Koszt mapy v2 względem bazy (lądy z wodą / ścieżki rzek): s1 +133/+8, s2 -1/+33, s3 -117/-54, s4 +25/-56, s5 i s6 bez zmian. Zgodne z raportem.
- Testy (testy-wyniki.txt): hash-identity PASS na obu kopiach (ale prototyp wyłączony, więc dowodzi tylko neutralności patchy), river-confluence 2/0 na obu, map-gen-regression sekcje 1-2 zgodne, sekcja "Sieć rzek" nie dokończona (timeout), freshwater i dry-patch-perf nie uruchomione.
- Własnych bramek tsc/5 referencyjnych NIE uruchamiałem: kandydat nie zmienia żadnego pliku poza runs/**, więc wynik tych bramek jest identyczny jak dla bazy c3a84560a (NIE ZMIERZONO osobno, wnioskowane z diffu).

## Ocena zarzutów Evaluatora i odpowiedzi obrony

1. Atrybucja 101->16 (rebalance, nie jagged): zarzut zasadny co do opisu; obrona poprawiła etykiety zgodnie z kodem i danymi. Odrzucenie twierdzenia "jagged tylko tworzy wodę" przez obronę jest zgodne z danymi (L393>0, L395=0 na 6/6). ZAŁATWIONE.
2. Jeziora w środku generowania na ziarnach 1, 5, 6: zasadny; obrona przyjęła, korekta zgodna z danymi. ZAŁATWIONE.
3. "v2 utrzymuje jeziora do L390 na 6/6": zasadny; obrona przyjęła, własna weryfikacja potwierdza 4/6 (nie 6/6). ZAŁATWIONE.
4. Brakujące pomiary: częściowo uzupełnione (N=10 x6, Pangea ziarno 1, determinizm baza x3 i v2 ziarno 3 x2, część testów). NIE uzupełnione: czas, freshwater-*, większość river-*, pełna regresja map-gen (timeout), Pangea >1 ziarno, determinizm x3 dla wszystkich ziaren. NIEZAŁATWIONE w całości. Brak wiarygodnego czasu jest jawnie opisany jako NIE ZMIERZONO (uczciwe, ale cel pkt 5 dispatchu niespełniony).
5. Reguła "nie przy brzegu morza": obrona opisała, że definicja wnętrza (woda niepołączona z krawędzią mapy) realizuje ją pośrednio. Przyjmuję jako opis; brak osobnego pomiaru odległości od brzegu. ZAŁATWIONE opisowo.
6. Odtwarzalność: obrona dodała odtworz-kopie.sh, hooks.patch, log; ale sama przyznaje, że v2 N6 i v1 N6 na ziarnie 1 w odtworzonej kopii dają INNY wynik (3978/747 i 3978/628) niż oryginał (4111/755 i 4066/693), przyczyna niezmierzona. To jest jedyny dodatni wynik (2 jeziora, 44 pola) i nie da się go odtworzyć z commitowanych skryptów. Dodatkowo wiersz N=10 ziarna 1 w uzup-n10.jsonl (3978/747) pokrywa się z bazą, a nie z oryginalnym v2 N6-s1 (4111/755), co potwierdza, że oryginalna kopia różniła się od odtworzonej. NIEZAŁATWIONE.
7. Niespójność v1N6-s1: obrona poprawiła etykiety (wzrost w jagged, nie w removeSmall), ale mechanizm wzrostu 46->63 pól NIE ZMIERZONO. CZĘŚCIOWO.
8. Brak pomiaru wariantu zostawiającego jeziora na większości ziaren: obrona przyjęła i wycofała rekomendację B; v3 nie zbudowany. NIEZAŁATWIONE (jest to sedno GOAL).
9. N=3 vs N=6 różne mapy mimo 0 jezior: obrona wyjaśnia hipotezą (stan pośredni), mechanizm NIE ZMIERZONO. CZĘŚCIOWO; obserwacja jest jednak uczciwie raportowana.

## Werdykt

FAIL. Powód: GOAL brzmi "czy i jakim kosztem da się zostawić część jezior". Raport (po obronie) rzetelnie ustala tylko część negatywną: baza zjada jeziora w rebalance/jagged, a ochrona v2 w trzech przejściach nie wystarcza i kosztuje zmianami wody i rzek bez jezior. Nie ma pomiaru żadnego wariantu, który faktycznie zostawia jeziora na większości ziaren (v3: ochrona także w rebalance i jagged, reguła wielkości wg stanu sprzed przejścia), więc na pytanie "czy da się i za jaką cenę" odpowiedzi nie ma; jedyny dodatni wynik (v1, ziarno 1) nie jest odtwarzalny z repo. Po stronie jakości raportu: korekty obrony są zgodne z danymi i uczciwe (rekomendacja B wycofana), więc nie ma tu oszustwa, lecz niedomknięty cel.

Wymagane w rundzie 3 (ten sam ID):
1. Zbudować prototyp v3 (ochrona w purge 3c, rebalance, jagged i removeSmall; wielkość chronionego jeziora wg stanu sprzed przejścia) i zmierzyć na 6 ziarnach Kontynenty przy maksymalnych ustawieniach: liczba/rozmiar jezior na końcu, lądy z wodą, ścieżki rzek, udział i liczba lądów, determinizm x3.
2. Wyjaśnić albo jawnie zamknąć rozbieżność ziarna 1 (oryginał vs odtworzona kopia): zdiffować oryginalną kopię z odtworzoną i wskazać różnicę; dopóki nie wyjaśniona, wyniki v1/v2 na ziarnie 1 nie mogą wspierać wniosków.
3. Uruchomić testy bez timeoutu (nohup, odpytywanie): map-gen-regression do końca, river-*, freshwater-access (po npm ci --ignore-scripts w kopii, nie w gra/), na base vs v3 z włączoną ochroną (Q_PROT ustawione); czas z load average w jednym oknie dla base i v3.
4. Po pomiarze: rekomendacja w języku skutku dla gry (2-3 warianty), bez zadawania pytania właścicielowi przed pomiarem.

BLOKADY: brak blokady infrastrukturalnej; podpis commitów działa. Braki merytoryczne wyżej.
RUNDY: 2/5 zużyte po stronie Operatora; ten werdykt FC = FAIL, następna runda 3/5.
NASTĘPNY KROK: Operator (ten sam ID) wykonuje punkty 1-4, potem Evaluator i Final Control.
UWAGI-DLA-ORKIESTRATORA: DODATEK `00-dispatch-DODATEK-claude.md` jest wskazany w zadaniu, ale operator zgłasza jego brak w gałęziach; ja również odczytałem tylko 00-dispatch.md (potwierdziłem jego treść). Brak innych znalezisk poza zakresem.
DEPLOY/PUSH: NIE WYKONANO
