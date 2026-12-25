# 15 Evaluator r2 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT: ocena commita `bc92dd6004eb560c0719767abb52acd599cc3919` (kod w `8bdc4f8a5`, raport Operatora r2 w `14-operator-r2.md`). Bez zmian w kodzie i bez commita przez Ewaluatora. Zakres `847785fa1..bc92dd600` mieści się w allowliście: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `tools/i18n/kod-en-dopuszczenia.tsv` (nowy, same komentarze), `tools/bramki-przed-push.test.mjs` (nowy), `tools/bramki-przed-push.map.json`, `.github/workflows/code-language.yml` (zmiana z r1), `runs/<ID>/`. Brak zmian w `gra/`, `DZIALY.md`, `WERSJE.md`, kodzie działów. `git diff --check` czysty.
TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs`: 77/77 zielone (w świeżym worktree na `bc92dd600`).
- `node --test tools/bramki-przed-push.test.mjs`: 46/46 zielone.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `actionlint -no-color .github/workflows/code-language.yml`: rc=0.
- `git diff --check 847785fa1 bc92dd600`: rc=0.
- Pomiar NAJPIERW, własny (zgodny z raportem Operatora): 20 ostatnich scaleń `origin/rust-port-wip/civ3-claude-20261220` (baza = M^1): 20 zakresów, 0 trafień, 0 ostrzeżeń, rc=0. Uwaga: scalenia nie mają własnych commitów, więc ten pomiar słabo testuje blokadę. 10 gałęzi `-fc` względem wip: 0 trafień, zgodnie z raportem.
- B6: baza nieistniejąca → rc=2, komunikat `awaria kontroli, to nie wina kodu: ...`. OK.
- B7: komenda z mapy (baza zerowa, `--fallback-base origin/main`, kandydaci `civ3-*`) uruchomiona w worktree: rc=0, 0 trafień, 28 ostrzeżeń. Testy `B7` w obu plikach przechodzą.
- Próbka 40 pojedynczych pushów (wip, tryb warn, JSON): rc=0 we wszystkich, 0 trafień. Nie jest reprezentatywna, więc nie zastępuje pomiaru 1266 pushów Operatora, którego nie powtarzałem w całości.
- Eksperymenty na tymczasowym repozytorium (poza repo projektu, usunięte): patrz ustalenia 1–5.
- Pomiar dopisku pkt 2 (B5): próbka 120 z 5 140 trafień bez znaków, 0/120 pomyłek. Akceptuję jako dowód dla polskich słów w komentarzach. Próbka nie obejmowała angielskich słów z tymi stemami (ustalenie 4).
BLOKADY: brak blokad technicznych. Ustalenia 1–4 są defektami w zakresie kryteriów B2/B3/B5 i wymagają poprawki przed zaliczeniem tematu. Ustalenie 5 jest drobne.
RUNDY: 2/5 (Ewaluator r2). Ostatni werdykt: FAIL. Decyzja właściciela nie jest wymagana: wszystkie ustalenia wynikają z kryteriów B2/B3/B5, a nie z decyzji produktowej.
NASTĘPNY KROK: Operator r3 (ten sam ID, gałąź `claude-wip/d5-kod-en-blokada`) usuwa ustalenia 1–4, a 5 naprawia albo zostawia z powodem. Następnie Ewaluator r3 i Final Control. Bramki: `node --test` obu testów, `actionlint`, `tools/cargo-locked-check.mjs`, `git diff --check`, własna kontrola w trybie blokującym.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. (B2: komentarze blokują; obejście) `tools/i18n/check-new-code-en.mjs:119`. Wyjątek `web-citation` (`/(?:\/\/|#|\/\*|--)\s*web:/`) pomija CAŁĄ linię, a nie tylko cytat z wersji webowej. Dowód: w tymczasowym repo trzy dodane linie `// web: Wloczkarz z webowej wersji; brak danych w silniku, sprawdz to`, `// web: Włócznik z webowej wersji, zamień na angielski` oraz `let q = 1; // web: brak danych w silniku` dają `webSkipped 3`, rc=0, zero trafień. Polska proza komentarza przechodzi bez blokady i bez powodu. Oczekiwana poprawka: wyjątek ma zdejmować tylko cytat (np. span w odwróconych apostrofach po `web:`), a reszta linii ma być oceniana normalnie. Dodać test: polska proza po `web:` blokuje w komentarzu.

2. (B2: komentarz w linii z kodem) `tools/i18n/check-new-code-en.mjs:743-755` (hitKind) i `:202-218` (judgeLine). Komentarz za kodem jest klasyfikowany jak `code`, więc:
   - `let n = 3; // brak danych` daje tylko OSTRZEŻENIE (rc=0), a ta sama treść w pełnej linii komentarza BLOKUJE;
   - `let w = 1; // Włócznik jest jednostką` jest trafieniem typu `code` i dopuszcza się znacznikiem, a komentarz nie powinien mieć dopuszczenia;
   - `let v = 2; // see \`Włócznik\` in the data` jest trafieniem typu `literal` (STRING_LITERAL łapie cytat w backtickach), a nie `quoted`.
   Operator sam wskazał tę lukę (r2, pkt 6b) i zostawił ją do decyzji. To nie jest decyzja produktowa: B2 mówi, że komentarze blokują. Oczekiwana poprawka: wyodrębnić końcowy komentarz `//` lub `#` poza literałem i oceniać go jak `comment` (blokuje, bez dopuszczenia, cytat w backtickach = `quoted`). Dodać testy na te trzy przypadki.

3. (B3: komunikat wskazuje drogę, która nie działa) `tools/i18n/check-new-code-en.mjs:1035-1037` (hitMessage). Dla trafień typu `comment` i `test-name` komunikat podaje dwa sposoby dopuszczenia: znacznik `i18n-allow:` i wpis w `kod-en-dopuszczenia.tsv`. Oba są ignorowane dla tych typów (warunek `kind !== 'comment' && kind !== 'test-name'` w linii 921). Dowód: `// brak danych i18n-allow: testowe dopuszczenie` z dokładnie pasującym wpisem TSV dalej daje HIT i `allowed []`. Testy `B3 message` (`check-new-code-en.test.mjs:471`) i `B2 comments and test names are never dispensed` (`:625`) przypinają ten tekst. Oczekiwana poprawka: dla `comment` i `test-name` zastąpić zdanie o dopuszczeniu treścią „komentarze i nazwy testów nie mają dopuszczenia: napisz po angielsku”, a testy `:471` i `:625` zaktualizować.

4. (B5: fałszywy alarm na angielskim słowie) `tools/i18n/check-new-code-en.mjs:137`. Stem `armi(?!es|k)` łapie angielskie „Armistice” (i „Armin”, „armillary”). Dowód: `// Armistice was signed in turn 40.` daje BLOKUJĄCE trafienie (word `Armi`, kind `comment`). „Armistice” (rozejm) jest terminem dyplomacji w grze Civ, więc może pojawić się w komentarzach portu. Próbka Operatora (120 z 5 140) tego nie obejmowała, a sam fakt „0 pomyłek” nie wyklucza tej klasy. Oczekiwana poprawka: dopisać wykluczenie w lookahead (`armi(?!es|k|stic)` albo podobnie), dodać test „Armistice w komentarzu = exit 0”, sprawdzić pozostałe stemy pod kątem angielskich słów (`bitw`, `zasieg`, `miast` itd.) i ponownie policzyć progi B5 na zbiorze z wykluczeniem.

5. (B2: literał danych w linii `fn` pliku testu nie da się dopuścić; nit) `tools/i18n/check-new-code-en.mjs:743-749`. Linia `fn nazwa() -> &'static str { "Włócznik" }` w `rust-port/engine/tests/*.rs` jest klasyfikowana jako `test-name` przed sprawdzeniem literałów, a `test-name` nie ma dopuszczenia (linia 921). Literał danych gry jest więc twardą blokadą, choć B2 przewiduje dla niego dopuszczenie. Oczekiwana poprawka: przy linii `fn` z literałem w tym samym wierszu sprawdzać literał przed `test-name` albo dopuszczać trafienie literalne. Test. Rzadki wzorzec, dlatego nit.

## Zgodność z kryteriami (wynik własnej weryfikacji)

- B1: testy `B1 dev merges wip...` i `B1 orchestrator merges...` przechodzą. Własny pomiar na scaleniach zgodny z raportem.
- B2: NIE SPEŁNIONE w pełni: ustalenia 1 i 2 (obejście przez `web:` i komentarze za kodem), ustalenie 5 (nit).
- B3: NIE SPEŁNIONE dla komentarzy: ustalenie 3 (zła instrukcja dopuszczenia). Pozostałe elementy komunikatu (plik, linia, słowo, poprawka, PL) są spełnione.
- B4: zakresy NAJPIERW zgodne z raportem (0 fałszywych blokad w tych zakresach). Ustalenie 4 pokazuje klasę fałszywych blokad poza próbką.
- B5: próg z dopisku pkt 3 (mniej niż 1 na 20) dla polskich słów bez znaków spełniony na próbce 120/120 (0 pomyłek). Dla angielskich słów z tymi stemami NIE: ustalenie 4.
- B6: spełnione (rc=2, „to nie wina kodu”).
- B7: spełnione: mapa używa bazy zerowej, `origin/main` i kandydatów jak w CI, test zachowania dev2/dev3 przechodzi, lokalny wynik zgodny z CI dla nowej gałęzi.
- B8: propozycja 3 zdań w pkt 4 raportu Operatora jest poprawna co do znacznika (w komentarzach i nazwach testów nie działa). Po poprawkach 1–2 trzeba ją zaktualizować: komentarz za kodem blokuje, a wyjątek `web:` dotyczy tylko cytatu.
- B9: NIE WYKONANO (bez pushu i CI), zgodnie z dispatchem.

Sprostowanie do raportu Operatora: pkt 6a/6b/6c nie są blokadami technicznymi, ale 6b to ustalenie 2 i powinno być naprawione w tej rundzie.
