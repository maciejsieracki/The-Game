# Final Control — audyt AI wzrostu i irygacji FALA949

**Data:** 2026-12-02  
**Zakres kontroli:** odtwarzalność fixture helperów i crossover-archiwum; granice wnioskowania o pierwotnej grze.  
**Werdykt:** zamknąć kontrolę reprodukowalności dowodów diagnostycznych. Atrybucja pierwotnej sesji pozostaje zablokowana.

## Zweryfikowane rewizje

- Fixture: `f48da8df837d67563a14c32ac0c17ec5195d1baa`.
- Ocena niezależna: `3abdce26b76b8b9e9418f088372d1ddb6e1026dc`.
- Crossover evidence: `51b7c341976fed0fc867998dbd6d8ddc2961fd57`.
- Crossover evidence jest przodkiem gałęzi `codex/ai-development-growth-irrigation-audit-q1`; jej HEAD to `f48da8df837d67563a14c32ac0c17ec5195d1baa`.

## Odtwarzalność fixture

Uruchomiłem zapisany `measure.cjs` z FALA949 helperami w `/dev/shm/growth-audit-test/gra` dwukrotnie. Oba wyniki były identyczne bajtowo z archiwalnym `result.json` i między sobą. SHA-256 wyniku: `3368844d074f361a853396aae3ef0fa566297aef2c95fec636acc687be93b27e`; SHA-256 skryptu: `7dbcddb1292aedc51d5e416caf86e6fa7974d5b76666c2eb6ffb908c08d5286f`.

Wynik potwierdza testowane granice helperów: przy identycznym fixture i budżecie 66 Pracy technologia `Gospodarka wodna` zmienia wynik pickera z braku irygacji na jeden wybór za 60 Pracy; przy budżecie 49,5 wybór nie zachodzi. Część wzrostu odtwarza koszt racji i wyliczenie frakcyjnego przyrostu na ustalonych wejściach.

To nie jest symulacja pełnej tury ani integracyjny fixture dwóch stron. Nie mierzy zachowania racji w ekonomii całej gry, przepływu Pracy, wzrostu po umieszczeniu irygacji ani decyzji AI w kampanii.

## Odtwarzalność crossover-archiwum

Na zapisanych archiwach odtworzyłem `comparison.json` przez `summarize.py`; wyjście było identyczne z wersją zapisaną w commicie. SHA-256 wyników zgadzają się z README crossover-long:

- control baseline `ab4b364281426c87a743902c5d3dd0d0e1f47f544fe305937a8757baec6307c8`, turns `42ae1c9bd87fa2834dd404ed41b73e3f7a8e363e0906251dc3d4c70a861c409b`, growth events `6ea6b157d58f69f859304dad4886cfc8952bb4d680af0d7e927fa5d73babf10d`, summary `65c6c68ee983e5e755f086c4a6d2500496194f7b3a9a2955fdc297acff553a45`;
- swapped baseline `76fac0a6b36b418f61297bf2a3b75f9c9d7b43d47008e2bfd480861234674676`, turns `3e72c90d9619d7db066f48db1c92841b0ab17b71ab25996e064a9c74773a05b5`, growth events `5b45b2326d672fadc4e024dcc0284ca31b3f3abbcefc779bc36ffb65bae57fbf`, summary `c8c72db38ac6b83b4a3da87327db3cc4f3f207ddc9293a14487e1f992ac6211b`;
- comparison `0b9d82cab32c92ac0dcba674db76bc24ab9e835206e35663ce78821bc3a4099e`.

Rekonstrukcja archiwum potwierdza wyłącznie ograniczony sygnał wzrostu zależny od ownera w jednym crossoverze: city0 i city12 rosły, gdy należały do ownera AI, w obu alokacjach. Projekt doświadczenia ogranicza wniosek: jeden seed i jedna para lokacji, autopilot AI po obu stronach, różnice pul i postępu badań między ownerami, wspólny grant 200 Gold / 200 Food na t23. Nie wystąpiła irygacja i nie ukończono nowego badania. Nie jest to test AI przeciw ręcznemu graczowi ani test irygacji. Odtworzyłem zapisane archiwa i podsumowanie; crossover nie został ponownie uruchomiony na żywo.

## Decyzja zamknięcia i blokada pierwotnej sesji

Część diagnostyczna dotycząca deterministycznego fixture oraz integralności/reprodukcji crossover-archiwum jest zamknięta: wyniki można odtworzyć z artefaktów, a zakres helper-fixture jest precyzyjnie ograniczony. Nie ma podstaw do dalszego wydłużania tej samej próby crossover.

Blokada pozostaje dla odpowiedzi, co zaszło w pierwotnej rozgrywce użytkownika. W dostępnych dowodach nie ma jej save'u ani odtwarzalnego seeda wraz z wersją i pełną konfiguracją startową, ani dziennika per-tura wiążącego stałe ID miast z populacją, buforem żywności, Pracą, Nauką/ukończeniem technologii i zakupami ulepszeń. Bez tych danych nie można wskazać pierwszej rozbieżności ani przypisać jej AI, ustawieniom wzrostu, badaniom, wydatkom Pracy lub irygacji. Nowy save/seed i telemetryka byłyby warunkiem wznowienia wyłącznie tej atrybucji.

## Kontrole

- Uruchomiono deterministyczny helper-fixture dwukrotnie i porównano z zapisanym JSON.
- Odtworzono crossover `comparison.json` z gzip JSONL i porównano bajtowo.
- Przeliczono SHA-256 archiwalnych wejść i wyników; sumy zgadzają się z README.
- Nie uruchamiano testów produktu, pełnej gry ani ponownego live-crossoveru. Brak zmian gry/danych, brak push.
