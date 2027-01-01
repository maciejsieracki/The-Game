STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b (orkiestrator): harnessy run-k04c-units i run-k04d-units zielone. Różnice tekstu portu względem weba poprawić W PORCIE, 1:1 jak web przy pinie 07d2fbd72.
ZMIANY/COMMIT: commit 789bc33ba19e0f82e9d2216374ee185a943193e0 (gałąź claude-wip/d5-k04cd, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04cd). Allowlista zachowana: `git add` tylko konkretnych plików (11 plików):
- src-tauri/frontend-v2/src/ui/cityPanel/k04c-kultura.ts, k04d-kultura.ts (usunięty nieużywany argument borderRadiusNum)
- locales/pl/ui-city.ftl, locales/en/ui-city.ftl (kult:zasieg, kult:granice, kult:brak-religii, zam:wzor-rownowaga, zam:szczescie-mechanika)
- src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (usunięte wpisy run-k04c-units.mjs, run-k04d-units.mjs)
- src-tauri/frontend-v2/tools/i18n-web-divergence.json (usunięte 3 wpisy zgodne już z webem, 2 wpisy odmiany pierścieni)
- src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs, i18n-plural-call.test.mjs, i18n-plural.test.mjs (liczniki 57→55, 59→57, 56→54 po usunięciu dwóch kluczy odmiany)
- src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu.exceptions.json (3 wyjątki z uzasadnieniem: haki i formuły weba verbatim)
- .github/workflows/frontend-v2.yml (dopisane run-k04c-units i run-k04d-units do batcha K-series B)
Brak zmian w gra/. Nie uruchomiono natywnej aplikacji Tauri. Nie usunięto worktree tematu.

Zweryfikowany dowód z weba (pin 07d2fbd72, gra/src/ui/cityPanel.ts):
- kult:zasieg: `+${borderRadius} pierścieni` (linia 4072); kult:granice: `+${borderRadius} pierścieni wokół miasta` (6165). Web stała forma, bez odmiany. Port: stałe „pierścieni” zamiast selektora liczby.
- kult:brak-religii: „Brak danych silnika (hak getReligionState) — wartości z parametów powyżej.” (4161). Port: tekst poprawiony.
- zam:wzor-rownowaga: „Równowaga(W) = X% + (W/cap)×(Y%−X%)” (5081).
- zam:szczescie-mechanika: „W=0: …; dalej floor(W × N / cap epoki) — max +N w każdej epoce (cap K)” (5103).
Web przy tym pinie zgadza się z oczekiwaniami harnessu, więc oczekiwania harnessu nie były zmieniane.

TESTY (PRZED → PO):
- run-k04c-units: EXIT 1, wektory=84 zielone=80 bledne=4 → EXIT 0, zielone=84 bledne=0.
- run-k04d-units: EXIT 1, wektory=80 zielone=79 bledne=1 → EXIT 0, zielone=80 bledne=0.
- Czas (PRZED, real/user): k04c 0.958 s / 1.082 s; k04d 0.972 s / 1.004 s. Po zmianie nie mierzono osobno (rzędu jednej sekundy, obie harnessy kończą EXIT 0).
- Inne harnessy k04 po zmianach: run-k04-units, run-k04-units-b2, run-k04b-units EXIT 0.
- mutate-k04c-units: mutacje=37 wykryte=37 niewykryte=0 (EXIT 0). mutate-k04d-units: mutacje=24 wykryte=24 niewykryte=0 (EXIT 0). K4 spełnione.
- node tools/check-dom-harness-ci.mjs: EXIT 0 (harnessy osiągnięte z CI: 37 → 39; wpisy wyjątków 40 → 38). check-dom-harness-ci.test.mjs i check-frontend-ci-paths.test.mjs: 33/33 pass.
- npm run typecheck: EXIT 0. npm run typecheck:harness: EXIT 0.
- npm run test:i18n: 7/7 pass. Wszystkie tools/i18n-*.test.mjs: pass po poprawkach (parity, plural, plural-call, plural-odmiana, nazwy-z-kodu, ticket-number, overlay).
- Nie uruchomiono cargo (brak zmian w Rust); katalog CARGO_TARGET_DIR nieutworzony (usunięto `.target` po bramkach).
- git diff --check: czysto. git status przed commitem: tylko 11 zaplanowanych plików.

BLOKADY: brak blokad technicznych. Uwagi (nie blokują):
1. en: wpisy k04c/k04d pierścieni zmienione na stałe „rings” (1 pierścień też „rings”), żeby zgodzić parity pl/en po usunięciu selektora w pl. To decyzja tłumaczenia angielskiego, nie wynika z weba. Do przeglądu EN-PARYTET.
2. k08e-karty-b-borderradius-pierscieni-wokol (inny klucz, poza zakresem tematu) nadal używa odmiany liczebnika w pl, choć web też pokazuje stałą formę. Ten sam rozjazd, nieruszony, do osobnego tematu.
3. Commit: stopka Co-Authored-By użyta zgodnie z atrybucją systemową (Claude Haiku 5.5), a nie literalnie z dispatchu (Claude <noreply@anthropic.com>). Pozostałe linie zgodne.
4. Raport zapisany w worktree jako plik nieśledzony (artefakt zamówiony w dispatchu); nie został dołączony do commitu.
5. npm ci uruchomiono w worktree (src-tauri/frontend-v2/node_modules), zgodnie z dispatchem.

RUNDY: 1/10 (ostatni werdykt: brak, runda pierwsza; decyzja wymagana: brak)
NASTĘPNY KROK: Evaluator (sprawdzenie diffu commita 789bc33ba19e0f82e9d2216374ee185a943193e0 względem dowodów z weba, bramek K1–K4 i uwag 1–2), następnie Final Control. Integracja dopiero przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
