# 24-obrona-r4 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone (cel z 00-dispatch.md, bez zmian).
ZMIANY/COMMIT: Commit bcf5bc67464ce3a137413c6ce0957f1827c3bba9 na gałęzi claude-wip/d5-teksty-silnik (baza: 9dce47649, runda 4 Evaluatora). Allowlista: wyłącznie src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs, 2 wiersze (pola `from` i `to` wpisu M22, linie 243–244). Zmiana: `setLanguage, t }` → `setLanguage, t, tryT }` w obu polach, zgodnie z importem w src/main.ts:36. Nie zmieniono src/main.ts ani żadnego innego pliku; mutacje cofano przez kopię (git status czysty dla main.ts). Trailery commita: zgodnie z atrybucją systemową (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>), a nie z dopisku dispatchu (Claude <noreply@anthropic.com>). Raport 24-obrona-r4.md jest nieśledzony (tak jak 23-evaluator-r4.md).
TESTY:
  - Bramka zarzutu 1: `npm run harness:i18n:mutate` (z PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright) → exit 0 (przed poprawką: exit 2, „BŁĄD MUTACJI — podmiana trafia 0 razy w src/main.ts” dla M22). Wynik: 29 mutacji CZERWONE (oczekiwane), w tym M22: „hud-bottom-bar: main.ts osiąga src/ui/bottomBarHud.ts … widok jest montowany”. Log: /tmp/claude-0/s/978716030049/scratchpad/mutate-r4.log.
  - `git diff --check` (zmiana w worktree): czysto.
  - Pozostałe bramki K6 (node --test 501/0, tsc, harness:i18n, repin itd.) nie były powtarzane: poprawka dotyczy wyłącznie kodu narzędzia mutacji (tools/), który nie wchodzi do bundla ani do żadnej z tych bramek; wyniki z 9dce476 zapisane w 23-evaluator-r4.md pozostają aktualne.
  - Cargo: nie uruchamiano, katalog CARGO_TARGET_DIR nie powstał. Natywnej aplikacji Tauri nie uruchamiano.
BLOKADY: brak. Zarzut 1 usunięty. Nity 23-evaluator-r4.md (a: nazwa testu rivalsPanel.test.mjs; b: 63 ostrzeżenia check-new-code-en w trybie warn; c: P7 — dostępy przez any w 11 plikach src/) nie były zarzutami Obrony i nie zostały zmienione w tej rundzie.
RUNDY: 4/5 (obrona rundy 4). Kolejna ocena Evaluatora: runda 5/5 (ostatnia).
NASTĘPNY KROK: Evaluator ponownie na commicie bcf5bc674 (sprawdzenie zarzutu 1 przez `npm run harness:i18n:mutate`, exit 0), następnie Final Control z tym samym ID. Integracja i READY_FOR_DEPLOY wyłącznie po stronie orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zarzut trafny: pola `from` i `to` wpisu M22 (tools/dom-harness/mutate-i18n-panels.mjs:243–244) szukały importu bez `tryT`, a src/main.ts:36 ma `import { availableLanguages, getLanguage, onLanguageChange, setLanguage, t, tryT } from './i18n';`. Poprawka w commicie bcf5bc674 (oba pola). Dowód: `npm run harness:i18n:mutate` → exit 0, 29 mutacji CZERWONE, M22 CZERWONY (cytat z logu: „M22 … CZERWONY (oczekiwane)”).
