STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-INFRA-B-20261221
GOAL: front frontend-v2 ładuje te same locales/<lang>/*.ftl co Rust (@fluent/bundle 0.19, @fluent/langneg 0.7): t(), setLanguage(), zdarzenie odświeżenia, negocjacja z navigator.languages, fallback EN, brak klucza -> [key] + console.warn.
ZMIANY/COMMIT: 504dca5881a026391aed2512083b936a7089f95c (gałąź claude-wip/i18n-b)
  src-tauri/frontend-v2/src/i18n/core.ts (czysty rdzeń: createI18n, sourcesFromGlob), src/i18n/index.ts (import.meta.glob ?raw z ../../../../locales, t/setLanguage/getLanguage/onLanguageChange, window event "civ:language-changed"), src/i18n/i18n.test.mjs, package.json (+2 zależności exact, skrypt test:i18n), package-lock.json. Bez zmian: locales/, rust-port/, gra/, src/ui/**, vite/tsconfig.
TESTY: PRZED: tsc --noEmit 0 błędów; main.session-render.test.mjs 3/3; npm run check OK (0 trafień).
  PO: tsc --noEmit 0 błędów; i18n.test.mjs 6/6 (pl+argumenty+plural, en, negocjacja, brak klucza warn raz, fallback EN klucza, zdarzenia, parytet kluczy pl<->en); session-render 3/3; npm run check OK (272 plików, 0 trafień, w tym nowy import.meta.glob). Weryfikacja Vite ssrLoadModule: glob ładuje en+pl, t() działa.
BLOKADY: brak. Uwagi: node_modules to symlink do civ3-wt (npm install dopisał tam @fluent/*; nie commitowane). Własny Vitest nie dodany - testy jako node:test .mjs jak w repo (esbuild bundluje core.ts). Moduł nie jest jeszcze importowany przez main.ts (zgodnie z zakazem wyciągania tekstów).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
