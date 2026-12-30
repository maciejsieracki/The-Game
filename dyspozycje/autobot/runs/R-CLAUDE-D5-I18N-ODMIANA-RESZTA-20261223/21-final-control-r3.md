# 21-final-control-r3 — R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie 55 pozycji z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda jak dotąd.
ZMIANY/COMMIT: brak zmian przez Final Control (bez commitów, bez pushu). Przeglądany stan: a9121eb6600d16c22bce136823fefd0e290600bd (gałąź claude-wip/d5-odmiana-reszta). Merge-base z bazą 405177390124736a008977205162a0d75717f170 potwierdzony. Zakres: 70 plików, +3228 / -186, wszystkie w allowliście (locales/{pl,en}/*.ftl; src/** tylko wywołania 55 pozycji i pliki kontrolera z D4; tools/** testy, harnessy, i18n-web-divergence.json, expected-newgame-diffs.json, plural-variants.mjs; dyspozycje/autobot/runs/). Brak zmian w gra/, Rust i .github/workflows.
TESTY: patrz tabela K1–K8 i tabela bramek poniżej.
BLOKADY: brak blokad technicznych. Jedna decyzja poza zakresem FC: trailery Co-Authored-By (zarzut 2, patrz niżej). K8 (CI na gałęzi po pushu) nie mierzono.
RUNDY: 3/5
NASTĘPNY KROK: decyzja orkiestratora w sprawie trailerów Co-Authored-By (zarzut 2) przed integracją; po niej integracja orkiestratora (Final Control nie integruje).
DEPLOY/PUSH: NIE WYKONANO

## Metoda

- Worktree świeży, detached, na a9121eb66, usunięty na końcu. Worktree bazowy na 405177390 (także usunięty). node_modules: npm ci w worktree FC (53 pakiety).
- Przeglądarka: Chromium 159 z /opt/pw-browsers; Playwright 1.63.0 z /opt/node-tools (zgodny z PLAYWRIGHT_VERSION w CI).
- Mutacje wyłącznie przez kopię pliku i przywrócenie (cmp po przywróceniu identyczny), bez git checkout.
- Nie czytałem katalogu raportów runs/ jako źródła ustaleń. Jedno wyszukiwanie tekstowe po gałęzi zwróciło fragmenty raportów Operatora; nie użyłem ich do żadnego werdyktu.

## Tabela kryteriów końca (K1–K7), pomiar na a9121eb66

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: 55 kluczy pl, 0/1/2/5/12/21/22/25 i ułamek 1.5, prawdziwy @fluent/bundle, czerwony na bazie | `node --test tools/i18n-plural-odmiana.test.mjs` → 5/5 pass; test K1 (ok 281): ROWS.length = 55, 55 unikalnych kluczy, oczekiwania wpisane ręcznie w tablicach `pl`. Ten sam plik uruchomiony na worktree bazowym 405177390 → 5/5 not ok, K1 przez asercję treści (`ng-city-limit-opt dla 1`). Log: fc-r3-k1-base.log | spełnione |
| K2: strażnik wywołań czerwieni przy String(n) | `node --test tools/i18n-plural-call.test.mjs` → 6/6 pass. Mutacja na pliku: `src/ui/newGameFlow.ts:1409` `countNum: profile.parameterCount` → `String(profile.parameterCount)`: test „K2: każde wywołanie…” not ok (1 fail). Plik przywrócony z kopii, cmp identyczny, git status czysty. Log: fc-r3-k2-mutant.log | spełnione |
| K3: zapis liczby bez zmian (1000, 12345, 1.5) | ok 283 („napis liczby przed (web) i po (port) identyczny”) i ok 284 w pełnym przebiegu; porównanie tokenów liczb (znak, separatory, przecinek) dla 52 kluczy z wpisem web; String(n) obecny dla wszystkich 55; 3 klucze port-only z ręcznymi pełnymi oczekiwaniami. Zastrzeżenie: porównanie na poziomie tokenów liczb, nie pełnego napisu (zob. zarzut 5) | spełnione |
| K4: en 1 i 2, parytet pl/en | ok 282 (en, 55 kluczy, @fluent/bundle); ok 303 (odstępstwa od webu jawne). Pełny przebieg: 361/361 pass | spełnione |
| K5: różnice wobec weba w istniejących mechanizmach, z opisem, bez wyłączania całych ekranów | i18n-web-divergence.json: 60 wpisów, 52 z kind "plural" (52 klucze), 0 bez pola reason. Harnessy repin (EXIT 1 = różnice występują, identyczne na bazie i na HEAD, ten sam webVectorsSha256): ui2c na 9b019a7d8: 15/15 (hash e8441162…); ui3b: 37/37 (08e0c960…); ui3d: 0/0 (c4b75cfa…); ui3c (WEB86U3): 40/40 (ea988435…). ui2c na 86d510c66: baza 562, HEAD 560 (zgodne z nagłówkiem). Wyjątek PNG: trzy sceny w PIX_PLURAL_TEXT (panel-praca 1280 i 360, panel-armia 1280), sprawdzany pod kątem nieaktualności; porównanie DOM po rozwinięciu wariantów z webValue (mechanizm D1). Całych ekranów nie wyłączono | spełnione |
| K6: przegląd locales/pl metodą „{ $x } litera” | Skan regułowy na nazwach typu count/n/asked/got/…: 15 trafień = 3 selektory (common.ftl:4–6) + 12 wyrażeń niezmiennych lub skrótów (cyw., jedn., mieszk., pkt, rekr./szt., werb., „w klastrze”, „na mapie”, „z Akweduktem”, „bez Akweduktu”). Szerszy skan (`\{ \$\w+ \} [a-z]{3,}`, 93 trafienia po odfiltrowaniu przyimków) : pozostałe to selektory, skróty albo etykiety; `pól` po `$daninaLblGen` (ui-city.ftl:195, ui-city3.ftl:143) dotyczy etykiety, nie liczebnika. Nieuzasadnionych błędnych form: 0. Zastrzeżenie: to skan regułowy, nie dowód zupełności | spełnione |
| K7: zrzuty Chromium dla ≥3 ekranów z liczbą 1 lub 2 (D3: także 93), przed i po, obejrzane | Kreator nowej gry (ng-matrix-note, 93): PNG 1280x720 i 360x640 przed (png-base, port bazowy = web, cmp równe) i po (png, port HEAD): obejrzane Read; przed „93 wskaźników”, po „93 wskaźniki”, napis w kadrze, sekcja rozwinięta. Panel pracy Rzym (odm-op-r3/k7/kult-*): armia@1280 i praca@1280/360 różnią się przed/po; kultura bez zmian; po „1 Praca → 2 Podatku”, „999949 Pracy”. Zastrzeżenie: armia i praca to dwa panele tej samej karty Rzym (D3 liczy je jako dwa miejsca). Zrzutów nie regenerowano przez FC | spełnione wg D3 (panel armii, panel pracy, kreator) |
| K8: przebieg CI na gałęzi | Wymaga pushu przez dział; zakaz pushu w dispatchu. Nie mierzono lokalnie | NIE WYKONANO (wymienione osobno, poza K1–K7) |

## Tabela bramek (kroki z .github/workflows/frontend-v2.yml i pozostałe z dispatchu)

| Bramka | Wynik |
|---|---|
| npm ci (src-tauri/frontend-v2) | EXIT 0 |
| Obiekty pinów 86d510c66, 9b019a7d8, dde5e903, edb8fb56 (cat-file -t) | commit, commit, commit, commit (ścieżki gra/src nie sprawdzano osobno) |
| node --test wszystkich *.test.mjs (find src tools, 46 plików) | 361 tests, 361 pass, 0 fail, EXIT 0 |
| npm run check | EXIT 0 |
| npm run harness:i18n | EXIT 0, WYNIK: PASS |
| npm run harness:i18n:mutate | EXIT 0, 20/20 mutacji CZERWONY (oczekiwane) |
| npm run typecheck | EXIT 0 |
| npm run typecheck:harness | EXIT 0 |
| npm run harness:mapa-duza | EXIT 0, clickMismatches 0 |
| npm run harness:newgame | EXIT 0; oczekiwane 139, known_bug 6, nieoczekiwane 0, nieaktualne 0 (D2 spełnione) |
| run-repin-ui2f surowy (nie bramka) | różnic=124; dispatch D2 podaje 118. Do uzgodnienia, nie blokuje |
| git diff --check merge-base..HEAD | EXIT 0 |

## Ocena zarzutów

1. NAPRAW. Trzecie miejsce dostarczone (kreator, ng-matrix-note). Zrzuty przed/po i w obu rozmiarach zgodne z odpowiedzią, napis w kadrze, zweryfikowane narzędziem Read. Uwaga: zgodnie z D3 armia i praca liczą się jako dwa miejsca, choć pochodzą z jednej karty; to rozstrzyga D3.
2. DO DECYZJI CZŁOWIEKA. Fakt: ead504057 i a9121eb66 niosą „Co-Authored-By: Claude Haiku 5.5”; be5cdb06e niesie „Claude <noreply@anthropic.com>”. Dispatch D5 wymaga nowych commitów bez nazwy modelu. Konflikt z przypomnieniem atrybucji sesji nie jest rozstrzygnięty przez wytwór. Uwaga do odpowiedzi: wariantu „noreply” nie ma w 00-dispatch.md gałęzi (jest w raportach Operatora), więc powołanie się na dispatch jest nieprecyzyjne. Historii nie przepisywano; FC nie zmienia commitów.
3. NAPRAW. src-tauri/frontend-v2/src/controller/fieldPower.ts: komentarz klasy FieldPowerError na liniach 26–28, klasa w linii 29; helper jednostekBiernik (linie 16–24) ma własny komentarz. Testy fieldPower i localizedError: 7/7 pass.
4. ODDAL. Usunięcie polskiej formy z message łamie kontrakt localizedError.test.mjs:52–67 (asercja `errorMessage(error, pl.t) === error.message` dla err-field-power-count, także w bieżącym stanie: pl.t zwraca formę z FTL). Kontrakt zapisany w localizedError.ts:5–6. Zastosowane rozwiązanie (komentarz helpera + test formy dla 0, 1, 2, 5, 12, 21, 22, 25) przechodzi. Log Obrony (node-test-all.log, linie 325–331) pochodzi z wcześniejszego stanu, obecny przebieg: 361/361.
5. NAPRAW. Test K3 (i18n-plural-odmiana.test.mjs:375–421) porównuje tokeny liczb przed i po dla 52 kluczy z web oraz obecność String(n) dla 55; trzy klucze port-only mają pełne ręczne oczekiwania. Nie porównuje pełnego napisu dla web-kluczy (ani dla 1000/12345), co jest świadomą interpretacją „liczba bez zmian”. Zob. uwaga N5.
6. NAPRAW. Nagłówek run-repin-ui2c.mjs (linie 15–17) zgodny z pomiarem: 15/15 na 9b019a7d8 (baza i HEAD), 562 baza / 560 HEAD na 86d510c66. Pole source w JSON (linia 814) zaktualizowane.

## Ustalenia do naprawy

Brak ustaleń wymagających poprawki przed integracją. Decyzja z zarzutu 2 jest po stronie orkiestratora.

## Uwagi (bez poprawki przed integracją)

- N1 (latentna niespójność, opcjonalnie): fieldPower.ts:21–24, gałąź `else` helpera zwraca „jednostek” dla kategorii other, a FTL (locales/pl/ui-errors.ftl:15) ma `*[other] jednostki`. Dla liczby całkowitej (długość tablicy) kategoria other w pl nie występuje, więc nie ma skutku; przy ułamku napisy by się rozjechały. Można zrównać gałąź albo dopisać do komentarza, że argument jest liczbą całkowitą.
- N2: K7 zależy od liczenia D3 (panele zamiast ekranów). Przy liczeniu ekranów karta Rzym to jedno miejsce, a kreator drugie; wtedy potrzebny trzeci ekran z liczbą 1 lub 2.
- N3: trailery (zarzut 2) wymagają decyzji orkiestratora przed integracją.
- N4: run-repin-ui2f surowy wynosi 124 różnic; D2 podaje 118. Nie jest bramką (harness:newgame EXIT 0), ale liczbę w dispatchu warto uzgodnić.
- N5: K3 porównuje tokeny liczb, nie pełny napis; cel „liczba bez zmian” jest spełniony, lecz nie na poziomie całego napisu.
- N6: wyjątek PIX_PLURAL_TEXT w harnessach repin (3 sceny) i rozwinięcie wariantów w porównaniu DOM są mechanizmem D1; liczniki identyczne na bazie i na HEAD. Każdy nowy wpis trzeba utrzymywać razem z expected-newgame-diffs.json.

## Ścieżki dowodów (poza repo, scratchpad)

- Logi bramek: /tmp/claude-0/s/978716030049/scratchpad/fc-r3-node-test.log, fc-r3-check.log, fc-r3-typecheck.log, fc-r3-typecheck:harness.log, fc-r3-harness:i18n.log, fc-r3-harness:i18n:mutate.log, fc-r3-mapa.log, fc-r3-newgame.log
- Logi K1/K2/K5: fc-r3-k1-base.log, fc-r3-k2-mutant.log, fc-r3-{head,base}-repin-{ui2c,ui3b,ui3c,ui3d}.log, fc-r3-{head,base}-ui2c-86.log
- K7 kreator: /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-port-1280x720.png, /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-port-360x640.png (po), /tmp/claude-0/s/978716030049/scratchpad/k7c/png-base/k3-cyw-profil-rozwiniety-port-1280x720.png, /tmp/claude-0/s/978716030049/scratchpad/k7c/png-base/k3-cyw-profil-rozwiniety-port-360x640.png (przed), /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-web-1280x720.png (web = przed)
- K7 panel pracy/armii: /tmp/claude-0/s/978716030049/scratchpad/odm-op-r3/k7/kult-before/port-panel-praca@1280x720.png, /tmp/claude-0/s/978716030049/scratchpad/odm-op-r3/k7/kult-after/port-panel-praca@1280x720.png, /tmp/claude-0/s/978716030049/scratchpad/odm-op-r3/k7/kult-after/port-panel-armia@1280x720.png

## Werdykt

PASS-WITH-NOTES. Kryteria K1–K7 spełnione na a9121eb66 (K3 i K7 z zastrzeżeniami opisanymi wyżej). K8 nie mierzono (NIE WYKONANO). Bramki CI lokalnie zielone. Otwarta decyzja: trailery Co-Authored-By (zarzut 2) dla orkiestratora przed integracją. DEPLOY/PUSH: NIE WYKONANO.
