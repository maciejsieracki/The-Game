# 12-obrona-r1 — R-CLAUDE-D5-TEKSTY-K04CD-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: harnessy run-k04c-units i run-k04d-units zielone; teksty portu 1:1 jak web przy pinie 07d2fbd72; K1–K4 z dispatchu. Obrona zarzutów Evaluatora r1 (11-evaluator-r1.md).
ZMIANY/COMMIT: commit 2c57a65fab14b1a8fa619b88d46823ef501f0ed6 (gałąź claude-wip/d5-k04cd, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04cd), baza 789bc33ba19e0f82e9d2216374ee185a943193e0. Zmienione 2 pliki (allowlista: locales/, src-tauri/frontend-v2/tools/**):
- locales/en/ui-city.ftl:285 `k04c-kultura-borderradius-pierscieni = Radius +{ $borderRadius }`; :628 `k04d-kultura-borderradius-pierscieni-wokol = Radius +{ $borderRadius } around the city`
- src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs: nowa asercja K4 dla obu kluczy en (n=1, n=2)
Pozostałe pliki (pl, k04c-kultura.ts, k04d-kultura.ts, wpisy wyjątków, divergence, workflow) bez zmian względem 789bc33 — celowo, patrz zarzut 1 i 2. Brak zmian w gra/. Commit wykonany przez `git add` konkretnych plików.

TESTY (po poprawce, worktree, node_modules z npm ci):
- run-k04c-units: wektory=84 zielone=84 bledne=0, EXIT 0 (K2)
- run-k04d-units: wektory=80 zielone=80 bledne=0, EXIT 0 (K2)
- mutate-k04c-units: mutacje=37 wykryte=37 niewykryte=0, EXIT 0 (K4)
- mutate-k04d-units: mutacje=24 wykryte=24 niewykryte=0, EXIT 0 (K4)
- npm run typecheck: EXIT 0
- node src/i18n/i18n.test.mjs: EXIT 0
- node tools/check-dom-harness-ci.mjs: EXIT 0
- node --test tools/*.test.mjs (wszystkie pliki, w tym i18n-parity, i18n-overlay, i18n-plural, i18n-plural-call, i18n-plural-odmiana, i18n-nazwy-z-kodu): bez błędów
- git diff --check: czysto
- Cargo: nie uruchamiano (zmiany tylko locale i testy JS); katalog .target nie istnieje.
- Czasy: nie mierzono porównawczo (nie jest kryterium K1–K4).

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — regresja „rings” w en naprawiona, ale innym mechanizmem niż w zaleceniu Evaluatora, bo przywrócenie selektora w en nie przechodzi bramek:
   - Próba przywrócenia `{ $borderRadiusNum -> [one] ring *[other] rings }` w en, przy pl bez selektora, daje błąd parytetu: `i18n-parity.test.mjs` K2 „zmienne pl {borderRadius} a en {borderRadius, borderRadiusNum}” oraz „selektorów pl 0, en 1”. Ten wyjątek nie ma mechanizmu w `i18n-parity.exceptions.json` (wyjątki dotyczą tylko kategorii CLDR i selektora liczbowego, nie liczby selektorów).
   - Próba obejścia przez pl `{ $borderRadiusNum -> *[other] pierścieni }` (zachowuje tekst weba) przerywa `i18n-overlay.test.mjs` („element select cannot be expanded here”, mutate-k04c/d kończą EXIT 1) i zmienia liczbę selektorów pl w `i18n-plural-call.test.mjs` (oczekiwane 57). Cofnięte.
   - Zastosowano więc sformułowanie bez rzeczownika liczonego: en „Radius +N” / „Radius +N around the city” (dowód: locales/en/ui-city.ftl:285 i :628). Pl pozostaje stałym tekstem weba („+N pierścieni”, pl ftl:291 i :633), a call-site’y k04c-kultura.ts:68 i k04d-kultura.ts:52 nie przekazują borderRadiusNum (jak w 789bc33, bo pl i en nie mogą różnić się zmiennymi).
   - Dowód testu: i18n-plural-odmiana.test.mjs, nowy test „K4: k04c/k04d border-ring keys, en …” — `render(EN, key, {borderRadius: '1'})` = „Radius +1”, `'2'` = „Radius +2”, „Radius +1 around the city” / „Radius +2 around the city”; test zielony.
   - Uwaga do przeglądu EN-PARYTET (decyzja tłumaczenia, nie wynika z weba): wybrane sformułowanie en jest mojim wyborem językowym, nie wymogiem weba. Właściciel może wskazać inne brzmienie; wtedy zmiana tylko w tych dwóch liniach en i w jednym teście.

2. DO DECYZJI CZŁOWIEKA — nota orkiestratora (nie wada kodu). Zmiana w 789bc33 dopisuje do tools/i18n-nazwy-z-kodu.exceptions.json wyjątki dla `getReligionState` i `floor(` w tekstach pl dla gracza (k04c-kultura-brak-danych-silnika-hak, k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w, k04c-zamoznosc-w-0-karazero-dalej) i usuwa z i18n-web-divergence.json wpisy z decyzją właściciela poz. 44 (wariant B). Ta obrona NIE cofa tej zmiany: dispatch wymaga 1:1 z webem (pin 07d2fbd72: gra/src/ui/cityPanel.ts:4161 i :5103 zawierają te nazwy i formułę). Odwrócenie decyzji poz. 44 dla tych trzech kluczy wymaga jawnej decyzji właściciela przy integracji; nie rozstrzygam tego w tym temacie.

OŚWIADCZENIE O ATRYBUCJI: commit ma stopkę `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją systemową dla tej sesji, a nie literalnie `Claude <noreply@anthropic.com>` z dispatchu. Druga linia `Claude-Session:` jak w dispatchu.

BLOKADY: brak blokad technicznych. Otwarte do decyzji: punkt 2 (właściciel) oraz wybór brzmienia en (przegląd EN-PARYTET).
Raporty 10-operator-r1.md i 11-evaluator-r1.md pozostają nieśledzone w worktree (nie są częścią commita).

RUNDY: 1/10 (obrona r1; ostatni werdykt Evaluatora: FAIL r1; następny krok Evaluator r2)
NASTĘPNY KROK: Evaluator r2 mierzy K1–K4 na commicie 2c57a65fab14b1a8fa619b88d46823ef501f0ed6 i ocenia punkt 2 w zapisie orkiestratora; Final Control dopiero po PASS Evaluatora; integracja tylko przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
