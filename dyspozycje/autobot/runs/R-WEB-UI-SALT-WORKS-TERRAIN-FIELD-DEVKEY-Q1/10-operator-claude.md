STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-SALT-WORKS-TERRAIN-FIELD-DEVKEY-Q1 (#459, SALTKEYTXT)
GOAL: Pole „Teren” (oraz „Warunek”) na karcie ulepszenia nie pokazuje graczowi dopisków deweloperskich typu „(hex.zloze=sol)”, „lub hex.zloze=sol”, „lub legacy ZlozeRudy”. Dane i logika budowy bez zmian.
ZMIANY/COMMIT: baza c7e4fc36e (origin/main).
  - gra/src/ui/entityCards/improvementAdapter.ts: nowa eksportowana funkcja `sanitizeTerrainProse` (tylko prezentacja) stosowana do wierszy „Teren” i „Warunek” (także gałęzi tekstowej „Warunek”; gałąź „tarasy” bez zmian, bo jest tekstem stałym).
  - gra/tools/improvement-card-terrain-label-test.cjs (nowy): test czerwony→zielony na danych z terrain-improvements.json.
  - gra/data/terrain-improvements.json: NIE ZMIENIANY (wybrano poprawkę w adapterze, zgodnie z K2; pola danych zostają z kluczami, bo są tekstem źródłowym).
  - Commit: patrz sekcja DEPLOY/PUSH i SHA w odpowiedzi orkiestratora.
TESTY:
  - gra/tools/improvement-card-terrain-label-test.cjs: 51 pass / 0 fail (24 ulepszenia × pola teren/warunek sprawdzone bez „=”, „hex.”, „legacy”; przypadki: sól teren → „Płytkie morze, złoże soli”; sól warunek bez „lub hex.zloze=sol”; miedź bez dopisków; zwykła nazwa bez zmian).
    Czerwony na bazie: dane źródłowe niezmienione zawierają „(hex.zloze=…)” w 5 wpisach (teren) i w warunku soli, więc sprawdzenie [1] na bazie kończy się FAIL.
  - `tsc --noEmit`: 1 błąd, znany (src/ui/eventViewport.ts:38 TS2488), bez nowych błędów.
  - terrain-names-display-guard-test: PASS=14 FAIL=0.
  - terrain-names-equivalence-test: PASS=23 FAIL=0.
  - wiki-rules-text-guard-test: 18 fraz PASS, 0 FAIL.
  - resource-zero-mark-test: 19 pass / 0 fail.
  - NIE ZMIERZONO: logic-test, tech-tree, research, unit-replace, combat (nie uruchomiono w tej rundzie; zmiana dotyczy wyłącznie etykiet karty, funkcje logiki nie są modyfikowane). wikiBundle nie przebudowywany (teksty wiki nie zmienione).
  - NIE ZMIERZONO: K5 render na żywo karty ulepszenia w przeglądarce (dozwolone z powodu: bez uruchamiania przeglądarki w tej rundzie).
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (Sonnet) — weryfikacja sanitizera na pełnym zbiorze ulepszeń i decyzja o render-teście karty w przeglądarce (K5).
UWAGI-DLA-ORKIESTRATORA:
  - Sanitizer usuwa też „lub legacy ZlozeRudy” z pola „teren” kopalni miedzi. Jest to dopisek techniczny (nazwa klasy), nie nazwa dla gracza, więc usunięcie jest zgodne z GOAL.
  - Teksty „kanon:” w warunku soli zostawiono (nie są kluczem technicznym). Do decyzji orkiestratora, czy usunąć.
  - Pole `teren` jest renderowane tylko w improvementAdapter.ts:184 (nie jest czytane przez logikę budowy w src). Sanitizer nie dotyka żadnej ścieżki logiki.
DEPLOY/PUSH: NIE WYKONANO
