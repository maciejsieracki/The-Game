# 00-dispatch — R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223

TEMAT: R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 88c939a71c8be64637aad2536976a4ea356dcef7
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kreator-blad, gałąź claude-wip/d5-kreator-blad

## WYZWALACZ
Rejestr D5 poz. 48, znalezione przez Final Control poz. 23. W src-tauri/frontend-v2/src/main.ts zmienna `flow` (moduł kreatora nowej gry) jest zerowana tylko przy anulowaniu. Gdy showNewGameFlow rzuci wyjątek po przypisaniu `flow`, zewnętrzny catch pokazuje komunikat i odblokowuje przycisk „Nowa gra”, ale `if (flow) return;` zatrzymuje każde kolejne kliknięcie. BAZA = wip + poz. 23; integracja po niej.

## NAJPIERW — stan PRZED
1. Test odtwarzający błąd na BAZIE (czerwony): pierwsze otwarcie rzuca, drugie kliknięcie ma otworzyć kreator.
2. Tabela wszystkich ścieżek zamknięcia i błędu (anuluj, start udany, błąd tworzenia sesji, start porzucony, błąd importu modułu, wyjątek w showNewGameFlow przed i po dodaniu nakładki do DOM, dwa szybkie kliknięcia): stan `flow`, `newGame.disabled`, blokady inert, nakładki w DOM.

## GOAL
Po każdym błędzie otwarcia lub startu użytkownik może ponownie otworzyć kreator bez przeładowania aplikacji.

## KRYTERIA KOŃCA (binarne)
- K1: test z punktu 1 zielony; po błędzie w DOM nie zostaje częściowo zbudowana nakładka ani blokada inert.
- K2: dla każdej ścieżki z tabeli stan po zakończeniu jest spójny (test na każdą ścieżkę osiągalną z tego ekranu; dla ekranu błędu tworzenia sesji opisz, czy użytkownik ma drogę powrotu, i nie zmieniaj jego treści).
- K3: podwójne kliknięcie nadal otwiera jeden kreator (test).
- K4: mutacja: usunięcie zerowania `flow` → czerwony test.
- K5: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test ma używać prawdziwego src/main.ts, nie kopii logiki. W raporcie wypisz, które pliki przeczytano w całości; nie pisz „cały diff”, jeśli to nieprawda.

## ALLOWLISTA
src-tauri/frontend-v2/src/main.ts, src/viewRefresh.fixture.mjs, testy src/main.*.test.mjs, tools/dom-harness/i18n-panels* i mutate-i18n-panels.mjs tylko gdy zmiana main.ts tego wymaga (wzorce mutacji, numery linii w powodach), raporty w runs/<ID>/. Bez zmian w newGameFlow.ts (kopia weba), locales/, gra/, Rust, workflow.

## BRAMKI
Wszystkie kroki z .github/workflows/frontend-v2.yml po kolei, git diff --check. Trailer commitu wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>” (rozstrzygnięte przez dział, bez nazwy modelu). Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 (2026-12-23, przed Final Control r1)
- D1 (zakres GOAL): GOAL obejmuje ścieżki, po których użytkownik wraca na ekran startowy: błąd otwarcia, błąd importu, anulowanie, start porzucony, podwójne kliknięcie. Ekran błędu tworzenia lub renderu sesji (create-unconfirmed-*) bez przycisku powrotu to osobna decyzja produktowa właściciela, przekazana jako pytanie A/B/C; nie jest warunkiem zamknięcia tego tematu.
- D2 (K1): ukryta nakładka (display:none), którą następne otwarcie przebudowuje, spełnia K1; liczy się, że użytkownik jej nie widzi i że niczego nie blokuje.
- D3: zerowanie flow w onStart nieobserwowalne z UI: przyjęte bez testu. Atrybucja i CI nie są zarzutami.
