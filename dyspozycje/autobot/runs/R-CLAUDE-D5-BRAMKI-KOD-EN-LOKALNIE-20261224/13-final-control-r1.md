STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: Stan badany: a62bc21d6c945aa9cdf7a1da5d7a566310d8bec6 (gałąź claude-wip/d5-kod-en-lokalnie), baza 0e5c01ce764775fc58ace92d04a7aae163a3a126. Zakres zgodny z allowlistą: tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, katalog runu (00-dispatch.md). Brak zmian w gra/, w .github/workflows/code-language.yml, w WERSJE.md. git diff --check 0e5c01c..a62bc21d6: czysto. Final Control niczego nie zmienił w repo; mutacje były cofane z kopii (cmp identyczny po każdej). Worktree tymczasowe usunięte.
TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: exit 0, 252/252 pass, 0 fail (9,6 s real, 8,0 s user).
- actionlint .github/workflows/*.yml: exit 0.
- node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce764775fc58ace92d04a7aae163a3a126: exit 0, 0 hit, 22 warning (nie blokują), 391 linii w 4 plikach.
- git diff --check 0e5c01c HEAD: exit 0.
- Reprodukcja defektu (patrz K1 / zarzut 1 / F1): repo tymczasowe z kandydatem wip = W2, gałąź HEAD = merge(W1, feature od origin/main), gdzie W1 jest przodkiem W2. Wynik: exit 2, "error: błąd samego skryptu kontroli, to nie wynik sprawdzania kodu: nieoczekiwana awaria: Cannot read properties of undefined (reading 'some')". Ta sama wada w próbnym scaleniu wip z gałęziami -fc (K1, L5): exit 2 przy 3 z 4 głowic scaleń.
- Mutacje w worktree (cofane z kopii):
  M1: candidates: pass.candidateRefs -> pass.refs: 1 fail (test "candidate behind wip ... not NOT CHECKED"). Zarzut 1 potwierdzony.
  M2: usunięcie drugiego przebiegu (return result po pickWipSide): 4 fail (testy 95, 99, 100, 101).
  M3: NIE SPRAWDZONO (exit 3) -> exit 2 w runCli: 1 fail (test 99).
  M4: ScriptError -> exit 3 w exitCodeOfFailure: 1 fail (test 83).
  M5: usunięcie bloku kodNieSprawdzono w bramki-przed-push.mjs: 2 fail (testy 60, 62).
  M6 (diagnoza F1): dodanie candidateRefs: excluded do wczesnego zwrotu w linii 1088: próbne scalenia e7c3a4180 i c3f51eecf -> exit 0, 0 hit (poprawka kierunkowa potwierdzona; NIE wprowadzona do repo).
BLOKADY:
- F1 (blokuje PASS): TypeError na ścieżce commits.length === 0 w lintOneRange (tools/i18n/check-new-code-en.mjs:1088). Wczesny zwrot nie zawiera candidateRefs, więc pickWipSide (:1239) dostaje candidates = undefined, a gdy żadna strona scalenia nie jest dokładnym tipem (exact pusty), wykonuje candidates.some (:702). Efekt: exit 2, CZERWONA, zamiast NIE SPRAWDZONO albo wyniku z trafieniem. Wada weszła wraz z poprawką zarzutu 1 (pickWipSide dostaje candidates: pass.candidateRefs, :1239), więc jest regresją tej rundy, nie wadą przed nią.
- F2 (decyzja): zachowanie CI przy scaleniu z nieustaloną stroną wip (zarzut 2) — do decyzji właściciela.
- Test-gap: żaden test nie pokrywa ścieżki commits-empty z exact pustym (wszystkie testy merge head mają własny commit na pierwszym rodzicu albo wip jako dokładny tip), stąd F1 przeszedł 252/252.
RUNDY: 1/5
NASTĘPNY KROK: Runda 2 (ten sam TEMAT, ta sama gałąź): naprawa F1 (jedna linia w :1088 plus test regresji opisany niżej), potem ponowne pomiary K1 i L5. Operator decyduje o F2 (DO DECYZJI CZŁOWIEKA) przed domknięciem.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt per zarzut

1. NAPRAW (częściowo wykonane, wymaga poprawki w r2). Intencja poprawna: pickWipSide bierze tylko tipy kandydatów, a fallback tylko przy dokładnym dopasowaniu; test z kandydatem za wip działa (M1). Poprawka wprowadziła jednak F1: candidates przestało być zdefiniowane na ścieżce commits.length === 0 (tools/i18n/check-new-code-en.mjs:1088). Do naprawy: w :1088 dopisać candidateRefs: excluded (jak w zwrocie na :1217), alternatywnie pickWipSide ma traktować brak kandydatów jak []. Test regresji: w tools/i18n/check-new-code-en.test.mjs, obok testów merge head (ok. :1265–1374): repo z kandydatem wip = W2, HEAD = merge(W1, feature od origin/main z linią Polską w tools/); oczekiwane: brak exit 2, wynik exit 1 z trafieniem na linii gałęzi. Dodatkowo wariant łańcucha: wip + dwie gałęzie scalone kolejno (commits puste, exact pusty), oczekiwane: brak exit 2. Mutacja: usunięcie candidateRefs z :1088 musi dać fail w tym teście.

2. DO DECYZJI CZŁOWIEKA. Zmiana zachowania CI jest realna: scalenie z nieustaloną stroną wip daje exit 3 (czerwony krok "Lint added lines", bez continue-on-error), a dawniej exit 0. Dowód: git show 0e5c01c:tools/i18n/check-new-code-en.mjs nie zawiera pickWipSide; unchecked -> exit 3 w runCli. Konflikt wymagań: L3 mówi "nie ZIELONA", L4 mówi "CI bez zmiany zachowania"; te dwa punkty nie dają się spełnić jednocześnie dla tego przypadku. Wybór należy do właściciela: (a) przyjąć czerwień i poprawić komentarz w .github/workflows/code-language.yml:57–61, który nadal mówi "exit 2, by design" i jest nieaktualny po tej zmianie (plik poza allowlistą, wymaga rozszerzenia allowlisty albo osobnego tematu), albo (b) zielony przy nieustalonej stronie, co łamie L3. Uwaga: F1 też daje czerwień w CI dla scaleń, które dawniej były zielone; to jest defekt do naprawy w r2, nie część tej decyzji.

3. NAPRAW (wykonane, zweryfikowane). Nieoczekiwany wyjątek to ScriptError, exit 2: tools/i18n/check-new-code-en.mjs:329 (klasa), :517 (toLintError), :1362 (exitCodeOfFailure), :1373 (describeFailure). Mutacja M4 daje fail w teście. Błędy środowiska (LintError) zostają na exit 3. Ocena: zgodne z opcją zarzutu "zostawić na kodzie 2"; świadomy kompromis: nieoczekiwany błąd fs (np. brak miejsca na katalog tymczasowy) też daje czerwień, nie NIE SPRAWDZONO. Akceptowalne, bo czerwień jest uczciwa, nie zielona.

4. NAPRAW (wykonane). Komentarz "Maps an error to the one line the CLI prints." stoi nad describeFailure (tools/i18n/check-new-code-en.mjs:1365–1366); exitCodeOfFailure (:1358–1362) ma własny komentarz.

5. NAPRAW (wykonane, zweryfikowane). Polecenie fetch dla origin/main występuje w powodzie dokładnie raz: źródło to komunikat checkera (tools/i18n/check-new-code-en.mjs:548). Podpowiedz z mapy usunięta; w tools/bramki-przed-push.map.json zostało "kodNieSprawdzono": 3. Test L1 real (tools/bramki-przed-push.test.mjs, test 62) sprawdza jedno wystąpienie; M5 to potwierdza. Nit (nie blokuje): komunikat pickWipSide (tools/i18n/check-new-code-en.mjs:713–714) zawiera szablon "git fetch --no-tags origin <gałąź wip>:refs/remotes/origin/<gałąź wip>", który nie jest gotowym poleceniem; komunikat merge-base (shallow) ma "--deepen=N albo --unshallow", gdzie --unshallow jest gotowe.

## Kryteria końca (K1)

Źródło kryteriów: dispatch 00-dispatch.md (L1–L7, reguła przeciw samooszukiwaniu, allowlista). Dopisków rund brak (runda 1). Pomiar na a62bc21d6.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| L1: brak origin/main albo brak wspólnej historii w płytkim klonie daje NIE SPRAWDZONO z gotowym poleceniem, nigdy czerwona/zielona | Testy: "L1 real" (bramki test 62, pass), "fallback base missing ... NOT CHECKED (exit 3) with the fetch" (checker, pass, asercja exit 3 i gotowe polecenie), "K4 shallow clone" (testy na :782 i :804, asercja exit 3, pass). Mutacja M5 łamie test 62. | spełnione |
| L2: błąd autora (trafienie, dopuszczenie bez powodu) nadal czerwona | Testy: "dispensation list ... without a reason ... red with exit 2" (pass); trafienia merge head: exit 1 (pass). Self-check na bazie 0e5c01c: exit 0 bez trafień. | spełnione |
| L3: scalenie HEAD sprawdza linie drugiej strony względem wip, oba kierunki; nieustalona strona = wynik wyraźny, nie zielony | Testy merge head (pass: hit gałąź do wip, brak trafienia na linii już na wip, scalenie wip do gałęzi raz, nieustalona strona exit 3, kandydat za wip, merges głębiej). M2 (brak drugiego przebiegu) -> 4 fail. Reprodukcja F1: repo tymczasowe, HEAD = merge(stary wip, feature): exit 2 zamiast trafienia/NIE SPRAWDZONO. Próbne scalenie wip + 4 gałęzie -fc (K1 L5): exit 2 dla 3 z 4 głowic. | NIESPEŁNIONE (F1) |
| L4: zwykły przypadek bez zmiany wyniku i czasu; CI bez zmiany zachowania | Non-merge: stary i nowy skrypt, ta sama głowica 22f7178ef: identyczna linia podsumowania, exit 0 oba; czas 0,49 s real / 0,40 s user (stary) vs 0,53 s / 0,45 s (nowy), 1 próbka, w szumie. Wynik: dla merge z nieustaloną stroną CI czerwone zamiast zielonego (F2, decyzja); dla F1 CI czerwone zamiast zielonego (regresja). code-language.yml nie zmieniony. | NIESPEŁNIONE w części CI (F1 + F2) |
| L5: 0 fałszywych czerwieni; próbne scalenie wip z co najmniej 3 gałęziami -fc różnych działów; trafienia sprawdzone ręcznie | Worktree na b4bb94000 (wip), scalenia --no-ff: origin/claude/aiecon4-fc, origin/rust-port-wip/p6-k5doc-t1-r1-fc, origin/rust-port-wip/INTEG-B12-fc, origin/rust-port-wip/INTEG-B11-fc (claude-d3-hidedecor-ulepszenia-fc: konflikt, pominięta). Gate na głowicach: 863f1e744 exit 0 (0 trafień; druga strona 5 commitów, 0 plików w zakresie); e7c3a4180 exit 2 (F1); c3f51eecf exit 2 (F1); c85bb3d11 exit 2 (F1). Z M6: e7c3a4180 i c3f51eecf exit 0, 0 trafień. Uwaga: mapowania na działy nie zweryfikowano; gałęzie wybrano o różnych prefiksach. Brak trafień do ręcznego sprawdzenia w tych głowicach. | NIESPEŁNIONE (fałszywa czerwień F1) |
| L6: testy na prawdziwych małych repo dla L1–L4; mutacja usuwająca drugi przebieg i mutacja NIE SPRAWDZONO -> czerwona łapane | Mutacje M2 (4 fail) i M3 (1 fail) łapane. Luka: żaden test nie pokrywa ścieżki commits-empty z exact pustym (F1). | NIESPEŁNIONE (luka testowa) |
| L7: node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, check-new-code-en --base 0e5c01c, git diff --check | 252/252 pass; actionlint exit 0; check-new-code-en exit 0 (0 trafień); git diff --check exit 0. | spełnione |
| Reguła przeciw samooszukiwaniu: linia z polskim komentarzem na scalanej gałęzi czerwieni się, ta sama linia już na wip nie | Testy "merge head: a Polish line the other side adds is a hit" (hit, exit 1) i "a Polish line that is already on wip is not reported" (0 trafień, exit 0) — pass. | spełnione |
| Allowlista i granice (R-PROC-AUTOBOT §9) | git diff --stat 0e5c01c..a62bc21d6: 6 plików, wszystkie w allowlist (00-dispatch.md, map.json, bramki .mjs/.test.mjs, checker .mjs/.test.mjs). Brak zmian w gra/, workflow, WERSJE.md. | spełnione |

Kryteria niemierzalne: brak. Pełnego pomiaru czasu w warunkach równoległej pracy nie wykonano (jedna próbka dla L4).

## Reprodukcja F1 (do r2)

1. Repo tymczasowe, gałąź main z korzeniem R; refs/remotes/origin/main = R.
2. Gałąź wip: commit W1, potem W2 na wierzchu; update-ref refs/remotes/origin/rust-port-wip/civ3-x = W2.
3. Gałąź old z W1; gałąź feature z R z dowolnym plikiem.
4. W old: git merge --no-ff feature (HEAD = merge(W1, feature)).
5. node <checker> --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push -> exit 2, TypeError.

Trial z realnym wip: worktree na b4bb94000, kolejne scalenia origin/claude/aiecon4-fc, origin/rust-port-wip/p6-k5doc-t1-r1-fc, origin/rust-port-wip/INTEG-B12-fc, origin/rust-port-wip/INTEG-B11-fc; głowica końcowa c85bb3d11 -> exit 2.

## Ustalenia do naprawy w r2 (plik:linia, poprawka)

1. tools/i18n/check-new-code-en.mjs:1088: w wczesnym zwrocie lintOneRange dopisać candidateRefs: excluded (jak :1217). Dodać test regresji w tools/i18n/check-new-code-en.test.mjs przy testach merge head (ok. :1265–1374): HEAD = merge(W1 przodek kandydata W2, feature od origin/main z linią w tools/), oczekiwane exit 1 z trafieniem; wariant z dwoma kolejnymi scaleniami, oczekiwane brak exit 2. Mutacja usuwająca candidateRefs musi dać fail. Potem ponownie: testy, L5 (ta sama próbna gałąź), L7.
2. Zarzut 2 do decyzji właściciela (a lub b, patrz wyżej). Jeśli (a): osobny temat albo rozszerzenie allowlisty o .github/workflows/code-language.yml:57–61, aby zaktualizować komentarz (exit 2 -> 2 albo 3).
3. Nit: tools/i18n/check-new-code-en.mjs:713–714 szablon git fetch <gałąź wip> — opcjonalnie zastąpić wskazówką bez szablonu.
