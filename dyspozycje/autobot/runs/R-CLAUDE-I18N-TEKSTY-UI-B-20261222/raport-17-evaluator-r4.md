# R-CLAUDE-I18N-TEKSTY-UI-B-20261222 — Evaluator, runda 4

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 do Fluent (lista B z raportu A, literały bez diakrytyków; PL dosłownie z weba 07d2fbd72; EN szkic)

## ZMIANY/COMMIT
Oceniany 621ee70b6ba48cc2d5da1fae8fc9ea6aa8f59eb5, baza 29ee6af2d. 267 plików, wszystkie w allowliście (frontend-v2/src i tools, locales, frontend-v2.yml, runs/<ID>/); brak zmian w gra/ i Rust.
Diff rundy 4 (39 plików) przejrzany; diff src wobec bazy sprawdzony odwróceniem nakładki i skanami AST, nie linia po linii (16,9 tys. linii).
Evaluator nic nie poprawiał i nie commitował; własny worktree usunięty.

## TESTY (własny świeży worktree, node 22.23.5)
- typecheck rc 0; test:i18n rc 0; node --test (src i tools bez i18n.test) 166/166.
- npm run check rc 0 (trzy bramki niezgodnych=0); verify:repin-render3 OK; vite build OK (index 748,59 kB, ostrzeżenie o rozmiarze).
- harness:newgame oczekiwane=124 known_bug=6 nieoczekiwane=0.
- Harnessy DOM (runharness.sh + runrest.sh): różnice wobec logów r3 tylko w katalogach tymczasowych i czasach; czerwone wcześniej czerwone nadal.
- Odwrócenie nakładki wobec 29ee6af2d: 128/128 plików z nakładką identycznych bajtowo (PL bez zmian).
- git diff --check 29ee6af2d 621ee70b6: NIE PRZECHODZI (pkt 4).
- NIE_ZMIERZONO: mutacje mutate*, CI GitHub, natywny Tauri, widok EN w przeglądarce, cargo (brak zmian Rust).

## USTALENIA (do Obrony)
Ścieżki: src-tauri/frontend-v2/. Wszystkie pliki w pkt 1-3 są przekonwertowane (mają nakładkę).
1. src/ui/cityPanel/k05b-podzial.ts:85 — widoczny tooltip po polsku: title="Korupcja — uproszczony model, pełniejszy planowany w przyszłej aktualizacji"
   (drugi argument .replace; ścieżka renderEkonomiaStrip -> appendPodzialHandlu). Brak też w pozostale-literaly-r4.txt. Oczekiwane: t() z PL bajt w bajt.
2. Etykieta wiersza 'Auto-korekta' bez t(): cityPanel/k04c-wyzywienie.ts:74, k04d-zycie.ts:66, k08e-karty-a.ts:67, k08e-magazyn.ts:395. Oczekiwane: klucz Fluent.
3. Skrót 'Sz' (Szczęście) wpisany na sztywno: cityPanel/k08d-religia.ts:135 (label: 'Sz'), empireDetailPanel.ts:2547, 2628, 2645.
   W EN stoi obok przetłumaczonych etykiet, a inne komunikaty EN używają "Hap." (ui-city.ftl k04c-kultura-xrel-sz). Oczekiwane: klucz PL "Sz" / EN "Hap.".
4. dyspozycje/autobot/runs/<ID>/pozostale-literaly-r4.txt:334 — spacja na końcu linii; git diff --check wobec bazy pada (bramka z dispatchu).
   Raport Obrony r4 podaje "czysto".
5. tools/i18n-visible-text.test.mjs przepuszcza pkt 1-2: 'replace'/'replaceAll' w SKIP_METHODS pomija też tekst zastępujący (drugi argument, który jest rysowany),
   a 'korekta' i 'sz' nie ma w słowniku. Sprawdzone: visiblePolish dla obu wzorców zwraca [].
   Oczekiwane: pomijać tylko pierwszy argument replace; dodać 'korekta' (i 'sz') do słów dodatkowych; allow.json przegenerować.

## Porównanie z raportem Obrony
Liczby bramek i harnessów potwierdzone, poza "git diff --check: czysto". Ustalenia 1-8 z r3 naprawione. Klasa błędu (polski w przekonwertowanych plikach) nadal występuje w pkt 1-3.

## Uwagi dla orkiestratora (poza Obroną)
- ui/perfReport.ts i ui/sceneTimingReport.ts nadal nieprzekonwertowane (panele diagnostyczne, do decyzji).
- Chunk index ok. 749 kB.
- To runda 4; na poprawki zostaje ostatnia, 5.

## BLOKADY
brak technicznych

## RUNDY
4/5

## NASTĘPNY KROK
Obrona (ten sam ID, ten sam model co Operator): pkt 1-5.

## DEPLOY/PUSH: NIE WYKONANO
