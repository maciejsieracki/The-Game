# 00-dispatch — R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224

TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 9a2e8b73cd03d50b38c13df4c2ea441468566e12
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-linie-web, gałąź claude-wip/d5-linie-web

## WYZWALACZ
Rejestr D5 poz. 65. Poz. 33 zostawiła listę 282 linii weba bez odpowiednika w porcie (runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt, status KANDYDAT-K4). 96 z nich to unitMiniPreview.ts, znane odstępstwo. Dla pozostałych 186 linii w 17 plikach nie wiadomo, czy brakuje funkcji, czy logika jest gdzie indziej.

## GOAL
Każda ze 186 linii ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.

## KRYTERIA KOŃCA (binarne)
- L1: tabela 186 wierszy (TSV): plik:linia weba z pinem, treść, status, dowód. Statusy: PRZENIESIONE (ta sama logika w porcie lub w Rust, z plikiem i linią), ZBĘDNE (linia bez skutku dla gracza, z powodem), ODSTĘPSTWO (zapisana decyzja z numerem tematu lub właściciela), BRAK (port tego nie robi), NIEUSTALONE (z tym, czego zabrakło do rozstrzygnięcia). Suma = 186; liczby z pliku.
- L2: linie połączone w grupy według funkcji; dla każdej grupy BRAK: co widzi gracz w webie, a czego nie widzi w porcie, czy panel jest dziś podłączony do gry (osiągalny z src/main.ts), pliki w webie i porcie, dane potrzebne z silnika, proponowany dział (D2/D3/D5/D6) i rozmiar pracy (mały, średni, duży).
- L3: dowód na PRZENIESIONE: to samo zachowanie potwierdzone odczytem obu miejsc; podobna nazwa nie wystarcza. Losowe 15 wierszy sprawdzone drugi raz, wynik w raporcie.
- L4: sprawdzone na bieżącym kodzie, bo port zmienił się od poz. 33; linie, które w międzyczasie mają odpowiednik, oznaczone.
- L5: krótkie podsumowanie dla orkiestratora: liczba w każdym statusie i lista grup BRAK od najważniejszej dla gracza.
- L6: brak zmian w kodzie.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie klasyfikuj całego pliku jedną decyzją bez sprawdzenia linii. „Nie znalazłem” to NIEUSTALONE z podanym wzorcem wyszukiwania, nie BRAK, dopóki nie sprawdzono też Rust (rust-port/engine, rust-port/view-model, src-tauri).

## ALLOWLISTA
Wyłącznie raporty i tabela w runs/<ID>/. Bez zmian w kodzie, locales, rejestrze i gra/.

## BRAMKI
git diff --check; liczba wierszy i suma statusów sprawdzona poleceniem podanym w raporcie. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
