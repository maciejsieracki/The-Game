STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-MINIMAPA-PIN-20270101
GOAL: Poz. 206 — 2 różnice wywołań canvas w minimapie (src-tauri/frontend-v2/src/ui/minimapHud.ts:315) na starym pinie edb8fb56; przełączyć harness na pin web 07d2fbd72 bez osłabiania asercji, mutanty nadal czerwienieją.
ZMIANY/COMMIT: ocenione 306c6e675f4d1fbda989848ca81c6f115a7229ae (gałąź claude-wip/d5-mmap). Diff względem bazy 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b: 3 pliki, wszystkie w allowliście: src-tauri/frontend-v2/tools/dom-harness/run.mjs (+12/-10), dyspozycje/.../00-dispatch.md, dyspozycje/.../10-operator-r1.md (katalog runu). Brak zmian w gra/, minimapHud.ts, testach, .github/**. git diff --check: czysto.
TESTY:
- K1 (odtworzenie na starym pinie edb8fb56):
  - base run.mjs (92c0d6b7) na pinie edb8fb56: EXIT 1, różnic=2, RÓŻNICA createMinimapHud(data) @8105 i createMinimapHud(data+layers) @8740 (minimapHud.ts).
  - nowy run.mjs (306c6e67) na pinie edb8fb56: EXIT 1, różnic=2, te same 2 różnice (offsety logu inne przez nowy rejestrator: @9137, @9782). Kontrola regresji zgodna z raportem Operatora.
- K2 (pin 07d2fbd72, nowy run.mjs): `node tools/dom-harness/run.mjs --pin-dir <git archive 07d2fbd72 gra/src gra/data> --pin-label 07d2fbd72` → EXIT 0, modułów=15, przypadków=3865, różnic=0, kolizji_kategorii=0, jsdomErrors=0. Także base run.mjs na 07d2fbd72: EXIT 0, 3865 przypadków, różnic=0. Zgodne z raportem Operatora.
- Mutanty (mutate.mjs --pin-dir pin 07d2fbd72): mutacji=14, niewykrytych=0, EXIT 0, pliki przywrócone bajtowo. M8 (jasność mgły explored na minimapie) wykryta — zgodnie z raportem.
- node --test (mój świeży worktree, po ścieżkach): dom-harness-run-helpers.test.mjs 7/7, check-dom-harness-ci.test.mjs 22/22, check-frontend-ci-paths.test.mjs 11/11, tools/check-web-pins-ci.test.mjs 9/9 — razem 49/49 zielone (Operator podał 40/40; różnica w liczeniu, nie wada).
- tools/check-dom-harness-ci.mjs: ok (harness files reached from CI: 62; run-*.mjs poza CI z wejściem: 19), EXIT 0.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b` (z korzenia repo): 0 trafień, 0 ostrzeżeń, 12 linii w zakresie, mode=error, EXIT 0.
- Strażnik pinów: tools/check-web-pins-ci.mjs wymaga argumentów --job/--log (uruchamiany bez nich zwraca usage, EXIT 2); testy jego logiki (9/9) zielone; żadna zmiana kroków CI, więc nie ma nowego kroku do sprawdzenia.
- Cargo: nie uruchamiany (zmiana tylko w JS). Brak CARGO_TARGET_DIR do usunięcia. Natywnej aplikacji nie uruchamiano.
- Środowisko oceny: worktree /tmp/claude-0/s/978716030049/scratchpad/eval-SS-MINIMAPA-PIN-20270101-r1 (detached, 306c6e67) — usunięty po bramkach (git worktree remove --force + prune); tymczasowe piny w scratchpadzie usunięte; npm ci wykonane tylko w tym worktree.
BLOKADY: brak blokad dla K1–K3.
RUNDY: 1/10
NASTĘPNY KROK: Final Control (haiku/medium) — bez zmian kodu. Po PASS/PASS-WITH-NOTES integracja orkiestratora; READY_FOR_DEPLOY dopiero po niej. Uwagi poniżej nie wymagają poprawki przed FC.
DEPLOY/PUSH: NIE WYKONANO

UWAGI (niebloczące, bez zmiany kodu):
1. Komunikat commita 7b8c24fc9a twierdzi „Po zmianie mutate.mjs na 07d2fbd72”, ale mutate.mjs nie jest zmieniony w diffie (zmieniony jest wyłącznie run.mjs; mutate.mjs dostaje pin argumentem --pin-dir). Opis commita jest nieścisły; kod jest poprawny. Nie wymaga przepisywania historii.
2. Rejestrator canvas w run.mjs: logi są teraz zbierane per kontekst 2D (canvasLogs), a nie per element (WeakMap). Zmiana jest ściślejsza (wykrywa wywołania na kanwach poza DOM), a obie strony porównania używają tego samego rejestratora, więc nie osłabia asercji. Zmiana kształtu podsumowania w dumpLogs (więcej bloków <pre>) nie wpływa na wynik 0/2 różnic.
3. Poza allowlistą tematu pozostają inne harnessy i skrypty przypięte do edb8fb56 (np. .github/scripts/web-pins.tsv, pin-manifest w .github/workflows/frontend-v2.yml, npm-skrypty harness:newgame:edb8fb56, komentarze w wielu run-*.mjs). Operator świadomie je zostawił; nie są wadą tego tematu, ale zostaną do osobnego tematu.
4. run.mjs nie jest wywoływany przez CI (grep po .github/workflows: brak `run.mjs` ani `npm run harness` bez argumentów), więc zmiana pinu nie zmienia zachowania CI.
