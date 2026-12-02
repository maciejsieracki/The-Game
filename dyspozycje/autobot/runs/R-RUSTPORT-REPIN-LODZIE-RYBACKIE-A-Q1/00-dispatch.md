# REPIN łodzi rybackich · A · Oracle i zakres testów wdrożenia

**TEMAT:** R-RUSTPORT-REPIN-LODZIE-RYBACKIE-A-Q1. **RUNDA:** 1/5. **DATA:** 2026-12-02. **DOMAIN:** INFORMATIONAL. **ŚCIEŻKA:** B, odrębne role Codex. **MODEL + EFFORT:** Operator/Obrona, Evaluator, Final Control — `gpt-6-luna / high`.

## Wyzwalacz

Zamknięte rozpoznanie w `690862f98a0b75e72c9f6cde4134095d5e1bc388`, pozycja 9 GOAL właściciela. #420 A zajmuje bramkę Cargo jako jedyny aktywny temat 3D. Część A przygotowuje reprodukowalny oracle dla kolejnego wąskiego wdrożenia bez uruchamiania Cargo, bez zmieniania produktu i bez rezerwowania drugiego slotu 3D.

## GOAL

Utrwalić przypięty Web oracle premii łodzi na rzeczywistej ścieżce plonu kafla i wyznaczyć najmniejszy zgodny zakres wdrożenia oraz odświeżenia zależnych testów Rust.

## Kryteria końca

PRAWDA po odtworzeniu z Web `a063997827f7bed2082529a408fa369f571c8442` co najmniej sześciu przypadków: trzy epoki × dwa ustawienia wzrostu. Użyj rzeczywistego `tileYield` albo niezmienionego odpowiedniego wycinka z jego rzeczywistym źródłem danych i porównaj go z tym samym przechodnim kaflem bez łodzi. Jeśli możliwe bez build/dev, rozszerz na rzeczywisty `cityYieldPerTurn` z minimalnym zestawem kafli pracujących. Dodaj przypadek graniczny zachowania płaskiego wyniku przy braku ustawienia w starszym zapisie i kontrolę wrażliwości: zmiana o 1 w jednej danej źródła ma zmienić dokładnie właściwy kanał. Jeśli pełne `cityYieldPerTurn` jest technicznie niedostępne, dołącz odtwarzalny dowód blokady i dokładne wejście proponowanego testu B. Odczytaj rzeczywisty skład istniejącego pokrycia `p6_repin_ekonomii_era`, `p6_repin_d2_imp` i Q4 oraz wykaż, w którym miejscu część B sprawdzi wpływ na tyk bez fałszywego twierdzenia, że fabryka starego Q4 tworzy dane z nowego pinu. Ustal, jak jawnie przekazać tryb epoki do rzeczywistych konsumentów Rust bez rozjazdu tick/preview, zbędnego globalnego stanu i wkraczania do #304/#310. FAŁSZ przy braku odtwarzalnego oracle lub niezbadanym zakresie.

## Allowlista i izolacja

Odczyt `rust-port/engine/{data,src,tests}`, wskazanych modułów i danych `gra/`, raportów źródłowych hybrydowego Q4 oraz poprzedniego runu łodzi. Zapis wyłącznie dowodów i raportów w katalogu runu, poprzez osobne katalogi ról w scratch. Baza odczytu Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`. Web oracle `a063997827f7bed2082529a408fa369f571c8442`; historyczny pin `07d2fbd72f758705f8e1d59cc4968027ffbafe75` może być użyty jako kontrola. Repo źródłowe jest read-only. Brak Cargo i build/dev `gra/`.

## Reguła przeciw samooszukiwaniu

Nie przyjmuj plonu jako żywność bez sprawdzenia, czy jest to premia pola, wkład miasta czy finalny wynik tyku. Pusta tabela po utracie fixtures, brak sterownika lub niedostępny moduł to konkretna blokada próby, nie zielony pomiar. Nie podmieniaj własnym kodem logiki, której parytet ma wykazać test, ani nie aktualizuj starych metadanych Q4 na inny pin bez regeneracji.

## Naprawa i granice

Evaluator zgłasza ponumerowany, odtwarzalny defekt; po konkretnych zarzutach wraca Obrona. Gdy Final Control orzeknie NAPRAW, kolejna runda używa tego samego ID i licznika, maksymalnie 5 rund. Bez zmian save, kodu gry, danych Web, pinów i workflow; bez wdrożenia Rust w tej części.

## Obieg

Operator → niezależny Evaluator → warunkowa Obrona → niezależny Final Control → zapis rozpoznania na gałęzi kolejki. Część B wdraża i uruchamia bramki Rust w osobnym worktree, po zakończeniu bieżącego testu Cargo i aktualnym odczycie bazy. Przejście B nie obejmuje wpięcia #304.
