STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-JEZYKA-CZAS-20270101
GOAL: Poz. 227: skrócić bramkę i18n-kod-en w bramkach przed pushem (po poz. 202: ok. 56-66 s) bez zmiany wyniku. Ocena r1 commita 77dc6be33a0ba14cd29a0a98c45476c5bdf8bf90 (gałąź claude-wip/d5-bjcz).
ZMIANY/COMMIT: Oceniany commit 77dc6be33a (raport Operatora r1, 10-operator-r1.md, +38). Względem bazy 922d79d4b3 diff obejmuje: tools/i18n/check-new-code-en.mjs (+26/-2: nowa funkcja refsContaining, jedno for-each-ref --contains zamiast merge-base --is-ancestor na każdym ref claude-* w bloku headOnUnlinted, ok. linii 640-660 i 1131-1140), 00-dispatch.md i 10-operator-r1.md w katalogu runu. Zakres = allowlista (tools/**, katalog runu). Poza allowlistą nic nie zmieniono; gra/ nietknięta.
  Ocena semantyki: stara ścieżka = listCandidateRefs (for-each-ref po wzorcu) -> rev-parse ^{commit} -> merge-base --is-ancestor head tip. Nowa = for-each-ref --contains head po wzorcu (zwraca refy, których czubek zawiera head, włącznie z head == tip) -> ten sam rev-parse ^{commit}. Warunek logiczny identyczny; .some() daje ten sam wynik bool. Refy wskazujące na nie-commit: stara ścieżka pomija (rev-parse nie przechodzi), nowa też pomija (zweryfikowane: for-each-ref --contains zwraca rc 0 bez wpisu, rev-parse ^{commit} rc 1). Brak regresji. Kolejność refów (wcześniej posortowana) nie wpływa na wynik bool.
  Pozostałe wywołania isAncestor (pickWipSide, linia ~826) bez zmian, zgodnie z raportem.
TESTY:
  K3 - testy osobno, każdy plik node --test w świeżym worktree na 77dc6be33a (29 plików tools/*.test.mjs + tools/i18n/check-new-code-en.test.mjs), wszystkie rc 0, 0 fail:
    bramki-dlugie 12/12; bramki-przed-push 89/89; cargo-lock-wersje 9/9; cargo-locked-check 18/18; check-web-compare-high 21/21; check-web-pins-ci 9/9; ci-cancel-wip 8/8; ci-logi 27/27; ci-persist-credentials 11/11; ci-raport 24/24; ci-wyzwalacze 11/11; fixtures-generatory 19/19; fixtures-repro 27/27; gpu3d-czasy 22/22; gpu3d-filtr 24/24; i18n/check-new-code-en 135/135; ignorowane-testy 52/52; msrv-spojnosc 25/25; rust-lint-coverage 229/229; rust-testy-po-lint 32/32; sprzatanie-biegu 8/8; tauri-windows-check 53/53; test-sh-uruchomione 7/7; web-compare-lokalnie 28/28; web-compare-pin 3/3; web-compare-podsumowanie 31/31; workflows-node24 9/9; workflows-sha-pin 9/9. Surowy wynik: scratchpad/eval-r1-tests.txt.
  K2 - porównanie wyniku starego skryptu (922d79d4b3, ten sam plik) z nowym, stdout+stderr+kod wyjścia, w świeżym worktree (ten sam obiekt repo, te same refy origin):
    a) gate map, zakres realny (zero base, --push --check-merged-side, fallback origin/main, claude-* unlinted): IDENTYCZNE, rc 0, 0 hit, 26 linii. Czas: nowy 5,99 s, stary 90,9 s (równolegle z testami, obciążenie).
    b) gate map, --head = claude-d4-wydajnosc-gen-fc (head na gałęzi unlinted, headOnUnlinted prawdziwe): IDENTYCZNE, rc 0, 0 linii. Czas 6,1 s vs 4,6 s.
    c) gate map, --head = claude-* (trzecia z listy 630, ok. 29 tys. trafień, scalenie z dużą liczbą linii): IDENTYCZNE, rc 1, ten sam wynik co stary. Czas 134 s vs 171 s. Czas dominowany przez inne części skryptu, nie przez blok headOnUnlinted.
    d) PR-tryb, --base origin/main --head = claude-ustawienia-rz-fc, --check-merged-side: IDENTYCZNE, rc 1 (27 726 trafień, bez zmian względem starego).
    e) PR-tryb, --head claude-* z --unlinted-ref, bez --check-merged-side: IDENTYCZNE, rc 3.
    f) gate map, --head = civ3-claude-20261220 (przekazany refs/remotes/origin/rust-port-wip/civ3-claude-20261220): IDENTYCZNE, rc 0, 0 linii. Czas 4,7 s vs 67,3 s.
  Sztuczne repo czerwone/zielone (scalenie claude-* z polską linią) NIE powtórzono ręcznie; pokryte testami jednostkowymi check-new-code-en (135/135), w tym przypadkami unlinted/merge. Operator podał wynik identyczny, nie zakwestionowany.
  K1 - pomiar przed/po: zweryfikowany jako wiarygodny. Operator: 630 wywołań git merge-base --is-ancestor w bloku headOnUnlinted (ok. 61 s z 68 s sumy czasów git), po zmianie: 4-5 s real. Potwierdzone w mojej pomiarze (f: 67 s -> 4,7 s; a: 91 s -> 6 s).
  Bramka języka: tools/i18n/check-new-code-en.mjs na zakresie gate map -> 0 hit, 0 warning, exit 0 (tak jak w 10-operator-r1.md).
  git diff --check: do wykonania przez Operatora i zgłoszone jako czyste; nie powtórzono w wt-bjcz, ponieważ commit nie zmienia pliku poza raportem (brak białych znaków w diffie z przeglądu).
  Cargo: nie dotyczy (zmiana tylko w JS); .target nie powstał.
  Nie uruchamiano natywnej aplikacji Tauri. Nie uruchamiano npm ci (brak potrzeby).
BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Final Control r1 (ten sam TEMAT, commit 77dc6be33a lub późniejszy, ta sama gałąź claude-wip/d5-bjcz). Integracja dopiero po Final Control, przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Uwagi (nie blokują, brak defektu w zakresie tematu):
- Nota 1: Zysk czasu dotyczy bloku headOnUnlinted. Dla heada z bardzo dużym zakresem własnych commitów (przypadek c) czas pozostaje rzędu 2 min, bo dominują inne części skryptu. Cel tematu (bramka przed pushem, ok. 56-66 s -> krócej) jest spełniony dla typowego pushu; K1 nie wymagał optymalizacji pozostałych części.
- Nota 2: Trailer Co-Authored-By w 77dc6be33a to wariant z instrukcji sesji (Claude Haiku 5.5), a nie dosłowny z dispatchu. Zgodnie z raportem Operatora i instrukcją sesji; nie wpływa na wynik.
- Nota 3: Operator nie dodał testu regresyjnego dla refsContaining. Allowlista na to pozwala; pokrycie stanowią porównania a)-f) i istniejące testy. Do rozważenia przez FC, nie wymagane.
