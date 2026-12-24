STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 3/5 (ocena Evaluatora; oceniany commit be5cdb06eec72634ee1e7a08ca101d67709391d2, runda 3 = ead504057)

ZMIANY/COMMIT (ocena, bez zmian w kodzie i bez commitów):
  Zakres: git diff 405177390 → be5cdb06e, 69 plików, 3178 dodanych / 183 usuniętych. Diff czytany w całości.
  Allowlista (dispatch + dopiski D4): wszystkie pliki mieszczą się w zakresie. Locales są w katalogu głównym locales/{pl,en} (tak czyta je test i kod), a nie w src-tauri/frontend-v2/locales jak podaje dispatch; to rozbieżność zapisu, nie wada. Brak zmian w gra/, Rust, workflow, tools/i18n-parity.exceptions.json i tools/repin-*.json.
  Kryterium K8 (CI na gałęzi) nie oceniane: NIE WYKONANO, zgodnie z D5.

TESTY (wszystko uruchomione przez Evaluatora w świeżym worktree na be5cdb06e, npm ci w src-tauri/frontend-v2; przeglądarka /opt/pw-browsers; logi w scratchpadzie Evaluatora, katalog /tmp/claude-0/s/978716030049/scratchpad/eval-r3-logs):
  - node --test wszystkich 46 plików *.test.mjs (przepis z frontend-v2.yml): 360 testów, 360 pass, 0 fail. RC 0.
  - npm run check: RC 0 (verify-pin-copies, repin ui2/ui3, r4 niezgodnych=0).
  - npm run harness:i18n: RC 0. harness:i18n:mutate: RC 0. typecheck:harness: RC 0. typecheck: RC 0. test:i18n: RC 0.
  - npm run harness:newgame: RC 0; oczekiwane=139 (ODMIANA_LICZEBNIKA=12), known_bug=6, nieoczekiwane=0, nieaktualne=0.
  - npm run harness:mapa-duza: RC 0.
  - git diff --check (zakres bazy → HEAD): czysto.
  - K1/K4 (i18n-plural-odmiana.test.mjs) i K2 (i18n-plural-call.test.mjs) uruchomione także na bazie 405177390 z przeniesionymi plikami testów: K1 i K4 czerwone (4 z 5 testów), K2 czerwone (5 z 6). Potwierdza „czerwony na BAZIE”.
  - Lista 55 kluczy w K1 (ROWS, 55 wierszy, klucze różne) jest identyczna z listą 55 pozycji w runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/14-operator-r2.md (diff zbiorów pusty).
  - Oczekiwane teksty K1/K4 i kilka wybranych sprawdzone ręcznie pod kątem CLDR pl (one/few/many/other, biernik po „przez”/„Rekrutuj”, dopełniacz po „do” i „z”, ułamek): zgodne. Nie znaleziono błędnej formy w oczekiwaniach.
  - Harnessy repin (web przez git archive pinów; ui2c i ui3 z pinem 9b019a7d, zob. ustalenie 6 niżej):
    * ui2c: base 15 różnic, WIP 15 różnic, grupy DOM identyczne linia po linii; ODMIANA zamian=1503 zostawionych=2394 błędnych_form=0; PIX panel-praca@1280x720, panel-praca@360x640, panel-armia@1280x720 różne wyłącznie przez odmianę (jawna lista PIX_PLURAL_TEXT). Zgodne z D1 (miara = baza).
    * ui3b: 37 różnic, PIX_różnych=6, ODMIANA zamian=68 / zostawionych=322 / błędnych=0. Zgodne z bazą i raportem operatora.
    * ui3c: 40 różnic, PIX_różnych=0, ODMIANA zamian=36 / zostawionych=52 / błędnych=0. Zgodne z bazą i raportem operatora.
    * ui3d: 0 różnic, PIX_różnych=0. Zgodne z bazą.

OCENA KRYTERIÓW (dispatch K1–K8 i dopiski D1–D5):
  K1 — ZALICZONE. 55 kluczy, pl 0/1/2/5/12/21/22/25/1.5 z @fluent/bundle na prawdziwych plikach; oczekiwania wpisane ręcznie; test czerwony na bazie.
  K2 — ZALICZONE. Skaner TS czyta src/, wykrywa wywołania kluczy z selektorem Num; mutacje (String(n), szablon, brak argumentu) czerwone na prawdziwym pliku src/ui/diplomacyTradeBasket.ts.
  K3 — CZĘŚCIOWO (nit 5). Zapis liczby nie zmieniony w kodzie (argumenty count/countNum oddzielone). Test sprawdza obecność cyfr, nie dokładny napis przed/po dla wszystkich kluczy.
  K4 — ZALICZONE. Test en 1/2 dla 55 kluczy, real @fluent/bundle, zielony.
  K5 — ZALICZONE. 52 wpisy kind:"plural" w tools/i18n-web-divergence.json (lang pl, powód ≥40 znaków, value zgodne z locales przez test), nakładka rozwija do webValue; wynik harnessów = baza (D1). Brak wyłączania całych ekranów: newgame ma 139 oczekiwanych wpisów pojedynczych węzłów DOM.
  K6 — ZALICZONE w zakresie sprawdzenia Evaluatora. Grep na liczebnik + rzeczownik w locales/pl po zmianie: jedyne trafienia to ui-city.ftl:195 i ui-city3.ftl:143 („Σ { $daninaLblGen } pól”), gdzie zmienna jest etykietą tekstową, nie liczbą. Nie ma pozostałych błędnych form liczebnikowych w tym grepie.
  K7 — NIE ZALICZONE (finding 1). Są dwa zrzuty przed/po z jednego miejsca (karta imperium Rzym: sekcja armii „Głód wojska za 2 tury”, sekcja pracy „−2 Pracy/turę”, „−3 Pracy z puli”). Evaluator obejrzał zestawienie przycięte: tekst zmieniony zgodnie z opisem. Brak trzeciego miejsca w interfejsie z innym ekranem, którego wymaga D3 (kreator nowej gry, ng-matrix-note: „93 wskaźników” → „93 wskaźniki”).
  K8 — NIE WYKONANO (po pushu przez dział), zgodnie z D5. Nie jest zarzutem.
  D1 — ZALICZONE (wariant A, wpisy plural, wynik harnessów = baza).
  D2 — ZALICZONE. Bramka to harness:newgame: 0 nieoczekiwanych. Surowy ui2f nie jest bramką. Nie wymaga decyzji właściciela (operator w BLOKADZIE 3 pyta o decyzję, a D2 ją rozstrzyga).
  D3 — NIE ZALICZONE (finding 1). Dispatch wprost mówi, że brak trzeciego zrzutu jest zarzutem do usunięcia w Obronie, a nie powodem DECISION_REQUIRED. Raport operatora (18-operator-r3.md, sekcja DECYZJA WYMAGANA) tego nie respektuje.
  D4 — ZALICZONE. Rozszerzona allowlista (i18n-overlay.mjs, i18n-ticket-number.test.mjs, localizedError.ts, fieldPower.ts, testy plural, run-repin-ui2c/ui3b/ui3c/ui3d.mjs, plural-variants.mjs z testem, expected-newgame-diffs.json) jest zgodna z zakresem commitów.
  D5 — CZĘŚCIOWO (finding 2). Commit ead504057 (nowy, runda 3) niesie trailer „Co-Authored-By: Claude Haiku 5.5”, a D5 wymaga nowych commitów bez nazwy modelu. Konflikt z przypomnieniem atrybucji sesji; decyzja orkiestratora, nie zmiana kodu.

BLOKADY:
  1. K7 / D3: brak trzeciego zrzutu przed/po z innego miejsca interfejsu (kreator nowej gry). To jest zarzut do usunięcia w Obronie (runda 4), nie DECISION_REQUIRED.
  2. Pozostałe: brak. Gates zielone, poza K8 (po pushu przez dział).

FINDINGS (zarzuty do Obrony r4; numerowane):
  1. [important, K7/D3] Brak trzeciego miejsca przed/po w interfejsie. Oczekiwana poprawka: w scratchpadzie (poza repo, wzorem $S/k7/ui3d-k7-hud2.mjs) wygenerować scenę kreatora nowej gry: ng-matrix-note, liczba 93 (forma few: „wskaźniki”, web: „wskaźników”), sekcja rozwinięta i przewinięta tak, by tekst był w kadrze, 1280x720 i 360x640; zapisać zrzuty przed (web lub baza) i po (WIP); obejrzeć i opisać w raporcie Obrony z pełnymi ścieżkami PNG. Dwa istniejące zrzuty (armia, praca) zostają jako dowody dwóch innych miejsc.
  2. [nit, D5] ead504057 (commit rundy 3): trailer „Co-Authored-By: Claude Haiku 5.5” sprzeczny z D5 („nowe commity bez nazwy modelu”). Nie przepisywać historii. Orkiestrator rozstrzyga, czy kolejny commit ma wariant bez nazwy modelu; nie jest to zmiana kodu.
  3. [nit] src-tauri/frontend-v2/src/controller/fieldPower.ts:16–22: komentarz JSDoc klasy FieldPowerError („GetFieldPower contract error…”) został nad helperem jednostekBiernik, a klasa nie ma już swojego komentarza. Oczekiwana poprawka: przenieść komentarz bezpośrednio nad `export class FieldPowerError`, a helper opisać własnym komentarzem.
  4. [nit] src-tauri/frontend-v2/src/controller/fieldPower.ts:17–21: helper jednostekBiernik wpisuje na sztywno polskie formy (jednostkę/jednostki/jednostek) w kodzie TS, poza locales/pl/ui-errors.ftl (klucz err-field-power-count). Tekst jest deweloperski (message), ale może się rozjechać z FTL. Oczekiwana poprawka: usunąć polską formę z message albo zapisać w komentarzu, że to tekst techniczny nieprezentowany użytkownikowi.
  5. [nit, K3] src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs:379–395: test K3 sprawdza tylko obecność cyfr (hasNumber), a porównanie „przed” wykonuje tylko dla kluczy z wpisem webValue (52 z 55). Kryterium K3 wymaga zapisu liczby przed i po. Oczekiwana poprawka: dla każdego klucza porównać dokładny napis liczby (String(n)) dla 1000, 12345 i 1.5 przed i po; dla trzech kluczy port-only wpisać oczekiwane napisy ręcznie.
  6. [nit, dokumentacja] tools/dom-harness/run-repin-ui2c.mjs:5: nagłówek podaje pin weba 86d510c66, a baza 15 różnic (i wynik WIP 15) zachodzi dla pinu 9b019a7d8 (tak uruchomił operator). Na pinie 86d510c obie wersje dają ok. 560 różnic (baza 562, WIP 560). Oczekiwana poprawka: poprawić nagłówek/usage albo dopisać w raporcie, że miara 15 jest dla 9b019a7d8.

NOTATKI (bez zarzutu):
  - Pozycja 4 (hd-podsumowanie-summary-surowcow): hud.ts:1230 przekazuje summaryNum: Number(summary), więc dla napisu typu „—” lub „OK” wybierana jest forma other, czyli dzisiejszy tekst. Zgodne z dispatchem.
  - ui2f (99 → 118): zgodnie z D2 nie jest bramką i nie wymaga decyzji właściciela.

RUNDY: 3/5 (runda 3 zużyta; następna: Obrona r4 z pełnym K7, potem Evaluator/Final Control z tym samym ID).
NASTĘPNY KROK: Obrona r4 (finding 1 obowiązkowo; findings 3–6 zalecane, 2 do rozstrzygnięcia orkiestratora). Po Obronie Evaluator r4 i Final Control. Bez integracji i bez pusha.
DEPLOY/PUSH: NIE WYKONANO
