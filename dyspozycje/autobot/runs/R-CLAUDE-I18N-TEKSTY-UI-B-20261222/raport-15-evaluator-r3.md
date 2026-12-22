# R-CLAUDE-I18N-TEKSTY-UI-B-20261222 — Evaluator, runda 3

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 do Fluent (lista B z raportu A, literały bez diakrytyków; PL dosłownie z weba 07d2fbd72; EN szkic)

## ZMIANY/COMMIT
Oceniany 53a0bb249b9a499ea0b1b781cca7a56b27e4bd55, baza 29ee6af2d. 264 pliki, wszystkie w allowliście (frontend-v2/src i tools, locales, frontend-v2.yml, runs/<ID>/).
Brak zmian w gra/ i Rust. git diff --check rc 0. Evaluator nic nie poprawiał i nie commitował; własny worktree usunięty.

## TESTY (własny świeży worktree, node 22.23.5)
- typecheck rc 0; test:i18n rc 0 (7/7); node --test (controller, main*, tools, ui, rendering) 165/165 (razem z i18n 172, jak w raporcie).
- npm run check rc 0 (trzy bramki niezgodnych=0); verify:repin-render3 OK; vite build OK (index 746,23 kB); harness:newgame oczekiwane=124 known_bug=6 nieoczekiwane=0.
- Wszystkie harnessy DOM (run*, k*, ui2*, ui3*, tile-yield, mapa-duza): wobec logów bazy różnią się tylko ścieżki, numery linii i czasy.
- Odwrócenie nakładki wobec 29ee6af2d: 128/128 plików z nakładką identycznych bajtowo, czyli PL bez zmian.
- AST: 0 wywołań t() na poziomie modułu; 0 brakujących kluczy PL/EN; 0 braków zmiennych; argumenty tekstowe (jeden string|null chroniony wcześniej).
- NIE_ZMIERZONO: mutacje mutate* (w tym naprawa mutate-k07b-copies), CI GitHub, natywny Tauri, EN w przeglądarce, cargo (brak zmian Rust).

## USTALENIA (do Obrony)
Wszystkie ścieżki: src-tauri/frontend-v2/src/ui/. Wszystkie pliki poniżej są już przekonwertowane (mają import t), a w EN nadal pokazują polski.
Większość to literały bez diakrytyków, czyli dokładnie kategoria, którą dispatch kazał wyszukać systematycznie.

1. bottomBarHud.ts:152-153 'karta'/'karty'/'kart', 'wymaga' (przetłumaczone tylko 'wymagają'); :165 i :167 spójnik ' i '.
   W EN pasek blokady tury jest mieszany ("A i B ...", "1 karta wymaga ...").
2. empireDetailPanel.ts:3032 'bilans'/'przyrost'; :3527 'szt.'; :999 i :3776-3779 (routeCountWord) 'trasa'/'trasy'/'tras';
   :3798-3799 'umowa'/'umowy'; :3803-3804 'typ'/'typy'. W dealCountWord i typCountWord tylko forma "many" idzie przez t().
3. sidePanelHud.ts:752 'informacyjna'/'informacyjne' (linia 749 obok już przez t()).
4. cityPanel/k04c-zamoznosc.ts:125 i cityPanel/k08d-wealth.ts:166 'maleje' (gałąź 'rosnie' przez t()).
5. cityPanel/k08b-owned.ts:48 surowa stała BUILDING_UPKEEP_ZERO_LABEL ("utrzymanie zero") bez valueLabel (w k01b-f i k05b-karty jest).
6. Nazwy epok bez valueLabel: entityCards/buildingAdapter.ts:86-89 (użycia :258, :334); cityPanel/k01a-fundament.ts:721-727 epochLabelNum
   (użycia k05b-karty.ts:176, :415); cityPanel/k04b-stock.ts:93.
7. BONUS_LABEL.kamien = 'Kamień' wyświetlane surowo: entityCards/wonderAdapter.ts:48 (użycia :109, :118), improvementAdapter.ts:116 (użycie :143).
8. hexContextTooltip.ts:392 'postawione' (widoczne jako "(postawione)"); cityListHud.ts:166 odznaka 'stolica'; orderPanel.ts:167 'szacunek'.

Oczekiwane: t()/valueLabel z PL bajt w bajt (bramka nakładki zielona). Obrona ma sama sprawdzić, czy to lista pełna:
skanować widoczne teksty słownikiem z pl.ftl minus en.ftl, a nie krótką listą słów.

9. Bramka tools/i18n-visible-text.test.mjs przepuszcza pkt 1-8: lista WORDS nie zna m.in. karta, przyrost, trasa, maleje, stolica,
   szacunek, postawione, a i18n-visible-text.allow.json dopuszcza teksty faktycznie wyświetlane (np. 'Kamień' w adapterach, 'bilans').
   Oczekiwane: rozszerzyć słownik skanera i usunąć z allow.json wpisy, które są rysowane.
10. runs/<ID>/pozostale-literaly-r3.txt nie zawiera żadnej z pozycji z pkt 1-5 i 8, więc nie nadaje się jako zakres B2. Uzupełnić po poprawkach.

## Porównanie z raportem Obrony
Liczby bramek i harnessów potwierdzone. Stwierdzenie, że w plikach przekonwertowanych zostały tylko wartości wewnętrzne, dane mock,
console i stałe tłumaczone przy rysowaniu, nie jest prawdziwe (pkt 1-8). PASS-WITH-NOTES zawyżony.

## Uwagi dla orkiestratora (poza Obroną lub do decyzji)
- Nieprzekonwertowane z widocznym polskim: ui/perfReport.ts i ui/sceneTimingReport.ts (panele diagnostyczne).
- Chunk index 376 -> 746 kB (teksty ftl PL i EN w paczce); ostrzeżenie Vite, build przechodzi.

## BLOKADY
brak technicznych

## RUNDY
3/5

## NASTĘPNY KROK
Obrona (ten sam ID, ten sam model co Operator): pkt 1-10.

## DEPLOY/PUSH: NIE WYKONANO
