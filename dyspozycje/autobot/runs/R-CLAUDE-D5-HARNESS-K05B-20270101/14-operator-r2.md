STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101
GOAL: Poz. 171: naprawić czerwony k05b-units (pin referencyjny 07d2fbd72, K2) bez osłabiania asercji; k05b-dto zielony; bramka kopii K05B zielona; bramka języka 0 trafień.
ZMIANY/COMMIT: brak zmian kodu w tej rundzie (baza = HEAD claude-wip/d5-k05b 50481aa1fd). Commit tej rundy: tylko ten raport (SHA w polu commit wyniku). Nie zmieniano: src/ui/**, src/controller, Rust, gra/, locales/, tools/**, .github/**.
  Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-k05b. Untracked 11-evaluator-r1.md (raport Evaluatora r1) nie jest mój i nie został scommitowany.
  Pomocnicze pliki poza repo (scratchpad): k05b-pin-07d2/, k05b-pin-9b/ (git archive gra/src gra/data), scope07d2.mjs, shiftdiff.mjs, pindiff.mjs.

TESTY:
  PRZED (HEAD 50481aa1fd, zero zmian kodu):
    - run-k05b-units.mjs --pin-dir <07d2fbd72>: EXIT 1. comparisons 384, differences 131, trivial 0, registry folds 40. (Zgodne z Obroną r1: 131 = B3 120 + B1 7 + B2 4.)
    - run-k05b-units.mjs --pin-dir <9b019a7d8>: EXIT 0. comparisons 384, differences 0, trivial 0, registry folds 40.
    - verify-k05b-copies.mjs --pin-dir <9b019a7d8>: VERIFY K05B: OK, EXIT 0.
    - run-k05b-dto.mjs: EXIT 0. DTO K05A: sprawdzeń 16, błędów 0.
    - node --test tools/dom-harness-ci-exceptions.test.mjs tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
    - git diff --check: czysto.
    - tools/i18n/check-new-code-en.mjs --mode error --base d868fea602 --fallback-base d868fea602: 0 trafień, 5 ostrzeżeń (nie blokują), EXIT 0.
  PO (po tej rundzie): bez zmian kodu, więc wyniki jak PRZED. Nie wykonano mutate-k05b-units przy 07d2 (EXIT 2 RED BASE z obrony r1 pozostaje aktualny).
  Cargo: nie uruchamiano, katalog CARGO_TARGET_DIR nie powstał.

ANALIZA ZAKRESU (pomiar, żeby naprawa była jednym krokiem):
  Porównanie 23 bloków markera + 4 wsparcia, kotwica = nazwa deklaracji, pin 9b vs pin 07d2:
    - 19 bloków ma treść bajtowo identyczną między 9b i 07d2; zmienia się tylko przesunięcie numerów linii (przesunięcia: +89, +103, +104, +201, +205, +208, +217). Przykłady: renderEkonomiaStrip 4731 -> 4820-4835; appendCitySkarbiecBalance 4828 -> 4917-4950; buildingLocationRequirementMet 6921 -> 7025-7032; buildBuildingInfocard 7121 -> 7225-7347; renderSplitPane 9577 -> 9785-9800; improvementRangeRow 9924 -> 10141-10153.
    - Rozbieżności treści (ta sama lista co w Obronie, nazwy bloków):
      B1 appendPodzialHandlu: pin 07d2 linia 4890 (9b 4801): makeSlider('procentNauka', 'Nauka', resourceTextClass('nauka'), 'slider-nauka'); bez MAX. Port k05b-podzial.ts:112 podaje MAX_PROCENT_NAUKA (60). Zgodnie z K2 (web 07d2): usunąć argument MAX.
      B2 renderPodzialHandlu: pin 07d2 linia 4953 (9b 4864): tytuł '<span>Podział podatku</span>'. Port: t('k05b-podzial-podzial-handlu') -> locales/pl/ui-city2.ftl:172 „Podział Handlu”, locales/en/ui-city2.ftl:170 „Trade split”. Funkcja to wrapper @deprecated bez wywołań w src/ (grep). Klucz używany tylko w k05b-podzial.ts:179.
      B3 buildingRequirementChips: pin 07d2 linia 7073 (9b 6969) oraz 7222 (poza blokiem markera): findBuildingDef(data, id)?.nazwa ?? humanizeId(id). Port k05b-chipy.ts:79 ma `?? id`. Port nie ma humanizeId (grep src/: brak; brak src/game/text-names.ts). Pin humanizeId: gra/src/game/text-names.ts:62-67.
      B-2 appendTechDetailBlock: 41 linii różni się (pin 07d2 filtruje wiersze przez filterDeadEffectText, gra/src/ui/entityCards/techDeadEffects.ts:54, wywołanie w gra/src/ui/cityPanel.ts ~7637-7650 po przesunięciu). Port nie ma tego modułu ani danych. Poza allowlistą? Nie: plik k05b-karty.ts jest w allowliście, ale brak źródeł (dane tech-cards-top5, flagi suppressed/epoka) wymaga nowego kodu, nie tylko kopii.
  Sprzężenie: kopie są bajtowo przypięte do 9b (verify-k05b-copies, marker `// pin 9b019a7d8 gra/src/ui/cityPanel.ts:A-B`, MARK regex akceptuje tylko edb8fb56|86d510c66|9b019a7d8). Zmiana treści bloku B1/B3 albo wartości klucza locale (B-1/B2) od razu czerwieni bramkę przy 9b (przykład: zmiana locale zmienia wynik odwrotnego overlay i18n dla renderPodzialHandlu). Dlatego nie wolno wprowadzić ich częściowo: re-pin kopii do 07d2 musi być jednym krokiem razem z B1, B2, B3 i B-2.
  Zakres re-pinu (tools/**): verify-k05b-copies.mjs (MARK regex dodać 07d2fbd72; BATCHES i SUPPORT na nowe zakresy; CONST: linie cities.ts 552/555 -> linie pinu 07d2, do zmierzenia; DANINA-Z6 linie danina-nazwa.ts do zmierzenia; komunikaty użycia „edb8fb56”); 23+4 markery w src/ui/cityPanel/k05b-*.ts; mutate-k05b-units.mjs (pin 07d2); i18n-web-divergence.json / dom-harness-ci-exceptions.json (wpisy k05b-*, do sprawdzenia). Pliki konsumujące pin 9b (np. tools/repin-ui2g-kblocks-manifest.json, repin-r4-exclusions.json, i18n-overlay.test.mjs) nie były jeszcze sprawdzone pod kątem regresji po zmianie pinu K05B.

BLOKADY:
  BL-1 (konflikt w dopisku orkiestratora): dopisek zakazuje „ręcznych wyjątków w kopiach ponad i18n-overlay”, a jednocześnie każe opisać B-2 jako „znane wyjątki z odnośnikiem (plik:linia pinu)” i wymaga, by każda NOWA różnica czerwieniła bramkę (test/mutacja). Operator nie może rozstrzygnąć, czy wyjątek B-2 ma być: (a) rejestrem w tools/i18n-web-divergence.json z kluczem per linia pinu (LCS-diff zapisany i sprawdzany przez bramkę), czy (b) hashem bajtów bloku (prostsze, słabsze). Potrzebna decyzja orkiestratora.
  BL-2 (zakres): re-pin K05B do 07d2 dotyka kilku bramek i manifestów pinowych (lista w ANALIZA ZAKRESU) oraz wymaga nowego kodu dla B-2 (moduł filtra martwych efektów i dane). Ponieważ B-2 jest poza tym, co da się zrobić kopiowaniem, K2 (naprawa wg weba bez osłabiania) nie jest osiągalne w tej rundzie bez decyzji BL-1 i bez nowego tematu na B-2 albo rozszerzenia zakresu.
  BL-3: mutate-k05b-units przy 07d2 pozostaje RED BASE (EXIT 2), dopóki BL-2 nie zostanie rozwiązane.
  Nie wykonano: zmian w src/controller, Rust, gra/; brak push, merge, PR.

RUNDY: 2/10 (runda 2 zużyta; werdykt BLOCK; decyzja wymagana: TAK, BL-1 i BL-2).
NASTĘPNY KROK: decyzja orkiestratora w sprawie BL-1 (forma wyjątku B-2) i BL-2 (czy B-2 jako osobny temat, czy rozszerzenie zakresu). Po decyzji Operator r3 wykonuje jeden krok: B1 (k05b-podzial.ts:112), B3 (k05b-chipy.ts:79 + humanizeId), B2 (locales pl:172 / en:170, wartości „Podział podatku” / „Tax split” zgodnie z 07d2), re-pin markerów i zakresów do 07d2, wyjątek B-2 wg decyzji, aktualizacja bramki i mutantów; pomiar PRZED/PO przy 07d2 (units 0 różnic, copies OK, mutate przy zielonej bazie 0 przeżytych).
DEPLOY/PUSH: NIE WYKONANO
