STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AKCJE-NODE24-20261230
GOAL: Żadna użyta akcja nie działa na Node 20; zachowanie workflow bez zmian.
ZMIANY/COMMIT: Runda 2, obrona. Zmieniono wyłącznie katalog runu (allowlista): 10-operator-r1.md (sekcja K2, akapit setup-node) oraz nowy plik 16-obrona-r2.md. Kod .github/ bez zmian względem 75a77608f4. Commit: SHA w polu commit StructuredOutput. Gałąź claude-wip/d5-node24 nie wypchnięta, PR nie tworzony, nic nie zmergowano.
TESTY:
- Zarzut 1: weryfikacja liczb na bazie 0ed8772043a99c0723a062d0539b57c3cef7749f i na HEAD (identyczne, .github zmienia tylko linie `uses:`):
  - `git grep -n 'cache: npm' -- .github` = 4 trafienia: frontend-v2.yml:100, msrv.yml:129, rust-lint.yml:234, tauri-windows.yml:50.
  - `git grep -n 'actions/setup-node@' -- .github` = 14 trafień (v5).
  - `git grep -n 'cache:' 0ed8772043 -- .github` = dokładnie te 4 linie, więc 10 użyć setup-node nie ma wejścia `cache`.
  - Poprawka: 10-operator-r1.md linia 17 (poprzednio: "Wszystkie 14 użyć z `cache: npm`... Pozostałe 9") zastąpiona treścią: "Z 14 użyć setup-node@v5: 4 mają jawne wejście `cache: npm` (...), a 10 nie ma wejścia `cache`... auto-cache v5 nieaktywny, bo brak pola packageManager/devEngines".
  - Potwierdzenie braku pola: `git grep -n 'packageManager\|devEngines' -- '*package.json'` = 0 trafień.
  - Uwaga do zarzutu: w 14-operator-r2.md nie ma w ogóle frazy o liczbie użyć setup-node z `cache` (`grep cache` = 0 trafień). Błędne zdanie występowało tylko w 10-operator-r1.md; w 14-operator-r2.md nie było czego poprawiać.
- Zarzut 2: `git log -1 --format=%B a5073a9193` nadal zawiera akapit "Wymagany runner Actions >= v2.327.1" bez zawężenia. Korekta zawężająca jest w treści commita 75a77608f4 (body). Przepisanie wymaga zmiany SHA, a dispatch i wcześniejsze ustalenia zakazują tego bez zgody właściciela.
- actionlint .github/workflows/*.yml: nie ponawiano (zmiana wyłącznie w plikach .md; kod .github bez zmian, wynik rundy 1: exit 0).
- git diff --check (worktree): wykonany po edycji, patrz wynik w podsumowaniu.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: nie ponawiano, bo nic w tools/ ani kodzie nie zmieniono (wynik rundy 1: 728/728).
- Cargo, build, Tauri: nie uruchamiano. Katalog .target nie powstał, nic do usunięcia.
BLOKADY:
  (a) Zarzut 2 — DO DECYZJI CZŁOWIEKA: czy przepisać wiadomość commita a5073a9193 (wymaga zmiany SHA w gałęzi, której nie wypchnięto). Kod jest poprawny; nie przepisywano.
  (b) Warunek zamknięcia tematu (poza zakresem tej rundy): dowody CI po push (brak ostrzeżenia Node 20 w logu, check-web-pins-ci.mjs --job frontend-v2 --log, check-frontend-ci-paths.mjs --dynamic, web-compare-podsumowanie.mjs --baseline). Push wymaga osobnej decyzji właściciela.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator (weryfikacja rundy 2 po obronie: poprawiona linia 17 w 10-operator-r1.md, nowy commit tylko w katalogu runu), potem Final Control. Decyzja właściciela w sprawie wiadomości a5073a9193 (zarzut 2).
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — błąd liczby potwierdzony: w 10-operator-r1.md było "Wszystkie 14 użyć z `cache: npm`" oraz "Pozostałe 9", a faktycznie 4 użycia z `cache: npm` i 10 bez wejścia `cache` (dowód: wyniki git grep w TESTY). Poprawiono 10-operator-r1.md linia 17 (commit tej rundy). Kod .github/ nie zmieniono. Zdanie o 14-operator-r2.md nie występuje w tym pliku (brak trafień), więc nic tam nie zmieniono.
2. DO DECYZJI CZŁOWIEKA — wiadomość commita a5073a9193 zawiera nieprecyzyjne zdanie "Wymagany runner Actions >= v2.327.1" (dowód: `git log -1 --format=%B a5073a9193`). Zawężenie do upload-artifact v6 jest w treści commita 75a77608f4. Przepisanie historii wymaga zgody właściciela i zmiany SHA; nie wykonano.
