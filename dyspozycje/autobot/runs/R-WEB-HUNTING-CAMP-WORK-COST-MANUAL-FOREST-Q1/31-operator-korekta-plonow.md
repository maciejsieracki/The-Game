# Korekta operatora — plony Obozu łowieckiego

**Kolejka:** `9db15680`
**Run:** `R-WEB-HUNTING-CAMP-WORK-COST-MANUAL-FOREST-Q1`
**Kandydat kontrolowany:** `a66feded7bc08c70722ad98cfb4c5f9366fbcba3`
**Branch:** `codex/hunting-camp-cost-manual-forest`
**Werdykt korekty:** `PASS-WITH-NOTE` — treść poradnika/CivPedii i bundle uzgodnione z modelem; pełny test agregujący ma dwa niezależne braki wejściowych CSV.

## Zmiany

- Zmieniono wpis tabeli i rozwinięty opis w `docs/PORADNIK-GRACZA/28-katalog-ulepszen.md`.
- Zmieniono opis plonów i usunięto uproszczony zwrot `+1/t` z `docs/encyklopedia/ulepszenia/oboz_lowiecki.md`, który nie opisywał poprawnie wszystkich strumieni.
- W obu tekstach podano plony zależne od epoki właściciela:
  - Kamień: `+1 żywność, +1 praca, +3 podatek`.
  - Brąz: `+2 żywności, +2 pracy, +5 podatku`.
  - Żelazo: `+3 żywności, +3 pracy, +7 podatku`.
- Wygenerowano `gra/src/data/wikiBundle.json`. Porównanie z wersją bazową wykazało zmianę tylko rozdziału poradnika `28-katalog-ulepszen` i pełnej treści hasła `ulepszenia/oboz_lowiecki`.
- Zmieniono asercję w `gra/tools/card-resource-purpose-test.cjs`, aby pilnowała trzech wierszy plonów w bundle.
- Nie zmieniano modelu danych ani kodu obliczania plonów.

## Weryfikacja

- Przed edycją wykonano `git fetch origin`; branch pozostał na oczekiwanym kandydacie `a66feded7bc08c70722ad98cfb4c5f9366fbcba3`. Po fetchu `origin/main` wskazywał `b6e86da1de42c81195bbaddede6d403653ea1f42`.
- `node gra/tools/bundle-wiki-for-game.cjs` — OK, 22 rozdziały i 185 haseł.
- `node gra/tools/improvement-era-scaling-test.cjs` — 144 PASS, 0 FAIL.
- `node gra/tools/oboz-lowiecki-wymaga-tartaku-test.cjs` — 33 PASS, 0 FAIL.
- Weryfikacja treści wygenerowanego JSON — PASS: opis poradnika, opis CivPedii i usunięcie starego skrótu zwrotu są widoczne w bundle.
- `git diff --check` — PASS. Diff obejmuje wyłącznie powyższe dwa źródła dokumentacji, bundle oraz asercję testową.
- `node gra/tools/card-resource-purpose-test.cjs` — 101 PASS, 2 FAIL. Oba FAIL są w kontrolach generatorów kart: worktree nie zawiera wymaganych `dyspozycje/analizy/karty-odkryc/odkrycia-top5.csv` ani `dyspozycje/analizy/karty-budynkow/budynki-top5.csv`. Nie dotyczą zmienionej asercji ani bundle.

Bez push. Kontrola nie obejmowała live UI ani zgody na integrację/wydanie.
