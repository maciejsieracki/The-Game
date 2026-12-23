# 00-dispatch — R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223

TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: fc5c5e753ae1d89fd258385d2a2b6a1ea0172dbb
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-en-przeglad, gałąź claude-wip/d5-i18n-en-przeglad

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 13; miejsce zwolnione po poz. 22. Poz. 12 czeka na listę literałów z poz. 10, poz. 23 na wspólny plik newGameFlow.ts.

## STAN PRZED
locales/pl i locales/en mają po kilkanaście–dwadzieścia plików .ftl (rejestr mówi en.ftl/pl.ftl). Pomiar z poz. 9: en 4707 kluczy, pl 4603; 104 tylko w en, wszystkie w data.ftl (zamierzone: PL pokazuje dane bez zmian). Istnieją testy: tools/i18n-data-coverage.test.mjs, i18n-visible-text.test.mjs, crate rust-port/i18n (testy parytetu). Najpierw ustal, co już sprawdzają; nie dubluj.

## GOAL
Jest dowiedzione i pilnowane testem, że en i pl mają zgodne klucze, zmienne, selektory i atrybuty, a jakość szkicu EN jest opisana listą konkretnych miejsc do decyzji właściciela.

## KRYTERIA KOŃCA — binarne
K1. Parytet kluczy, atrybutów i komunikatów między pl i en, z wyjątkami tylko jawnymi (data.ftl).
K2. Parytet zmiennych ({ $x }) w każdym komunikacie i w każdym wariancie selektora; selektory liczebnikowe mają kategorie wymagane w danym języku (pl: one, few, many, other; en: one, other) i wariant domyślny.
K3. Zgodność z kodem: zmienne przekazywane w t('klucz', {…}) dla kluczy literalnych istnieją w komunikacie i odwrotnie; klucze dynamiczne wymienione jako niesprawdzone.
K4. Składnia: zero Junk i błędów parsera; zero zdublowanych kluczy między plikami jednego języka.
K5. Podejrzane EN: wartości identyczne z PL (poza liczbami, symbolami i nazwami własnymi), polskie znaki lub polskie słowa w EN, puste wartości, rozjazd znaczników HTML/emoji/końcowej interpunkcji. Lista z plikiem i kluczem, policzona wg rodzaju.
K6. Test tools/i18n-parity.test.mjs (node --test) dla K1–K4; co najmniej 4 mutacje w kopii locales czerwienią test. Uruchamia się komendą: node --test $(find src tools -name '*.test.mjs').
K7. Próba jakości EN: 100 losowych komunikatów (ziarno podane) porównanych z PL pod kątem sensu i spójności terminów (jednostki, budynki, technologie); błędy na liście z propozycją. To szkic do akceptacji właściciela, nie zmiana.
K8. Poprawki w locales/en tylko oczywistych błędów technicznych (brakująca zmienna, literówka w kluczu); zmiany znaczenia lub terminologii → lista kandydatów. locales/pl bez zmian (tekst weba bajt w bajt).

## ALLOWLISTA
src-tauri/frontend-v2/tools/i18n-parity.test.mjs (nowy, ewentualnie plik wyjątków obok), locales/en/** (tylko K8), katalog runs/ tematu. .github/ bez zmian (wpięcie do CI → kandydat, chyba że istniejący krok obejmuje test automatycznie).

## BRAMKI
K6, npm run test:i18n, harness:i18n, npm run check, testy crate'u rust-port/i18n gdy zmieniono locales, git diff --check, zakres = allowlista.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zgodna liczba kluczy nie dowodzi zgodności nazw i zmiennych. Zakaz oceny „tłumaczenia są dobre” bez podania liczby sprawdzonych komunikatów.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
