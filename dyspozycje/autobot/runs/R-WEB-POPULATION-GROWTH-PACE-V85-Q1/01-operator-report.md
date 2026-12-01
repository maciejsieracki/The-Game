# R-WEB-POPULATION-GROWTH-PACE-V85-Q1 — raport operatora

Status: PASS, wdrożenie lokalne na `codex/population-growth-pace-v85`, bez push.
Baza: `b6e86da1de42c81195bbaddede6d403653ea1f42` (`origin/main`, pobrane przed zmianami).

## Zmiana

- Kreator ustawia tempo dodatniego wzrostu: Wolny ×0,50, Normalny ×1,00, Wysoki ×1,50. Opis wyjaśnia, że wybór obejmuje gracza i AI; głód oraz limity populacji pozostają bez zmian.
- Aktywna ścieżka V85 nakłada mnożnik po obliczeniu premii cywilizacji, trudności i rozkazu miasta, bezpośrednio przed dopisaniem wzrostu do `wzrostUlamkowy`. Ujemny przyrost nie jest skalowany.
- Panel miasta pokazuje końcowy WZROST%, mnożnik tempa i jego wpływ w punktach procentowych.
- Zachowałem stary helper progu żywności ×1/×2/×4 dla jego dotychczasowych odbiorców. Nowy mnożnik jest osobnym helperem.
- Format v3 już przechowuje `wzrostLudnosciPace` per fotel. Roundtrip zachowuje wartość; odtworzenie stanu nadal odczytuje zapisane tempo i wcześniejszy fallback z parametrów nowej gry.

## Weryfikacja

- `npm run typecheck` — PASS.
- `npx vite build --config vite.config.ts` — PASS, 1090 modułów.
- `node tools/population-growth-tempo-test.cjs` — 20/20.
- `node tools/population-growth-v85-test.cjs` — 86/86; trzy tempa × trzy poziomy trudności × gracz/AI, głód i cap.
- `node tools/population-growth-v85-bonus-test.cjs` — 71/71.
- `node tools/population-civ-matrix-wiring-test.cjs` — 122/122.
- `node tools/hotseat-etap7-saveload-test.cjs` — 59/59; zapis i odczyt tempa w v3.
- `node tools/city-badge-growth-percent-test.cjs` — 38/38.
- `node tools/city-panel-growth-percent-separator-test.cjs` — 25/26. Jedna asercja jest przedistniejąco zbyt wąska: szuka końcowego wiersza w promieniu 1200 znaków, a niezmieniony blok bazowy ma 1294 znaki. Potwierdziłem, że ta sama asercja nie przechodzi na `origin/main`; nie jest to regresja tej zmiany.
- `git diff --check` — PASS.

## Pliki

Zmodyfikowano `gra/src/game/difficulty-cost.ts`, `gra/src/game/population-growth-tempo.ts`, `gra/src/game/population-growth-v85.ts`, `gra/src/main.ts`, `gra/src/ui/cityPanel.ts`, `gra/src/ui/newGameFlow.ts`, `gra/tools/population-growth-tempo-test.cjs` i `gra/tools/population-growth-v85-test.cjs`.
