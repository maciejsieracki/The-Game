STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WIKI-GRACE-SAVE-TEXT-Q1 (tag WIKI2)
GOAL: Wiki i komunikaty zgodne z zasadami po FALI 942: opis okna łaski barbarzyńców (tury 1–15) i utrzymania gracza, blokada zapisu przed pierwszym miastem, komunikat bramki skarbca bez obietnicy obniżki racji, aktualne komentarze bramki. Bez zmian logiki i liczb.
ZMIANY/COMMIT: patrz sekcja „ZMIANY-COMMIT” poniżej (SHA w polu sha wyniku). Allowlista: docs/PORADNIK-GRACZA/{01,08,14,17}*.md, gra/src/data/wikiBundle.json (regenerowany), gra/src/game/no-negative-stocks.ts (literał + komentarze), gra/tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs (nowy), dyspozycje/analizy/TEKSTY-WIKI-LASKA-ZAPIS-2026-11-28.md, dyspozycje/autobot/runs/R-WEB-WIKI-GRACE-SAVE-TEXT-Q1/10-operator-claude.md.
TESTY (surowe wyniki z tej rundy):
- tsc --noEmit: exit 0
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: 33/0
- unit-replace-test: 21/21
- combat-test: 6/6
- ai-test: 297 passed, 0 failed
- no-negative-stocks-test 25/0; -endturn 19/0; -end-turn-gate-levers 34/0; -projection 49/0; -c2 44/0; -ai 8/0
- starvation-no-food-gate-test: 31/0
- save-block-pre-capital-test: PASS=26 FAIL=0
- glod-wojska-karencja-test: 40/0
- end-turn-block-event-test: 36/0; end-turn-gate-projection-only-test: 49/0
- civpedia-okno-laski-zapis-tekst-guard-test (nowy): GREEN 10 PASS na wikiBundle po zmianie; RED (10 braków, exit 1) na wikiBundle z f9fef0d81 — mutacja potwierdzona.
- NIE ZMIERZONO: end-turn-input-stability-test (brak przeglądarki Chromium w środowisku, błąd `browserType.launch`, niezwiązany z tekstem); no-negative-stocks-c3-turn-test (wymaga --dist z buildu, build zakazany).
- NIE ZMIERZONO: pomiar live tekstów w przeglądarce.
BLOKADY: brak dla kodu. Rozbieżność z dispatchem: dispatch podaje „od t17 pojawiają się obozy/spawny”; kod (barbariansGraceBlocksTurnEnd, barbarians.ts:700–710) blokuje tury 1–15 włącznie, od domknięcia tury 16 barbarzyńcy działają normalnie. Wiki opisuje wersję z kodu. Do potwierdzenia przez orkiestratora.
RUNDY: 1/5
NASTĘPNY KROK: FC (Final Control): przegląd diffu (tylko literały/komentarze w no-negative-stocks.ts), guard GREEN/RED, bramki z tabeli powyżej; decyzja o rozbieżności t16/t17.
DEPLOY/PUSH: NIE WYKONANO

## Zmiany (szczegóły)
1. Wiki: 14-ai-zagrozenia §90 (okno łaski), 08-ekonomia-imperium §50.3 (utrzymanie 0 w tury 1–15, powrót od 16), 17-zaawansowane §100.2 i 01-pierwsze-kroki §1.3 (blokada zapisu przed pierwszym miastem; wczytanie zawsze działa). wikiBundle.json regenerowany przez `node gra/tools/bundle-wiki-for-game.cjs`.
2. no-negative-stocks.ts, literał komunikatu bramki: „Zwiększ podatki, zmniejsz racje albo rozwiąż jednostkę.” → „Zwiększ podatki albo rozwiąż jednostkę (dla żywności także zmniejsz racje).” (racje są dźwignią tylko spichlerza). Żaden test nie pinował starego tekstu.
3. no-negative-stocks.ts, komentarz nagłówkowy: dla GRACZA blokuje wyłącznie skarbiec (Q44A / FALA 941).
4. Nowy guard civpedia-okno-laski-zapis-tekst-guard-test.cjs (argument = opcjonalna ścieżka bundla do mutacji).

## UWAGI-DLA-ORKIESTRATORA
- Zależności środowiska: gra/node_modules nie istniał w worktree; wykonano `npm ci --ignore-scripts` w gra/ (tylko instalacja zależności, bez buildu). node_modules nie jest commitowany.
- Infrastruktura: /tmp/code-sign obecny; commit wykonano zwykłym podpisem (bez zmiany konfiguracji).
- Znalezisko poza zakresem: `end-turn-input-stability-test` wymaga Playwright Chromium — w środowisku brak `/opt/pw-browsers/chromium_headless_shell-1228`. Warto zainstalować w środowisku Operatorów, inaczej test zawsze pada na INFRA.
- Komunikat bramki skarbca (`evaluateEndTurnStocks`) pozostaje wspólny dla obu zasobów; wariant „tylko skarbiec” wymagałby warunku w logice (poza allowlistą tego tematu) — zostawiono zgodnie z zakazem zmian logiki.
