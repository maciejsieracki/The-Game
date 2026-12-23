# PUBLIKACJA (kierownik działu D3)
WERDYKT FC: PASS, runda 1/5 (Evaluator: 2 luki w testach, obie domknięte w Obronie). KOD: 174af5f0e (tylko testy), stan oceniony przez FC: d196493f3.
DO WIADOMOŚCI PRZY SCALANIU: test JSON (RESPONSE_KEYS) porównuje pełny zestaw pól odpowiedzi po MoveUnit; temat, który doda pole stanu widoczne na starcie gry, musi je dopisać do listy.
KANDYDACI POZA TEMATEM: (1) koniec tury nie kontynuuje zaplanowanego marszu (web main.ts:31684, :31567); (2) jednostka oblegająca może odejść zwykłym MoveUnit, a wpis oblężenia zostaje (web odrzuca, main.ts:31230); (3) tests/bridge_contract.cjs czerwony niezależnie od tematu (nieaktualna asercja rejestracji komend).
DEPLOY/PUSH: push wyłącznie na rust-port-wip/claude-d3-ruch-sciezka-fc; bez merge, PR i deployu.
