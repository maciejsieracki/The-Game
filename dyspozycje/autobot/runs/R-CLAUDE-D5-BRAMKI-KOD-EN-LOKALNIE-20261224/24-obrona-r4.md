STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: commit c981cff76 na gałęzi claude-wip/d5-kod-en-lokalnie (baza: b26b9c119, runda 4 Operatora). Pliki dodane przez `git add` konkretnych ścieżek (bez -A):
- tools/i18n/check-new-code-en.mjs: ownCommits zwraca listę scaleń (zamiast liczby); mergesSkipped odejmuje HEAD-scalenie tylko, gdy jest na liście; runCli daje kod 3 także w trybie warn, gdy są niesprawdzone strony scalenia; nagłówek opisuje oba tryby.
- tools/i18n/check-new-code-en.test.mjs: dwa nowe testy, N1 (zwykły HEAD, własna gałąź jako baza zerowa) i M3 (HEAD-scalenie już w tipie kandydata, tryby warn i error).
- tools/bramki-przed-push.map.json: zdanie w powodzie wpisu code-language.yml (linia ~399) o jawnym wyjątku od L4 i o tym, czego dotyczy.
Bez zmian: gra/, .github/workflows/code-language.yml, tools/bramki-przed-push.mjs, WERSJE.md, parity-v2, PR, push, merge. Raporty runu 18, 20, 22, 23 oraz ten raport (24) pozostają untracked, jak w rundzie 3.

ODPOWIEDZI NA ZARZUTY EVALUATORA (rozdział 23-evaluator-r4.md, ustalenia 1-4):
1. PRZYJMUJĘ, z jawnym wyjątkiem od L4 (zob. sekcję "Wyjątek od L4"). Fakt potwierdzony na dwóch skryptach: scenariusz N1 daje na bazie 0e5c01ce7 rc 1 (trafienie tools/w.mjs:1, linia już wypchnięta), a na nowym rc 0 (0 trafień, own commits 1). Odrzucona opcja (a) z zarzutu: przywrócenie zachowania bazy dla zwykłego HEAD cofa poprawkę, którą pilnuje test regresji "zero base is the default branch" (HEAD = zwykły commit po scaleniu, tools/legacy.mjs:2). Mutacja przywracająca stan rundy 3 (tip własnej gałęzi nie wykluczany z candidateTips) daje 2 niezaliczone testy: "zero base on the wip branch itself" i "zero base is the default branch: lines already on the own pushed tip are not counted again". Dodany test N1 (check-new-code-en.test.mjs, test "N1 zero base on a plain commit ...") przechodzi, a mutacja przywracająca pominięcie własnej gałęzi w wyborze bazy zerowej daje niezaliczone N1, "zero base on the wip branch itself" i B7.
2. PRZYJMUJĘ. Naprawa: tools/i18n/check-new-code-en.mjs:1072-1076 (mergesListed, headCountedByMergePass, mergesSkipped = długość listy minus 1 tylko, gdy HEAD jest na liście). Dowód: test M3 (check-new-code-en.test.mjs, test "M3 merge head already inside a candidate tip ...") sprawdza mergesSkipped === 0, brak notatki "merge commit(s) on the first-parent path" i wiersz "merges not linted 0;". Przed poprawką (b26b9c119) na tym samym scenariuszu: "merges not linted -1". Mutacja M-a (odjęcie headIsMerge bez sprawdzenia listy) daje 1 niezaliczony test (M3).
3. PRZYJMUJĘ. Naprawa: tools/i18n/check-new-code-en.mjs:1422-1429 (runCli): tryb error i trafienia dają 1; w przeciwnym razie niesprawdzone strony dają 3 w każdym trybie. Nagłówek (linie 111-114) opisuje to samo. Interpretacja "trafienia nadal wygrywają": w trybie error trafienie (1) wygrywa z niesprawdzonym (3); w trybie warn trafienie jest tylko ostrzeżeniem i nie blokuje (0), ale nie może zamaskować niesprawdzonej strony, więc daje 3. Dowód: test M3 sprawdza `lint(..., --mode warn).code === 3` i `--mode error` = 3; mutacja M-b (kod 3 tylko w error) daje 1 niezaliczony test (M3).
4. PRZYJMUJĘ. L5 powtórzony komendą z mapy (--mode error, --check-merged-side, --base 000..., --fallback-base origin/main, --base-candidate refs/remotes/origin/rust-port-wip/civ3-*, --push) na pięciu scaleniach z informatywnym zakresem (linie w zakresie > 0), z gałęziami z trzech rodzin nazw: R-RUSTPORT-P6 (2 gałęzie), claude-d5 (2 gałęzie), UNIT-REPLACE-L1 (1 gałąź). Przypisanie do działu zrobiono wg rodziny nazwy gałęzi; rejestru działów nie czytałem w tej rundzie. Wip-tip przypięty: origin/rust-port-wip/civ3-claude-20261220 = f27e30ae6a9a43ffb7ec988e64758adfc15a7c41 (w rundzie 4 Operatora był 2fbfe20fe; ref przesunął się przy fetchu).

Tabela (scalenie = `git merge --no-ff` gałęzi -fc na wip w tymczasowym worktree w trybie detached; worktree usunięty; obiekty scaleń zostały jako luźne, bez refów):

| gałąź -fc | scalenie (HEAD) | error + --check-merged-side: rc / trafienia | własne commity fc / linie w zakresie | bez flagi, nowy skrypt | bez flagi, baza 0e5c01ce7 |
|---|---|---|---|---|---|
| rust-port-wip/R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc | ff316bb16 | 1 / 29 | 4 / 574 | rc 0, 0 linii | rc 0, te same pola |
| rust-port-wip/R-RUSTPORT-P6-CRED-WOJNA-Q1-r3-fc | 757f3ff86 | 1 / 9 | 3 / 666 | rc 0, 0 linii | rc 0, te same pola |
| rust-port-wip/UNIT-REPLACE-L1-fc | ddfcaca34 | 1 / 11 | 3 / 265 | rc 0, 0 linii | rc 0, te same pola |
| rust-port-wip/claude-d5-dlugosc-tekstu-fc | 2c47f0d46 | 1 / 2 | 5 / 518 | rc 0, 0 linii | rc 0, te same pola |
| rust-port-wip/claude-d5-klucze-nieuzywane-fc | 81283de5e | 0 / 0 | 7 / 550 | rc 0, 0 linii | rc 0, te same pola |

Porównanie "bez flagi = baza": na pięciu scaleniach wszystkie pola JSON (hits, ownCommits, mergesSkipped, inScopeAddedLines, scannedFiles, mergeBase) są identyczne między 0e5c01ce7 a nowym skryptem. Bez flagi scalenie HEAD nie daje żadnych linii (zachowanie CI), dlatego trafienia pojawiają się tylko z flagą.

Gałęzie pominięte jako dowód (0 linii w zakresie, bo zmienione są tylko pliki spoza zakresu, np. dokumentacja): INTEG-B12-fc, SIEGE-TRANSFER-Q3-r1-fc, WAR-STATE-OWNER-fc, claude-spike-r2-fc, POWER-SOURCES-INTEG-fc, PRACA-FLOOR-LEDGER-Q1-fc, p4-1-g5-norm-opus-r3-fc, claude/aiecon4-fc (rc 0). claude/recruit-fc: konflikt przy scaleniu, pominięty. AIPEACE-BALANS-fc i DLUG-CFGTEST-fc: już zawarte w wip (fast-forward, HEAD nie jest scaleniem), pominięte.

Ręczna weryfikacja trafień (51 trafień z czterech gałęzi). Dla każdego trafienia sprawdzone: (a) blame na scaleniu wskazuje commit, który jest własnym, nie-scaleniowym commitem gałęzi -fc (rev-list --first-parent --no-merges origin/<fc> --not wip), (b) commit nie jest osiągalny z wip, (c) dokładnie ta linia (grep -x) nie występuje w pliku na wip. Wynik: 51/51 spełnia (a), (b), (c). Treść to polskie komentarze i literały (np. "Brąz: wiersze 2 (50) i 3 (75)", "Pieniądz (koszt)", "Miasta" w cudzysłowie). Trafienia są prawdziwe i w trybie error blokują. Lista (plik:linia, commit blame):
- R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc (29): rust-port/engine/src/data/economy_society.rs:182; rust-port/engine/src/domain/turn_economy_resources.rs:49,50,51,171,173,202,401,402,411,420; rust-port/engine/tests/p6_ekonomia_braz_era.rs:9,11,100,138,247,248; rust-port/engine/tests/p6_ekonomia_braz_era_gen.mjs:17,22,23,100,159; rust-port/engine/tests/p6_turn_econ_res_pipeline.rs:127,128,129,573,576,602 (commit 53d409a44 lub b611211fc dla 575-576); commit 53d409a44 dla pozostałych.
- R-RUSTPORT-P6-CRED-WOJNA-Q1-r3-fc (9): rust-port/engine/tests/p6_cred_wojna_gen.mjs:3,4,18,288,294,390; rust-port/engine/tests/p6_cred_wojna_vectors.rs:2,56,171 (commit 330c6a9ac).
- UNIT-REPLACE-L1-fc (11): rust-port/engine/tests/p6_unit_replace_l1.rs:7,35,44,94,95,96; rust-port/engine/tests/p6_unit_replace_l1_gen.mjs:29,33,41,44,48 (commit adf30a705).
- claude-d5-dlugosc-tekstu-fc (2): src-tauri/frontend-v2/tools/dom-harness/measure-text-length.mjs:23,295 (commit 2ac772d4b), "Miasta" w cudzysłowie, nie w backtickach; zgodnie z regułą tekst zostaje hitem.

Korekta do rundy 4 Operatora: tabela A/B tam podawała "rc 0 (tryb warn)" dla scalenia R-RUSTPORT-P6-EKONOMIA; to był tryb warn. W trybie error (jak w mapie) ten sam wynik to rc 1 i 29 trafień. Tabela powyżej zastępuje tamtą.

Wyjątek od L4 (do potwierdzenia przez Final Control; zapisany w mapie): zwykły HEAD (nie scalenie) z gałęzią o nazwie kandydata daje inny wynik niż baza 0e5c01ce7 tylko wtedy, gdy wypchnięty tip tej gałęzi jest bazą zerową. Baza pomijała kandydata o nazwie własnej gałęzi i liczyła ponownie już wypchnięte linie (N1: rc 1 na bazie, rc 0 teraz). Kryterium L4 w brzmieniu dosłownym ("bez zmiany wyniku") jest więc łamane w tym jednym przypadku. Jeśli dział chce dosłownego L4, to jest decyzja działu: wtedy N1 wraca do rc 1 (fałszywa czerwień na już wypchniętej linii) albo wraca regresja z rundy 3 dla zwykłego HEAD (test "zero base is the default branch"). Obrona nie przyjęła żadnej z tych wersji po cichu.

TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 263/263 pass, 0 fail (przed rundą: 261; +2 nowe testy N1 i M3). check-new-code-en.test.mjs: 112/112; bramki-przed-push.test.mjs: 63/63.
- Mutacje (kopia pliku, przywrócenie przez cmp):
  - M-a (odjęcie headIsMerge bez sprawdzenia listy): 1 fail (M3).
  - M-b (kod 3 tylko w error): 1 fail (M3).
  - M-c (pominięcie kandydata o nazwie własnej gałęzi w wyborze bazy zerowej): 3 fail (N1, "zero base on the wip branch itself", B7).
  - M-d (stan rundy 3: tip własnej gałęzi nie wykluczany z candidateTips): 2 fail ("zero base on the wip branch itself", "zero base is the default branch ...").
- L7: node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce764775fc58ace92d04a7aae163a3a126 na c981cff76: rc 0, 0 trafień, 25 ostrzeżeń, 767 linii w 5 plikach, własne commity 10.
- Bramka z mapy (--mode error --base 000 --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --push --check-merged-side) na c981cff76: rc 0, 0 trafień (25 ostrzeżeń, nie blokują).
- actionlint .github/workflows/code-language.yml: rc 0 (plik nietknięty w tej rundzie).
- git diff --check b26b9c119..HEAD i git diff --cached --check: czysto. Brak znaków spoza ASCII w dodanych liniach.
- Cargo: nie uruchamiany, brak .target, brak node_modules. Natywna aplikacja Tauri: nie uruchamiana.

BLOKADY:
- Brak blokad technicznych.
- Otwarte do potwierdzenia przez Final Control (nie blokuje ukończenia rundy): wyjątek od L4 opisany wyżej.
- Poza zarzutami, bez zmian (notatki z rund 3-4 i z Evaluatora): flaga --own-branch nie wpływa na wynik (martwa w kodzie; usunięcie z CI i mapy to osobny krok, do decyzji działu); pusty push, gdy HEAD == własny ref zdalny (pominięcie sha == head, rozstrzygnięcie działu); płytki klon z granicą shallow niewykrywany; trafienia HEAL-fc i Q6-fc (rzędu 2000 każde, z notatki Evaluatora) nieobjęte ręczną weryfikacją w tej rundzie.
- Obiekty scaleń próbnych (ff316bb16, 757f3ff86, ddfcaca34, 2c47f0d46, 81283de5e, dc4f7bbc1 i inne) pozostają w repo współdzielonym jako luźne obiekty bez refów; znikną przy git gc. Tymczasowy worktree wt-merge usunięty.
- Atrybucja: trailer Co-Authored-By ustawiony na "Claude Haiku 5.5 <noreply@anthropic.com>" zgodnie z instrukcją atrybucji sesji, a nie literalnie "Claude <noreply@anthropic.com>" z dispatchu (jak w rundach 2 i 3).

RUNDY: 4/5
NASTĘPNY KROK: Evaluator rundy 4 na c981cff76 (sprawdzenie poprawek 1-4 i wyjątku od L4), potem Final Control. Integracja tylko przez orkiestratora po Final Control.
DEPLOY/PUSH: NIE WYKONANO
