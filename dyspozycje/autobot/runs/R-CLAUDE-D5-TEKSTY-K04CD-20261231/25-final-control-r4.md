STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b (orkiestrator): harnessy run-k04c-units i run-k04d-units zielone. Różnice tekstu portu względem weba poprawić W PORCIE, 1:1 jak web przy pinie 07d2fbd72 (CLAUDE.md zasada 13; bez pytania właściciela).
ZMIANY/COMMIT: ocenione: HEAD claude-wip/d5-k04cd = 0b35ea0f8959f1ff5d244c515219b24a4bb050ac (obrona r4, 0b35ea0f89); ocenione wcześniej: 119df797922e5c978e8cd4124467b66039a02d37 (raport operatora r4); kod r4: 3cd8bb19e0. Zakres r4 (119df797.. → 0b35ea0f89): wyłącznie allowlista (src-tauri/frontend-v2/src/ui/cityPanel/k04c-*/k04d-*, locales/{pl,en}/ui-city.ftl, src-tauri/frontend-v2/tools/dom-harness/run-k04c-units.mjs, run-k04d-units.mjs, mutate-k04d-units.mjs, tools/i18n-web-divergence.json, katalog runu). gra/: 0 plików zmienionych (606850b355 → HEAD). git diff --check: czysty. Worktree FC (detached 0b35ea0f89) usunięty po pomiarach.
Uwaga o dispatchu: plik 00-dispatch.md w gałęzi zawiera dopiski r1 i r2 (brak dopisku r3/r4); kryteria r3/r4 wzięto z treści zadania FC. SHA 119df79792a1f0e3b2d9c4e6f0a8b7c5d3e2f1a0 nie istnieje (git cat-file: fatal); właściwy to 119df797922e5c978e8cd4124467b66039a02d37.

## Tabela kryteriów końca (pomiar na 0b35ea0f8959f1ff5d244c515219b24a4bb050ac)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każda różnica z dowodem z weba przy 07d2fbd72; :NNNN przemapowane | Próbka 14 odwołań: `sed -n` na `git show 07d2fbd72:gra/src/ui/cityPanel.ts` — 3609 = `function buildPorzadekDetailCard`, 3630 = `Porządek łącznie`, 3688 = `Suwak Zamożność (…) → wyższy udział zamożności`, 3712 = `(obecnie … im wyżej`, 5693 = `Ludność absolutna`, 5704 = `if (rationParams)` (wiersz Wyżywienie), 6093 = `function buildTopBarNaukaDetailCard(`, 6126 = `Udział podatku`, 6129 = `nauka += plony + budynki + % podatku`, 6132 = `Podział podatku → więcej % na Naukę …`, 5116 = `× podatek netto → wpływ …`; wszystkie zgodne z komentarzami pinu. Pełnego przeliczenia wszystkich ~230 odwołań nie wykonano (zob. „nie zmierzono”). | spełnione (próbkowo) |
| K2: oba harnessy EXIT 0 | `node tools/dom-harness/run-k04c-units.mjs` → EXIT 0, wektory=85 zielone=85 bledne=0 jsdomErrors=0; `run-k04d-units.mjs` → EXIT 0, wektory=81 zielone=81 bledne=0 jsdomErrors=0 | spełnione |
| K2: wpisy usunięte z dom-harness-ci-exceptions.json | `git show 606850b355:…/tools/dom-harness-ci-exceptions.json \| grep -c 'k04[cd]'` = 2; ta sama ścieżka na HEAD = 0 | spełnione |
| K2: harnessy wpięte w CI | `.github/workflows/frontend-v2.yml:280` `run-logged.sh dom-k04c-units node tools/dom-harness/run-k04c-units.mjs`, `:281` `dom-k04d-units` (run-logged); `tools/bramki-przed-push.map.json:720-721` wzorce `run-k04c-units.mjs` / `run-k04d-units.mjs` | spełnione |
| K3: klucze pl/en i strażniki i18n zielone | `node --test tools/*.test.mjs` (frontend-v2/tools) → tests 227, pass 222, fail 0, EXIT 0 (obejmuje i18n-*.test.mjs, k-odstepstwa.test.mjs, check-dom-harness-ci*.test.mjs); parzystość kluczy pl/en zawarta w testach i18n-parity (nie wydzielano osobno) | spełnione |
| K3: typecheck zielony | `npx tsc --noEmit -p .` (src-tauri/frontend-v2) → EXIT 0 | spełnione |
| K3: inne harnessy k04* nie gorsze niż na bazie | nie uruchamiano pozostałych harnessów k04* (run-k04-units, run-k04b/k05b/k08* itd.) | NIE ZMIERZONO (zob. niżej) |
| K4: mutacje czerwienią się po mutacji | `node tools/dom-harness/mutate-k04c-units.mjs` → mutacje=37 wykryte=37 niewykryte=0, EXIT 0; `mutate-k04d-units.mjs` → mutacje=24 wykryte=24 niewykryte=0, EXIT 0 | spełnione |
| r2-K: actionlint i check-dom-harness-ci | `actionlint .github/workflows/frontend-v2.yml` → EXIT 0; check-dom-harness-ci*.test.mjs w zestawie tools/*.test.mjs (pass) | spełnione |
| r2-K: merge-tree z wip bez konfliktów | `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` → EXIT 0 (czyste). Nazwa „wip” w dispatchu nie jest sprecyzowana; przyjęto tę gałąź, którą pobrano na starcie rundy | spełnione (przy przyjętej gałęzi) |
| Allowlista i granice | `git diff --name-only 119df797…0b35ea0f89` poza allowlistą: brak; `git diff --name-only 606850b355 HEAD -- gra` = 0 | spełnione |
| SHA w dispatchu | `git cat-file -t 119df79792a1f0e3b2d9c4e6f0a8b7c5d3e2f1a0` → fatal; `git cat-file -t 119df797922e5c978e8cd4124467b66039a02d37` → commit | spełnione w sensie wskazania właściwego SHA (korekta dispatchu po stronie orkiestratora) |
| Bramka cargo (scalony SHA) | nie uruchamiano (poza K1–K4 i listą r2) | NIE ZMIERZONO, zob. niżej |

### Kryteria, których nie zmierzono (z powodem)
1. Pełny przelicznik wszystkich odwołań `:NNNN` (ok. 230) do 07d2fbd72 — wykonano weryfikację próbkową (14 miejsc, w tym 5 ręcznie przemapowanych w obrębie hunków). Pełna weryfikacja wymagałaby porównania treści każdej linii; obrona twierdzi 226 automatycznych + 4 ręczne z równością treści, nie odtworzono tego pomiaru w całości.
2. Pozostałe harnessy k04* („nie gorsze niż na bazie”) — nie uruchamiano; zakres tej rundy to harnessy K04C/K04D.
3. Bramka cargo na scalonym SHA — nie jest kryterium K1–K4 ani dopisku r2; wymóg przed READY_FOR_DEPLOY zostaje po stronie orkiestratora. Nie tworzono CARGO_TARGET_DIR, nic do usunięcia.

## Orzeczenia per zarzut

1. NAPRAW (wykonane w 0b35ea0f89). Sprawdzono: 230 odwołań przemapowanych do 07d2fbd72 (obrona), próbka 14 miejsc zgodna z treścią linii i z nazwami funkcji (buildKulturaDetailCard 4018, buildPorzadekDetailCard 3609, buildRacjeWzrostDetailCard 5663, buildWealthDetailCard 5006, buildTopBarNaukaDetailCard 6093, religiaSzPunkty 3222, resolveEmpireSnap 1797). Harnessy 85/85 i 81/81 EXIT 0. Zastrzeżenie: pełny przelicznik nie odtworzony (zob. wyżej, pkt 1).

2. NAPRAW (wykonane). locales/pl/ui-city.ftl:621 `nauka rośnie o: plony + budynki + % podatku` (= web gra/src/ui/cityPanel.ts:6129); :623 `Podział podatku → więcej % na Naukę = szybsze tech, mniej złota.` (= cityPanel.ts:6132, tekst identyczny). en :611 i :613 — odpowiedniki („% of tax”, „Tax split → …”). Klucze bez zmian, k04d-gospodarka.ts:196/:199 używa tych kluczy bez zmian kodu.

3. NAPRAW (wykonane). locales/pl/ui-city.ftl:544 `Podział { $daninaLblGen }: %{ $HANDEL_ZAMOZNOSC } × podatek netto → wpływ do puli zamożności.` = web cityPanel.ts:5116; en:534 `× net tax → inflow to the wealth pool.`. Wpis `k04c-zamoznosc-podzial-daninalblgen-handel-za` usunięty z i18n-web-divergence.json (159 → 158; w 0b35ea0f89 jedyna zmiana względem 119df797). Uzasadnienie: web przy pinie nie ma już sformułowania „handel netto”, więc odstępstwo nie istnieje; to zgodne z regułą K1 („wygrywa web”). Nie zmienia to decyzji zatwierdzonych w rejestrze poza tym kluczem.

4. Część (a) — 21 wpisów: ODDAL. Zarzut jest fałszywy co do zakresu: `git diff --numstat 3cd8bb19e0^ 3cd8bb19e0 -- …i18n-web-divergence.json` = 21/21, a porównanie JSON (parent → 3cd8bb19e0) pokazuje, że wszystkie 21 zmienionych kluczy to k04c-*/k04d-* (changedNonK04 = []). Na HEAD te klucze mają reason identyczny z bazą 606850b355 (base → HEAD: 0 zmian w kluczach K04C/K04D).
   Część (b) — 69 zmienionych + 3 dodane wpisy poza K04 (klucze k08c/k08d/k08e/k04b/k05b/k06b/kcs/edpl/mlo/ng/pbe/sld/smpl/ucss/urc/k09a; k08d-wealth-{rownowaga-w,pula-wplyw-z-daninalblgen,cap-w-1-pula} dodane): DO DECYZJI CZŁOWIEKA. Pochodzą z commitu 2fa49e36d7 (scalenie hkbm-fc, r2; parent→2fa49e36d7 = 87 zmienionych, w tym K04) i z 58e129a302 (korekta „poz. 44” → „REJESTR-RUST.md:4233” w gałęzi hkb, już w 2fa49e36d7). Nie są to zmiany tej rundy ani z zakresu K1–K4; dispatch r2 nakazał przywrócenie tylko kluczy K04. Rozstrzygnięcie: forma odwołania w reason („poz. 44 rejestru D5” z bazy czy „REJESTR-RUST.md:4233”) dla całego pliku.

5. NAPRAW po stronie orkiestratora (fakt potwierdzony). `git cat-file -t 119df79792a1f0e3b2d9c4e6f0a8b7c5d3e2f1a0` → fatal; właściwy SHA to 119df797922e5c978e8cd4124467b66039a02d37 (raport operatora r4), oceniany HEAD to 0b35ea0f8959f1ff5d244c515219b24a4bb050ac. Korekta dispatchu należy do orkiestratora.

6. ODDAL. Bramka cargo nie jest w kryteriach K1–K4 ani w dopisku r2 (K: testy tools, frontend-v2, actionlint, check-dom-harness-ci, mutacje, merge-tree). Nie jest to wada tej rundy. Pozostaje wymogiem przed READY_FOR_DEPLOY (CARGO_TARGET_DIR w worktree, usuwany po bramce).

## Wnioski
- Trzy mechaniczne poprawki r4 (zarzuty 1–3) są wykonane i zweryfikowane pomiarem: harnessy K04C/K04D zielone, mutacje wykrywają, tsc i testy tools zielone, CI wpięte, exceptions wyczyszczone.
- Zarzut 4 w części dotyczącej 21 wpisów był fałszywy (wpisy są w K04), natomiast 69+3 wpisów poza K04 wymaga decyzji człowieka.
- Nie ma wady wymagającej kolejnej rundy Obrony, więc defenseNeeded=false.

## BLOKADY
1. Decyzja właściciela: forma odwołania do rejestru w reason dla wpisów poza K04 w i18n-web-divergence.json (69+3 wpisy z 2fa49e36d7 / 58e129a302).
2. Bramka cargo na scalonym SHA — przed READY_FOR_DEPLOY.
3. Korekta SHA w dispatchu (119df79792… → 119df797922e…).

RUNDY: 4/10 (Final Control r4)
NASTĘPNY KROK: orkiestrator: (a) decyzja właściciela co do formy reason w i18n-web-divergence.json poza K04; (b) korekta SHA w dispatchu; (c) bramka cargo na scalonym SHA przed READY_FOR_DEPLOY; (d) jeśli pkt (a) nie zmienia treści, Integracja wg obiegu. Brak pracy dla Obrony w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
