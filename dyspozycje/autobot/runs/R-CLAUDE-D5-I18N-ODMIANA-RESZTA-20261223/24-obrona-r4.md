STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 4/5 (obrona; odpowiedzi na zarzuty 1–6 Evaluatora z 23-evaluator-r4.md)
BAZA: 405177390124736a008977205162a0d75717f170; punkt startu tej obrony: c02e91e53 (HEAD gałęzi claude-wip/d5-odmiana-reszta przed obroną).

ZMIANY/COMMIT:
  Commit obrony: SHA w polu commit odpowiedzi (`git log -1`). Raport jest częścią tego samego commita, więc nie zna własnego SHA.
  Allowlista (pliki tego commita; 23-evaluator-r4.md nie jest dodawany, bo to plik Evaluatora):
  - src-tauri/frontend-v2/src/ui/hud.ts: l.63 import `pluralCountSelector` (nowa linia); l.1231 `summaryNum: pluralCountSelector(Number(summary), summary)` (zarzut 1); l.1524 `const recruitCount: number = … ? (s.rekrutEkw ?? 0) : 0;` i l.1528 `recruitCountNum: recruitCount` (zarzut 6, bez `?? Number.NaN`).
  - src-tauri/frontend-v2/src/ui/pluralCountSelector.ts: doc-komentarz l.11–16 zapisuje prawdziwe założenie (n zawsze całkowite); kod funkcji bez zmian (zarzut 4).
  - src-tauri/frontend-v2/tools/repin-ui3-manifest.json: PORT-D hud.ts (ui3d.portDom) — dwie nowe edycje (import; recruitCount), sha256 i bytes portu po pinnedBytes: 4bf6f010e21e7cabbc062589e24123f48b55c4288b2747232813b419516e5e2e / 111966 (zarzut 1 i 6).
  - src-tauri/frontend-v2/tools/repin-r4-exclusions.json: wpis hud.ts — 3 nowe linie wyłączeń, klasa `odmiana_liczebnika` z uzasadnieniem, onlyPortCount 39 → 42, portSha256/portBytes jak wyżej.
  - src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs: oczekiwana liczba wyłączeń 948 → 951 (z komentarzem).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/22-operator-r4.md: korekta wiersza 47 tabeli W4, sekcji POZOSTAŁOŚĆ, BLOKADY 1, linii K7/D3 oraz dopisana sekcja KOREKTA OBRONY r4 z wynikiem K6 (zarzuty 2 i 5).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/24-obrona-r4.md: ten raport.
  Bez zmian: gra/, Rust, workflow, i18n-parity.exceptions.json, i18n-web-divergence.json, locales/, pozostałe repin-*.json.

ODPOWIEDZI NA ZARZUTY:

  1. PRZYJMUJĘ — hud.ts:1231 zmieniony na `summaryNum: pluralCountSelector(Number(summary), summary)`. Dla napisów producenta „x/y” i „—” pomocnik zwraca napis, więc selektor nie jest liczbą i Fluent wybiera *[other] (tekst bazy). Dowód (@fluent/bundle z node_modules frontendu, prawdziwy `locales/pl/ui-hud.ftl`, klucz hd-podsumowanie-summary-surowcow; wynik przed i po):
       "3/5" → nowe: „Podsumowanie: 3/5 surowców magazynowanych bez alertu (OK / wszystkie)”; stare: to samo
       "—"   → nowe: „Podsumowanie: — surowców magazynowanych bez alertu (OK / wszystkie)”; stare: to samo
       "5"   → nowe: „… 5 surowców magazynowanych …”; stare: to samo
       "1"   → nowe: „… 1 surowiec magazynowany …”; stare: „… 1 surowców magazynowanych …” (RÓŻNI SIĘ — korekta runda 5: poprzednie „stare: to samo” było fałszywe; baza dla 1 jest błędna, cel poprawny; wejście „1” nie występuje, producent main.ts:18770 zwraca tylko „ok/total” albo „—”; zob. 26-operator-r5.md)
       "03"  → nowe: „… 03 surowców magazynowanych …” (forma bazy); stare: „… 03 surowce magazynowane …” (ta forma była osiągalna tylko przy niekanonicznej liczbie, której producent nie daje)
     Blokada z raportu 22 („zmiana wymaga manifestu PORT-D, poza zakresem”) była błędna: wpis PORT-D hud.ts jest w allowliście i został zaktualizowany (edits + sha/bytes; zob. ZMIANY). Bramki repin zielone: verify-repin-ui3-copies niezgodnych=0 (z gitem), verify-repin-r4-exclusions niezgodnych=0. Wiersz 47 i POZOSTAŁOŚĆ w 22-operator-r4.md skorygowane.

  2. PRZYJMUJĘ — trzeci zrzut istnieje, raport 22 był błędny. K7/D3 zamknięte trzema miejscami interfejsu, przed i po:
     (a) kreator nowej gry, krok 3 (CYWILIZACJA), „93 wskaźników” → „93 wskaźniki”: PRZED baza `/tmp/claude-0/s/978716030049/scratchpad/k7c/png-base/k3-cyw-profil-rozwiniety-port-1280x720.png` i `…-port-360x640.png`; PRZED web (pin 9b019a7d8) `…/k7c/png/k3-cyw-profil-rozwiniety-web-1280x720.png` i `…-web-360x640.png`; PO port `…/k7c/png/k3-cyw-profil-rozwiniety-port-1280x720.png` i `…-port-360x640.png`. Obejrzałem parę 1280x720 (PRZED baza i PO port): w nagłówku „PARAMETRY CYWILIZACJI — NORMAL” linia „93 wskaźników · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69” zmienia się na „93 wskaźniki · …”; reszta ekranu bez zmian. Kategoria CLDR pl dla 93 to few (93 mod 10 = 3, 93 mod 100 nie w 12–14), więc „wskaźniki” jest poprawne. Pary 360x640 leżą obok; nie oglądałem ich w tej rundzie.
     (b) panel armii i panel pracy (zrzuty z Obrony/Operatora r3, katalog `/tmp/claude-0/s/978716030049/scratchpad/odm-op-r3/png/r3e/ui2c/`): port-panel-armia@1280x720.png; port-panel-praca@1280x720.png i @360x640.png; web-panel-armia@1280x720.png i @360x640.png; web-panel-praca@1280x720.png i @360x640.png. Uwaga: brak pliku port-panel-armia@360x640.png. „Przed” dla tych dwóch ekranów to zrzut z weba (pin 9b019a7d8), nie z gałęzi bazy 405177390; tekst weba i bazy jest tu identyczny, więc nie ma to wpływu na wynik, ale sprawdziłem tylko istnienie tych plików, nie ich zawartość w tej rundzie.
     Raport 22 (BLOKADY 1, wiersz K7, sekcja „Dodatkowo”) skorygowany.

  3. DO DECYZJI CZŁOWIEKA (orkiestrator) — wariant trailera. Dispatch (D5 i sekcja „Commit w worktree tematu”) wymaga `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu. Przypomnienie o atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Ten commit niesie wariant z przypomnienia (system-level, nadrzędny nad tekstem zadania z harnessu), czyli tak samo jak c02e91e53. Nie przepisywano historii. Orkiestrator decyduje, który wariant obowiązuje w kolejnych commitach; zmiana wymaga zgody i ewentualnie osobnego commita.

  4. PRZYJMUJĘ — kod `pluralCountSelector` bez zmian, a doc-komentarz (l.11–16) zastąpiony prawdziwym założeniem: `n` jest zawsze liczbą całkowitą (cityLudnoscAbsolutna = clampLudki(całkowite) × ludekNaLudka, gra/data/epoka-ludnosc-manpower.json, wartości całkowite). Dla ułamka i napisu równego String(n) Fluent wybrałby *[other] (dla kluczy osób „osób” zamiast „osoby”); ścieżka jest nieosiągalna i jest to napisane wprost. Test `fraction: false` opiera się na tym założeniu i zostaje.

  5. PRZYJMUJĘ — wynik K6 dopisany do 22-operator-r4.md (sekcja KOREKTA OBRONY r4). Przegląd locales/pl tą samą metodą (grep „{ $x } litera”, 159 trafień). Trafienia z selektorem (`{ $n -> [one] … }`) i etykiety tekstowe/skróty (jedn., pkt, szt., os., mieszk., cyw.) są poprawne. Lista błędnych form liczebnikowych w zakresie 55 pozycji = 0. Jawna pozostałość POZA listą 55, nie zmieniana (bez selektora, do decyzji działu): „+{ $premiaTrasHandlo } Handlu” w ui-city3.ftl:134 (k08d-handel-premiatrashandlo-handlu-aktywn) i ui-city.ftl:181 (kcs-premiatrashandlo-handlu-aktywn). Przy 1 reguła masowa z dispatchu dawałaby mianownik; ta forma nie jest w tabeli operatora.

  6. PRZYJMUJĘ — `?? Number.NaN` usunięte z hud.ts:1528 (`recruitCountNum: recruitCount`). Żeby typ przeszedł (`rekrutEkw?: number`, bez zawężenia przez Number.isSafeInteger), `recruitCount` ma teraz typ `number` (hud.ts:1524): w gałęzi prawdziwej `(s.rekrutEkw ?? 0)` nigdy nie jest undefined, więc zachowanie jest identyczne jak na bazie. Typecheck RC 0. Test na prawdziwym wyrażeniu z hud.ts/main.ts nie został dodany (opcjonalny w zarzucie). Testy W3 nadal podają argumenty ręcznie.

TESTY (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-reszta/src-tauri/frontend-v2, node_modules z poprzedniej rundy; logi w /tmp/claude-0/s/978716030049/scratchpad/obrona-r4-logs/):
  - npm run check: RC 0 (verify-repin-ui3-copies: kopii=12 źródło_sprawdzone=12 adapter_sprawdzone=1 bloków=3 deps=8 niezgodnych=0; verify-repin-r4-exclusions: plików=12 wyłączeń=951 web_sprawdzone=12 niezgodnych=0). Przed poprawką tego ledgera check dawał RC 1 (3 niezgodności), co naprawiono.
  - node --test wszystkich 47 plików *.test.mjs (src i tools): 370 testów, 370 pass, 0 fail, RC 0. Przed zmianą testu r4-exclusions 948 → 951 jedna czerwień, usunięta.
  - npm run typecheck: RC 0; npm run typecheck:harness: RC 0.
  - npm run test:i18n: RC 0.
  - npm run harness:i18n: RC 0, WYNIK PASS.
  - npm run harness:newgame: RC 0, oczekiwane=139 (ODMIANA_LICZEBNIKA=12), known_bug=6, nieoczekiwane=0, nieaktualne=0 (jak r4).
  - node tools/dom-harness/run-repin-ui3d.mjs --web-dir <eksport gra/ z 9b019a7d8>: RC 0, różnic=0, PIX_różnych=0, asercji_pokrycia=40/40, błędów_strony=0, ODMIANA_LICZEBNIKA zamian=648 zostawionych=950 błędnych_form=0.
  - git diff --check: czysto.
  - Cargo: nie dotyczy (brak zmian w Rust), CARGO_TARGET_DIR nie powstał.
  - Nie uruchomiono w tej rundzie: harness:repin-ui2c, repin-ui3b, repin-ui3c, mapa-duza (wyniki z r4 operatora: 15/37/40, bez zmian w tej obronie poza hud.ts; nie potwierdzone ponownie); K8 (CI na gałęzi) — po pushu przez dział.

BLOKADY:
  1. K8 (CI na gałęzi): NIE WYKONANO, po pushu przez dział (D5).
  2. Zarzut 3 (wariant trailera): DO DECYZJI CZŁOWIEKA, zob. odpowiedź 3.
  3. Pozostałość K6 poza listą 55 („Handlu”, dwa klucze): jawnie opisana, nie zmieniana; do decyzji działu.
  Brak innych blokad technicznych.

RUNDY: 4/5 (obrona r4 wykonana; zostaje 1 runda).
NASTĘPNY KROK: Evaluator r4-bis na commit obrony: sprawdzić zarzuty 1, 2, 4, 5, 6 (dowody powyżej), wyłączenia 951 i manifest PORT-D; potem Final Control z tym samym ID. Operator, Evaluator i Final Control nie integrują i nie pushują.
DEPLOY/PUSH: NIE WYKONANO
