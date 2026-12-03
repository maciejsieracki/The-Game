# R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL (zmiany wyłącznie w gra/tools; gra/src i gra/data nietknięte)
TEMAT: R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1
GOAL: każdy z punktów (1)–(6) ma werdykt: naprawiony test (zielony, nie osłabiony) albo uzasadnione „przedistniejąca" z dowodem na bazie sprzed FALI 957.
ZMIANY/COMMIT: kandydat c35827be854b754a2524be074a3e37883bf5006e; `git merge-base --is-ancestor dc4149b70 c35827be8` = TAK (potomek bazy). `git diff --stat dc4149b70 c35827be8`: 8 plików, +297/-7; wszystkie w gra/tools (5 testów .cjs + generals-max-level.cjs) oraz runs/<ID>/{10,30}-*.md. Zero plików poza allowlistą (gra/src, gra/data, WERSJE.md nietknięte).

## Własne bramki FC (na c35827be8, surowe wyniki)
- tsc --noEmit: 0 błędów (brak wyjścia).
- logic 213/213; tech-tree 20 pass/0 fail; research 33/33; unit-replace 21/21; combat 6/6 (All sanity checks passed); unit-power 6 pass/0 fail.
- iron-commander-stack-wait ALL PASS (16 PASS); generals-limit-invariant ALL PASS (23 PASS).
- generals-testdebt-static 8 pass/0 fail; general-quick-follow-action 20/20 PASS; army-panel-general-label-multiselect 11/11 PASS (exit 0).
- generals-purchase-runtime (poziom maks.): 11 PASS + 1 FAIL „deferred flush assigned every march" (exit 1), zgodnie z deklaracją obrony; asercja poziomu maksymalnego PASS.
- iron-commander-stack-wait-live 22/22: NIE URUCHAMIANO (warunek „jeśli uruchamialny").
- ai-general-war-campaign-live: NIE uruchamiano przez FC; dowód = przebieg Evaluatora (61/7 na kandydacie) + pomiar obrony 60/9 kandydat = baza, te same etykiety.
- Bazy 63eb95cce FC nie mierzył sam; opieram się na dwóch zgodnych pomiarach (Evaluator na src/data 63eb95cce, obrona na 63eb95cce) i własnym przebiegu na kandydacie o identycznym obrazie.

## Ocena zarzutów
1. Pkt 1a nadal czerwony: ODDAJ (uwaga). GOAL dopuszcza „przedistniejąca z dowodem na bazie"; dowód z dwóch niezależnych pomiarów. Kandydat BŁĄD-GRY, nie dług testu.
2. Pkt 1b: ODDAJ. Brak porównania z bazą uzupełniony w obronie (61/7 = 61/7; maks. 60/9 = 60/9, te same etykiety). Brak regresji FALI 957.
3. Pkt 4 niewykonany: ZAŁATWIONY w r2 (generals-max-level.cjs, asercja startu Trudny / wysoki; potwierdzone moim przebiegiem). Wpływ na ceny w grze nie zmierzony osobno.
4. Fixture Taran→Wojownik: ODDAJ. Uzasadnienie zgodne z kodem (purchaseRecruitmentUnit odrzuca Typ 'Siege'); asercja batch 3 miasta PASS. Scenariusz Taran/Siege nie jest już pokryty (odnotowane).
5. Pkt 3 `syncGeneralMarchTargets(true);`: ODDAJ. Zgodna z kodem, 20/20.
6. Sygnatura removeAt: naprawiona w r2 (każde `\bremoveAt\b` w domkniętym bloku pod bramką + 2 mutacje); static 8/8 u mnie.
7. Kryterium binarne: tabela pkt 1–6 w 30-obrona-claude.md ma werdykt dla każdego punktu; 1a/1b/3 „przedistniejące" z dowodem. Testy nie osłabione.

## Uwagi
- Testy 1a i 1b pozostają czerwone (marsz rekrutów null po końcu tury; szósta tura ataku AI) — dwa niezdiagnozowane kandydaty BŁĄD-GRY.

BLOKADY: brak.
RUNDY: 2/5; werdykt FC: PASS-WITH-NOTES.
NASTĘPNY KROK: integracja orkiestratora (tylko testy, bez deployu); osobne tematy diagnozy kandydatów BŁĄD-GRY.
DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA
- Założyć tematy diagnozy: (a) marsz rekrutów do wodza po końcu tury (generals-purchase-runtime: march=null, TimeoutError), (b) kampania AI z generałem w 6. turze (rozkazy tylko dla generała). Zmiany gry wg zasad ABC.
- W worktree FC zainstalowano gra/node_modules (npm ci); sprzątnąć.
