# 14-operator-r2 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
BAZA: 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba
GAŁĄŹ / WORKTREE: claude-wip/d5-en-przeglad-2, /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2 (nie usuwany)

ZMIANY/COMMIT:
- `d9d07374f` — ustalenia 1, 2, 4 (kod, testy, divergence, locales EN "era", tsv).
- `762869176d7d3de2bd88d64989e1f8492689ec97` (HEAD kodu tej rundy) — parzystość `edpl-handel-handel` (testy i18n-parity i K3 wykryły brak kategorii [few]/[many] i brak selektora w EN; naprawione).
- Commit tego raportu: kolejny commit na gałęzi (SHA w odpowiedzi do orkiestratora).
- Allowlista (git diff 772bb221..HEAD): locales/en/ui-cards.ftl, locales/en/ui-panels2.ftl, locales/en/ui-empire.ftl; locales/pl/ui-empire.ftl (tylko P3); src-tauri/frontend-v2/src/ui/empireDetailPanel.ts (jedna linia: `handelNum: handel`); src-tauri/frontend-v2/src/rendering/visibleMapSvg.ts (komentarz po angielsku); tools/i18n-web-divergence.json; tools/i18n-plural-odmiana.test.mjs, tools/i18n-plural-call.test.mjs, tools/i18n-plural.test.mjs, tools/dom-harness/plural-variants.test.mjs (nazwy, komunikaty, liczby); runs/…/20-przeglad-r1.tsv.
- gra/, rust-port/, .github/: 0 zmian (git diff 772bb221..HEAD -- gra rust-port .github: 0 linii).
- Nie dodano do commitów: `runs/…/13-final-control-r1.md` (nieśledzony plik poprzedniej rundy FC, nie należy do zmian tej rundy).

## Ustalenia FC r1 — wykonanie

1. **check-new-code-en: 10 trafień → 0.** Naprawiono wszystkie 10 trafień wskazanych przez FC, z jedną korektą numeru linii: komentarz w `visibleMapSvg.ts` jest w linii 23 (checker: `visibleMapSvg.ts:23`; FC podał :22). Nazwy testów i komentarze przepisane na angielski. Polskie literały oczekiwanego tekstu zostały tylko w jednej linii, z markerem `i18n-allow` (`i18n-plural-odmiana.test.mjs:366`, oczekiwany wynik licznika budynków; sam test bada formy liczebnika). Wynik: `new-code-en: 0 hit(s)`, RC 0.

2. **`edpl-handel-handel` (P3): odmiana po liczbie.** PL: `+{ $handel } { $handelNum -> [one] handel [few] handlu [many] handlu *[other] handlu }` (wzór istniejącego klucza `kcs-premiatrashandlo-handlu-aktywn` w `locales/pl/ui-city.ftl`). EN: `+{ $handel } { $handelNum -> [one] from trade *[other] from trade }` — selektor tylko dla parzystości zmiennych i selektorów z PL, sens „from trade” bez zmian. `empireDetailPanel.ts:1188` podaje `handelNum: handel`. Wpis `kind: "plural"` w `i18n-web-divergence.json` z numerem zgłoszenia w `reason` (webValue „+{ $handel } handel”, zgodne z pinem 07d2fbd72 `empireDetailPanel.ts`). Liczby zaktualizowane: `plural-variants.test.mjs` 53 → 54; `i18n-plural.test.mjs` 53 → 54; K2 selektorów w `i18n-plural-call.test.mjs` 56 → 57 (ten test też liczył selektory, więc musiał się zmienić); K1/K4 w `i18n-plural-odmiana.test.mjs` 56 → 57 (dodany wiersz edpl-handel-handel: 0, 1, 2, 5, 12, 21, 22, 25, 1.5).
   Świadoma decyzja tłumacza: forma „handlu” dla liczb innych niż 1 jest zgodna z istniejącym wzorcem projektu (kcs-premiatrashandlo) i spełnia P3 (odmiana po liczbie istniejącym mechanizmem). Wariant bez selektora („z handlu” dla każdej liczby) jest gramatycznie ścisły, ale nie spełnia P3 i odchodzi od wzorca; jeśli orkiestrator woli ten wariant, zmiana jest jednolinijkowa i wymaga zmiany liczb w testach.

3. **`ng-city-limit-hint`: PL NIE zmieniono; wpis tsv OTWARTY.** Fragment „/ EN: base limit …” jest w webie (gra/src/ui/newGameFlow.ts:1808 przy pinie 07d2fbd72 i 9b019a7d8). Odstępstwo nie może być zapisane w `i18n-web-divergence.json`: guard K4 (`i18n-ticket-number.test.mjs`) wymaga, by `webValue` zawierał numer zgłoszenia lub skrót P-A, którego wartość ma zniknąć, a tu go nie ma; `kind: plural` nie pasuje. Zgodnie z P4 PL zostaje zgodne z webem, a defekt jest opisany w tsv jako „OTWARTE (defekt weba, poza P3)”, bez etykiety „decyzja właściciela”. Propozycja identyfikatora następnego tematu (do założenia przez orkiestratora): `R-CLAUDE-D5-I18N-WEB-FRAGMENT-EN-20261224` (zmiana w gra/, poza tym tematem). Błędna uwaga o spacji na końcu EN usunięta: `locales/en/newgame.ftl` ma 0 linii kończących się spacją; linia 138 kończy się na „Default = 10.”.

4. **Epoka = „Era”: cztery miejsca zmienione.** `locales/en/ui-cards.ftl:119` ttvw-awans-epoki = „era advance”; `:124` ttvw-wymaga-wczesniejszych-badan-ep = „requires further research in this era”; `:174` ttvw-scroll-zoom-przeciagnij-pan = „… era click = jump …”; `locales/en/ui-panels2.ftl:248` shhd-brak-dostepnych-technologii-w = „… in this era …”. Po zmianie w locales/en nie ma już „age” w znaczeniu epoki (grep `-iw age` poza „Stone/Bronze/Iron Age”: 0). Wiersze tsv: ttvw-awans-epoki, ttvw-scroll-zoom-przeciagnij-pan i shhd-brak-dostepnych-technologii-w zmienione z „dobrze” na „zły termin” z EN przed/po; ttvw-wymaga-wczesniejszych-badan-ep ma EN po „…in this era”.

5. **Liczby w odpowiedziach i tsv (korekta).** W r1 odpowiedź 1 podała „zły termin 18”, a tsv miał 19 wierszy „zły termin” i 2 „błąd terminu” (razem 21). Odpowiedź 8 podała „31 z 37”, a tsv miał 36 wierszy „sztywne, ale poprawne”. Stan tsv po r2 (5060 wierszy = 4698 kluczy pl + 362 kluczy data.ftl, bez duplikatów i braków):
   - dobrze: 4983 (było 4986)
   - sztywne, ale poprawne: 36
   - zły termin: 22 (było 19; +3 z ustalenia 4)
   - błąd terminu: 2
   - błąd sensu: 4
   - błąd odmiany: 4
   - skrót PL w EN: 2
   - DO DECYZJI CZŁOWIEKA: 5 (było 6; `edpl-handel-handel` rozstrzygnięty)
   - OTWARTE: 2 (`spr-nie-udalo-sie-odswiezyc` poza P3, `ng-city-limit-hint` defekt weba)
   Suma: 5060. Raporty r1 (10, 11, 12) zostają jako historia; poprawne liczby są w tym raporcie.

## Uwagi poza zakresem ustaleń 1–5 (do decyzji w kolejnych etapach)

- **Słowo „epoch” w locales/en:** 40 linii (m.in. `data-setting-player_epoch_war-*`, `ng-step-epoch`, `ng-head-epoch`, `ng-epoch-*`, `ng-city-limit-hint` „per epoch”) przy 88 liniach z „era”. Nie zmieniano — FC ograniczył ustalenie 4 do czterech „age”. To jest pozycja słowniczka P5 (jedna nazwa na pojęcie) i wymaga decyzji zakresu; proponuję rozstrzygnąć ją w następnym etapie.
- **Pięć wierszy `data.ftl` `data-matrix-reason-*` z oceną „DO DECYZJI CZŁOWIEKA”:** bez zmian (FC r1 uznał ocenę za uzasadnioną). Nie nadano w tej rundzie numeru następnego tematu dla nich.
- **`spr-nie-udalo-sie-odswiezyc`** (`ui-cards.ftl`, PL bez polskich znaków, OTWARTE): bez zmian (poza P3, P4).

## TESTY

Wszystkie wyniki na `762869176d7d3de2bd88d64989e1f8492689ec97`, w worktree, z `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`. Web: `git archive 9b019a7d8 gra/src gra/data` do katalogu w scratchpad (poza repo).

- `node tools/i18n/check-new-code-en.mjs --mode error --base 772bb221…`: RC 0, 0 trafień (27 dodanych linii w zakresie, 1 dopuszczona markerem). Uruchomione po commicie, bo guard czyta historię commitów, nie drzewo robocze.
- `npm run typecheck`: RC 0. `typecheck:harness`: RC 0. `check`: RC 0. `test:i18n` oraz `node src/i18n/i18n.test.mjs`: RC 0.
- `node --test` wszystkich 80 plików `*.test.mjs` z src/ i tools/: tests 735, pass 734, fail 0, skipped 1, RC 0. Przed poprawką parzystości (commit d9d07374f) były 2 niezaliczone testy (`i18n-parity.test.mjs`: „real locales keep parity” i „real front sources pass exactly the variables” — brak selektora/kategorii w PL/EN dla edpl-handel-handel); naprawione w 762869176.
- `npm run harness:i18n`: RC 0. `harness:i18n:mutate`: RC 0. `harness:newgame`: RC 0.
- `harness:repin-ui2c`: RC 0. `harness:repin-ui3b`: RC 0. `harness:repin-ui3c`: RC 0 (modułów 3, grup 6, przypadków 696, PIX różnych 0, asercji 14/14, różnic 0). `harness:repin-ui3d`: RC 0.
- `cargo +1.100.1 test --locked` w rust-port/i18n (CARGO_TARGET_DIR prywatny w worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): RC 0, tests/i18n.rs 6 passed. Katalog .target usunięty.
- `git diff --check` (zakres 772bb221..HEAD i commit kodu): RC 0.
- Nie uruchamiano natywnej aplikacji Tauri. Nie wykonano npm ci (node_modules w worktree już były).

## BLOKADY

Brak blokad technicznych. Otwarte pozycje (opisane wyżej, nie blokują tej rundy): wpis `ng-city-limit-hint` (defekt weba), `spr-nie-udalo-sie-odswiezyc`, pięć wierszy „DO DECYZJI CZŁOWIEKA” w data.ftl, 40 linii „epoch” w locales/en.

Atrybucja commitów: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją sesji, a nie wariantem `Claude <noreply@anthropic.com>` z tekstu zadania; orkiestrator może to wyrównać.

## RUNDY

2/5. Ostatni werdykt: FAIL (Final Control r1, ustalenia 1–5). Ustalenia 1–5 wykonane w tej rundzie.

## NASTĘPNY KROK

Evaluator r2 na commicie `762869176d7d3de2bd88d64989e1f8492689ec97` (w tym losowanie 100 kluczy ocenionych „dobrze” i sprawdzenie wierszy zmienionych w ustaleniu 4), potem Final Control r2. Orkiestrator: założyć identyfikator `R-CLAUDE-D5-I18N-WEB-FRAGMENT-EN-20261224` dla defektu `ng-city-limit-hint` (propozycja) i rozstrzygnąć zakres słowa „epoch” (P5).

DEPLOY/PUSH: NIE WYKONANO
