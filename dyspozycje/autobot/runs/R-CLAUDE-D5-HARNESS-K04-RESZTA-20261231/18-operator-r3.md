STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda. Runda 3: jawna różnica założona „Epoka Epoka 9” → „Epoka 9” w run-k04b-units (wzorem ROZNICA_ZALOZONA z run-k04-units), bez zmian strażnika K4, bez wpisu w rejestrze i w k-odstepstwa; potem run-k04b-units zielony, wpięty w CI (run-logged.sh) i w bramkę, wyjątek usunięty, mutacja czerwieni.
ZMIANY/COMMIT:
- Commit kodu: a5c981b00c (gałąź claude-wip/d5-k04r, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04r). Commit raportu: osobny, po nim (SHA końcowego commita podany w polu commit).
- src-tauri/frontend-v2/tools/dom-harness/run-k04b-units.mjs: stała ZALOZONE (klucz „epoka 9 (brak nazwy)”, pin „Epoka Epoka 9”, port „Epoka 9”), funkcja checkZalozona, licznik zalozone, wiersz podsumowania z ROZNICA_ZALOZONA. Porównanie dokładne: pin zawiera założenie dokładnie raz, v2 nie zawiera go wcale, oraz pin.replace(założenie→port) === wyjście v2. Zniknięcie założenia po stronie pinu albo zmiana wyjścia v2 czerwieni (EXIT 1).
- .github/workflows/frontend-v2.yml: krok dom-k04b-units (run-logged.sh, node tools/dom-harness/run-k04b-units.mjs --pin-dir "$pin_dir") po dom-k04-units-b2, w jobie z pinem git archive.
- tools/bramki-przed-push.map.json: wzorzec run-k04b-units w bramce frontend-v2-harnesy-k (po run-k04-units-b2, łańcuch &&) oraz wpis w rozbieznosciach (krok CI vs bramka).
- src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json: usunięty wpis run-k04b-units.mjs (poprzedni wyjątek „czerwone przy pinie”).
- Nie zmieniono: k-odstepstwa.mjs, i18n-web-divergence.json (rejestr), i18n-ticket-number.test.mjs (strażnik K4), locales, gra/.
- Allowlista: zachowana (tools/dom-harness, .github/workflows/frontend-v2.yml, tools/bramki-przed-push.map.json, dom-harness-ci-exceptions.json). Wpis tools/bramki-przed-push.map.json mieści się w allowliście tematu (allowlista dispatchu zawiera `tools/**`, czyli także tools/bramki-przed-push.map.json). Zmiana jest w zakresie i konieczna: bez niej bramka nie zawiera kroku CI (wymóg r3: „wpięty w CI z run-logged.sh i bramką”).
TESTY:
- PRZED (pin edb8fb56 = git archive gra/src gra/data, pin tymczasowy w scratchpadzie): run-k04b-units rc=1, PRZYPADKI=98 OK=97 ROZNICA=1 (appendRecruitMilitaryResourceStrip: epoka 9, pin „Epoka Epoka 9” vs v2 „Epoka 9”). Czas real 0,89 s / user 0,84 s.
- PO: run-k04b-units rc=0, PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1. Czas real 0,95 s / user 0,86 s (te same warunki, wspólny dysk, równoległe tematy).
- Mutacje czerwieni (kopie, przywrócone):
  - port: w k04b-stock.ts `${input.epoch}` → `${input.epoch}X` → rc=1, ROZNICA=1 (zalozenie czerwieni).
  - pin: w kopii pinu `Epoka ${eraName}` → `Epoka ${eraName}.` → rc=1, ROZNICA=3 (pozostałe przypadki wykryły różnicę, zalozenie czerwone).
  - mutate-k04b-units.mjs --pin-dir: MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0, rc=0 (po zmianie harnessu).
- node tools/check-dom-harness-ci.mjs: ok; harness files reached from CI: 62; run-*.mjs poza CI z wpisem: 19; rc=0.
- node --test tools/check-dom-harness-ci.test.mjs tools/dom-harness/k-odstepstwa.test.mjs: 22/22 pass.
- actionlint .github/workflows/frontend-v2.yml: rc=0.
- node --test tools/bramki-przed-push.test.mjs tools/bramki-dlugie.test.mjs: 84/84 pass.
- Pełny zestaw node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: tests 332, pass 327, fail 0, skipped 5 (r2 miał 1 czerwień w i18n-ticket-number.test.mjs:224 tylko przy eksperymencie z wpisem rejestru; tu wpisu nie ma, test zielony).
- Polecenie bramki frontend-v2-harnesy-k (bash -c z gate map, pin edb8fb56): rc=0, 5,5 s wall, ostatnia linia PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1.
- git diff --check: czysto.
- Nie uruchamiano cargo (brak zmian w Rust) ani natywnej aplikacji Tauri. Nie tworzono CARGO_TARGET_DIR (brak katalogu .target). Pin tymczasowy i kopie usunięte.
- K1 (lista run-k04*, kod wyjścia): poza zakresem r3 (r1 i r2). Stan k04b po r3: rc=0.
BLOKADY:
- Brak twardych blokad.
- NOTE 1 (decyzja właściciela D5, wykonana): port nie jest 1:1 z webem w jednym miejscu (epoka bez nazwy: web „Epoka Epoka 9”, port „Epoka 9”). Odstępstwo jest jawne i zakotwiczone w harnessie (ZALOZONE w run-k04b-units.mjs), nie w rejestrze. Uzasadnienie zgodnie z prawdą: zlecenie orkiestratora I18N-ERA-FORMA (poz. 100), nie decyzja właściciela. Ten status nie jest rozstrzygnięciem rejestru.
- NOTE 2: tools/bramki-przed-push.map.json mieści się w allowliście dispatchu (`tools/**`, patrz ZMIANY); korekta wcześniejszego zapisu, który błędnie uznawał ten plik za poza allowlistą (zarzut 2 Evaluatora r3). Bez tej zmiany wymóg „bramka” nie byłby spełniony.
- NOTE 3: trailery commita: zgodnie z nagłówkiem sesji użyto Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session (nie wersji „Claude <noreply@anthropic.com>” z dispatchu). Ta sama decyzja co w r2.
- NOTE 4: git fetch origin rust-port-wip/civ3-claude-20261220 wykonany; dispatch 00-dispatch.md odczytany z claude-wip/d5-k04r (nagłówek RUNDA: 1/10 jest historyczny, dopiski r2 i r3 obowiązują).
RUNDY: 3/10 (runda 3 zużyta; rundy 4-10 dostępne).
NASTĘPNY KROK: Evaluator (haiku/medium wg dispatchu) sprawdza: commit a5c981b00c oraz commit raportu; czerwień mutacji i zgodność ROZNICA_ZALOZONA z dopiskiem r3; allowlistę (NOTE 2); potem Obrona/Final Control. Integracja do wip, PR i deploy: NIE WYKONANO (poza tym tematem).
DEPLOY/PUSH: NIE WYKONANO
