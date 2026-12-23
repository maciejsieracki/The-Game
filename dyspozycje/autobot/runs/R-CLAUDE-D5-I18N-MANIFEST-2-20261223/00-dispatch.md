# 00-dispatch — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 5e86f9b9484c86486a0246e4ef2dfdc02740c215
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-manifest-2, gałąź claude-wip/d5-i18n-manifest-2

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 10 (ECHO F1); poz. 9 zintegrowana (544e2203c), miejsce zwolnione po poz. 8.

## STAN PRZED
ECHO F1: „codemod + drugi manifest” dla pinowanych kopii weba, z których teksty przeniesiono do Fluent. Część już istnieje w src-tauri/frontend-v2/tools: i18n-codemod.mjs, i18n-overlay.mjs (odwraca t() do tekstu weba, sha256 jak w pinie), testy, verify-pin-copies.mjs, verify-repin-ui2/ui3-copies.mjs. Otwarta uwaga Evaluatora z I18N-TEKSTY-UI-A: tools/repin-ui3-manifest.json — onlyPort dla newGameFlow.ts urosło 292 → 697 linii, więc parytet PL opiera się głównie na harness:newgame.

## GOAL
Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.

## KRYTERIA KOŃCA — binarne
K1. Rozpoznanie PRZED: tabela plików z t() w src/ — objęte pin-manifest / repin-ui2 / repin-ui3 / żadnym; dla każdego liczba linii onlyPort lub równoważnych wyłączeń. Co z F1 jest już spełnione, z dowodem.
K2. Jeśli F1 jest w całości spełnione dla danego pliku, nie dodawać drugiego mechanizmu. Drugi manifest powstaje tylko tam, gdzie nakładka nie wystarcza; decyzja uzasadniona pomiarem.
K3. newGameFlow.ts: onlyPort zmniejszone przez zastosowanie nakładki do linii, które różnią się od weba tylko tekstem; pozostałe linie mają powód. Podać liczby przed i po.
K4. Bramka wzrostu: liczba wyłączonych linii na plik zapisana jawnie; wzrost czerwieni npm run check z nazwą pliku i liczbami. Test i co najmniej 3 mutacje (dopisana linia bez uzasadnienia, zmieniony polski tekst w .ftl, obcy kod ukryty za znacznikiem nakładki).
K5. Bez zmian zachowania: src/ i locales/ bez zmian albo tylko znaczniki nakładki niezmieniające działania. npm run typecheck, check, test:i18n, harness:i18n, harness:newgame oraz node --test $(find src tools -name '*.test.mjs') zielone; liczby przed i po.
K6. Web tylko do odczytu przez git show pinów zapisanych w manifestach; gra/ nietknięte.

## ALLOWLISTA
src-tauri/frontend-v2/tools/** (manifesty, weryfikatory, nakładka, codemod i ich testy; bez tools/dom-harness/i18n-panels*), src-tauri/frontend-v2/package.json (tylko skrypt check), znaczniki nakładki w src-tauri/frontend-v2/src/ui/newGameFlow.ts, katalog runs/ tematu.

## BRAMKI
K5, git diff --check, zakres = allowlista.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz podnoszenia limitu wyłączeń lub przeliczania sha tylko po to, żeby bramka była zielona. Zakaz twierdzenia „bajt w bajt” o plikach, których linie są wyłączone.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK — ROZSTRZYGNIĘCIE PO OPERATORZE r1 (2026-12-23, runda 1/5 trwa)
DECYZJA-1 (29 literałów newGameFlow.ts w i18n-visible-text.allow.json): wariant A z warunkiem. Literały istniały przed tematem, a bramka zobaczyła je dopiero po dodaniu znacznika, więc wpis nie ukrywa nowego długu. Zakaz podnoszenia wyłączeń nadal obowiązuje dla wszystkiego innego.
K7 (nowe). Każdy z 29 literałów sklasyfikowany w raporcie, z miejscem użycia (plik:linia): (a) identyfikator lub wartość wewnętrzna, (b) tłumaczony przy rysowaniu (wskazać wywołanie), (c) widoczny po polsku także w EN = dług. Dla grupy (c) dowód z harnessu lub kodu, że gracz to widzi, i lista do poz. 12 (I18N-TEKSTY-UI-B). Tłumaczenia w tym temacie nie dodawać.
DECYZJA-2: zmiana definicji sha newGameFlow.ts (postać po odwróceniu nakładką, jak w pozostałych plikach) jest dopuszczalna, jeśli Evaluator potwierdzi, że bajty pliku różnią się tylko importem. Uzasadnienie wyłączeń na poziomie pliku i klasy wystarcza, gdy każda klasa ma podaną liczbę linii.
K4 wymaga testu: „mutacje ręczne” nie wystarczą, bramka wzrostu ma mieć test uruchamiany z node --test.

## DOPISEK 2026-12-23 11:30 UTC — rozstrzygnięcie działu po rundzie 3 (sprawa techniczna, R-PROC §10)

DECYZJA-3 (pkt 6 Final Control r2, K4). Bramka zostaje przy porównaniu z manifestem; osobnego poziomu bazowego NIE dodajemy. K4 czytać tak: wzrost liczby linii wyłączonych bez zmiany manifestu czerwieni `npm run check`, a podniesienie liczby wymaga w manifeście klasy z uzasadnieniem i sumy zgodnej z liczbą. Taki wzrost jest jawny w diffie, czyli nie jest „po cichu”. Drugi plik z liczbami można by zmienić tym samym commitem, więc nic by nie dodał. To doprecyzowanie, nie zmiana progu.

DECYZJA-4 (luka K4). 12 pinowanych plików z różnicą wobec weba i bez sprawdzanej liczby mieści się w GOAL („każda pinowana kopia”) i trzeba je objąć w tym temacie: buildModeHud 31, diploListHud 15, diploUiSkin 11, diplomacyAudience 195, diplomacyNegotiationModal 25, diplomacyPanel 3, empireDetailPanel 146, buildingAdapter 82, hexContextTooltip 386, hud 39, minimapHud 4, unitReplacePicker 9. Dla każdego: onlyPort i onlyPortCount wobec źródła weba, klasy z uzasadnieniem i sumą równą liczbie, ta sama bramka co overlayDomPorts i test mutacyjny (linia bez wpisu → exit ≠ 0). Pliki src/ i dotychczasowe sha bez zmian.

DECYZJA-5. 10 niepinowanych plików z adaptacjami oraz różnica zachowania GEN_STATUS są poza tym tematem; dział wpisze je do rejestru. Nie są podstawą do FAIL.

DECYZJA-6. Trailer commitów: `Co-Authored-By: Claude <noreply@anthropic.com>`; istniejących commitów nie przepisywać. Nie jest podstawą do FAIL.
