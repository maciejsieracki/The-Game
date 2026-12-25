STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: ocenia commit b26b9c119bc7d5c8596d9a7ac293e1ec189f5b47 (gałąź claude-wip/d5-kod-en-lokalnie), baza 0e5c01ce764775fc58ace92d04a7aae163a3a126. Diff od bazy: 12 plików, wszystkie w allowliście: tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, .github/workflows/code-language.yml (wyłącznie linie komentarza, dopuszczone dopiskiem działu z rundy 3), katalog runu (00-dispatch.md oraz raporty rund 1 i 2). gra/ nietknięte, git diff --check czysto. Evaluator nie zmieniał kodu i nie commitował. Worktree oceny usunięty.
TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs na świeżym worktree b26b9c119: 261/261 pass, 0 fail.
- actionlint .github/workflows/code-language.yml: rc 0.
- node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce7: rc 0, 0 trafień, 25 ostrzeżeń (warn, nie blokują).
- git diff --check 0e5c01ce7 HEAD: czysto.
- Tryb push jak w mapie (zero base, fallback origin/main, candidate rust-port-wip/civ3-*, --push, bez flagi) na b26b9c119: rc 0, 0 trafień.
- Mutacja M-A (w kopii: warunek drugiego przebiegu zamieniony na if (true)): 9 testów pada (check-new-code-en.test.mjs i bramki-przed-push.test.mjs, m.in. testy scaleń 98, 102, 105, 107-110). Kopia usunięta.
- Mutacja M-B (w kopii bramki-przed-push.mjs: NIE SPRAWDZONO zamienione na CZERWONA dla kodNieSprawdzono): padają testy "runner: a declared not-checked exit code..." (61) i "L1 real: ... clone without origin/main" (63); bazowy plik testów na świeżym worktree: 63/63. Mutacje wykazały, że testy L1 działają.
- Scenariusze w tymczasowych repozytoriach (poza repo główym):
  - M1 (wip <- feature z polskim komentarzem, HEAD = scalenie, kierunek "gałąź do wip"): z flagą --check-merged-side rc 1, trafienie tools/b.mjs:2 (komentarz, blok); bez flagi rc 0 i "merges not linted 1" (jak baza). Kierunek działa.
  - M2 (feature <- wip, HEAD = scalenie, kierunek "wip do gałęzi"): z flagą rc 1 (trafienie z pierwszego przebiegu, bo linia należy do pierwszego rodzica); baza też rc 1. Zachowanie poprawne.
  - U (scalenie dwóch gałęzi spoza wip): z flagą trafienie plus wiersz "nie sprawdzono: nie ustalono strony wip scalenia ..."; rc 1, bo trafienie wygrywa (zgodnie z nagłówkiem, pkt 113). Brak strony wip daje NIE SPRAWDZONO, nie zieloną.
  - N1 (zwykły commit na gałęzi o nazwie kandydata rust-port-wip/civ3-claude-20261220, z już wypchniętą linią polską w tools/w.mjs:1): nowy skrypt rc 0, baza rc 1 (trafienie tools/w.mjs:1). Ustalenie 1.
  - N2 (ten sam układ na gałęzi o innej nazwie): nowy rc 0 = baza rc 0.
  - M3 (HEAD = scalenie już zawarte w tipie kandydata, z flagą): rc 3 (NIE SPRAWDZONO, nie zielone), a podsumowanie "merges not linted -1". Ustalenie 2.
  - L1 (klon bez refs/remotes/origin/main): potwierdzone testem "L1 real" (przechodzi na świeżym worktree, patrz M-B). Powód i polecenie "git fetch --no-tags origin main:refs/remotes/origin/main" występują jeden raz, rc 3, status NIE SPRAWDZONO.
- Realny sprawdzian na wip (origin/rust-port-wip/civ3-claude-20261220 = 2fbfe20fe). Scalenia próbne przez git merge-tree i git commit-tree, bez zmiany refów; obiekty zostały jako luźne, bez refów. Komenda jak w mapie (error, --check-merged-side):
  - R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc: rc 1, 29 trafień (np. rust-port/engine/src/domain/turn_economy_resources.rs:51 "Brąz: wiersze 2 (50) i 3 (75)", rust-port/engine/tests/p6_ekonomia_braz_era.rs:9, linie komentarzy i literałów). Są to polskie linie własnych commitów gałęzi, których nie ma na wip (sprawdzono próbkę i listę). Nie są to fałszywe czerwienie, ale w trybie error blokują. Bez flagi = baza (rc 0). Raport 22-operator-r4.md podaje tu "rc 0 (tryb warn)", czyli zmierzono inny tryb niż mapa. Ustalenie 4.
  - claude-d5-dlugosc-tekstu-fc: rc 1, 2 trafienia: src-tauri/frontend-v2/tools/dom-harness/measure-text-length.mjs:23 i :295, słowo "Miasta" w cudzysłowie w komentarzu, nie w backtickach. Reguła (pkt 64 nagłówka) wymaga backticków dla nazwy z danych gry, więc trafienie jest zgodne z regułą.
  - claude-d5-testy-po-clippy-fc: rc 0, 0 trafień (jak baza).
  - AIPEACE-V2-MIGRACJA-fc, BORDER-WIRING-fc, INTEG-B11-fc: rc 0, 0 linii w zakresie. Próba nieinformatywna.
  - HEAL-fc: rc 1, 2179 trafień; Q6-fc: rc 1, 2177 trafień. Są to linie własnych commitów (ok. 415 na gałąź) nielintowanych wcześniej i nieobecnych na wip. Próbka 30 trafień: 3 podejrzane z prostego grepa okazały się fałszywym dopasowaniem (ten sam początek tekstu w innym miejscu pliku), nie znaleziono linii już obecnych na wip. Uwaga dla działu (nie ustalenie), patrz NOTATKI.
- Wynik L5 nie spełnia dopisku rundy 3: wymagane co najmniej 3 gałęzie -fc z trybem error, ręczna weryfikacja każdego trafienia i porównanie bez flagi z bazą na scaleniach z historii wip. Patrz ustalenie 4.
BLOKADY:
- Brak blokad po stronie Evaluatora. Nie uruchamiano natywnej aplikacji Tauri ani cargo (nie były potrzebne).
- Kryterium L5 nie jest zaliczone (ustalenie 4). Pozostałe kryteria L1-L4, L6, L7 zaliczone, z ustaleniami 1-3.
RUNDY: 4/5 (ocena rundy 4). Ustalenia 1-4 dotyczą kodu i dowodów; po rundzie 5 bez zamknięcia FAIL procedura przewiduje LIMIT-5-EXCEEDED.
NASTĘPNY KROK: runda 5/5 Operatora pod tym samym ID: naprawić ustalenia 1-4 (albo jawnie oddać decyzję działu, dla 1 i 3 wg notatek), potem Evaluator i Final Control. Po rundzie 5 z otwartym FAIL: LIMIT-5-EXCEEDED i decyzja działu.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (plik:linia, oczekiwana poprawka):
1. [L4, important] tools/i18n/check-new-code-en.mjs:608-621 (chooseZeroBase, usunięte pominięcie kandydata o nazwie własnej gałęzi) i :673-675 (candidateExclusions już bez wykluczenia po nazwie). Zwykły commit (HEAD nie jest scaleniem) na gałęzi o nazwie pasującej do kandydata daje inny wynik niż baza: scenariusz N1, baza rc 1 (trafienie tools/w.mjs:1 na już wypchniętej linii), nowy rc 0. L4 wymaga bez zmiany wyniku dla zwykłego przypadku. Oczekiwana poprawka: albo zachować zachowanie bazy dla HEAD niebędącego scaleniem (regresja z rundy 4 zostaje dla scaleń), albo jawnie zapisać ten wyjątek od L4 w raporcie i w mapie jako decyzję działu. Samo zdanie w rozbieżnościach mapy nie wystarcza. Dodać test N1 do suite.
2. [nit] tools/i18n/check-new-code-en.mjs:1073: mergesSkipped = ownCommits(..., {merges: true}) - headIsMerge daje -1, gdy HEAD-scalenie jest już w tipie kandydata (zakres pusty, z --check-merged-side). Scenariusz M3: podsumowanie "merges not linted -1" (baza: 0). Oczekiwana poprawka: Math.max(0, ...) albo odjąć headIsMerge tylko wtedy, gdy HEAD jest na liczonej liście scaleń; test z liczbą 0.
3. [nit] tools/i18n/check-new-code-en.mjs:1420-1426 (runCli): w trybie warn nierozstrzygnięta strona scalenia daje exit 0 (tylko wiersz "nie sprawdzono:" na stdout), a nagłówek (pkt 106-113) mówi, że każde nieukończone sprawdzenie zwraca 3. Mapa i CI nie używają warn z flagą, więc skutek jest ograniczony. Oczekiwana poprawka: exit 3 także w trybie warn, gdy unchecked nie jest pusty (trafienia nadal wygrywają).
4. [important, dowód L5] dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224/22-operator-r4.md (worktree wip-tematu, plik untracked): tabela A/B ma dwa scalenia zamiast wymaganych co najmniej trzech gałęzi -fc różnych działów (dopisek rundy 3). Scalenie R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc jest zapisane jako "rc 0 (tryb warn)", a mapa uruchamia tryb error, gdzie ten sam wynik to rc 1 (29 trafień). Brak ręcznej weryfikacji każdego trafienia i brak porównania "bez flagi = baza" na scaleniach z historii wip. Oczekiwana poprawka: powtórzyć L5 komendą z mapy (error, --check-merged-side) na co najmniej trzech gałęziach -fc różnych działów; w tabeli podać rc i liczbę trafień w trybie error; wypisać sprawdzone trafienia (plik:linia, własny commit gałęzi, brak na wip); dodać porównanie bez flagi z bazą; jawnie napisać, że trafienia R-RUSTPORT-P6 są prawdziwe i blokują w trybie error.

NOTATKI (nie ustalenia):
- Flaga --own-branch jest przyjmowana, ale nie wpływa na wynik (zgodnie z raportem Operatora, pkt "Uwaga do Final Control"). Usunięcie z CI i mapy to osobna decyzja.
- Lokalna bramka z --check-merged-side czerwieni scalenia gałęzi nielintowanych przed wprowadzeniem bramki (HEAL-fc ~2179 trafień, Q6-fc ~2177). To zgodne z L3 (linie własne scalanej gałęzi), ale mapa tego nie mówi. Decyzja działu, czy takie scalenie ma być NIE SPRAWDZONO zamiast czerwieni.
- Trial-merge commit objects (commit-tree) pozostały w repo współdzielonym jako luźne obiekty bez refów; znikną przy git gc.
- Trafienie "Miasta" w cudzysłowie (measure-text-length.mjs:23, :295) jest zgodne z regułą backticków; autor gałęzi może je poprawić przy okazji.
