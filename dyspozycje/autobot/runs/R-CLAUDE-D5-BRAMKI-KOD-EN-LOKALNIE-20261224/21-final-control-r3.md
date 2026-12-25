> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 21-final-control-r3: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: Final Control nie zmienił kodu i nie commitował. Badany stan: 066bda9ea7e18511321cb1ad0947a9a7580dacf6 (gałąź claude-wip/d5-kod-en-lokalnie), baza 0e5c01ce764775fc58ace92d04a7aae163a3a126 (przodek HEAD, merge-base OK). Zakres 12 plików, wszystkie w allowliście: pliki katalogu runu, tools/bramki-przed-push.mjs, .test.mjs, .map.json, tools/i18n/check-new-code-en.mjs i .test.mjs, .github/workflows/code-language.yml (diff bez żadnej linii niekomentarzowej). Brak zmian w gra/, WERSJE.md, brak zmian w CI poza komentarzami. Worktree tematu wt-kod-en-lokalnie i lokalna gałąź rust-port-wip/civ3-claude-20261220 (017eafde0) nietknięte. Świeży worktree FC usunięty. Tymczasowe worktrees i repo pomiarowe usunięte. Tylko `git fetch origin rust-port-wip/civ3-claude-20261220` jak w dispatchu (przesuwa wspólny ref).
TESTY: zob. tabelę K1 niżej.
BLOKADY: brak blokad technicznych. Pomiar na aktualnym tipie wip niestabilny: ref origin/rust-port-wip/civ3-claude-20261220 przesunął się trzy razy w trakcie przeglądu (9914d5fb4 -> fa22f255a -> 44962584...). Trzy scalenia -fc z d3 i r3d konfliktują z wip i nie zostały użyte w L5.
RUNDY: 3/5. Ta runda kończy się FAIL; kolejna runda Operatora r4 (to samo ID, ta sama gałąź).
NASTĘPNY KROK: Operator r4: (1) naprawić ustalenie 1 (jedna linia w candidateExclusions, test regresji scenariusza A, korekta tekstu mapy i nagłówka); (2) ustalenia 2 i 3 zapisać jako znane ograniczenia albo naprawić, decyzja działu; następnie Evaluator i Final Control r4.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Weryfikacja zarzutów i odpowiedzi

Zarzut 1 (zerowa baza bierze origin/main, gdy gałąź ma nazwę kandydata wip): tezy potwierdzone.
- PRZED (844fdeb8e) na tipie 9914d5fb4 scalonym z 86450c87a: rc 1, 17985 trafień, "base is all zeros; linting against fallback base origin/main".
- PO (066bda9ea) na tym samym stanie: rc 0, 0 trafień, "linting against candidate base refs/remotes/origin/rust-port-wip/civ3-claude-20261220". Base options: origin/main=9091, wip=3 (liczby zależą od tipu; odpowiedź podała 9088/2 dla 7820ae10c, wynik ten sam).
- Poprawka: chooseZeroBase bez ownBranch (check-new-code-en.mjs:607-630), pomijanie sha == head zachowane.
- Test regresji "zero base on the wip branch itself ..." (check-new-code-en.test.mjs:1019) zielony.
- Mutacja M-c (przywrócenie pomijania własnej gałęzi): 3 testy not ok, w tym nowy test (pliki przywrócone, cmp OK).
- Teza odpowiedzi "wykluczone tipy kandydatów nie zmienione, bo ... zmieniłyby sens --own-branch" NIE JEST uzasadniona: zob. ustalenie 1.

Zarzut 2 (przesunięty tip): potwierdzone, nie jest wadą kodu. Pomiary przypięte do tipu (pin w osobnym repo pomiarowym).

Zarzut 3 (usunięty worktree reprodukcji): potwierdzone. Worktree tematu na 066bda9ea, lokalna gałąź wip 017eafde0, bez push/merge/PR.

Werdykty per zarzut:
1. NAPRAW (zgłoszony defekt usunięty i zmierzony). Resztka: ustalenie 1, do poprawy w r4.
2. ODDAL (notka przyjęta, nie wada kodu).
3. ODDAL (notka przyjęta, nie wada kodu).

## 2. Tabela kryteriów końca (K1)

Kryteria z dispatchu (L1-L7) i z dopisku działu r3 (D3-a..e). Każde kryterium zmierzone na 066bda9ea.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| L1: brak refs/remotes/origin/main -> NIE SPRAWDZONO z komendą naprawy, nigdy CZERWONA/ZIELONA; kod wyjścia jak dla NIE SPRAWDZONO | `node --test tools/bramki-przed-push.test.mjs`: "L1 real: ... clone without origin/main is NOT CHECKED ..." ok; "runner: a declared not-checked exit code ..." ok. Kod podsumowania dla NIE SPRAWDZONO = 2, status NIEPELNY (bramki-przed-push.mjs:304-310). | spełnione dla braku origin/main. Nie objęty L1 płytki klon z granicą poniżej merge-base: patrz ustalenie 3 |
| L2: błąd autora (trafienie) nadal CZERWONA | Commit własny z polskim komentarzem: zakres PR (`--base R --head feat`) rc=1; zero-base push z `--own-branch feat` rc=1 | spełnione |
| L3: scalenie HEAD: druga strona sprawdzona; bez linii już obecnych na wip; oba kierunki; strona nieustalona = NIE SPRAWDZONO, nie zielona | Kierunek "gałąź do wip" (feat scalona do wip): 1 trafienie tools/f1.mjs:2. Kierunek "wip do gałęzi": 1 trafienie, bez podwójnego liczenia (druga strona: 0 commitów poza pierwszym przebiegiem). Ta sama linia w tym samym pliku już na wip: 0 trafień. Strona nieustalona: rc=3, "nie sprawdzono: nie ustalono strony wip scalenia" (testy 163, 171; M-a daje fail). | spełnione dla tych przypadków. NIESPEŁNIONE w scenariuszu A (ustalenie 1): linia już obecna na własnym tipie wip jest zgłaszana, gdy ten tip nie wygrywa bazy zerowej |
| L4: zwykły przypadek bez zmiany wyniku i czasu; CI bez zmiany zachowania | Cztery zakresy nie-scaleniowe (PR d5-ci-windows; PR wip-tip; push d5-dlugosc; zero-base gałąź nie-wip): stdout i stderr identyczne z 0e5c01ce7 (cmp), rc identyczny. Pięć scaleń z historii wip (36fc9e5e6, 1169b6c31, ba23ba4df, b5e327789, bebaa2026), tryb --push i PR, bez flagi: wynik identyczny z 0e5c01ce7 i z 844fdeb8e. Czas PR d5-ci-windows: base real 1m18.5s / user 66.0s, PO real 1m19.0s / user 64.7s; powtórka base 1m12.6s / user 63.2s, PO 1m24.0s / user 68.9s (load avg 5.3). CI: code-language.yml, zmiany tylko w komentarzach; krok CI bez --check-merged-side; exit 3 kończy job błędem (brak continue-on-error). | spełnione. Czas w granicach szumu (pomiar nie jest benchmarkiem) |
| L5: 0 fałszywych czerwieni: bramka na wip scalonym próbnie z >=3 gałęziami -fc różnych działów; trafienia sprawdzone | Tip zamrożony: 9914d5fb4. Krok 1 +origin/rust-port-wip/claude-d5-ci-windows-odczyt-fc: rc 0, 0 trafień (10 commitów strony, 0 linii w zakresie). Krok 2 +claude-spike-r2-fc: rc 0, 0 trafień (1 commit). Krok 3 +claude-d5-klucze-nieuzywane-fc: rc 0, 0 trafień (7 commitów, 550 linii w 3 plikach, 0 ostrzeżeń). Scalenia claude-d3-zloza-era-dto-fc, claude-d3-hidedecor-ulepszenia-fc, claude-r3d-fixbuild-fc konfliktują z wip. Pusty HEAD == tip: rc 1, 14837 trafień (ustalenie 2). Pomiar na aktualnym tipie (44962584...) niestabilny: scalenie d5-ci-windows konfliktuje. | CZĘŚCIOWO. Scalenia: 0 fałszywych czerwieni (spełnione). Różne działy: tylko D5 i spike-R2 (2 działy). Pusty tip: czerwony (ustalenie 2) |
| L6: testy na prawdziwych małych repo dla L1-L4; mutacja usuwająca drugi przebieg i mutacja NIE SPRAWDZONO -> CZERWONA czerwienią testy | Testy zielone na 066bda9ea. M-a (usunięty drugi przebieg, `if (true)` w lintRange): 9 testów not ok. M-b (NIE SPRAWDZONO -> CZERWONA w bramki-przed-push.mjs:493): 2 not ok ("runner: a declared not-checked ...", "L1 real ..."). M-c (przywrócone pomijanie własnej gałęzi): 3 not ok, w tym nowy test regresji. Pliki po każdej mutacji przywrócone, cmp OK. | spełnione |
| L7: node --test tools/*.test.mjs tools/i18n/*.test.mjs; actionlint; check --base; git diff --check | `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 260 pass, 0 fail. `actionlint .github/workflows/*.yml` (1.7.12): rc 0. `node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce7`: rc 0, 0 trafień (25 ostrzeżeń warn). `git diff --check 0e5c01ce7 HEAD`: rc 0. | spełnione |
| D3-a: flaga --check-merged-side tylko w mapie lokalnej, nie w CI | map.json: flaga w poleceniu; code-language.yml: brak flagi | spełnione |
| D3-b: komentarz code-language.yml poprawiony | diff yml: wyłącznie komentarze (exit 2/3, brak flagi) | spełnione |
| D3-c: test B7 dopuszcza jedną różnicę jawnie | map.json rozbieznosci (linia 399) zawiera flagę; test B7 zielony | spełnione |
| D3-d: F1 z testem regresji; L5 powtórzone na aktualnym wip z >=3 gałęziami -fc | Test regresji: zielony; M-c -> fail. L5: patrz wyżej | częściowo (jak L5) |
| D3-e: "bez flagi = baza" na >=3 prawdziwych scaleniach | 5 scaleń (push i PR) z historii wip: identyczne wyjście z 0e5c01ce7 | spełnione |

Kryteria niemierzalne osobno:
- L5 na aktualnym tipie wip: niemierzalne stabilnie. Powód: ref origin/rust-port-wip/civ3-claude-20261220 przesuwa się w trakcie przeglądu (zarzut 2).
- L5 z trzema działami -fc: niemierzalne. Powód: tylko branże D5 i spike-R2 scalają się czysto z wip.

## 3. Ustalenia

Ustalenie 1 (ważne, defekt w regule R6-2; NAPRAW w r4). Plik: tools/i18n/check-new-code-en.mjs:676 (candidateExclusions przekazuje ownName do candidateTips). Tip własnej gałęzi nie jest wykluczany z zakresu, gdy nie wygrywa bazy zerowej, więc commity już wypchnięte na wip są liczone.
- Reprodukcja (repo tymczasowe): main R; X = rust-port-wip/civ3-x, 5 commitów od R, ref origin = X5; own = rust-port-wip/civ3-own: P1 (linia z polskim komentarzem, już wypchnięta), P2 (ref origin = P2); lokalnie N (nowy commit); scalenie X5 do own.
- PO (066bda9ea): rc 1, trafienie tools/legacy.mjs:2 (linia już na własnym tipie). Baza: X5 (7 = own, 4 = x).
- PRZED (844fdeb8e): ten sam wynik (defekt istniał wcześniej, nie jest regresją).
- Mutacja (candidateExclusions bez ownName, na kopii): 0 trafień, testy 172/172 zielone (oba pliki testów). Poprawka nie łamie żadnego testu.
- Oczekiwane: (a) poprawka w linii 676; (b) test regresji tego scenariusza (rc 0, 0 trafień); (c) korekta zdania "wiec liczone sa nowe commity jak w CI" w tools/bramki-przed-push.map.json:399 i komentarza w nagłówku tools/i18n/check-new-code-en.mjs:51-54 (teraz nieprawdziwe, gdy own tip nie wygrywa bazy); (d) mutacja cofająca poprawkę musi dać fail testu regresji.
- Nie jest to fałszywa teza w pełni (opis zachowania własnego tipu jest częściowy), ale stan jest realną wadą: lokalny pre-push zgłasza linie już wypchnięte, czyli wynik nie jest prawdziwy według GOAL.

Ustalenie 2 (znane ograniczenie; decyzja działu; poza zarzutami). Pusty push: HEAD == własny ref zdalny (sha == head pomijany jako kandydat), baza spada na origin/main i liczone są wszystkie linie gałęzi.
- Pomiar na tipie wip 9914d5fb4: PO rc 1, 14837 trafień; PRZED/baza 0e5c01ce7 rc 1, 17985 trafień. Nie regresja.
- Hook pre-push uruchamia się także przy "Everything up-to-date" (sprawdzone w repo tymczasowym). Pominięcie sha == head jest potrzebne w CI (nowa gałąź: własny ref == head), więc nie należy go znosić bez zmiany wejścia.
- Zalecenie: zapisać jako znane ograniczenie w mapie (pusty push nie jest pomiarem), albo w bramki-przed-push.mjs przekazać --base = własny ref, gdy równa się HEAD (0 commitów, 0 linii). DO DECYZJI CZŁOWIEKA (wybór).

Ustalenie 3 (znane ograniczenie, poza zakresem tej rundy). Płytki klon z granicą (.git/shallow) poniżej merge-base nie jest wykrywany: skrypt nie sprawdza .git/shallow. Lokalne repo ma 5 granic; PR-style na wip-tip daje 17985 trafień (PO) i 18002 (dla gałęzi d5-ci-windows), identycznie jak baza 0e5c01ce7. Stare linie są liczone jako nowe. L1 obejmuje tylko brak origin/main i brak merge-base.
- Zalecenie: `git rev-parse --is-shallow-repository` -> exit 3 (NIE SPRAWDZONO) z podpowiedzią `git fetch --unshallow`, albo zapis jako znane ograniczenie. Osobny temat, nie blokuje tej rundy.

Ustalenie 4 (notka, nie wada kodu). Wspólne refy repo poruszają się w trakcie pracy: origin/rust-port-wip/civ3-claude-20261220 przeszedł 7820ae10c -> 9914d5fb4 -> fa22f255a -> 44962584... Pomiary przypięte; patrz zarzut 2.

Ustalenie 5 (nit). 25 ostrzeżeń warn w nowym kodzie (polskie literały komunikatów i nazwy typu kodNieSprawdzono). Nie blokują, zamierzone. Bez działania.

## 4. Metoda i ograniczenia

- Repo płytkie (shallow): liczby trafień zależą od granic historii. Werdykty (rc 1 -> 0 dla zaburzonej bazy; 0 fałszywych czerwieni w scaleniach) potwierdzone w dwóch widokach (płytki i pełny przez alternates). Liczby bezwzględne różnią się między widokami (np. 17985 vs 14837 dla PRZED).
- Kopia pomiarowa z przypiętymi refami: pin w repo bez gałęzi, z alternates do repo głównego.
- Mutacje wykonywane na pliku roboczym FC i cofane przez kopię z cmp.
- Katalog runu: listowany w worktree wyłącznie w celu sprawdzenia zakresu, treści raportów innych rund nie czytano.
