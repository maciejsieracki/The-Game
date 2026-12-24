STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda jak dotąd.
RUNDA: 3/5 (poprawka po ustaleniach Final Control z rundy 2; dispatch obowiązuje)

ZMIANY/COMMIT:
  Gałąź claude-wip/d5-odmiana-reszta, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-reszta, baza 78be390e3 (runda 2). Commit rundy 3: SHA w polu commit odpowiedzi (`git log -1` w worktree). Nie pushowano, nie tworzono PR, nie mergowano, gra/ nietknięte, Rust nietknięty, locales/ bez zmian w commicie.
  Allowlista (git status: tylko te pliki):
  - src-tauri/frontend-v2/tools/dom-harness/plural-variants.mjs (NOWY, wspólny moduł odmiany liczebnika),
  - src-tauri/frontend-v2/tools/dom-harness/plural-variants.test.mjs (NOWY, testy modułu),
  - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2c.mjs, run-repin-ui3b.mjs, run-repin-ui3c.mjs, run-repin-ui3d.mjs (podpięcie; w ui2c dodatkowo jawna lista PIX_PLURAL_TEXT),
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/18-operator-r3.md (ten raport).
  Bez zmian: i18n-web-divergence.json, expected-newgame-diffs.json, repin-*.json, manifesty, locales/, src/, gra/, Rust, workflow.

WYNIKI HARNESSÓW REPIN (Chromium, --web-dir web 9b019a7d; liczby = różnice DOM/kroków + PIX):
  | harness | baza 405177390 | WIP runda 2 (przed poprawką) | WIP runda 3 (po poprawce) | warunek |
  | ui2c | 15 | 554 | 15 + 3 PIX tekstu odmiany (lista jawna) | = baza (15) |
  | ui3b | 37 (+6 PIX) | 71 (+6 PIX) | 37 (+6 PIX) | = baza |
  | ui3c | 40 | 44 | 40 | = baza |
  | ui3d | 0 | 88 | 0 | = baza |
  Pozostałe bez zmian względem bazy (wyniki r3, port nietknięty w r3): ui2a 0; ui2b 33 (+2 PIX, identycznie jak baza); ui2d 15 (jak baza); ui2e 0; ui2g 0; ui3a 0; ui3e 0. ui2b i ui2d dają RC=1 także na bazie i nie są w CI.
  Liczba zamian w r3 (ODMIANA_LICZEBNIKA): ui2c zamian=1503, zostawionych przez strażnika=2394, błędnych form=0; ui3b 68 / 322 / 0; ui3c 36 / 52 / 0; ui3d 648 / 950 / 0.
  ui2f (nie na liście czterech harnessów, nie w CI): baza 99, WIP r2 118; w r3 nie ruszane. Pozostaje otwarte (patrz BLOKADY).

KTÓRE PUNKTY USTALEŃ FC ZROBIONO:
  (1) Wspólny moduł tools/dom-harness/plural-variants.mjs (eksport expandPluralVariants, preparePluralEntries, pluralPortExpander) zamienia w tekście portu każdy wyrenderowany wariant wpisu kind:"plural" na webValue z tymi samymi wartościami zmiennych. Zamienia tylko zadeklarowane warianty, a wariant musi pasować do liczby w tekście: forma błędna dla danej liczby NIE jest zamieniana, jest liczona jako błędna forma (stale) i dolicza się do różnic. Liczba zamian raportowana w każdym harnessie (linia ODMIANA_LICZEBNIKA). Podpięte w czterech plikach, bez innych zmian w nich (poza listą PIX w ui2c, patrz niżej).
  (2) Test automatyczny i mutacje: patrz TESTY.
  (3) K7: częściowo, patrz K7 (NIE SPEŁNIONE w pełnym zakresie).
  (4) Allowlista rozszerzona o cztery run-repin-*.mjs, moduł i jego test: zrobione.
  (5) Raport poprawiony: bez DECISION_REQUIRED z powodu K8 i atrybucji (K8 = NIE WYKONANO, po pushu przez dział).

ODKRYCIA W TRAKCIE RUNDY 3 (ważne dla decyzji):
  a) KOLIZJA KONTEKSTU. Ta sama fraza „Głód wojska za 2 tury” występuje w pasku HUD (web odmienia przez slowoTuraHud, więc web pokazuje „tury”) i w panelu imperium (web wpisuje „tur”). Bezwarunkowa zamiana na webValue psuła ui2c/hudBar (3 różnice). Dodano strażnika kontekstu: zamiana tylko wtedy, gdy tekst weba zawiera webValue i NIE zawiera oryginalnego fragmentu portu. Opisane w kodzie modułu i w jego testach.
  b) ZAGNIEŻDŻENIE. Zmienna `recruitCostTitle` we wpisie hd-manpower-rekrfull-mozesz-zwerb zawiera odmianę z innego wpisu (hd-koszt-jednej-jednostki-kosztje: „1 rekrut” vs web „1 rekrutów”). Zmienne dopasowania są rozwijane najpierw same (innerExpand), test w pliku testów.
  c) FORMY Z JSON, NIE Z LOCALES. Pierwsza wersja brała formy z locales/pl. Mutacja formy w locales przechodziła (ui3d zielony, 0 różnic), bo moduł uczył się formy z tego samego zmutowanego pliku. Formy są teraz deklarowane przez `value` w i18n-web-divergence.json (zapis jednowierszowy, zamieniany na wieloliniowy Fluent). Zmiana w locales daje wtedy błędną formę.
  d) OGRANICZENIE PRZYKŁADU Z DISPATCHU. Przykład „3 pełnych jednostek w porcie” jest identyczny z tekstem weba dla liczby 3 (webValue ma formę „pełnych” dla każdej liczby). Porównanie z webem go NIE wykryje. Wykrywa go reguła błędnej formy (stale) względem deklaracji `value`, a nie porównanie z webem. Mutacja A w harnessie (forma dla 3 = „pełnych”, czyli identyczna z webem) jest czerwona tylko dzięki regule stale względem deklaracji `value`; mutacja B (inne słowo) jest czerwona przez zwykłe porównanie z webem (patrz TESTY).
  e) WYDAJNOŚĆ. Pierwsza wersja zawieszała ui3d (>10 min, CPU w pętli dopasowań). Poprawka: kotwica literalna (regexp tylko gdy stały fragment wariantu jest w tekście) i ograniczona zmienna tekstowa (0–300 znaków). ui3d: 88 s, zgodnie z bazą.
  f) PIX. W ui2c trzy zrzuty różnią się WYŁĄCZNIE tekstem odmiany (sprawdzone przycięciem obrazu, patrz K7): panel-praca@1280x720, panel-praca@360x640, panel-armia@1280x720. Porównanie DOM po zamianie jest równe. Te trzy sceny są w jawnej liście PIX_PLURAL_TEXT w run-repin-ui2c.mjs z powodem; wpis, którego PNG już jest równy, liczy się jako różnica („NIEAKTUALNY-WPIS-ODMIANY”). ui3b/ui3c/ui3d nie mają nowych różnic PIX.
  g) HUD manpower: tekst „Możesz zwerbować … jednostki” jest w atrybucie title (tooltip), więc NIE jest widoczny na zrzucie PNG.

TESTY:
  - Moduł: tools/dom-harness/plural-variants.test.mjs, 12 testów, PASS.
    * 52 wpisy × 9 liczb (0, 1, 2, 5, 12, 21, 22, 25, 1.5) = 468 przypadków: wynik modułu === render Fluent webValue (render niezależny, bez funkcji testowanej); stale = 0; zamian = 1 na przypadek.
    * Przykłady ręczne (oczekiwania wpisane ręcznie): manpower 3 → „pełnych jednostek” w webie; miasta 1/2/5; napis skrótu („OK”) bez zmian; dwa selekty (2 i 2 → bez błędu; 2 i 1 → błędna forma); zagnieżdżenie; strażnik kontekstu (HUD: bez zmiany; panel: zamiana).
    * Mutacje w teście: „3 pełnych jednostek” w porcie → stale=1, bez zamiany (czerwony); „13 pełne jednostki” → stale=1; „zwerbowac” zamiast „zwerbować” → brak dopasowania, tekst zostaje (różnica).
  - Mutacje harnessu ui3d (plik locales/pl/ui-hud.ftl w worktree, przywrócono, sha256 zgodny z przed):
    * A: linia 131 `[few] pełne jednostki` → `[few] pełnych jednostek` (forma błędna dla 3): RC=1, błędnych_form=216, różnic=216 (czerwony).
    * B: linia 129 `Możesz zwerbować` → `Możesz zwerbowac` (zmiana innego słowa): RC=1, różnic=132 (czerwony).
  - Bramki (log: $S/odm-op-r3/logs/final/SUMMARY.txt):
    * npm run check: RC=0 (verify-pin-copies, repin ui2/ui3, r4: niezgodnych=0).
    * npm run test:i18n RC=0; npm run harness:i18n RC=0; npm run typecheck:harness RC=0; npm run harness:i18n:mutate RC=0; npm run typecheck RC=0.
    * node --test wszystkich *.test.mjs (przepis z frontend-v2.yml: find src tools, mapfile, node --test): 46 plików, 360 testów, 360 pass, 0 fail.
    * npm run harness:mapa-duza RC=0 (consoleErrors=0 w wyniku).
    * npm run harness:newgame RC=0: oczekiwane=139 (w tym ODMIANA_LICZEBNIKA=12), known_bug=6, nieoczekiwane=0, nieaktualne=0.
    * git diff --check: czysto.
    * Cargo: nie uruchamiano (brak zmian w Rust); CARGO_TARGET_DIR nie powstał.
  - Czas (obciążenie innych tematów, load ~6–7 na 4 rdzeniach, porównania tylko w tych samych warunkach): ui3d 88 s (po poprawce wydajności), bramki w serii; czasu CPU nie zbierano.

K7 (dowód wizualny, Chromium na prawdziwym porcie):
  Zrobione (obejrzane narzędziem Read; cytowany widoczny tekst):
  - EKRAN 1 — imperium Rzym, sekcja armii („Zaopatrzenie wojska”). PRZED (baza 405177390; PNG web = PNG portu bazowego, sha256 419e93e6…, PIX identyczny w bazie): „Głód wojska za 2 tur — magazyn ujemny.” PO (WIP): „Głód wojska za 2 tury — magazyn ujemny.” Pliki: $S/odm-op-r3/png/r3f/ui2c/web-panel-armia@1280x720.png (przed) i .../port-panel-armia@1280x720.png (po).
  - EKRAN 2 — imperium Rzym, sekcja pracy („Podział pracy”, „Zamiana pracy na podatek”). PRZED: „Ulepszenia (utrzymanie): −2 Praca/turę z puli”, „Auto-ulepszenia AI (gracz): −3 Praca z puli w tej turze”. PO: „−2 Pracy/turę z puli”, „−3 Pracy z puli w tej turze”. „Pozostała pula: 999949 Pracy · 1 Praca → 2 Podatku” bez zmian w obu wersjach. Pliki: .../png/r3f/ui2c/web-panel-praca@1280x720.png i port-panel-praca@1280x720.png; przycięcie porównawcze: $S/odm-op-r3/k7-praca-crop-web-top-port-bottom.png.
  - Sekcja kultury (panel-kultura, scena tymczasowa poza repo, $S/k7/ui2c-k7-kultura.mjs): na zrzucie nie widać pierścieni, PNG identyczne przed i po (1280x720, sha256 cc522bfc…), więc nie jest dowodem. Na 360x640 różnica istnieje także na bazie (informacyjnie, poza zestawem).
  - HUD manpower (tymczasowa kopia ui3d z rekrutEkw=2, $S/k7/ui3d-k7-hud2.mjs; zrzuty $S/odm-op-r3/k7/before i .../after): odmiana jest w atrybucie title, na zrzucie niewidoczna. NIE liczy się jako ekran.
  NIE SPEŁNIONE: wymóg „co najmniej 3 różne ekrany z liczbą 1 lub 2” spełniają 2 zrzuty z jednej karty (imperium Rzym, sekcje armii i pracy, liczby 2 i 3). Trzeci ekran z widoczną odmianą liczby 1 lub 2 nie został wygenerowany: sceny harnessów nie mają takiego widocznego tekstu, a tymczasowa scena wymagałaby nowego renderu poza allowlistą (patrz DECYZJA).

BLOKADY:
  1. K7 (3 ekrany z liczbą 1 lub 2): 2 zrzuty z jednej karty — brak trzeciego widocznego ekranu. Decyzja właściciela (patrz DECYZJA).
  2. K8 (CI na gałęzi): NIE WYKONANO — po pushu przez dział (nie blokada operatora).
  3. ui2f (nie na liście czterech harnessów): baza 99, WIP r2 118. Nie objęte dispatchem r3; wymaga decyzji, czy wpiąć i tę scenę.
  4. Poza zakresem, bez zmian: znak ¤ (poz. 13) — w webie symbol waluty (gra/src/ui/diplomacyTradeBasket.ts), nie zmieniany; zdanie „… nie ich sumy. Wiersz” w edpl-z-citizenrescount-surowcow-wym obcięte już w bazie (runda 2, K6).

DECYZJA WYMAGANA (właściciel), wyłącznie dla K7:
  (a) przyjąć dowód K7 w obecnym zakresie (2 zrzuty, sekcje armii i pracy tej samej karty imperium, liczby 2 i 3), albo
  (b) dopisać scenę z widoczną odmianą liczby 1 lub 2 (np. panel bunt/pierścienie w kulturze, sekcja z „1 pierścień”) — poza allowlistą, wymaga zgody.
  Pozostałe: testy K1–K4 i K6 z rundy 2 oraz moduł rundy 3 są zielone; K5 (mechanizm w nakładce i harnessach) zrobiony; wyniki czterech harnessów zgodne z bazą; bramki zielone. K8 po pushu przez dział.

ATRYBUCJA (informacja dla orkiestratora, nie blokada): commit niesie trailer z instrukcji atrybucji sesji (Co-Authored-By: Claude Haiku 5.5) i linię Claude-Session, zamiast wariantu „Claude <noreply@anthropic.com>” z dispatchu. Do rozstrzygnięcia przez orkiestratora.

RUNDY: 3/5 (runda 3 zużyta; decyzja właściciela dla K7 wymagana przed rundą 4)
NASTĘPNY KROK: decyzja właściciela (K7: a albo b; ui2f: wpiąć albo nie). Po decyzji Evaluator i Final Control dla tej gałęzi. Bez integracji i bez pusha przez operatora.
DEPLOY/PUSH: NIE WYKONANO
