# DISPATCH RUNDA 3/10 — D3-41
WYZWALACZ: obrona r2 DECISION_REQUIRED. ROZSTRZYGNIĘTE przez D3 (nie pytaj ponownie):
- LUKA-03 (sync/async): transport i panel należą do D2 (ten sam podział, który orkiestrator ustalił dla D3-40: D3 komendy, D2 panel). W tym temacie diplomacyQueries.ts zostaje z jawnym stanem "brak"; opisz w raporcie kontrakt dla D2 (komenda, typy, kolejność wywołań).
- LUKA-01/02 (wycena PN, szybka umowa, wyrównanie, krok surowca): silnik ich nie ma; zgodnie z rejestrem idą na listę D6 (nie portuj ich tutaj). Lista z plik:linia na pinie 07d2fbd72 dla każdej funkcji.
- LUKA-04 (klucze i18n): dodaje D5; podaj listę kluczy i teksty PL/EN z weba z liniami.
ZAKRES CELU po tym rozstrzygnięciu: walidacja stron koszyka przez most + komplet tabeli K1 + lista D6 i kontrakt dla D2. K2 i K4 ocenia się dla tego zakresu.

## ZADANIE
1. Zacommituj niezacommitowane raporty w runs/.
2. Uzupełnij tabelę K1 (koniec z NIE_ZMIERZONO) i listy dla D6, D2, D5.
3. git fetch; git merge --no-ff najnowszego origin/rust-port-wip/civ3-claude-20261220 (konflikty: obie strony; tests/suites tylko generatorem) i bramki: engine testy tematu, --lib, bridge_contract, view-model, fmt, clippy -D warnings (1.100.1), check 1.88.0, front tsc, npm run check, testy kontrolera, node tests/bridge_contract.cjs, bramki-przed-push bez czerwonych, git diff --check.
Allowlista i zasady jak w 00-dispatch.md. Stopka bez nazwy modelu.

## Orchestrator decisions (after operator r4, binding for Final Control)

1. The two trailing-whitespace lines come from another topic's file on wip, unchanged: accepted, not a finding against this topic.
2. Model names in commit trailers are removed by the publish step: not a finding.
3. The merge of wip 6a3be04a59 is done (operator r4); a newer wip will be handled by the integration, not required here.
