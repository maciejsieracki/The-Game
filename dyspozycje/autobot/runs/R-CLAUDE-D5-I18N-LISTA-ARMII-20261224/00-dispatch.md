# 00-dispatch — R-CLAUDE-D5-I18N-LISTA-ARMII-20261224

TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: ccc7fe6bcd212633027ace5abf2e7081d62fdab3
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lista-armii, gałąź claude-wip/d5-lista-armii

## WYZWALACZ
Rejestr D5 poz. 68, z Final Control r5 poz. 43. W wersji angielskiej lista armii pokazuje polskie nazwy jednostek, bo `typeId` z silnika jest zarazem polską nazwą wyświetlaną (tak samo jak w webie). To samo pole trafia do panelu pola (src/ui/hexInfoPanel.ts:155, :164) i okna ataku na miasto (src/ui/cityAttackChoice.ts:203). BAZA = poz. 43; integracja po niej.

## NAJPIERW
1. Lista wszystkich wartości typeId z rust-port/engine/data/units.json i miejsc, z których mogą pochodzić inne (barbarzyńcy, jednostki specjalne cywilizacji, zapisy gry).
2. Wszystkie miejsca w modułach osiągalnych z src/main.ts (narzędzie tools/i18n-dto-text-fields.mjs), które pokazują typeId: tekst, title, aria-label, sortowanie, wyszukiwanie. Miejsca, w których typeId jest kluczem lub trafia do silnika, zostają bez zmian. Panele nieosiągalne: tylko lista w raporcie.

## GOAL
W wersji angielskiej gracz widzi angielskie nazwy jednostek wszędzie tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia.

## KRYTERIA KOŃCA (binarne)
- A1: jeden wspólny helper w src/ui/engineTextKeys.ts (wzór: civNameDisplay), klucze data-unit-* w locales/en/data.ftl dla każdej wartości z NAJPIERW 1; nieznana wartość pokazuje tekst z silnika.
- A2: użyty we wszystkich miejscach z NAJPIERW 2, także „×N” i lista typów w stosie; sortowanie listy według nazwy pokazywanej w danym języku.
- A3: PL znak w znak bez zmian; identyfikator wysyłany do silnika i używany jako klucz (ikona, miniatura) to nadal typeId. Test na jedno i drugie.
- A4: tłumaczenia: angielskie nazwy historyczne używane w grach tego typu, pisownia brytyjska, jedna nazwa na jeden typ, bez dwóch typów o tej samej nazwie; zgodne z nazwami jednostek, które już są w locales/en (np. data-civ-unit-*, karty). Tabela PL → EN w raporcie do przeczytania przez dział.
- A5: test zupełności: nowy typ w units.json bez klucza czerwieni.
- A6: test EN/PL/nieznany typ dla listy armii, panelu pola i okna ataku; przełączenie języka odświeża napisy; mutacja czerwieni.
- A7: uwagi F3–F5 z Final Control r5 poz. 43 (opis liczby wpisów w tools/i18n-dto-text-fields.mjs, martwe pola startNotice i startBlockedReason, nazwa testu „language switch”), o ile nadal aktualne.
- A8: node --test, npm run check, test:i18n, typecheck, typecheck:harness, harness:i18n, harness:newgame, harness:mapa-duza zielone; repin-ui2c/ui3c/ui3d bez różnic względem bazy.
- A9: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Miejsca pokazujące nazwę potwierdź pomiarem w harnessie (EN bez polskiej nazwy na ekranie), nie samym grepem.

## ALLOWLISTA
locales/en/data.ftl, src-tauri/frontend-v2/src/ui/{engineTextKeys,armyListHud,hexInfoPanel,cityAttackChoice}.ts, src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts i miejsca przekazujące tryT (w tym main.ts), testy obok, src-tauri/frontend-v2/tools/** (narzędzie, testy, manifesty zmienione tym tekstem), raporty w runs/<ID>/. Bez Rust, workflow i gra/.

## BRAMKI
A8 oraz tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Nie przypinaj testem liczb, które zmienia każdy nowy panel innych działów. Zmienne: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Komentarze w nowym kodzie po angielsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU PO FINAL CONTROL (24.12, przegląd tabeli PL → EN, A4)

Zmiana jednej wartości po FC r2: „Wojownik szekelesz” → „Shekelesh warrior” (było „Szekely warrior”; Shekelesh to jeden z Ludów Morza, Szekely to Seklerzy). Pozostałe 74 nazwy przyjęte bez zmian.
Zarzuty 3–6 z FC r2 (DO DECYZJI CZŁOWIEKA) dział rozstrzyga jako techniczne notatki: karta jednostki ⓘ nie jest podpięta w aplikacji, `startBlockedReason` zostaje polem tylko dla harnessu, otwarte okno ataku nie odświeża się po zmianie języka, `check-new-code-en` zostaje w trybie ostrzeżeń dla literałów danych (zakres poz. 61).
