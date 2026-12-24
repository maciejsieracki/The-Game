STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 5/5 (ostatnia dozwolona runda; poprawka po ustaleniach Final Control z rundy 4, pkt 1–7). Punkt startu: 033a946a4. Baza: 405177390124736a008977205162a0d75717f170.

ZMIANY/COMMIT:
  Gałąź claude-wip/d5-odmiana-reszta, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-reszta. Pełny SHA commita rundy 5: w polu commit odpowiedzi (`git log -1`). Raport jest częścią tego commita, więc nie zna własnego SHA. Nie pushowano, nie tworzono PR, nie mergowano, gra/ nietknięte, Rust nietknięty, Cargo nie uruchamiano (brak zmian w Rust; CARGO_TARGET_DIR nie powstał).
  Allowlista (pliki tego commita; 23-evaluator-r4.md jest nieśledzony i nie jest dodawany, bo to plik Evaluatora):
  - src-tauri/frontend-v2/src/ui/empireDetailPanel.ts: l.4144–4147 komentarz (4 linie), l.4148 `zywnoscKarencjaZNum: e.zywnoscKarencjaZaTur ?? 0` zamiast martwego `?? Number.NaN` (pkt 3).
  - src-tauri/frontend-v2/tools/repin-ui3-manifest.json: portDomUI3C, files[empireDetailPanel.ts]: sha256 → 8db0d32dd0ff36cbafa4d4857b70a2a9b41efa014631638ecc57ba052ec271f8, bytes → 278662 (pkt 3).
  - src-tauri/frontend-v2/tools/repin-r4-exclusions.json: wpis src/ui/empireDetailPanel.ts: portSha256/portBytes jak wyżej; onlyPort +4 wpisy klasy `komentarze` (cztery nowe linie komentarza); onlyPortCount 147 → 151; reason.klasy.komentarze 46 → 50 (pkt 3).
  - src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs: oczekiwana liczba wyłączeń 951 → 955 z komentarzem (pkt 3).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/24-obrona-r4.md: korekta pozycji „1” w punkcie 1 (pkt 1).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/22-operator-r4.md: dopiski KOREKTA r5 w wierszu 40 tabeli W4 i w sekcji POZOSTAŁOŚĆ (pkt 1, 3).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/26-operator-r5.md: ten raport.
  Bez zmian w kodzie: summaryNum (hud.ts), pluralCountSelector.ts, locales/, i18n-web-divergence.json, i18n-parity.exceptions.json, expected-newgame-diffs.json, pozostałe repin-*.json.

ODPOWIEDZI NA USTALENIA FINAL CONTROL (pkt 1–7):

  1. [zarzut 1, fałszywa teza] PRZYJĘTE. Zdanie „stare: to samo” dla wejścia „1” było fałszywe. Pomiar @fluent/bundle na prawdziwych plikach locales/pl/ui-hud.ftl (baza: `git show 405177390:locales/pl/ui-hud.ftl`; cel: worktree), skrypt scratchpad/odm-r5/measure.mjs, klucz hd-podsumowanie-summary-surowcow, argument summaryNum = pluralCountSelector(Number(summary), summary):
       "3/5" → baza: „Podsumowanie: 3/5 surowców magazynowanych bez alertu (OK / wszystkie)”; cel: to samo (zgodne)
       "—"   → baza: „Podsumowanie: — surowców magazynowanych …”; cel: to samo (zgodne)
       "5"   → baza: „… 5 surowców magazynowanych …”; cel: to samo (zgodne)
       "1"   → baza: „… 1 surowców magazynowanych …”; cel: „… 1 surowiec magazynowany …” (RÓŻNI SIĘ: baza błędna, cel poprawny)
       "03"  → baza: „… 03 surowców magazynowanych …”; cel: to samo (zgodne)
     Wejście „1” jest nieosiągalne: producent main.ts:18770 zwraca `${surowceOk}/${surowceTotal}` albo „—”, więc tekst widoczny w grze jest identyczny z bazą. Zdanie poprawione w 24-obrona-r4.md (pozycja „1”) i w 22-operator-r4.md (POZOSTAŁOŚĆ). Kod bez zmian w tej poprawce.

  2. [K6, niezadeklarowana pozostałość] Rozstrzygnięcie:
     a) hd-utrzymanie-jednostek-utrzymani (locales/pl/ui-hud.ftl:19; wywołanie hud.ts:1025: `tx('hd-utrzymanie-jednostek-utrzymani', { utrzymanieJednos: String(signed(-x)) })`) NIE JEST na liście 55. Jest w klasie (c) z 14-operator-r2.md (PL, sekcja ANEKS, „pkt Pracy / Pieniądza / Nauki / Kultury (pkt niezmienne): … ui-hud.ftl:15–32”); zakres 15–32 obejmuje l.19. Powód techniczny: liczbę zarządza „pkt” (skrót niezmienny w każdej liczbie), a „Pieniądza” jest dopełniaczem zależnym od „pkt”, nie od liczby, więc reguła odmiany po liczbie na ten wiersz się nie stosuje. Pomiar: „Utrzymanie jednostek: −5 pkt Pieniądza” = baza. K6 dla tego klucza jest prawdziwe. Kod bez zmian.
     b) kcs-premiatrashandlo-handlu-aktywn (locales/pl/ui-city.ftl:181; k03-cards.ts:435) i k08d-handel-premiatrashandlo-handlu-aktywn (locales/pl/ui-city3.ftl:134; k08d-handel.ts:143): „+{ $premiaTrasHandlo } Handlu”. Powód, dla którego nie zmieniono: (i) nie są na liście 55 i ich wywołania nie są wywołaniami 55 pozycji (allowlista); (ii) wartość to Math.round(premiaTrasHandlowych), czyli 5% dochodu trasy sumowane per miasto (gra/src/game/trade-routes.ts:1670–1700), więc wartość 1 jest osiągalna po zaokrągleniu (nie zmierzone w tej rundzie); (iii) reguła masowych z dispatchu dla N = 1 daje mianownik („Handel”), a tekst daje „Handlu”, czyli to jest błąd. Klasyfikacja (c) w 14-operator-r2.md („rzeczownik masowy w dopełniaczu, poprawny dla każdej liczby”) była dla tych dwóch kluczy BŁĘDNA i jest tu korygowana. Pozostałość jawna: DO DECYZJI DZIAŁU (zmiana dwóch kluczy i dwóch wywołań poza listą, wybór formy dla 1).

  3. [W3, martwe NaN i dokumentacja] PRZYJĘTE. empireDetailPanel.ts: gałąź z edpl-glod-wojska-za-zywnosckarencja jest pod warunkiem glodZaTur (l.4069: zywnoscKarencjaZaTur != null && > 0), więc `?? Number.NaN` było martwe. Zastąpione przez `?? 0` z komentarzem (l.4144–4147). `?? 0` jest nieosiągalne i służy tylko typowi (MessageArgs = Record<string, FluentVariable>, bez undefined), tak jak w hud.ts (recruitCount). Wybór 0 zamiast NaN jest celowy; pomiar tego samego klucza:
       zywnoscKarencjaZ = 0 (wartość po `?? 0`): cel „Głód wojska za 0 tur” = baza (zgodne)
       zywnoscKarencjaZ = NaN (wartość dawnego `?? Number.NaN`): cel „Głód wojska za NaN tury” ≠ baza „za NaN tur” (dlatego NaN było zostawieniem różnicy, a nie „bezpiecznym” wyborem)
     Pozostałe ustalenie z FC, zmierzone: countNum w src/main.ts:362 (session-map-summary) przy NaN daje tekst identyczny z bazą: „Rust zwrócił mapę 168 × 120 (brak liczby kafli).” (baza = cel).
     Ledger/manifest: zmiana portu wymagała odnowienia wpisów PORT DOM (verify-repin-ui3-copies: niezgodnych 1 → 0; verify-repin-r4-exclusions: niezgodnych 2 → 0): repin-ui3-manifest.json portDomUI3C (sha/bytes), repin-r4-exclusions.json (portSha256/portBytes, onlyPortCount 147 → 151, komentarze 46 → 50, wyłączeń 951 → 955), verify-repin-r4-exclusions.test.mjs (951 → 955). Wpisy PORT DOM zaktualizowane po sprawdzeniu, że jedyne różnice to 4 nowe linie komentarza (klasa `komentarze`) i zmieniona linia nakładki.

  4. [D1, surowe liczby] Liczby różnic, mierzone tej rundzie (`node tools/dom-harness/run-repin-<h>.mjs --web-dir <export>`, uruchamiane z katalogu frontend-v2 celu i z eksportu bazy; logi scratchpad/odm-r5/logs/raw/). Uwaga: wynik zależy od pinu webu, który dany harness ustawia. Dla pinu 9b019a7d8 i 86d510c66 wyniki różnią się, więc są podane osobno:

     | harness | pin webu | baza 405177390 | cel (worktree) | RC baza / cel | uwagi |
     |---|---|---|---|---|---|
     | ui2c | 9b019a7d8 | 15 | 15 | 1 / 1 | ODMIANA cel: zamian 1503, zostawionych 2394, błędnych 0 |
     | ui2c | 86d510c66 (pin harness:newgame) | 562 | 560 | 1 / 1 | zgodne z wartościami FC (562 → 560) |
     | ui2f | 9b019a7d8 (uruchomienie samodzielne) | 99 | 118 | 1 / 1 | — |
     | ui2f | 86d510c66 (wewnątrz harness:newgame) | 105 (wartość FC, NIE powtórzona) | 124 (zmierzone) | — / 0 | bramka D2 |
     | ui3b | 9b019a7d8 | 37 (PIX 6) | 37 (PIX 6) | 1 / 1 | ODMIANA cel: 68 / 322 / 0 |
     | ui3c | 9b019a7d8 | 40 | 40 | 1 / 1 | ODMIANA cel: 36 / 52 / 0 |
     | ui3d | 9b019a7d8 | 0 | 0 | 0 / 0 | ODMIANA cel: 648 / 950 / 0 |

     Korekty do ustaleń FC: wartość „ui3b 0 → 0” jest błędna, ponieważ baza i cel dają 37 (potwierdza to log FC fc-r4-ui3b… z liczbą 37). Wartości 99 → 118 (ui2f, pin 9b) i 15 → 15 (ui2c, pin 9b) różnią się od wartości FC, bo FC i harness:newgame używają pinu 86d510c66; ui2c z pinem 86d510c66 daje 562 → 560, zgodnie z FC.
     Bramka D2: `npm run harness:newgame` RC 0: oczekiwane = 139 (ODMIANA_LICZEBNIKA = 12), known_bug = 6, nieoczekiwane = 0, nieaktualne = 0. Ten harness jest bramką wiążącą; liczby ui2c/ui3b/ui3c mają RC 1 także na bazie (stan istniejący, poza CI), czego ta runda nie zmienia.
     Wszystkie liczby z tabeli są zmierzone w tej rundzie, poza wartością 105 (FC).

  5. [K7, przed] Zastrzeżenie zapisane: „przed” dla panelu armii i panelu pracy to zrzut weba (pin 9b019a7d8, katalog scratchpad/odm-op-r3/png/r3e/ui2c/), a nie bazy 405177390, bo nie ma zrzutu bazowego tych ekranów. Literał webowy dla edpl-glod-wojska-za-zywnosckarencja to „Głód wojska za ${…} tur” (gra/src/ui/empireDetailPanel.ts:4083), a dla edpl-ulepszenia-utrzymanie-upkeep-p to „Ulepszenia (utrzymanie): −${…} Praca/turę z puli” (gra/src/ui/empireDetailPanel.ts:1221); zgodność tekstu bazy z webem dla tych kluczy wskazał FC i operator nie sprawdził jej osobno dla całego klucza. Brak portu 360x640 dla armii (port-panel-armia@360x640.png nie istnieje) zostaje jako zastrzeżenie.

  6. [znak ¤, poz. 13] Ustalenie zapisane, nic nie zmieniono. ¤ w porcie jest symbolem waluty ogólnej: src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:755 i :1001, diplomacyNegotiationModal.ts:336, diplomacyDealDisplay.ts:45 i :54; locales/pl/ui-diplomacy.ftl:145, :172, :173, :177 (i kolejne klucze tego pliku). KOREKTA ustalenia FC: w gra/src ¤ NIE jest nieobecny. Jest w 18 plikach tekstowych (114 wierszy), np. gra/src/ui/diplomacyTradeBasket.ts:61 („Pieniądze (¤)”), :683, :692, :698, :704. ¤ jest więc znakiem waluty także w webie, a nie literówką. Wiersz dddy-lacznie-turns-przez-turns2 (locales/pl/ui-panels2.ftl:197) z ¤ w środku zdania odpowiada webowemu zapisowi „{amt} ¤” (diplomacyDealDisplay.ts:45).

  7. [zarzut 3, atrybucja, DO DECYZJI ORKIESTRATORA] Commit tej rundy niesie wariant systemowy: „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” i „Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS”, tak jak 24-obrona-r4 (c02e91e53). Dispatch (dopisek D5, pkt D5: „nowe commity bez nazwy modelu”) i tekst zadania tej rundy wymagają wariantu „Co-Authored-By: Claude <noreply@anthropic.com>”. Konflikt zostaje do rozstrzygnięcia przez orkiestratora; jeśli wybierze wariant bez nazwy modelu, to jest amend TEGO commita, bez przepisywania wcześniejszych. Uwaga do dispatchu (nie do kodu): allowlista podaje src-tauri/frontend-v2/locales/…, a realne pliki są w korzeniu repo: locales/ (katalog src-tauri/frontend-v2/locales nie istnieje). K8 NIE WYKONANO (push przez dział). Katalogu runs/ FC nie czytał; poprawność tekstu raportów 22 i 24 (K6, K7, W4) została skorygowana w tej rundzie w miejscach wskazanych wyżej, nie przeczytana przez FC.

  K6 po rundzie 5 (przegląd locales/pl, pozycje poza listą 55 z ustaleniem 2): 55 pozycji listy bez zmian (K6 = 0 błędnych form dla kluczy z listy); poza listą: hd-utrzymanie-jednostek-utrzymani = poprawny (pkt niezmienne); kcs-premiatrashandlo-handlu-aktywn i k08d-handel-premiatrashandlo-handlu-aktywn = pozostałość jawna (DO DECYZJI DZIAŁU, zob. pkt 2b).

TESTY (worktree src-tauri/frontend-v2; logi scratchpad/odm-r5/logs/):
  - npm run check: RC 0 (verify-pin-copies: plików 426, niezgodnych 0; verify-repin-ui2-copies: niezgodnych 0; verify-repin-ui3-copies: pin 9b019a7d8, kopii 12, niezgodnych 0; verify-repin-r4-exclusions: plików 12, wyłączeń 955, niezgodnych 0). Przed poprawką ledgera check dawał RC 1 (ui3: 1 niezgodność; r4-exclusions: 2), naprawiono.
  - npm run typecheck: RC 0. npm run typecheck:harness: RC 0.
  - node --test wszystkich 47 plików *.test.mjs (find src tools): 370 testów, 370 pass, 0 fail, RC 0 (r4: 370 — bez zmian liczby testów; zmieniona wartość oczekiwana 951 → 955).
  - npm run test:i18n: RC 0.
  - npm run harness:i18n: RC 0, WYNIK PASS.
  - npm run harness:newgame: RC 0 (oczekiwane 139, known_bug 6, nieoczekiwane 0, nieaktualne 0; wewnątrz run-repin-ui2f: różnic 124, pageerror+console.error 0). Czas: 115 s (real), user 25 s.
  - Harnessy repin (Chromium, pin webu jak w tabeli pkt 4): ui2c, ui2f, ui3b, ui3c, ui3d (cel i baza), czasy 2–4 min każdy; obciążenie innych tematów, bez pomiaru CPU.
  - git diff --check: czysto.
  - Cargo: nie dotyczy (brak zmian w Rust), CARGO_TARGET_DIR nie powstał, nic do usunięcia.

BLOKADY:
  1. K8 (CI na gałęzi): NIE WYKONANO — po pushu przez dział.
  2. Atrybucja commita (pkt 7): DO DECYZJI ORKIESTRATORA (wariant systemowy z nazwą modelu vs dispatch bez nazwy modelu).
  3. Pozostałość K6 poza listą 55: „+{ $premiaTrasHandlo } Handlu” w dwóch kluczach (pkt 2b): DO DECYZJI DZIAŁU; dla N = 1 reguła masowa daje mianownik, tekst daje dopełniacz.
  4. Liczby D1 zależą od pinu webu (9b019a7d8 vs 86d510c66); oba zestawy zmierzone i opisane w pkt 4; wartość bazowa 105 dla ui2f (pin 86) pochodzi z FC i nie została powtórzona.
  Brak innych blokad technicznych.

RUNDY: 5/5 (ostatnia dozwolona runda; po tym werdykcie kolejny FAIL → LIMIT-5-EXCEEDED z decyzją wymaganą od właściciela).
NASTĘPNY KROK: Evaluator (runda 5) i Final Control z tym samym ID, na commit tej rundy; decyzja orkiestratora o trailerze (pkt 7); integracja i push wyłącznie po osobnej autoryzacji. Operator nie integruje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO
