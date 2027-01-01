STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 (runda 3): czerwone harnessy K-series z wyjątków dom-harness (k06b, k07a, k07b, k08c-praca, k08c-owned-purchase, k08d-handel, k08d-wealth, k08e, k09a, k06a-wiring) bez wyjątku w CI, różnice z pinem 9b019a7d8 tylko po jawnej tabeli odstępstw wskazującej rejestr/test (plik:linia), mutacje czerwieni dla tekstu w tabeli i poza nią, tools/*.test.mjs 0 fail. Cel NIE osiągnięty w tej rundzie (patrz BLOKADY i NASTĘPNY KROK).

ZMIANY/COMMIT:
  Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-hkb, gałąź claude-wip/d5-hkb, HEAD przed rundą 84f348f66a (dopisek r3 w 00-dispatch).
  Commit r3 (nowy commit, bez przepisywania historii): cofnięcie w KODIE całego commita a9437b6658 (r2, WSTRZYMANE). Stan kodu po commicie = stan 8c5122324b (commit A, bramki zielone).
  Pliki (allowlista r2: src-tauri/frontend-v2/src/ui/cityPanel/**, locales/**, tools/**, .github/workflows/frontend-v2.yml, katalog runu):
    - locales/pl/ui-city2.ftl, locales/pl/ui-city3.ftl, locales/en/ui-city2.ftl, locales/en/ui-city3.ftl (przywrócone z 8c5122324b)
    - src-tauri/frontend-v2/src/ui/cityPanel/k06b-garnizon.ts, k07b-p1.ts, k08d-handel.ts, k08e-karty-a.ts, k08e-karty-b.ts, k08e-magazyn.ts (przywrócone; przywrócony import pluralCountSelector i argumenty *Num)
    - src-tauri/frontend-v2/tools/dom-harness/k08d-subs.mjs (przywrócone)
    - .github/workflows/frontend-v2.yml i src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (przywrócone z 8c5122324b: usunięte w B wpięcia 6 harnessów wycofane; wpisy wyjątków z przyczynami wracają)
    - 14-operator-r2.md i 00-dispatch.md: bez zmian w tym commicie (historia).
  Dlaczego pełne cofnięcie kodu, a nie „część łamiąca politykę” (zasada r3): KAŻDY hunk commita B łamie zatwierdzoną politykę i18n. Zmierzone:
    - odmiana (K1): usunięte selektory *Num i import pluralCountSelector w k06b/k07b/k08d/k08e (TS) oraz formy „osób”, „tur”, „pierścieni”, „hexes” w ftl (test 69, 79, 81, 84, 89);
    - nazwy z kodu (K2, test 47): „handelBrutto”, „doBudynkow”, „PorPct”, „assignWorkedTiles”, „cityYieldPerTurn”, „HANDEL_PCT_STEP”, „rownowaga(W)”, „cap”, „floor(…)” w ftl pl/en;
    - numer zgłoszenia (K3, test 100): „(B2-Q12)” w k08e-karty-b-10-licznik-grace-brak;
    - rejestr odstępstw (K4, test 106): tools/i18n-web-divergence.json opisuje stare wartości;
    - hunki „brak hooka silnika” (k06b-garnizon-brak-hooka-silnika pl/en, k09a-tabs-podzial-pracy-niedostepny-brak pl/en) są ZIELONE dla testów odmiany, ale test 47 (K2) flaguje słowo „hook” jako nazwę z kodu (4 trafienia). Sprawdzone osobno: po przywróceniu tylko tych 4 linii pozostały 2 fail (45 K5, 47 K2), więc cofnięto je też.
  Wniosek: w kodzie nie zostaje żadna zmiana B niełamiąca polityk. Poprawki 1:1 wymagają tabeli odstępstw w harnessach (patrz NASTĘPNY KROK), nie zmian w porcie.
  Brak zmian w gra/. Brak push, merge, PR. Tauri nie uruchamiano. Cargo nie używany (brak .target do usunięcia).

TESTY:
  PRZED (HEAD 84f348f66a; pin 9b019a7d8 z git archive gra/src gra/data; CPU = user; środowisko współdzielone z innymi tematami):
    - Harnessy K-series B (26 uruchomień, skrypt /tmp/claude-0/s/978716030049/scratchpad/hkb/run-b.sh): WSZYSTKIE EXIT 0 (np. k06b-units 0.94 s, k07b-units 1.48 s, k08d-handel-pin 0.92 s, k08d-wealth-pin 1.01 s, k08e-pin 1.08 s, k09a-pin 4.71 s, k08c-praca-pin 0.82 s CPU). Zielone dzięki B, ale B łamie politykę.
    - node --test tools/*.test.mjs: 215 testów, 200 pass, 10 FAIL (testy 45, 47, 69, 79, 81, 84, 85, 89, 100, 106).
  PO (kod = 8c5122324b; ta sama procedura):
    - node --test tools/*.test.mjs: 215 testów, 210 pass, 0 fail.
    - npm run check: EXIT 0. npm run test:i18n: EXIT 0. npx tsc --noEmit: EXIT 0.
    - node tools/check-dom-harness-ci.mjs: ok (wpięte w CI: 45; run-*.mjs poza CI z wpisem: 33). node --test tools/check-dom-harness-ci.test.mjs: 22 pass, 0 fail.
    - actionlint .github/workflows/frontend-v2.yml: EXIT 0. git diff --check: EXIT 0.
    - Harnessy K-series B wpięte w CI (kroki z 8c5122324b): EXIT 0 (k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k06a-units, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin, k06a-wiring, k07a-units, k08c-owned-purchase-pin[nie wpięty]).
    - Harnessy czerwone poza CI (wpis w dom-harness-ci-exceptions.json): k06b-units EXIT 1 (4 rozbieżności), k07b-units EXIT 1 (1 z 353), k08d-handel-pin EXIT 1 (30/36), k08d-wealth-pin EXIT 1 (45/53), k08e-pin EXIT 1 (41/54), k09a-pin EXIT 1 (72/73), k08c-praca-pin EXIT 1 (20/25). Zapisy: /tmp/claude-0/s/978716030049/scratchpad/hkb/POST-R3-*.log.
  MUTACJE (mutate-k08c-literals.mjs, pin 9b019a7d8):
    - --batch owned: 40 mutacji, 19 ZABITE, 21 PRZEŻYŁO, 0 NIE_ZMIERZONO. Lista przeżyłych (plik:linia): k08b-owned.ts:34, :37, :39, :52, :64, :69, :71, :78, :80, :85, :94, :95; k08b-purchase.ts:40, :41, :51, :53, :67, :73, :76, :79, :82. Każdy NIE ZBADANY indywidualnie w tej rundzie; wynik: /tmp/claude-0/s/978716030049/scratchpad/hkb/mut-owned-R3.log. Brak uzasadnienia per mutant = kryterium niespełnione.
    - --batch praca: EXIT 2, BASELINE FAIL (run-k08c-praca-pin 20/25 przy 8c5122324b). Cały batch NIE_ZMIERZONO. Wynik: /tmp/claude-0/s/978716030049/scratchpad/hkb/mut-praca-R3.log.
    - Mutacje tekstu „w tabeli” i „spoza tabeli”: nie wykonano (tabela odstępstw nie istnieje).

RÓŻNICE Z PINEM (stan po r3; plik:linia w porcie wg wyjść harnessów; wszystkie poza CI):
  - k06b-units (4): #3 port „Prawo % do 100% (limit)” vs pin „PrawPct do 100% (cap)” (src/ui/cityPanel/k06b-garnizon.ts, buildGarnizonDetailCard; rejestr: k06b-garnizon-prawpct-do-100-cap); #4 port „— (brak danych)” vs pin „— (brak hooka silnika)” (rejestr: k06b-garnizon-brak-hooka-silnika); #5/#6 buildOkolicaDetailCard log@29: port „Automatyczny przydział pól” vs pin „Auto-przydział pól (assignWorkedTiles)” (rejestr: k06b-garnizon-auto-przydzial-pol-assignworke). Uwaga: po obu stronach TypeError „reading 'trim'” w okolicy, co oznacza, że harness nie porównuje tej karty w pełni — do sprawdzenia.
  - k07b-units (1): renderSpoleczenstwo [bunt] pole html: pin „Grozi bunt · N tur”, port „N tury” (odmiana; rejestr: k07b-p1-grozi-bunt-revoltgraceremai-tu; test 69/79).
  - k08d-handel-pin (6): exec.handel.noView, view.plain, mennicaAktywna, mennicaSpi, mennicaBezWaluty, trasy.toCity (HTML; src/ui/cityPanel/k08d-handel.ts:53 buildHandelDetailCard). Rejestr: k08d-handel-* (m.in. trasy-handlowe-z-budynkiem — odmiana; handelBrutto/handelNetto/strataKorupcji — nazwy z kodu).
  - k08d-wealth-pin (8): exec.card.mid/cap/noView (outerHTML buildWealthDetailCard, src/ui/cityPanel/k08d-wealth.ts:80) i exec.wealth.*.closure (5). Rejestr: k08d-wealth-* (rownowaga(W), cap, floor(…)).
  - k08e-pin (14): growth.fedNoCap (dc-note: pin „wzrostUlamkowy” w tekście, port inaczej); magazyn.view/detailHover/noFoodTick, racje.full/nullInputs, zywnosc.full/nullTick, ludnosc.full (≈ „24 osób”/odmiana i „(1 obywatel = 4)” — rejestr k08e-karty-a-osobrazem-osob / k08e-magazyn-osobrazem-osob); kultura.full („+undefined pierścieni” w pinie — błąd webu, do decyzji: rejestr nie wymienia tego przypadku); porzadek.band/revolt/edge69 (PorPct/SzPct/PrawPct — nazwy z kodu, rejestr k08e-karty-b-*). Pliki portu: src/ui/cityPanel/k08e-magazyn.ts:84 renderMagazyn, :357 buildRacjeWzrostDetailCard, k08e-karty-a.ts, k08e-karty-b.ts.
  - k09a-pin (1): exec.right.praca.noHook: pin „Podział pracy niedostępny (brak hooka silnika).”, port „Podział pracy niedostępny (silnik jeszcze tego nie obsługuje).” (rejestr: k09a-tabs-podzial-pracy-niedostepny-brak; src/ui/cityPanel/k09a-tabs.ts / k09a-paint.ts:141). Uwaga: słowo „hook” jest flagowane przez test 47 (K2), więc ten przypadek też wymaga wpisu w tabeli, nie zmiany portu.
  - k08c-praca-pin (5): exec.praca.noView, view, targowisko (outerHTML; src/ui/cityPanel/k08c-praca.ts:28 buildPracaDetailCard; rejestr k08c-praca-* — nazwy z kodu doBudynkow/doPuli/splitPraca); exec.top.noMap, top.sumCities (outerHTML; nieustalony rejestr — do sprawdzenia).

BLOKADY:
  1. Cel r3 niezrealizowany: nie zaimplementowano tabeli odstępstw w harnessach (wzór k08d-subs.mjs, każdy wpis wskazuje rejestr/test i plik:linia). Bez tej tabeli 7 harnessów pozostaje czerwonych poza CI.
  2. Mutacje k08c-literals: owned 21 przeżyłych bez indywidualnego uzasadnienia; praca cały batch NIE_ZMIERZONO (baseline czerwony). Kryterium „domknąć albo nazwać każdy przeżywający mutant z powodem” niespełnione.
  3. Pytanie do właściciela (nie DECISION_REQUIRED, bo web i politykę da się rozstrzygnąć z rejestru): czy wpisy tabeli mogą obejmować błąd webu „+undefined pierścieni” (k08e-pin, kultura.full), który nie jest w rejestrze odstępstw. Bez wpisu w rejestrze ta różnica zostaje czerwona.
  4. Trailery commitu: dispatch podawał „Co-Authored-By: Claude <noreply@anthropic.com>”; zastosowano trailery z wytycznych atrybucji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session), zgodnie z r2. Do potwierdzenia.
  5. Pomiary CPU PO wykonano dla wszystkich harnessów (kolumna CPU w logu), ale środowisko było współdzielone z innymi tematami; różnice rzędu 10–20% nie są istotne.

RUNDY: 3/10 (po rundzie 3 pozostaje 7 rund; limit 10 nieprzekroczony)
NASTĘPNY KROK: Runda 4 (ten sam ID, ta sama gałąź): (a) dodać do każdego z 7 harnessów jawną tabelę odstępstw (pin → port) budowaną z tools/i18n-web-divergence.json (webValue → value) i z testów odmiany, każdy wpis z kluczem rejestru i plik:linia; bez wpisów „bo się różni”; (b) dla k08e „+undefined” i k08c top.* ustalić rejestr albo zostawić czerwone z opisem; (c) mutacje: naprawić baseline praca (ponownie zbadać 20/25 po tabeli), dla owned uzasadnić każdego z 21 przeżyłych albo dopisać scenariusze; (d) wpiąć z powrotem w CI dopiero harnessy EXIT 0 z tabelą i z czerwienią mutacji; (e) gate: tools 0 fail, K-series wpięte EXIT 0, check, tsc, actionlint, git diff --check. Orkiestrator nie integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO
