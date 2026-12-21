STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-INFRA-B-20261221
GOAL: front frontend-v2 ładuje te same locales/<lang>/*.ftl co Rust przez @fluent/bundle 0.19 + @fluent/langneg 0.7 (t, setLanguage, zdarzenie, negocjacja, fallback EN, [key]+warn).
ZMIANY/COMMIT: 504dca5881a026391aed2512083b936a7089f95c; baza b2fcfd56a jest przodkiem, 1 commit, 5 plików (+257): src/i18n/core.ts, index.ts, i18n.test.mjs, package.json, package-lock.json = allowlista. locales/, rust-port/, gra/, src/ui/** nietknięte.
TESTY (świeży worktree, npm ci z lockfile): tsc --noEmit 0 błędów; test:i18n 6/6 (pl+argumenty+plural, negocjacja, brak klucza warn raz, fallback EN, zdarzenia, parytet pl<->en); npm run check OK (272 plików, 0 trafień; pin-copies 0 niezgodnych); main.session-render 3/3; vite build OK; lockfile: @fluent/bundle 0.19.0, @fluent/langneg 0.7.0; git status czysty.
BLOKADY: brak. Uwagi: test:i18n poza CI (poza allowlistą); moduł jeszcze nieimportowany (zgodnie z dispatchem).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
