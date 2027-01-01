# 14-operator-r2 — R-CLAUDE-D5-BRAMKI-SKRYPT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-20261231
GOAL: Poz. 175. Naprawa zarzutów Final Control z rundy 1: (1) czerwona bramka i18n-kod-en przez polskie znaki w etykiecie POMINIĘTE; (2) korekta twierdzenia o 0 czerwonych; (3) korekta opisu mutacji M2; (4) decyzja właściciela o exit code trybu domyślnego dla pustego wyniku (nie zmieniano); (5) residual N2 odłożony poza zakres poz. 175.
ZMIANY/COMMIT: allowlista tools/** i katalog runu. Commit w worktree claude-wip/d5-bskr: `ce481a5cc7` (Bramki: etykieta POMINIETE bez polskich znaków). Zmienione pliki: tools/bramki-przed-push.mjs (8 linii: etykieta statusu i komentarz nagłówka), tools/bramki-przed-push.test.mjs (14 linii: asercje i nazwy testów), dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-SKRYPT-20261231/14-operator-r2.md. Bez zmian w gra/, bez zmian mapy bramek, bez zmian logiki statusów i kodów wyjścia. `git diff --check` i `git diff --cached --check`: rc=0. Nie pushowano, nie mergowano, nie tworzono PR.

ZMIANA (zarzut 1, PRZYJMUJĘ):
- Przyczyna: etykieta `POMINIĘTE` (z Ę) w tools/bramki-przed-push.mjs (komentarz l.20, literały l.303, l.609, l.668) i w tools/bramki-przed-push.test.mjs (komentarz/nazwa testu l.274 i 302, literały l.277, 287, 295, 299, 306, 318). Bramka i18n-kod-en blokuje polskie znaki w nowych liniach kodu, komentarzy i nazw testów; dopuszczenie nie dotyczy komentarzy ani nazw testów.
- Naprawa: etykieta zapisana bez znaków diakrytycznych `POMINIETE`, tak jak istniejące statusy (`NIE SPRAWDZONO`) i już istniejący tekst l.274. Nie użyto `i18n-allow` ani wpisów w kod-en-dopuszczenia.tsv, bo dopuszczenie nie obejmuje komentarzy i nazw testów. Wartość w wyniku zmieniła się tylko w zapisie znaków; długość etykiety bez zmian.
- Dowód: `node tools/i18n/check-new-code-en.mjs --mode error --base 0000…0 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side` na HEAD ce481a5cc7: `new-code-en: 0 hit(s); 1 warning(s); ... mode=error`, rc=0. Jedyne ostrzeżenie (nieblokujące): tools/bramki-przed-push.test.mjs:271, słowo „brak” bez diakrytyków w literale testu.
- Testy: `node --test tools/bramki-przed-push.test.mjs`: 77/77 zielone (pass 77, fail 0). `node --test tools/i18n/check-new-code-en.test.mjs`: 122/122 zielone (ta sama liczba przed zmianą, sprawdzone przez stash).

KOREKTA TWIERDZEŃ Z RUNDY 1 (zarzut 2, PRZYJMUJĘ):
- W 10-operator-r1.md napisałem, że bieg `--wszystkie --bez-dlugich` dał „zielone 32, czerwone 0, NIE SPRAWDZONO 5, POMINIĘTE 14”. Twierdzenie „czerwone 0” było fałszywe: bramka i18n-kod-en była czerwona (11 trafień, rc=1, potwierdzone przez Final Control). Nie odtwarzam liczby 36 zielonych / 1 czerwonej z pomiaru Final Control; w tym biegu wynik jest inny, podany niżej.
- Pełny bieg po poprawce, HEAD ce481a5cc7, `node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich --base HEAD`, cargo w prywatnym CARGO_TARGET_DIR w worktree (usunięty po biegu; ścieżka nieistniejąca po biegu): rc=2, `WYNIK: NIEPELNY`. Razem 51 bramek:
  - ZIELONA: 32 (w tym i18n-kod-en i i18n-kod-en-testy; 0 czerwonych);
  - CZERWONA: 0;
  - NIE SPRAWDZONO: 5 (frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-harnesy-k, frontend-v2-harnesy-kb, testdata-gen-testy; powód: brak src-tauri/frontend-v2/node_modules i brak obiektów pinów 07d2fbd7, 9b019a7d, edb8fb56; komendy naprawcze wypisane przez bramkę);
  - POMINIETE: 14 (flaga --bez-dlugich, jawnie).
- Czasy: całkowity czas biegu real 5m26s, user 9m32s, sys 0m27s (warunki współbieżne: obciążenie 1 min ok. 1,5 na 4 rdzeniach). Log: /tmp/claude-0/s/978716030049/scratchpad/bskr-r2-wszystkie.log.
- Zielona nie oznacza pełnego zielonego wyniku: 5 NIE SPRAWDZONO i 14 POMINIETE są jawne, rc=2 zgodnie z K2.

KOREKTA OPISU MUTACJI M2 (zarzut 3, PRZYJMUJĘ; kod bez zmian):
- Poprawny opis: mutacja gałęzi „brak narzędzia” w runGate (tools/bramki-przed-push.mjs:493, `return { status: 'NIE SPRAWDZONO', ... }`) zamieniona na status ZIELONA daje 4 czerwone testy (potwierdzone przez Evaluator i Final Control). Po przywróceniu pliku przez kopię: testy zielone.
- W tej rundzie nie powtarzałem mutacji M2: kod tej gałęzi nie zmienił się, a linia 493 nadal zawiera tę samą instrukcję.

ZARZUT 4 — DO DECYZJI WŁAŚCICIELA (nie zmieniano):
- Tryb domyślny: `summarize([])` bez `--wszystkie` zwraca exit 0 (gałąź `results.length === 0` w tools/bramki-przed-push.mjs:345; test l.263 to zamierzone zachowanie: zmiana bez bramek, np. sama dokumentacja). W `--wszystkie` pusty wynik daje exit 2 (gałąź l.341).
- Konflikt z K2 („kod wyjścia != 0 przy ... nieuruchomieniu, nigdy fałszywa zieleń”) jest zgłaszany jako decyzja właściciela, nie rozstrzygany przez wytwór. Pre-existing z bazy e96b2cb3ee. Wybór: (a) zostawić 0 dla zmian bez bramek, (b) zwracać 2 także w trybie domyślnym.

ZARZUT 5 — ODDALONY (poza zakresem poz. 175): residual N2, kroki frontend-v2 bez --pin-dir nie są strażowane przez K2 (allowlista tools/**). Bez zmian.

TESTY (podsumowanie):
- tools/bramki-przed-push.test.mjs: 77/77 zielone.
- tools/i18n/check-new-code-en.test.mjs: 122/122 zielone.
- i18n-kod-en na HEAD: 0 trafień, rc=0.
- Pełny bieg `--wszystkie --bez-dlugich` na ce481a5cc7: 32 ZIELONA, 0 CZERWONA, 5 NIE SPRAWDZONO, 14 POMINIETE; rc=2, WYNIK NIEPELNY.

BLOKADY:
- frontend-v2: brak node_modules i obiektów pinów w worktree (5 bramek NIE SPRAWDZONO). npm ci i git fetch pinów nie wykonywane w tej rundzie; bramki frontend-v2 nie są zielone lokalnie.
- Brak technicznych blokad dla zmian w tools/.

DECYZJE DLA WŁAŚCICIELA:
- D-a: tryb domyślny, pusty wynik (summarize([])): exit 0 czy 2 (zarzut 4).
- D-b: czy wymagać pełnego biegu `--wszystkie` po każdej zmianie tools/ (koszt cargo ok. 5–6 min real tutaj).
- D-c: czy rozszerzyć strażnik K2 o kroki frontend-v2 bez --pin-dir (residual N2, poza poz. 175).

RUNDY: 2/10
NASTĘPNY KROK: Evaluator (powtórzenie testów, i18n-kod-en na ce481a5cc7, przegląd diffu 05701fb24e..ce481a5cc7) → Final Control → integracja przez orkiestratora. Decyzje D-a, D-b, D-c do właściciela.
DEPLOY/PUSH: NIE WYKONANO
