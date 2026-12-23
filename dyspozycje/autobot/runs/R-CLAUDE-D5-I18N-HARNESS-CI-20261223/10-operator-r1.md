# 10-operator-r1 — R-CLAUDE-D5-I18N-HARNESS-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-HARNESS-CI-20261223
GOAL: frontend-v2.yml uruchamia harness:i18n i typecheck:harness, więc regresja przełączania języka czerwieni CI.
ZMIANY/COMMIT: allowlista (`.github/workflows/frontend-v2.yml`, katalog `runs/` tematu). Diff `--numstat`: `13 0 .github/workflows/frontend-v2.yml` (same wstawienia, zero usunięć). Trzy nowe kroki po „Fokus kamery” i przed „Instalacja Playwright”, bez `continue-on-error`: `Harness i18n (PL <-> EN, jsdom)` → `npm run harness:i18n`; `Typecheck harnessu i18n` → `npm run typecheck:harness`; `Mutacje harnessu i18n (dowod czerwieni)` → `npm run harness:i18n:mutate`. Commit: nowy HEAD gałęzi `claude-wip/d5-i18n-harness-ci` (baza dispatchu 97f674600, poprzedni HEAD bb649852a); pełny SHA w polu `commit`. Brak zmian w `gra/`, `src/`, `locales/`, `WERSJE.md`.
TESTY:
- Środowisko: Node v22.24.0, npm 10.9.9; `rm -rf node_modules` + `npm ci` z package-lock (czysty npm ci, 1,7 s). Obciążenie systemu podczas pomiarów: load avg 9–11 na 4 rdzeniach (inne tematy), stąd czasy są orientacyjne.
- K1 — kroki po `npm ci`, przed Playwright, bez `continue-on-error`: SPEŁNIONE.
- K2 — zakres ścieżek: harness czyta `src-tauri/frontend-v2/**` (src/, tools/dom-harness/ z `i18n-panels.exceptions.json`, `src/main.ts` dla sprawdzenia wiringu), `locales/**` (katalog repo; `build.mjs` REPO_LOCALES, `src/i18n/index.ts` glob `../../../../locales`) oraz `rust-port/engine/data/ui-params.json` (import w `i18n-panels-catalog.ts`). Wszystkie trzy wzorce są już w `paths:` (pull_request i push). Harness nie czyta `gra/`, `dyspozycje/` ani `src-tauri/src/`. Nic nie dopisano: SPEŁNIONE bez zmiany filtrów.
- K3 — lokalnie, na czystym npm ci:
  - `npm run harness:i18n`: exit 0, `WYNIK: PASS`. 11 scen OK (4 odświeżane przez aplikację, 7 bez odświeżenia z 43 wyjątkami „stale”). Klucze: en=4707, pl=4603, tylko en=104 (data.ftl, zamierzone). Klucze użyte literalnie w src/: 4463, brak w en 0, brak w pl 0. Wiring main.ts: 7/7. Czas harnessu wewnętrznie: wall 2511 ms, CPU 1680 ms (budżet 60000 ms). Brak przeglądarki, jsdom.
  - `npm run typecheck:harness` (`tsc -p tools/dom-harness/tsconfig.json`): exit 0.
  - Czas powłoki PRZED → PO (real / user): harness:i18n 4,15 s / 2,44 s → 3,87 s / 2,26 s; typecheck:harness 4,92 s / 3,89 s → 5,12 s / 3,58 s. Różnice w granicach szumu obciążenia.
- K4 — dowód czerwieni tym samym skryptem: w kopii drzewa (src/, tools/dom-harness/, rust-port ui-params.json, locales/) usunięto linię `language-label` z `locales/en/common.ftl`. `npm run harness:i18n -- --root <kopia>` → kod wyjścia 1, `WYNIK: FAIL (10)`, m.in. `start-language-switch (EN): znacznik braku klucza w tekście „[language-label]”` oraz `surowy identyfikator „language-label” w DOM`. Kopia usunięta po badaniu; oryginał nietknięty. Dodatkowo `npm run harness:i18n:mutate`: 7/7 mutacji (M1–M7) CZERWONYCH, kod 0 (każda wykryta).
- K5 — czas `harness:i18n:mutate` (7 biegów harnessu): PRZED 24,62 s real / 15,88 s user; PO 28,34 s real / 16,70 s user. Próg 60 s spełniony, więc zgodnie z regułą K5 mutacje są osobnym krokiem CI (nie kandydatem). Semantyka kodu: 0 = każda mutacja wykryta; 1 = harness przepuścił mutację; 2 = błąd mutacji lub harnessu. Zielony krok zatem oznacza, że bramka faktycznie gryzie.
- K6 — `actionlint` 1.7.12 (binarka z actionlint-py z PyPI, shellcheck obecny): exit 0 dla nowego pliku i dla wersji z HEAD. Składnia YAML: pyyaml parsuje plik, 12 kroków w jobie `frontend-v2`, kolejność: npm ci → testy i18n → language choice → fokus kamery → harness i18n → typecheck harness → mutacje → Playwright → typecheck → harness mapa-duza. Pozostałe kroki bez zmian (diff zawiera wyłącznie wstawienie).
- `git diff --check`: czysto. `git status`: wyłącznie plik workflow (+ raport w katalogu runs).
- K7 — przebieg frontend-v2 na gałęzi z widocznym krokiem harnessu: NIE WYKONANO (wymaga push i CI, poza zakresem operatora).
BLOKADY:
- K7 czeka na push po osobnej autoryzacji (rejestr: „dział, po pushu -fc”).
- Atrybucja commita: commit ma trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją konfiguracji sesji (linia `Claude-Session` bez zmian). Dispatch (`00-dispatch.md`, bb649852a) nie zawiera żadnej linii Co-Authored-By (grep = 0), więc wcześniejsze twierdzenie o wymogu dosłownego `Claude <noreply@anthropic.com>` było błędne i zostało usunięte. Rozbieżność z treścią zlecenia rundy obrony (wymóg dosłownego `Claude <noreply@anthropic.com>`) do rozstrzygnięcia przez orkiestratora.
- Uwaga operacyjna: `harness:i18n:mutate` dokłada ok. 25–30 s do joba (pomiar na obciążonym hoście, na runnerze GitHub czas może się różnić). Limit joba 15 min nie jest zagrożony.
RUNDY: 1/5 (pierwszy przebieg; brak wcześniejszych werdyktów)
NASTĘPNY KROK: Evaluator (przegląd allowlisty i wyników K1–K6) → Final Control → integracja przez orkiestrator. Po push i osobnej autoryzacji: weryfikacja K7 (przebieg frontend-v2 z krokiem „Harness i18n”).
DEPLOY/PUSH: NIE WYKONANO
