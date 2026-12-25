STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan 1ac12f3d72d7e5d580a0d468c8b6aa99097047e5 (gałąź claude-wip/d5-en-przeglad-2). Merge-base z bazą 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba = 772bb221 (zgodne). Zakres od bazy: 24 pliki poza runs/ (locales/en 13, locales/pl/ui-empire.ftl, src-tauri/frontend-v2/src 4 pliki, src-tauri/frontend-v2/tools 6 plików) oraz 5 plików runs/. Brak zmian w gra/, rust-port/ i workflow. Worktree przeglądu: /tmp/claude-0/s/978716030049/scratchpad/fc-1-EN-PRZEGLAD-2-20261224-r1 (usunięty po pomiarach).
TESTY: (wszystkie na 1ac12f3d7, w worktree FC; wyniki faktyczne)
  - npm ci w src-tauri/frontend-v2: OK.
  - typecheck (tsc --noEmit): RC 0. typecheck:harness: RC 0.
  - check: RC 0 (verify-repin-r4-exclusions plików 33, wyłączeń 2296, niezgodnych 0; verify-repin-ui3-copies niezgodnych 0; verify-port-completeness bez_wpisu 0).
  - test:i18n: RC 0.
  - harness:i18n: RC 0 (WYNIK PASS). harness:i18n:mutate: RC 0 (mutanty czerwone zgodnie z oczekiwaniem). harness:newgame: RC 0.
  - node --test wszystkich 80 *.test.mjs z src/ i tools/ (lista jak w CI frontend-v2.yml): tests 735, pass 734, fail 0, skipped 1.
  - harness:repin-ui2c: RC 0 (wektorów 752, różnic 0). harness:repin-ui3b: RC 0 (różnic 0). harness:repin-ui3c: RC 0 (przypadków 696, PIX różnych 0, różnic 0). harness:repin-ui3d: RC 0 (różnic 0). Web: git archive 9b019a7d8 gra/src gra/data, poza repo; ui3c z --web-dir i --tmp-dir.
  - cargo +1.100.1 test --locked w rust-port/i18n (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0): RC 0, tests/i18n.rs 6 passed. Katalog .target usunięty.
  - git diff --check (zakres i worktree): RC 0.
  - tools/i18n/check-new-code-en.mjs --mode error --base 772bb221: RC 1, 10 trafień (patrz ustalenie 1).
BLOKADY: Brak blokad technicznych. Ustalenia 1–5 wymagają naprawy w kolejnej rundzie. Pozycje poza zakresem pomiaru FC wymienione w sekcji „Nie mierzone”.
RUNDY: 1/5. Ostatni werdykt: FAIL (defenseNeeded = true).
NASTĘPNY KROK: Operator r2 na tym samym ID naprawia ustalenia 1–5; potem Evaluator r2 i Final Control r2 na nowym stanie commita. Sprawdzić przy okazji, czy tezy odpowiedzi zarzutów 2, 4, 7 i 9 pokrywają się z faktycznym stanem repo.
DEPLOY/PUSH: NIE WYKONANO

## 1. Werdykt

FAIL. Powód: bramka check-new-code-en jest czerwona (10 trafień), a odpowiedź na zarzut 7 podaje „0 trafień” (teza fałszywa). Dodatkowo P3 nie jest spełnione dla „+N handel”: wpis odstępstwa został usunięty, a uzasadnienie „K4 wymaga numeru zgłoszenia” jest w części błędne (K4 pomija wpisy kind „plural”). Pozostałe ustalenia są mniejsze, ale wymagają poprawki przed integracją.

Zweryfikowane i przyjęte: pokrycie tsv (P1), odmiana „budynków” i aria-label mapy (P3), harness ui3c RC 0, SP zamiast „Science pts”, przywrócenie repin-r4-exclusions i manifestów do bazy, wyjątek unit(s), usunięcie polskich literałów z kodu i allowlisty, cargo 6/6.

## 2. Tabela kryteriów końca (K1)

Źródło kryteriów: dispatch (P1–P7, bramki, reguła przeciw samooszukiwaniu) oraz wymienione w dispatchu bramki. Dopisków rund w pliku 00-dispatch.md na gałęzi nie ma (sprawdzone: plik kończy się sekcją GRANICE).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| P1: tsv ma wiersz dla każdego klucza locales/pl i locales/en/data.ftl | Klucze PL (locales/pl/*.ftl, klucz = ^klucz =): 4698; data.ftl: 362. Wiersze tsv (bez nagłówka): 5060, unikalne pary (plik,klucz): 5060, brakujących: 0, nadliczbowych: 0, duplikatów: 0. | spełnione |
| P1: liczby na plik i ocena w raporcie | Raport 13 nie istnieje. Katalog raportów (10/11/12) nie był czytany zgodnie z zakazem zadania. Liczby na plik zgodne z tsv (cut -f1 | sort | uniq -c). | nie mierzone (poza zakresem; patrz sekcja 4) |
| P2: poprawione błędy sensu, urwane zdania, złe terminy | Wiersze ocenione jako błąd sensu/terminu/odmiany/skrót PL: 33. Porównanie EN_po z locales/en: 31 zgodnych (2 „niezgodności” to tylko zapis cudzysłowu w tsv: {""} vs {""""}). Niepoprawione: newgame.ftl ng-city-limit-hint (błąd sensu), ui-cards.ftl spr-nie-udalo-sie-odswiezyc (OTWARTE). | niespełnione (ustalenia 3, 4) |
| P2: urwane zdania | Heurystyka EN: koniec na spójnik/przyimek oraz kontrola wieloliniowych wartości Fluent. Cztery podejrzane klucze (k04c-kultura-*, k04c-porzadek-przesun-suwak-*) to składane fragmenty zdań, nie urwane zdania. Wierszy kategorii „urwane zdanie” w tsv: 0. | spełnione (w zakresie pomiaru) |
| P2: sztywne, ale poprawne nie przepisane | 36 wierszy „sztywne, ale poprawne”; porównanie EN z bazą 772bb221: 0 zmienionych. | spełnione |
| P2: lista do 30 najgorszych „sztywnych” | Lista w raporcie; raport nie czytany. | nie mierzone |
| P3: „+N handel” (edpl-handel-handel) odmiana albo zapisane odstępstwo | locales/pl/ui-empire.ftl:55 nadal „+{ $handel } handel” (bez zmian względem bazy). Brak wpisu w tools/i18n-web-divergence.json. Zgodność z webem potwierdzona: gra/src/ui/empireDetailPanel.ts `+${handel} handel` (07d2fbd72). | niespełnione (ustalenie 2) |
| P3: „1 budynki” (edpl-budynki) odmiana istniejącym mechanizmem | locales/pl/ui-empire.ftl: edpl-budynki-licznik z selektorem countNum ([one] budynek, [few] budynki, [many]/[other] budynków); EN [one]/[other]. harness:repin-ui3c emp: 43 przypadki, błędnych form 0; i18n-plural-odmiana zielony. | spełnione |
| P3: aria-label mapy przez t() | visibleMapSvg.ts bez aria-label; main.ts:552 `svg.setAttribute('aria-label', t('session-map-aria', …))`; visibleMapSvg.test.mjs zielony. Nowy komentarz w visibleMapSvg.ts:22 jest po polsku (ustalenie 1). | spełnione (kod); komentarz niespełniony |
| P4: zmienne, znaczniki, liczba form bez zmian | test:i18n RC 0; node --test 734 pass / 0 fail; harness:i18n RC 0. | spełnione |
| P4: PL zmienia się tylko dla przykładów z P3 (albo zgodnie z webem/opisane) | git diff 772bb221 HEAD -- locales/pl: wyłącznie locales/pl/ui-empire.ftl (edpl-budynki → edpl-budynki-licznik). | spełnione |
| P5: słowniczek ok. 40 pojęć (PL, EN, odrzucone warianty) | Sekcja w raporcie; raport nie czytany. | nie mierzone |
| P5: jedna nazwa na pojęcie w EN (zgodność użycia) | „Science pts” w locales/en: 0 trafień. Epoka = „Era” w spr-epoka, ttvw-epoka, tdne-awans-do-epoki itd., ale „age” pozostaje w ttvw-awans-epoki (ui-cards.ftl:119), ttvw-scroll-zoom-przeciagnij-pan (ui-cards.ftl:174), ttvw-wymaga-wczesniejszych-badan-ep (ui-cards.ftl:124, „in this age”), shhd-brak-dostepnych-technologii-w (ui-panels2.ftl:248). Trzy z tych wierszy są w tsv ocenione jako „dobrze”. | niespełnione (ustalenie 4) |
| P6: strażnik pisowni z poz. 26 zielony | tools/i18n/check-new-code-en.mjs --mode error --base 772bb221: RC 1, 10 trafień (ustalenie 1). | niespełnione |
| P6: pozostałe testy i18n zielone; oczekiwane teksty w testach/harnessach/manifestach zaktualizowane | Patrz TESTY (wszystkie RC 0; node --test 734 pass). | spełnione |
| P7: przebieg CI po pushu | Push zakazany w tym etapie; zadanie wskazuje NIE WYKONANO. | nie mierzone (poza zakresem FC) |
| Bramka: git diff --check | RC 0 (zakres i worktree). | spełnione |
| Bramka: cargo +1.100.1 test --locked (rust-port/i18n) | RC 0, 6 passed. | spełnione |
| Granice: brak zmian w gra/, Rust, workflow | git diff --stat 772bb221 HEAD: brak ścieżek gra/, rust-port/, .github/. | spełnione |
| Granice: repin-r4-exclusions, manifest i allowlisty wrócone do bazy | git diff 772bb221 HEAD: brak zmian w tools/repin-r4-exclusions.json, tools/repin-ui3-manifest.json, tools/i18n/*, src/i18n Values; verify-repin-r4-exclusions: 2296 wyłączeń, 0 niezgodnych. | spełnione |

## 3. Ustalenia do naprawy (numerowane)

1. [bramka check-new-code-en: 10 trafień, RC 1; zarzut 7 i odpowiedź „0 trafień” są fałszywe] Naprawić:
   - src-tauri/frontend-v2/src/rendering/visibleMapSvg.ts:22 — komentarz po polsku („etykietę”). Dispatch wymaga komentarzy po angielsku; odpowiedź na zarzut 9 tego nie ujęła.
   - src-tauri/frontend-v2/tools/dom-harness/plural-variants.test.mjs:52 (nazwa testu „modułu”) i :53 (literał „wpisów”).
   - src-tauri/frontend-v2/tools/i18n-plural-call.test.mjs:117 (nazwa testu „ręcznie”).
   - src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs:366 (literał „budynków”), :370 (nazwa testu „budynków”), :371 („przywrócone”), :372 („są”), :382 (nazwa testu „pełny”).
   - src-tauri/frontend-v2/tools/i18n-plural.test.mjs:159 (nazwa testu „wpisów”).
   Nazwy testów i komentarze po angielsku. Polskie literały oczekiwanego tekstu zostają tylko z markerem `i18n-allow: <powód>` na tej samej linii (mechanizm checkera, linie 143–145 i 1095–1097). Alternatywnie zmienić test tak, by nie wpisywał polskich znaków w nową linię.
   Po poprawce: `node tools/i18n/check-new-code-en.mjs --mode error --base 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba` ma dać 0 trafień (RC 0), a `node --test` dla zmienionych plików ma być zielony.

2. [P3, „+N handel”] locales/pl/ui-empire.ftl:55 (edpl-handel-handel) nadal bez odmiany; odpowiedź na zarzut 4 podaje „zapisane odstępstwo”, ale wpis został usunięty (diff tools/i18n-web-divergence.json zawiera tylko budynki). Teza „K4 przyjmuje tylko wpisy z numerem zgłoszenia” jest błędna w części: i18n-ticket-number.test.mjs:131 ma `if (d.kind === 'plural') continue;`, więc wpisy plural są zwolnione z testu numeru zgłoszenia (wpis edpl-budynki-licznik przechodzi). Zwykły wpis niepluralny wymaga w webValue numeru zgłoszenia lub skrótu P-A (linia 143), dlatego wybrać kind „plural”.
   Poprawka: PL z odmianą po liczbie (np. selektor po $handel, albo forma „z handlu” z selektorem) + wpis kind „plural” w tools/i18n-web-divergence.json z numerem zgłoszenia R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224 w reason (≥40 znaków, wartość różna od webValue „+{ $handel } handel”). Zaktualizować liczby w testach: plural-variants.test.mjs:53 i i18n-plural.test.mjs:159 („wpisów plural jest 53”). Wybór formy PL to decyzja tłumacza, nie właściciela; web nie wymusza tej formy, a P3 wymaga odmiany.
   Po poprawce: test:i18n, node --test dla i18n-plural*, harness:repin-ui3c RC 0, harness:i18n RC 0.

3. [P2, sens; błędna klasyfikacja] locales/pl/newgame.ftl:150 (ng-city-limit-hint) zawiera fragment „/ EN: base limit for founded cities …”. Tsv oznacza to jako błąd sensu i „decyzja właściciela”. Fragment jest jednak także w webie (gra/src/ui/newGameFlow.ts:1808, pin 07d2fbd72 i 9b019a7d8), więc to defekt tekstu odziedziczony z weba, nie decyzja właściciela. Kind „plural” nie pasuje, a niepluralny wpis odstępstwa bez numeru zgłoszenia nie przejdzie K4.
   Poprawka: albo odstępstwo z numerem zgłoszenia i uzasadnieniem (ścieżka jak w pkt 2), albo wpis „otwarte” z odniesieniem do pliku w webie i identyfikatorem następnego tematu, bez etykiety „decyzja właściciela”. Usunąć też błędną uwagę tsv o „spacji na końcu” w locales/en/newgame.ftl:138 (grep ` $` daje 0 trafień).

4. [P5/GOAL, spójność nazwy epoki] Odmiana „age” dla pojęcia epoki zostaje w czterech miejscach, mimo wyboru „Era” w glosariuszu:
   - locales/en/ui-cards.ftl:119 ttvw-awans-epoki = „age advance” → „era advance”.
   - locales/en/ui-cards.ftl:124 ttvw-wymaga-wczesniejszych-badan-ep = „…in this age” → „…in this era”.
   - locales/en/ui-cards.ftl:174 ttvw-scroll-zoom-przeciagnij-pan = „age click” → „era click”.
   - locales/en/ui-panels2.ftl:248 shhd-brak-dostepnych-technologii-w = „…in this age…” → „…in this era…”.
   Nazwy epok (Stone/Bronze/Iron Age) zostają. Grep po src/ i tools/ oraz tests/ nie znajduje testów oczekujących tych fraz. Ustalić w tsv ocenę tych wierszy na zgodną z poprawką (dziś „dobrze”).

5. [P1, liczby i korekty w odpowiedziach] Odpowiedź na zarzut 1 podaje „zły termin 18”, tsv ma 19 wierszy „zły termin” oraz 2 „błąd terminu” (razem 21). Odpowiedź na zarzut 8 podaje „31 z 37 kluczy”, tsv ma 36 wierszy „sztywne, ale poprawne”. Korekta w raporcie i tsv (liczby z sekcji 2 tego raportu są zmierzone).

Pozostałe uwagi (nit, bez blokady, do zapisania w raporcie):
- Pięć wierszy data.ftl (data-matrix-reason-*: decision-wyjatek-dip-*, pole_wymaga_decyzji…, wylaczone_dla_egiptu…) ma ocenę „DO DECYZJI CZŁOWIEKA” i EN_po „-”. Tekst PL nie występuje w webie (git grep 9b019a7d8 gra/data: bez trafień dla „Round 2”, „owner contract”). Ich zmiana wymaga decyzji o treści poza P3 (P4 zabrania zmian PL). Ocena „DO DECYZJI” jest tu uzasadniona, ale wymaga numeru następnego tematu w raporcie.
- ui-cards.ftl:108 spr-nie-udalo-sie-odswiezyc (OTWARTE, PL bez polskich znaków) — brak identyfikatora następnego tematu w tsv; zmiana PL poza P3 nie jest dozwolona przez P4.
- Harness repin-ui3c bez argumentów kończy się błędem użycia (wymaga --web-dir); z --web-dir 9b019a7d8 daje RC 0. Nie wada tematu.

## 4. Nie mierzone (poza zakresem FC, z powodu)

- Zawartość raportów 10/11/12/13 w runs/ (w tym lista 21 pozycji „sztywne, ale poprawne”, słowniczek ok. 40 pojęć, rozkład liczb na plik w raporcie): zakaz czytania katalogu raportów w tym etapie. Pliki tsv czytane, bo są wytworem P1.
- P7 (przebieg CI po pushu): push zakazany; wpis NIE WYKONANO.

## 5. Orzeczenia per zarzut

1. ODDAL (pokrycie kluczy zmierzone: 5060 = 4698 + 362; korekta liczb wg ustalenia 5). Zarzut „pełny przegląd” spełniony na poziomie tsv.
2. ODDAL. Zweryfikowane: harness:repin-ui3c RC 0, 696 przypadków, różnic 0; wpis plural w tools/i18n-web-divergence.json z numerem zgłoszenia; web 9b019a7d8 gra/src/ui/empireDetailPanel.ts:1143 ma `${utrzB} budynki`, więc webValue jest zgodne z pinem.
3. ODDAL. Zweryfikowane: „Science pts” w locales/en = 0; SP w spr-pn, ttvw-pn, hd-duza-liczba-stock-pkt, hd-brutto-rate-netto-rate2, k07a-fundament-pkt-nauki-ture, nk-cost-suffix; PL „pkt Nauki” (3 miejsca) bez zmian (P4).
4. NAPRAW — ustalenie 2.
5. ODDAL. Zweryfikowane: tools/repin-r4-exclusions.json, tools/repin-ui3-manifest.json i verify-repin-r4-exclusions.test.mjs bez różnic względem 772bb221; verify-repin-r4-exclusions: 2296 wyłączeń, 0 niezgodnych; verify-repin-ui3-copies: 0 niezgodnych.
6. ODDAL. Zweryfikowane: EN cac-garrison-units = „{""} unit(s)” (locales/en/ui-notices.ftl:15); wyjątek „en:cac-garrison-units” w tools/i18n-nazwy-z-kodu.exceptions.json z uzasadnieniem zgodnym z wzorcem turn(s)/ring(s)/civ(s). P3 nie wymaga selektora dla tego klucza.
7. NAPRAW — ustalenie 1. Zweryfikowane: polskie literały usunięte z empireDetailPanel.ts (klucz Fluent), i18nValues.ts, locales/*/ui-values.ftl, tools/i18n/kod-en-dopuszczenia.tsv i tools/i18n-visible-text.allow.json są zgodne z bazą. Ale check-new-code-en daje 10 trafień w nowych testach i komentarzu, a odpowiedź podała „0 trafień”.
8. NAPRAW — ustalenie 5. Listy i słowniczek nie mierzone (sekcja 4).
9. NAPRAW (w części). Kod ODDAL: aria-label usunięty z renderera, main.ts:552 ustawia etykietę przez t('session-map-aria'), visibleMapSvg.test.mjs zielony. Komentarz w visibleMapSvg.ts:22 jest po polsku — ustalenie 1.
10. ODDAL. Zweryfikowane: cargo +1.100.1 test --locked w rust-port/i18n: RC 0, 6 passed. Toolchain 1.100.1 zainstalowany.

## 6. Sprzątanie

Worktree fc-1 (detached 1ac12f3d7) i katalogi pomocnicze w scratchpad (kopia web 9b019a7d8, logi, .target) usunięte po zapisaniu raportu. Worktree wt-en-przeglad-2 nie był modyfikowany poza tym plikiem raportu (untracked). Nic nie commitowano, nic nie pushowano, nie uruchomiono natywnej aplikacji Tauri.
