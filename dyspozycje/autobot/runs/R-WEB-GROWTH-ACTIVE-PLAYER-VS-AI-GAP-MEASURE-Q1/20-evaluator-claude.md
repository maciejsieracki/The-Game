STATUS: FAIL (Evaluator; nie jest to werdykt końcowy)
DOMAIN: GAME (pomiar; bez zmian kodu gry)
TEMAT: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1
GOAL: niezależna ocena kandydata 46ec098a8f2241227e7a31099eeb7407eb48790c (baza 85d3aca8e6c7e4af474c5a3d57b5a765196756af)
ZMIANY/COMMIT: ten raport (tylko plik 20-evaluator-claude.md). Kod gry nietknięty.
RUNDY: ocena rundy 2/5

## Co sprawdziłem (liczby z surowych JSON, gunzip, własne uruchomienie analyze.py)
- Allowlista: `git diff --name-only 85d3aca8e..46ec098a8` = wyłącznie pliki pod dyspozycje/autobot/runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/ (raport, pomiary/00-setup.md, narzędzia, surowe-B/E, wyniki-*.md). gra/src, gra/data, gra/tools bez zmian -> tsc/5 bramek referencyjnych nie mają czego wykrywać (kod gry identyczny z bazą; nie uruchamiałem ich, NIE ZMIERZONO). Brak osłabionych testów (nie zmieniono żadnych).
- Odtworzenie B (4 ziarna 42,7,123,4242): analyze.py na surowych danych = total AI−gracz +12,93, real +0,29, n gracz 144 / AI 16053 — ZGODNE z raportem.
- Odtworzenie E_active z samych ziaren 7 i 123 (jedyne ukończone): total +7,95, real −0,02, n gracz 216 / AI 8060. Raport podaje +8,02 i n 225 / 8138 — rozbieżność, patrz zarzut 3.
- Mutacja własna: nie dotyczy (temat bez testów dowodowych; pomiar). Zamiast tego zweryfikowałem źródło artefaktu przez odczyt kodu (zarzut 1).

## Zarzuty
1. (KRYTYCZNY, ważność wyniku E_active) Haki użyte do założenia 2. i 3. miasta (`__civTest.foundCity` -> `foundPlayerCity`, gra/src/main.ts ok. l. 33118–33121) NIE są neutralne: ustawiają `playerPracaPool = max(…, 1_000_000)` oraz `c.population = max(c.population, 10)` dla WSZYSTKICH miast gracza. Dowód w surowych danych: E ziarno 7, T1: city0 (stolica) pop 9, city56 pop 10, city57 pop 1; w serii B ten sam T1: stolica pop 1. Dla ziarna 123 analogicznie (T5: 10/8/2). Miasta gracza w E stoją więc od startu przy limicie 10 (waga rozkładu gracza: pop 10 = 143 z 225 obserwacji), a stolica ma 9–10 zamiast 1. Raport (punkty a–f) tego nie ujawnia, a wniosek „luka realnego wzrostu pop/turę zanika (+0,30 -> −0,02)” oraz „zostaje 67% luki” jest artefaktem tej inicjalizacji (miasta przy limicie rosną ~0; AI w dopasowaniu wag również jest ważone rozmiarem 10, gdzie wzrost jest zamrożony — por. #258 POPFROZEN), a nie skutkiem aktywnej gry. Scenariusz E_active nie jest „realistycznym stylem gry” — pomiar nie odpowiada na GOAL. Dodatkowo miejsce Pracy 1 000 000 wypacza pulę ulepszeń (maksimum 100% przestaje mieć sens).
2. (ISTOTNY) Kryterium „≥4 ziarna” dla E_active niespełnione: ukończone tylko 7 i 123; 42 (zatrzymanie T7, bunt) i 4242 (T3, 3 nierozstrzygnięte decyzje) NIE ZMIERZONO. Operator to ujawnił; dispatch dopuszczał min. 2 ziarna, więc samo to nie jest naruszeniem, ale razem z zarzutem 1 oznacza, że E nie ma żadnej wiarygodnej próby; raport nie podaje rozstępu ziaren (niepewność = NIE ZMIERZONO), a dispatch wymagał „przedziału niepewności lub rozstępu ziaren”.
3. (ŚREDNI, dokładność) Liczby E w raporcie i w wyniki-E-active-ziarna-7-123.md (+8,02; n 225/8138; w tym pop 2–4: n gracz 9) pochodzą z katalogu out-E2, do którego weszły też CZĘŚCIOWE przebiegi ziarna 42 (7 snapshotów) i 4242 (3 snapshoty) — plik wyników sam to wypisuje. Podpis „ziarna 7,123” jest więc nieścisły; czyste 7+123 daje +7,95 / n 216 / 8060 (moje odtworzenie). Różnica mała, ale procent „zostaje 67%” liczony jest z mieszanki; pierwszy podany wiersz porównania B (ziarna 7,123, n 72/8077) z tym samym ziarnem jest zgodny co do kolejności wielkości, lecz nie weryfikowałem go do ostatniej cyfry.
4. (ŚREDNI, odstępstwa od scenariusza) (b) budowa zastąpiona hakiem `giveBuildings` (darmowe budynki + skarbiec dopełniany do 500 + włączeni Administratorzy `setAutoBuild`): to nie jest „budowa w kolejce”; (f) obejście skarbca — disclosed. Dodatkowo wariant bazuje na patch-build `ctrl` (wyłączony klamp Racji i bilans z przepływu) — operator przyznaje, że wpływ NIE ZMIERZONO osobno. Łącznie E_active to silnie sztuczny gracz; wnioski względne „B vs E” nie przekładają się na realną grę.
5. (ŚREDNI, brak części zakresu) Dispatch żądał „hard (i normalny jako seria kontrolna)”; serii kontrolnej na trudności normalnej brak w raporcie i w danych (ani NIE ZMIERZONO w sekcji blokad). Koszt jednostek „normalny” zamiast maksimum — ujawnione i uzasadnione, akceptowalne.
6. (NISKI) Rozbicie luki na (i) tempo/trudność, (ii) kulturę +10, (iii) darmowe wojsko, (iv) racja jest niepełne: raport sam przyznaje, że kultura i wojsko AI nie są wydzielone (P2/P3 = „NIE ZMIERZONO osobno”), a paceDelta może zawierać część premii trudności; wyliczenie „zostaje ok. 3,4 pp/turę” jest zatem szacunkiem zależnym od zarzutu 1.
7. (NISKI) Brak odnotowania przypadków utraty jedynego miasta w E (jest w B: 0 z 4) — OK; ale rozbieżność z diag (2 z 4) pozostaje nierozstrzygnięta i nie wspomniano, że w B miasto gracza w T40 ma 3–5 pop przy AI 8,2–8,6 (dane zgodne z hipotezą pasywności) — informacyjnie.

## Ocena
- Część B (4 ziarna, pasywny gracz): odtworzona i wiarygodna (+12,93).
- Część E_active: wynik nieważny dla celu tematu z powodu zarzutu 1 (hak zakładania miasta podbija populację do 10 i pulę Pracy do 1 mln) oraz zarzutu 2/3. Naprawa wymaga: założenia miast bez przypisywania pop 10 (np. własny hak foundCity bez modyfikacji populacji/puli albo odwrócenie modyfikacji po założeniu, stolica zostaje pop 1), rozstrzygnięcia decyzji buntu/kolejki w harnessie i min. 4 ziaren.
- Kierunek: FAIL (zarzut 1 krytyczny, 2 i 3 istotne).

BLOKADY: brak po mojej stronie
NASTĘPNY KROK: Final Control; poprawki do Operatora (ten sam ID) wg zarzutów 1–3, 5
DEPLOY/PUSH: NIE WYKONANO
