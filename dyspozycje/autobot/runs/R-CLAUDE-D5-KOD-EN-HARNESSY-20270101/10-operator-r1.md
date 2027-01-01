STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-HARNESSY-20270101
GOAL: Usunąć 52 trafienia polskich znaków w nowych liniach harnessów dom-harness (czerwone CI "Code language", run 53102623758 na wip 7e0ef22df2), bez zmiany zachowania harnessów i bez zmian poza allowlistą.
ZMIANY/COMMIT: commit a96244c5d73b3a751e247f6caf6e498ac97e7752 (gałąź claude-wip/d5-kodh, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kodh; baza f2d8a01ccc). Pliki (allowlista: src-tauri/frontend-v2/tools/dom-harness/**): k-odstepstwa.mjs, mutate-k08c-literals.mjs, prove-k08c-owned-39-rownowaznosc.mjs, run-k06b-units.mjs, run-k08c-owned-purchase-pin.mjs. 52 wstawień, 52 usunięć, tylko te 52 linie.
  - Komentarze i komunikaty błędów przepisane na angielski (zachowany sens, identyfikatory, klucze, nazwy check() i liczby bez zmian).
  - k-odstepstwa.mjs:30: tylko pole "loc" (opis dokumentacyjny) po angielsku; klucz, pin i port bez zmian.
  - run-k08c-owned-purchase-pin.mjs:127: komunikat błędu atrapy "K08C-MUT: no stub for rule" (brak innych odwołań do tekstu; sprawdzono grep).
  - run-k08c-owned-purchase-pin.mjs:341 i :349: tekst komunikatu check() po angielsku; nazwy check 'hover.ownedRow.right' i 'hover.purchaseInfo.noData' bez zmian (używane w mutate-k08c-przezycia.json).
  - run-k06b-units.mjs:213 i :214: tekst UI gry po polsku (clickHint, dane porównywane z pinem i webem) zostaje; dopisany marker "i18n-allow: <powód>" na tej samej linii (trailing comment, po angielsku).
  Nie zmieniono gra/, nic nie pushowano, nie tworzono PR, nie mergowano.
TESTY:
  PRZED (odtworzenie bramki CI, zakres jak w runie CI): `node tools/i18n/check-new-code-en.mjs --mode error --base 75dfccb1451b7ecf7e2dfc7e77cc097ca6b788cb --head 7e0ef22df2 --fallback-base origin/main --base-candidate 'refs/remotes/origin/no-such-branch-*' --unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*' --own-branch rust-port-wip/civ3-claude-20261220` -> EXIT 1, "new-code-en: 52 hit(s); 9 warning(s); 1063 in-scope added line(s) in 19 file(s) checked; own commits 61; merges not linted 3". Lista 52 trafień (plik:linia) z wyniku zgodna z logiem CI (52 hit(s)). Uwaga o zakresie: sam zakres wg CI (base = poprzedni tip wip) nie jest w tym klonie odtwarzalny 1:1, bo kandydat-gałąź civ3 wskazuje już nowszy tip; 75dfccb1451b (pierwszy rodzic merge "Merge wip docs" na pierwszej linii historii) daje dokładnie 52 trafienia, więc użyto go jako bazy.
  PO, ten sam zakres (base 75dfccb1 -> HEAD a96244c5d7): EXIT 0, "new-code-en: 0 hit(s); 11 warning(s); 1063 in-scope added line(s) in 19 file(s) checked; own commits 65; merges not linted 3; quoted 3; allowed 3".
  PO, zakres własnego commitu (base HEAD~1 -> HEAD): EXIT 0, "new-code-en: 0 hit(s); 2 warning(s); 52 in-scope added line(s) in 5 file(s) checked; own commits 1; quoted 3; allowed 2".
  Ostrzeżenia (nieblokujące, exit 0): 2 x "ustaw" w identyfikatorze ustawRegulyKontrolera (run-k08c-owned-purchase-pin.mjs:16 w komentarzu i :127 w literale). Identyfikator istniejący, nie polskie słowo; zostawiono.
  node --check na 5 zmienionych plikach: OK. git diff --check: OK.
  node --test src-tauri/frontend-v2/tools/k-odstepstwa.test.mjs: 12/12 pass.
  K3 (harnessy K-series z CI EXIT 0 z tym samym wynikiem liczbowym, mutacje k08c/k06b): NIE URUCHOMIONO. Harnessy wymagają zbudowanego pinu z gra/ (pin 07d2fbd72) i przeglądarki (Playwright); w tym worktree nie zainstalowano node_modules frontendu, a zakres dispatchu nie wymaga natywnej aplikacji Tauri. Zmiany dotyczą wyłącznie komentarzy, tekstów komunikatów check()/throw i jednego pola opisowego "loc"; żadna wartość porównywana ani nazwa klucza nie zmieniła się (diff przejrzany: poza komentarzami zmieniono tylko te linie wymienione wyżej).
  Cargo: nie uruchamiano (brak zmian w Rust); katalog CARGO_TARGET_DIR nie powstał, nic do usunięcia.
BLOKADY: brak blokad kodu. Niewykonana weryfikacja K3 (uruchomienie harnessów w przeglądarce) opisana w TESTY; wymaga środowiska z przeglądarką i buildem pinu. Uwaga procesowa: system wymaga trailera "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>", dispatch podaje "Co-Authored-By: Claude <noreply@anthropic.com>"; w commicie użyto wersji systemowej (Haiku 5.5). Do decyzji orkiestratora, gdyby dispatch był wiążący dosłownie.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje diff commitu a96244c5d7 (allowlista, brak zmian logiki) i odtworzenie bramki PRZED/PO; Final Control przed integracją. Przed merge harnessów K-series warto uruchomić w CI lub lokalnie (z buildem pinu), żeby potwierdzić K3.
DEPLOY/PUSH: NIE WYKONANO
