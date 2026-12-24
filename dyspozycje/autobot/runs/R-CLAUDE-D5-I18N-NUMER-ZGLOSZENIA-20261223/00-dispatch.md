# 00-dispatch — R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223

TEMAT: R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: b25625455d606190d60c300a875f672638443fb6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-numer-zgl, gałąź claude-wip/d5-numer-zgl

## WYZWALACZ
Decyzja właściciela 2026-12-23 (rejestr D5 poz. 27): wewnętrzny numer zgłoszenia nie ma być widoczny dla gracza. Recon na BAZIE: „(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: …” w locales/pl/ui-panels2.ftl:34 i :51 oraz locales/en/ui-panels2.ftl:34 i :51 (klucze bmhd-zakres-0-max-ulepszenia i bmhd-p-praca-ulepszenia-reczny). Web ma ten sam tekst w kodzie.

## NAJPIERW — stan PRZED
1. Pełna treść obu kluczy w PL i EN, miejsca użycia w src/ i gdzie gracz to widzi.
2. Wyszukaj w locales/pl i locales/en oraz w tekstach pokazywanych z src/ inne wewnętrzne oznaczenia: numery zgłoszeń (wzorce typu P-…, R-…, Q1, C-0xx, T1.2), nazwy plików, komentarze dla programisty. Tabela: klucz, tekst, miejsce.
3. Które bramki porównują te teksty z webem.

## GOAL
Żaden tekst widoczny dla gracza nie zawiera wewnętrznego numeru zgłoszenia, a reszta zdania pozostaje bez zmian i poprawna językowo.

## KRYTERIA KOŃCA (binarne)
- K1: oba klucze w PL i EN bez numeru zgłoszenia; zmiana ograniczona do usunięcia numeru i niezbędnej poprawki interpunkcji lub wielkiej litery. Treść merytoryczna ta sama. Tabela przed/po.
- K2: znalezione w punkcie 2 inne numery zgłoszeń usunięte tą samą metodą, jeśli leżą w locales; te w src/ tylko wypisane.
- K3: test pilnujący: żadna wartość w locales/pl i locales/en nie pasuje do wzorca numeru zgłoszenia; czerwony na BAZIE, zielony po zmianie, wyjątki jawne z powodem. Wzorzec nie może łapać zwykłych tekstów gry.
- K4: bramki porównujące z webem mają jawne odstępstwo (decyzja właściciela 2026-12-23) tylko dla tych kluczy.
- K5: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Pokaż tekst takim, jaki widzi gracz: z rzeczywistego wywołania t() w obu językach, nie tylko z pliku .ftl.

## ALLOWLISTA
locales/pl/** i locales/en/** (tylko klucze z numerami zgłoszeń), nowy test w src-tauri/frontend-v2/tools/, listy świadomych różnic bramek w granicach K4, raporty w runs/<ID>/. Bez zmian w src/. Równolegle poz. 12 zmienia inne klucze w locales, a poz. 28 frontend-v2.yml: nie dotykaj ich.

## BRAMKI
typecheck, check, test:i18n, harness:i18n, harness:newgame, node --test (src i tools), git diff --check; niezależne równolegle.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK 2026-12-23 16:35 UTC — rozstrzygnięcia działu po Obronie r1 (R-PROC §10)

DECYZJA-1 (zarzut 1): rozszerzenie allowlisty o tools/i18n-overlay.mjs (pinnedBytes/expandDivergence) i tools/dom-harness/run-repin-ui2e.mjs zaakceptowane. K4 wymaga odstępstwa w bramkach, a bez tych zmian bramki bajtowe nie mają gdzie go odczytać.
DECYZJA-2 (zarzut 2): 23 wpisy w i18n-visible-text.allow.json zaakceptowane. Luka „ten sam tekst w tym samym pliku” istniała wcześniej; detektor rozbudowuje poz. 12. Nie jest podstawą do FAIL.
DECYZJA-3 (zarzut 3): test K3 nie jest tu wpinany w CI. Poz. 28 zmienia frontend-v2.yml tak, że uruchamia wszystkie *.test.mjs przez wyszukanie plików, więc test wejdzie sam. Dział sprawdzi to po integracji obu tematów.
DECYZJA-4 (zakres K4): 6 kluczy (2 z K1 i 4 z K2) zgodnie z decyzją właściciela „usunąć numer zgłoszenia”.
DECYZJA-5 (zarzut 5): „(P-A)” to nazwa metryki, nie numer zgłoszenia; zostaje bez zmian. Ewentualna zmiana brzmienia to osobna decyzja właściciela, poza tym tematem.
Final Control uruchamia harness:newgame na stanie końcowym.
