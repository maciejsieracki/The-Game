STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba (tabela 41 plików).
ZMIANY/COMMIT: Ocena commita 060aeebea (runda 1 operatora). Zakres diffu względem 59a5bc3da: tylko `dyspozycje/autobot/runs/R-CLAUDE-P3-DANE-PIN-20261231/10-operator-r1.md` (85 wierszy). Względem bazy a1175ba4c: 2 pliki (dispatch 59a5bc3da + raport 10-operator-r1.md). Allowlista zachowana. `git diff --check` czysto. Brak zmian w rust-port/, src-tauri/, gra/. Ten raport nie zmienia żadnego pliku poza wpisem rundy.
TESTY:
- Pomiar własny (bez worktree, przez `git show <SHA>:<ścieżka>` na obiektach git; wynik równoważny odczytowi z drzewa): pin 07d2fbd72 ma 41 plików `gra/data/*.json` (zgodnie z dispatchem). Porównanie bajtowe z `rust-port/engine/data/*.json` przy 060aeebea: SAME 19, DIFF 10, MISS 12, razem 41. Zgadza się z raportem operatora co do liczb i nazw plików.
- Zweryfikowane szczegóły z raportu: ai-params pin 50958 B / port 28414 B; klucze `ai_wojna_armia_*` w pinie (np. linie 962, 967, 972) i brak w porcie; resources/tech/society-params: w portcie pola `"id"` (15/32/9 wystąpień), w pinie 0.
- Terminologia Podatek/Handel: zweryfikowane. Patrz finding 1.
- cargo fmt, cargo test, generate.py --check: NIE_ZMIERZONO (brak zmian kodu w tej rundzie, zgodnie z raportem operatora).
- Wartości "w kodzie" (czy wartości pinu są wpisane w kod) i referencje MISS-plików: NIE_ZMIERZONO.
- Brak własnego worktree `scr-p3/eval-...-r1`: nie tworzono, więc nie ma czego usuwać.
BLOKADY: Brak blokad technicznych w tej ocenie. Ustalenia 1 i 2 są do wykonania w rundzie 2 przez operatora; nie wymagają pytania do właściciela (patrz zasada 13 CLAUDE.md, web rozstrzyga sprawę).
RUNDY: 1/10
NASTĘPNY KROK: Runda 2 operatora: wykonać findings 1–2 (kopia treści z pinu dla pól tekstowych, bez zmiany kluczy), rozstrzygnąć finding 3 jako udokumentowaną decyzję w tabeli, dopisać finding 4 do raportu; następnie pełna tabela 41 plików i bramki cargo.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. Podatek vs Handel (operator blokada 2 — niepotrzebna decyzja właściciela). Pin ma w `gra/data/terrain-improvements.json` (4 wystąpienia "Podatek" w Uwagach/opisach) i w `gra/data/terrain-yields.json:113` tekst "+podatek (+2)". Port ma "Handel" w `rust-port/engine/data/terrain-improvements.json` (4 wystąpienia) i `rust-port/engine/data/terrain-yields.json:113` ("+handel (+2)"). Pin zawiera commit `95a34365b` (R-WEB-TERMINOLOGY-TRADE-VS-TAX-Q1, 2026-11-09, jest przodkiem 07d2fbd72), który świadomie zmienił WYŁĄCZNIE napisy notatek ("handel" → "podatek"), bez kluczy i liczb. Port bazowy a1175ba4c tego commita nie ma. Wniosek: web rozstrzyga sprawę, a różnica to zaległość portu, nie świadome odstępstwo. Oczekiwana poprawka: przenieść napisy Uwag z pinu (bez zmiany kluczy "Podatek"/"handel" wg tego, co faktycznie jest w pinie i co czyta silnik); odnotować w tabeli jako "zgodne po poprawce, źródło: 95a34365b". Nie pytać właściciela.

2. Tech "Mury kamienne" (operator wspomniał jako "sprawdzić"). Pin `gra/data/tech.json:33`: "Odblokowuje budynek": "Warsztat kamieniarski; Mury kamienne; Stela / Pomnik". Port: w `rust-port/engine/data/tech.json` fraza "Mury kamienne" nie występuje wcale (0 trafień), wiersz to "Warsztat kamieniarski; Stela / Pomnik". To zwykła różnica danych względem pinu, web rozstrzyga. Oczekiwana poprawka: przywrócić tekst z pinu w tym wierszu i zweryfikować, czy pozostałe wiersze tech.json różnią się tylko polami `"id"` (patrz finding 3), a nie treścią.

3. Pola `"id"` w portcie (resources 15, tech 32, society-params 9). Pin ich nie ma. Web nie ma takiego pola, więc web nie rozstrzyga, czy to celowe rozszerzenie portu. Operator słusznie to oznaczył. Zanim wpisze się to jako "udokumentowane", trzeba w tabeli 41 plików podać: które pola `id` są czytane przez silnik (`engine/src/data/*.rs`, `#[serde(rename = "id")]`, jako opcjonalne), a które są zbędne, i czy usunięcie zmienia zachowanie. Dotyczy to też wpisu DATA-ID w rejestrze tematów (entity-ids.json). To nie jest błąd tej rundy, ale kryterium "zgodny treścią albo udokumentowany powód" wymaga tu jawnego wpisu.

4. Nieujęte w raporcie pliki portu. `rust-port/engine/data/` zawiera też `entity-ids.json` i katalog `derived/`, których nie ma w pinie `gra/data/`. Tabela 41 plików ich nie obejmuje. Oczekiwana poprawka: dopisać sekcję "pliki portu bez odpowiednika w pinie" z powodem (wygenerowane/derived albo DATA-ID), żeby nie zostały po cichu.

5. Status raportu (nit). Operator użył PASS-WITH-NOTES dla rundy, która nie domyka GOAL (tabela niepełna, brak zmian danych). Treść raportu sama to zastrzega ("Status NIE jest końcowy"), więc to nie błąd merytoryczny. Dla czytelności rekomenduję w kolejnych rundach status odpowiadający stanowi (np. INTEGRATION_PENDING lub DECISION_REQUIRED, dopóki tabela nie jest pełna), a PASS-WITH-NOTES zostawić na domknięciu.

## Potwierdzone (bez zastrzeżeń)
- Liczby 19 / 10 / 12 oraz lista nazw plików DIFF i MISS zgadzają się z pomiarem własnym.
- Plik counters.json poprawnie oznaczony jako POZA ZAKRESEM (dispatch) i nieruszany.
- Brak naruszeń allowlisty w commicie 060aeebea.
- Raport jasno oddziela NIE_ZMIERZONO od zmierzonych wartości.

## Uwagi procesowe
- Operator opisał "Referencje w kodzie" dla 12 plików MISS jako liczbę trafień grep, zastrzegając, że nie jest to dowód użycia. Nie weryfikowałem tego; nie blokuje to rundy 1.
- Lista tematów w sesji zawiera wiele pozycji niezwiązanych z tym tematem; nie była przedmiotem oceny.
