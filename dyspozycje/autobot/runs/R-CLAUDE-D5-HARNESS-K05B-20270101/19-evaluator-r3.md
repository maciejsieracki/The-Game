STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101
GOAL: Poz. 171: naprawić czerwone harnessy k05b-dto i k05b-units (pozostałość D5-144) wg pinu 07d2fbd72 (K2), bez osłabiania asercji; zatwierdzone odstępstwa zostają; mutanty czerwienieją; bramka języka 0 trafień (K3).
ZMIANY/COMMIT: ocenany commit 3a7b454193487e3d604ba03bb6f92b735bc7b6ca (claude-wip/d5-k05b), baza d868fea60262f64880cc3f5859218cda1a173763. Zakres diffu zgodny z allowlistą (src-tauri/frontend-v2/src/ui/cityPanel/k05b-*.ts, src-tauri/frontend-v2/tools/**, tools/**, katalog runu, locales/{pl,en}/ui-city2.ftl z dopisku r2). Brak zmian w gra/, src/controller, Rust, .github/**. git diff --check: czysto. Świeży worktree (detach na 3a7b454) usunięty po ocenie.

TESTY (wyniki własne, świeży worktree, pin 07d2fbd72 rozpakowany przez git archive do katalogu poza repo):
  - run-k05b-units.mjs --pin-dir <07d2>: EXIT 0, comparisons 384, differences 0, trivial 0, registry folds 40 (zgodne z raportem operatora).
  - verify-k05b-copies.mjs --pin-dir <07d2>: EXIT 0, VERIFY K05B: OK (w tym NEG B-2 → FAIL/OK zgodnie z oczekiwaniem).
  - run-k05b-dto.mjs: EXIT 0, DTO K05A sprawdzeń 16, błędów 0.
  - mutate-k05b-units.mjs --pin-dir <07d2>: EXIT 0, mutantów 91, zabitych 91, przeżytych 0, błędów 0 (zielona baza).
  - verify-repin-ui2-copies.mjs: EXIT 0, kblocks zakresów_sprawdzonych=323, treść_bramek=21, pin 86d510c6 niezgodnych=0.
  - npx tsc --noEmit -p src-tauri/frontend-v2: EXIT 0.
  - node --test (dom-harness-ci-exceptions, check-dom-harness-ci, i18n-overlay): pass 32, fail 0.
  - tools/i18n/check-new-code-en.mjs --mode error --base d868fea602 --fallback-base d868fea602: EXIT 1, "new-code-en: 5 hit(s); 7 warning(s)". NIE jest 0 trafień (K3 czerwone). Raport operatora (18-operator-r3.md, TESTY) podaje 0 trafień i 5 ostrzeżeń, czego nie udało się odtworzyć.
  - Cargo: nie uruchamiano (brak zmian w Rust); nie tworzono CARGO_TARGET_DIR.

BLOKADY:
  - Brak blokad technicznych po stronie harnessów. Jedyna czerwona bramka to K3 (bramka języka, 5 trafień typu error).
  - Wyjątek B-2 (appendTechDetailBlock) zapisany w nowym pliku tools/dom-harness/k05b-b2-expected-diff.json, nie w tools/i18n-web-divergence.json. Zgodne z dopiskiem r3 (BL-1) i dispatchem (odstępstwo opisane z odnośnikiem); do wiadomości Final Control.

FINDINGS (plik:linia, oczekiwana poprawka; wszystkie to nowe linie w tym commicie):
  1. src-tauri/frontend-v2/src/ui/cityPanel/k05b-host.ts:418 — komentarz po polsku („MAX_PROCENT_NAUKA usunięte (pin 07d2fbd72: ...)"). Poprawka: przepisać komentarz po angielsku (komentarze nie mają dopuszczenia i18n-allow).
  2. src-tauri/frontend-v2/tools/dom-harness/verify-k05b-copies.mjs:5 — komentarz po polsku („Dla każdego bloku ..."). Poprawka: przepisać po angielsku.
  3. src-tauri/frontend-v2/tools/dom-harness/verify-k05b-copies.mjs:30 — komunikat usage po polsku („Użycie: ..."). Poprawka: „Usage: node tools/dom-harness/verify-k05b-copies.mjs --pin-dir <directory with gra/src and gra/data from 07d2fbd72>" (wzorzec już użyty w run-k05b-units.mjs:43).
  4. src-tauri/frontend-v2/tools/dom-harness/verify-k05b-copies.mjs:103 — literał po polsku („więcej niż jedno dopuszczone 'export '"). Poprawka: po angielsku, np. „more than one allowed 'export ' (${exported})".
  5. src-tauri/frontend-v2/tools/dom-harness/verify-k05b-copies.mjs:217 — komentarz po polsku („treści ..."). Poprawka: po angielsku.
  Po poprawkach: ponowny przebieg check-new-code-en.mjs na zakresie zmian, oczekiwane 0 trafień; verify-k05b-copies.mjs musi dalej dawać VERIFY K05B: OK (zmiana komentarzy i komunikatów nie zmienia treści bloków pinowanych, ale zakresy markerów i NEG nie mogą się przesunąć — sprawdzić po edycji).
  6. Raport operatora 18-operator-r3.md (sekcja TESTY) — poprawić wynik bramki języka na rzeczywisty (5 trafień, EXIT 1) i dopisać wynik po poprawce.

UWAGI NIEBLOKUJĄCE (do wiadomości Final Control):
  - Usunięte mutanty host-max-nauki (stała martwa po B1) i host-formatManpower (funkcja nieużywana w pinie i porcie) — uzasadnione w komentarzach, nie osłabia asercji; liczba mutantów spada z 92 do 91.
  - Usunięte z run-k05b-units/verify: HANDEL/MAX_PROCENT_NAUKA i zakresy markerów przepięte na 07d2 — zweryfikowane tym, że bramka kopii i harness przechodzą na 07d2 z 0 różnicami.
  - Ostrzeżenia (nie blokują) bramki języka: mutate-k05b-units.mjs:118, verify-k05b-copies.mjs:42, :238 (literały z polskimi znakami bez diakrytyki, pozostają ostrzeżeniami).
  - Rozbieżność dokumentacji zgłoszona przez operatora (nagłówek verify-k05b-copies.mjs nadal mówi o edb8fb56 w części opisu) — poprawić przy okazji poprawek z pkt 2-5 (nie blokuje).

RUNDY: 3/10 (ocena r3: FAIL; ten sam temat, bez zmiany ID).
NASTĘPNY KROK: Operator r4 — poprawki pkt 1-6 na gałęzi claude-wip/d5-k05b (to samo ID), potem Evaluator r4 i Final Control. Bez integracji, deployu i pusha.
DEPLOY/PUSH: NIE WYKONANO
