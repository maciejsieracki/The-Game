STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 4/5 (poprawka po ustaleniach Final Control z rundy 3, punkty W1–W5 z dopisku działu; dispatch obowiązuje)
BAZA: 405177390124736a008977205162a0d75717f170 (ta sama co w dispatchu); punkt startu tej rundy: dfbb94204

ZMIANY/COMMIT:
  Gałąź claude-wip/d5-odmiana-reszta, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-reszta. Commit rundy 4: SHA w polu commit odpowiedzi (`git log -1`). Nie pushowano, nie tworzono PR, nie mergowano, gra/ nietknięte, Rust nietknięty, Cargo nie uruchamiano (brak zmian w Rust; CARGO_TARGET_DIR nie powstał).
  Allowlista (pliki zmienione w tej rundzie; ścieżki locales/ są w korzeniu repo, nie w src-tauri/frontend-v2/locales — tak jak wskazują CI i testy):
  - locales/pl/ui-city.ftl, locales/pl/ui-city3.ftl (W1: other „osób” dla 4 kluczy; W2: przywrócenie 2 kluczy gainslots do bazy),
  - locales/en/ui-city.ftl, locales/en/ui-city3.ftl (W2: przywrócenie 2 kluczy gainslots do bazy),
  - src-tauri/frontend-v2/src/ui/pluralCountSelector.ts (NOWY, wspólny pomocnik: `pluralCountSelector(n, shown)`),
  - src-tauri/frontend-v2/src/ui/cityPanel/k04c-wyzywienie.ts, k04d-zycie.ts, k08e-karty-a.ts, k08e-magazyn.ts (W1: selektor przez pomocnik; import),
  - src-tauri/frontend-v2/src/ui/cityPanel/k03-cards.ts (W2: wywołanie kcs-gainslots wraca do stanu bazy),
  - src-tauri/frontend-v2/tools/i18n-web-divergence.json (W1: other „osób” w 4 wpisach kind:"plural"; W2: usunięte 2 wpisy gainslots),
  - src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs (K1/K4: 53 klucze; wiersze gainslots usunięte; wiersze W1 bez ułamka, `fraction: false`),
  - src-tauri/frontend-v2/tools/i18n-plural-call.test.mjs (K2: reguła formatera + mutacje W1/W5, 53 klucze),
  - src-tauri/frontend-v2/tools/i18n-plural-odmiana-formatery.test.mjs (NOWY: K1 W5 na prawdziwych formaterach z src/ + kontrola W3),
  - src-tauri/frontend-v2/tools/i18n-plural.test.mjs i tools/dom-harness/plural-variants.test.mjs (liczba wpisów plural 52 → 50 po W2),
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/22-operator-r4.md (ten raport).
  Bez zmian: gra/, Rust, workflow, i18n-parity.exceptions.json, repin-*.json, manifesty, expected-newgame-diffs.json.

ODSTĘPSTWO OD LISTY (W2, jawnie, z powodem): poz. 49–50 (kcs-gainslots-obywatela-t-gainpeop, k08e-magazyn-gainslots-obywatela-t-gainpeop) wracają do stanu bazy w pl i en, łącznie z wywołaniami (k03-cards.ts:88, k08e-magazyn.ts:70) i wpisami kind:"plural". Powód: fmtDecPl zawsze daje dwa miejsca po przecinku („+1,00”), więc forma wg liczby dla „obywatela/t” nie jest poprawna; baza pokazuje „obywatela/t” dla każdej liczby, tak jak dotąd. Weryfikacja: `git diff 405177390 -- locales/…/ui-city*.ftl` i `k03-cards.ts`, `k08e-magazyn.ts` nie pokazują żadnej różnicy dla tych kluczy. Lista: 55 → 53 kluczy z selektorem.

WYNIKI NA KAŻDY PUNKT Z DISPATCHU RUNDY 4:

  W1 (regresja „1,2 tys. osoby”) — ZROBIONE. Nowy pomocnik src/ui/pluralCountSelector.ts: `shown === String(n) ? n : shown`. Przy skrócie selektorem jest napis, którego Fluent nie dopasowuje do żadnej kategorii (zmierzone: wybiera *[other]). Zmienione 4 wywołania (k04c-wyzywienie.ts:65, k04d-zycie.ts:139, k08e-karty-a.ts:167, k08e-magazyn.ts:123 i :386). *[other] = „osób” w 4 kluczach (pl ftl i JSON). Zwykła liczba (String(n) = napis) zachowuje formę z liczby: 2 → osoby, 22 → osoby, 5 → osób, 1 → osoba.

  W2 (regresja „+1,00 obywatel”) — ZROBIONE jako przywrócenie do bazy (patrz ODSTĘPSTWO powyżej).

  W3 (brak wartości NaN) — SPRAWDZONE, bez zmiany kodu:
    - session-map-summary (main.ts:358): countNum = NaN, gdy brak tileCount → Fluent bierze *[other] „kafli”, napis „brak liczby”. Tekst: „Rust zwrócił mapę 168 × 120 (brak liczby kafli).” = baza (test w i18n-plural-odmiana-formatery.test.mjs).
    - hd-manpower-rekrfull-mozesz-zwerb (hud.ts:1527): recruitCount jest zawsze liczbą całkowitą ≥ 0 (fallback 0 w hud.ts:1523), więc `?? Number.NaN` jest nieosiągalne. Przy 0 forma „pełnych jednostek” = baza (test).
    - edpl-glod-wojska-za-zywnosckarencja (empireDetailPanel.ts:4144): gałąź działa tylko przy zywnoscKarencjaZaTur > 0 (warunek glodZaTur w :4069). NaN jest nieosiągalne. Gdyby wystąpiło, forma byłaby „tury” zamiast bazowego „tur” — zapisane jako nieosiągalne, nie naprawiane.

  W4 (przegląd 55 wywołań) — ZROBIONE, tabela niżej. Wynik: po zmianach każde wywołanie ma napis = String(liczby sterującej) albo selektor, który daje tę samą formę co baza. Wyjątki: W1 (4 klucze, naprawione), W2 (2 klucze, przywrócone do bazy), hd-podsumowanie (patrz pozostałość).

  W5 (testy na prawdziwych formaterach i strażnik) — ZROBIONE:
    - K1 (tools/i18n-plural-odmiana-formatery.test.mjs): dla 4 kluczy W1 napisy z prawdziwych formaterów src/ (formatManpowerK z cityPanel/k03-cards.ts, formatManpowerCompact z cityPanel/k-ui3e-web.ts) dla 1, 2, 5, 22, 999, 1000, 1234, 1532, 12003, 1500000. Oczekiwane teksty wpisane ręcznie; PASS 4/4 (w tym kontrola starej formy: 1234 bez pomocnika → „osoby”).
    - K2 (tools/i18n-plural-call.test.mjs): reguła formatera — gdy napis to String(E), E jest wywołaniem, selektor musi być tym samym wyrażeniem albo pluralCountSelector(_, E). Mutacja: cofnięcie pluralCountSelector w k04c-wyzywienie.ts → czerwony (test „K2 mutacja (W1/W5)”). Kontrole poprawnych form: PASS. Wszystkie wywołania w src/: 0 naruszeń.

  Dodatkowo (korekta obrony r4): pozostałość K7 z rundy 3 jest zamknięta trzecim zrzutem (kreator, zob. 24-obrona-r4.md).

TABELA W4 (55 pozycji z listy; kolumny: klucz; napis (wywołanie src); wartość sterująca; zgodne; co zrobiono):
  | # | klucz | napis (src) | sterujące | zgodne | co zrobiono |
  |---|---|---|---|---|---|
  | 1 | ng-matrix-note | String(parameterCount) | parameterCount | tak | — |
  | 2 | ng-city-limit-opt | count 10/15/20 | Number(count) | tak | — |
  | 3 | session-map-summary | String(tileCount) lub „brak liczby” | tileCount lub NaN | tak (NaN → other = baza, W3) | sprawdzone |
  | 4 | save-saved | String(bytes) | bytes | tak | — |
  | 5 | ttvw-rate-tur-przy-rate2 | String(max(1,ceil(r/rate))) | to samo wyrażenie | tak | — |
  | 6 | kcs-gainslots-obywatela-t-gainpeop | String(fmtDecPl(gainSlots)) „1,00” | gainSlots | nie (przecinek 2 miejsca) | W2: przywrócone do bazy |
  | 7 | kcs-trasy-handlowe-z-budynkiem | String(aktywneTrasyCount) | aktywneTrasyCount | tak | — |
  | 8 | k04b-queue-kup-natychmiast-za-goldkoszt | String(goldKoszt) | goldKoszt | tak | — |
  | 9 | k04b-queue-dodaj-do-kolejki-koszt | String(item.koszt) | item.koszt | tak | — |
  | 10 | k04c-kultura-borderradius-pierscieni | String(borderRadius) | borderRadius | tak | — |
  | 11 | k04c-wyzywienie-ludnoscabsolutna-osob | String(formatManpowerK(x)) | x | nie (skrót) | W1: pluralCountSelector |
  | 12 | k04d-kultura-borderradius-pierscieni-wokol | String(borderRadius) | borderRadius | tak | — |
  | 13 | k04d-zycie-osobrazem-osob | String(formatManpowerK(x)) | x | nie (skrót) | W1: pluralCountSelector |
  | 14 | k04d-zycie-max-popcapaktualny-mieszkancow | String(popCapAktualny) | popCapAktualny | tak | — |
  | 15 | k05b-karty-koszt-koszt-pracy | String(koszt) | koszt | tak | — |
  | 16 | k06b-garnizon-odfortyfikuj-wszystkie-hiddenc | String(hiddenCount) | hiddenCount | tak | — |
  | 17 | k06b-garnizon-borderr-pierscien-e-poza | String(borderR) | borderR | tak | — |
  | 18 | k06b-garnizon-total-pol-roboczy-kultura | String(total) | total | tak | — |
  | 19 | k06b-jednostki-zapas-calej-cywilizacji-pool | String(pool) | pool | tak | — |
  | 20 | k06b-kolejki-szacunek-przy-pracabudynki-pra | String(pracaBudynki) | pracaBudynki | tak | — |
  | 21 | k06b-kolejki-sam-budynek-owneta-owneta2 | String(pracaBudynki) (+ ownEta, ownEta2 bez selektora) | pracaBudynki | tak | — |
  | 22 | k07b-p1-grozi-bunt-revoltgraceremai-tu | String(revoltGraceRemaining) | to samo | tak | — |
  | 23 | k07b-p1-pelny-zasieg-borderr-pol | String(wyrażenie) | to samo wyrażenie | tak | — |
  | 24 | k07b-p1-pelny-zasieg-total-pol | String(total) | total | tak | — |
  | 25 | k07b-p2-wgraj-nazwa-budynki-pozycji | String(budynki.length) | budynki.length | tak | — |
  | 26 | k08d-handel-trasy-handlowe-z-budynkiem | String(aktywneTrasyCount) | aktywneTrasyCount | tak | — |
  | 27 | k08e-karty-a-osobrazem-osob | String(formatManpowerCompact(x)) | x | nie (skrót) | W1: pluralCountSelector |
  | 28 | k08e-karty-a-max-popcapaktualny-mieszkancow | String(popCapAktualny) | popCapAktualny | tak | — |
  | 29 | k08e-karty-b-borderradius-pierscieni-wokol | String(borderRadius) | Number(borderRadius) | tak (liczba) | — |
  | 30 | k08e-magazyn-gainslots-obywatela-t-gainpeop | String(fmtDecPl(gainSlots)) | gainSlots | nie (przecinek) | W2: przywrócone do bazy |
  | 31 | k08e-magazyn-osobrazem-osob (2 wywołania: :123, :386) | String(formatManpowerCompact(x)) | x | nie (skrót) | W1: oba wywołania pluralCountSelector |
  | 32 | dtbt-wybierz-czas-umowy-od (2 wywołania) | String(maxTurns) | maxTurns | tak | — |
  | 33 | edpl-ulepszenia-utrzymanie-upkeep-p (2 wywołania) | String(Math.round(upkeep)) / String(upkeep) | Math.round(upkeep) / upkeep (upkeep już zaokrąglone w :1412) | tak | — |
  | 34 | edpl-auto-ulepszenia-ai-gracz | String(koszt) | koszt | tak | — |
  | 35 | edpl-cuda-na-mapie-cudakoszt | String(cudaKoszt) | cudaKoszt | tak | — |
  | 36 | edpl-pracy-tax-podatku | String(tax) | tax | tak | — |
  | 37 | edpl-pozostala-pula-n-pracy (n, taxRate) | String(max), String(taxRate) | max, taxRate | tak | — |
  | 38 | edpl-zamienic-amount-pracy-na (amount, tax) | String(amount), String(tax) | amount, tax | tak | — |
  | 39 | edpl-z-citizenrescount-surowcow-wym | String(citizenResCount) | citizenResCount | tak | — |
  | 40 | edpl-glod-wojska-za-zywnosckarencja | String(zywnoscKarencjaZaTur) | zywnoscKarencjaZaTur ?? NaN | tak w osiągalnym zakresie (> 0) | W3: NaN nieosiągalne; korekta r5: `?? Number.NaN` zastąpione `?? 0` (zob. 26-operator-r5.md) |
  | 41 | edpl-prog-i-t-kultury | String(t) | t | tak | — |
  | 42 | err-field-power-count | String(requestedIds.length) | requestedIds.length | tak | — |
  | 43 | hd-mozna-zwerbowac-rekrutekw-peln | String(rekrutEkw) | rekrutEkw (liczba, `?? 0`) | tak | — |
  | 44 | hd-duza-liczba-osiedla-miast | String(osiedla) | osiedla | tak | — |
  | 45 | hd-duza-liczba-ludnosc-obywateli | String(ludnosc) | ludnosc | tak | — |
  | 46 | hd-duza-liczba-stock-wiernych | String(stock) | stock | tak | — |
  | 47 | hd-podsumowanie-summary-surowcow | String(summary) (string) | pluralCountSelector(Number(summary), summary) | tak (korekta obrony r4: napis nie-kanoniczny → *[other] = baza) | ZMIENIONO w obronie r4 (hud.ts:1230), patrz 24-obrona-r4.md |
  | 48 | hd-brutto-income-pkt-pieniadza | String(routes) | routes | tak | — |
  | 49 | hd-koszt-jednej-jednostki-kosztje | String(kosztJednostki) | kosztJednostki | tak | — |
  | 50 | hd-manpower-rekrfull-mozesz-zwerb | String(recruitCount) | recruitCount (zawsze liczba) | tak | W3: sprawdzone (0 → „pełnych”) |
  | 51 | urc-buy-many | String(quantity) | quantity | tak | — |
  | 52 | bmhd-zywnosc-powstaje-tylko-na | String(waitingHexes) | waitingHexes | tak | — |
  | 53 | dddy-lacznie-turns-przez-turns2 | String(turns) | turns | tak | — |
  | 54 | dddy-lacznie-turns-label-przez | String(turns) | turns | tak | — |
  | 55 | dddy-wymiana-co-ture-przez | String(turns) | turns | tak | — |

  POZOSTAŁOŚĆ w W4 (poz. 47): ZAMKNIĘTA w obronie r4 (zarzut 1 Evaluatora). Sterujący argument `summaryNum` przechodzi przez `pluralCountSelector(Number(summary), summary)`; dla napisów „x/y” i „—” daje napis, więc Fluent wybiera *[other] (tekst bazy). Blokada „manifest PORT-D poza zakresem” była błędna: wpis PORT-D hud.ts jest w allowliście i został zaktualizowany (tools/repin-ui3-manifest.json, edits + sha/bytes), a bramki repin zielone. Przykład „03” nie jest osiągalny z producenta; po zmianie i tak daje formę bazy. KOREKTA r5: dla wejścia „1” (niedostępnego z producenta) baza daje „1 surowców magazynowanych”, a cel „1 surowiec magazynowany”; to jest poprawka, nie zgodność (poprzednie „stare: to samo” dla „1” było fałszywe). Zob. 26-operator-r5.md.

ODKRYCIA (informacyjnie, poza zakresem):
  - Formater skrótu k03-cards.ts:51 składa liczbę przez konkatenację JS: 1234 → „1.2 tys.” (kropka), a nie „1,2 tys.” z dispatchu. Napis jest taki sam jak na bazie (K3: zapis liczby bez zmian).
  - Dla ułamka (1,5) forma „osób” (*[other]) byłaby gramatycznie błędna, ale te 4 klucze dostają tylko liczby całkowite (formatery zwracają całkowite lub skrót), więc w testach ułamek pominięto (`fraction: false`), zgodnie z zapisem K1 „ułamka tam, gdzie wywołanie go dopuszcza”.

TESTY:
  - npm run check: RC=0 (verify-pin-copies 426/0; verify-repin-ui2-copies 0; verify-repin-ui3-copies 0; verify-repin-r4-exclusions 0 niezgodnych).
  - node --test wszystkich *.test.mjs (przepis z frontend-v2.yml, 47 plików): 370 testów, 370 pass, 0 fail (r3: 46 plików, 360 testów).
    Nowe testy: formatery (6), K2 (3 nowe: mutacja W1, dwie kontrole), K1/K4 53 klucze; poprzednie 52→50 (plural-variants, i18n-plural).
  - npm run test:i18n: RC=0.
  - npm run harness:i18n: RC=0. npm run typecheck:harness: RC=0. npm run harness:i18n:mutate: RC=0 (68 s).
  - npm run typecheck: RC=0 (po ostatniej zmianie kodu ponownie).
  - npm run harness:mapa-duza: RC=0 (consoleErrors 0; clickMismatches 0).
  - npm run harness:newgame: RC=0 — oczekiwane=139 (ODMIANA_LICZEBNIKA=12), known_bug=6, nieoczekiwane=0, nieaktualne=0 (jak r3).
  - Harnessy repin (Chromium, --web-dir na web 9b019a7d; wynik liczby różnic jak baza):
    | harness | różnic | baza | PIX | ODMIANA zamian/zostawionych/błędnych | RC |
    | ui2c | 15 | 15 | 3 PIX tekstu odmiany (lista jawna, jak r3) | 1503 / 2394 / 0 | 1 (exit = diffs>0, jak baza) |
    | ui3b | 37 | 37 | 6 PIX (jak baza +6) | 68 / 322 / 0 | 1 (jak baza) |
    | ui3c | 40 | 40 | 0 | 36 / 52 / 0 | 1 (jak baza) |
    | ui3d | 0 | 0 | 0 | 648 / 950 / 0 | 0 |
    Wartości 15/37/40/0 zgodne z dispatchem. Odmiana: zero błędnych form we wszystkich czterech.
  - Dowód K2/W5 przeciw samooszukiwaniu: oczekiwane teksty K1 wpisane ręcznie (formatery: „1.2 tys.”, „1,2k” itd. wypisane z reguł kodu, nie z wyniku testu).
  - Cargo: nie uruchamiano (brak zmian w Rust). CARGO_TARGET_DIR nie powstał, nic do usunięcia.
  - Czas: harness:newgame 105 s, ui3b 166 s (obciążenie innych tematów), bez pomiaru czasu CPU.
  - K7/D3 (korekta obrony r4, zarzut 2): ZAMKNIĘTE trzema miejscami: panel armii i panel pracy (zrzuty r3 w /tmp/claude-0/s/978716030049/scratchpad/odm-op-r3/png/r3e/ui2c/: port-panel-armia@1280x720, port-panel-praca@1280x720 i @360x640; web-panel-armia i web-panel-praca, 1280x720 i 360x640; port-panel-armia@360x640 brak) oraz kreator nowej gry, krok 3 (przed: k7c/png-base/, po: k7c/png/, 1280x720 i 360x640; „93 wskaźników” → „93 wskaźniki”). Pełne ścieżki w 24-obrona-r4.md. Wcześniejsze stwierdzenie „trzeciego zrzutu nie ma” było błędne.
  - K8 (CI na gałęzi): NIE WYKONANO — po pushu przez dział.

ATRYBUCJA (informacja dla orkiestratora): dispatch wymaga trailera „Co-Authored-By: Claude <noreply@anthropic.com>”. Commit niesie wymagane przez system linie: „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” i „Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS”. Rozstrzygnięcie do orkiestratora; zmiana trailera wymaga przepisania commitu.

BLOKADY:
  1. Brak decyzji właściciela w tej rundzie (W1–W5 nie wymagają). Korekta obrony r4: K7 zamknięte trzema zrzutami; hd-podsumowanie zmienione (PORT-D zaktualizowany). Brak otwartych pozostałości poza K8 i decyzją atrybucji (zarzut 3).
  2. K8 (CI): po pushu przez dział.

RUNDY: 4/5 (runda 4 zużyta; 1 runda pozostaje).
NASTĘPNY KROK: Evaluator (runda 4) na commit tej rundy: sprawdzić W1–W5 wg tabeli powyżej; zdecydować o trailerze i o K7. Operator nie integruje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO

KOREKTA OBRONY r4 (2026-12-23, zarzuty 2, 5 Evaluatora):
  - K6 (przegląd locales/pl, grep „{ $x } litera”, 159 trafień): trafienia z selektorem liczby (`{ $n -> [one] … }`) i etykiety tekstowe/skróty („jedn.”, „pkt”, „szt.”, „os.”, „mieszk.”, „cyw.”) są poprawne. Lista pozostałych błędnych form dla liczby w zakresie 55 pozycji = 0. Jawna pozostałość POZA listą 55 (bez selektora, nie zmieniano, do decyzji działu): „+{ $premiaTrasHandlo } Handlu” w ui-city3.ftl:134 (k08d-handel-premiatrashandlo-handlu-aktywn) i ui-city.ftl:181 (kcs-premiatrashandlo-handlu-aktywn); przy 1 reguła masowa dawałaby mianownik, a ta forma nie jest w tabeli operatora.
