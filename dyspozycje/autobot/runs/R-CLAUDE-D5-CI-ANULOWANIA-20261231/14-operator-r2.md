STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANULOWANIA-20261231
GOAL: Poz. 163. Ustalić, dlaczego przebiegi na rust-port-wip/civ3-claude-20261220 są anulowane mimo cancel-in-progress: false, i zapewnić, że każdy push na wip (albo ostatni z serii) dostaje pełny przebieg. Runda 2: naprawić zarzuty 1 i 2 Final Control z rundy 1 (raport 13-final-control-r1.md).
ZMIANY/COMMIT: allowlista (.github/workflows/**, tools/**, katalog runu). W tej rundzie:
  - 10-operator-r1.md: BEZ ZMIAN. Zarzuty 1 i 2 FC są już spełnione w zatwierdzonym stanie HEAD 8674b5c138 (commit Obrony R1, który dopisał wiersz 38 = 8fb1330131, kolumnę workflow i „Razem: 38 (tools-testy 29, rust-renderer 2, rust-lint 2, rust-engine 2, tauri-gpu3d 1, msrv 1, frontend-v2 1)”). Sprawdzone grepem i git diff: plik równy HEAD, zero rozjazdu. Raport FC twierdzi, że tabela kończy się na f36de2b143; to nie zgadza się z plikiem w HEAD (zob. Uwagi).
  - tools/ci-cancel-wip.test.mjs: BEZ ZMIAN (zarzut 3 odrzucony przez FC; linia 133 to `text.replace(GROUP_SHA_PART, 'github.ref }}')`).
  - .github/workflows/*: BEZ ZMIAN.
  - 14-operator-r2.md: nowy raport tej rundy; commit w worktree tematu, gałąź claude-wip/d5-anul. Nie pushowano.
  Wynik: jedyna zmiana rundy to ten raport; SHA commita podany w polu commit wyniku.
TESTY:
  - Weryfikacja zarzutu 1 i 2 na HEAD 8674b5c138: grep wierszy 8fb1330131 (tabela, linia 59), „Razem: 38” i podziału (linia 61): OK; wiersze tabeli zliczone ręcznie: tools-testy 29, rust-engine 2, rust-lint 2, rust-renderer 2, tauri-gpu3d 1, msrv 1, frontend-v2 1, razem 38: zgodne z nagłówkiem.
  - Zarzut 3 (FC): grep `github.ref }}'` w tools/ci-cancel-wip.test.mjs trafia w linię 133 (mutacja na GROUP_SHA_PART), zgodnie z oceną FC.
  - gh api (odczyt): `actions/runs?branch=rust-port-wip/civ3-claude-20261220&status=cancelled&per_page=100 --paginate`, filtr created_at >= 2026-12-31T14:35:18Z. Stan NA CHWILĘ TEJ RUNDY (po snapshocie operatora): 39 przebiegów, w tym 8fb1330131 (cancelled 21:01:55Z) z tabeli oraz 061a4675fc (Tools tests, created 21:18:07Z, cancelled 21:20:40Z), który nie jest w tabeli, bo leży po czasie snapshotu (21:01:15Z). Podział live: Tools tests 30, Rust engine 2, Rust lint 2, Rust renderer 2, Tauri gpu3d 1, MSRV 1, Frontend v2 1. Wiersze 1-38 tabeli są zgodne z live gh api (ten sam SHA, workflow i czasy).
  - Nie uruchamiano actionlint ani node --test ponownie: kod workflow i testy nie zmieniły się od rundy 1 (HEAD 8674b5c138 = badany przez FC: actionlint rc 0, tools/*.test.mjs 749/749, git diff --check rc 0).
  - Cargo/Tauri: nie uruchamiano, brak zmian w Rust; CARGO_TARGET_DIR nie utworzono, nic do usunięcia. Worktree tematu nie usuwano.
BLOKADY: brak techniczne. Patrz Uwagi (pozostałe ograniczenia).
RUNDY: 2/10
NASTĘPNY KROK: Evaluator i Final Control runda 2 z tym samym ID, ze wskazaniem, że zarzuty 1 i 2 są spełnione w HEAD i że tabela jest zamrożona na snapshot 21:01:15Z (wiersz 061a4675fc jest pokazany w tym raporcie, nie w tabeli). Decyzja, czy przenieść wiersz 061a4675fc do tabeli i zmienić snapshot na 21:20:40Z, należy do Operatora/FC; tu nie zmieniano tabeli, żeby nie rozjechać jej z weryfikacją FC.
DEPLOY/PUSH: NIE WYKONANO

## Uwagi

1. Rozjazd z raportem FC: FC w 13-final-control-r1.md pisze, że tabela w 10-operator-r1.md ma 37 wierszy i kończy się na f36de2b143. W HEAD 8674b5c138 (badany przez FC) tabela ma 38 wierszy i kończy się na 8fb1330131. Wygląda na to, że FC czytał wersję sprzed Obrony (lub z pamięci tabeli operatora z rundy 1). Do potwierdzenia przez Evaluatora rundy 2 na HEAD.
2. Nowy przebieg po snapshocie: 061a4675fc (Tools tests, SHA z origin wip, commit „ZADANIA-DZIALOW: D5-165 po FC”) utworzony 21:18:07Z, anulowany 21:20:40Z przez późniejszy pending w tej samej grupie per-ref. Potwierdza ten sam mechanizm po scaleniu ci-cancel. Ten SHA nie zawiera poprawki (`git merge-base --is-ancestor 97d1dee059 061a4675fc` → nie; `.github/workflows/tools-testy.yml` na 061a4675fc nie ma `github.sha`).
3. Poprawka NIE jest na origin: origin/rust-port-wip/civ3-claude-20261220 = cd9c4b052c (D3, BRIDGE-ERROR-KLUCZE), a commit 97d1dee059 (grupa per SHA) jest tylko na gałęzi claude-wip/d5-anul. Skutek w realnym CI na wip nie jest więc jeszcze zmierzony; po pushu (po osobnej autoryzacji) trzeba sprawdzić, że każdy nowy SHA dostaje przebieg. Przebiegi już zakolejkowane (w tym 061a4675fc) nie są zmieniane.
4. Koszt (bez zmian względem rundy 1, do decyzji właściciela): po poprawce przebiegi różnych SHA na wip biegną równolegle (cancel-in-progress pozostaje false), więcej obciążenia runnerów i limitu współbieżności planu.
5. Ograniczenie GitHub (z FC, potwierdzone): grupa per SHA nadal trzyma jedno oczekujące zgłoszenie na jeden SHA, więc ręczne ponowne uruchomienie tego samego SHA czeka w kolejce, a nie startuje równolegle.
6. Pliki untracked 11-evaluator-r1.md i 13-final-control-r1.md w katalogu runu nie są częścią tego commita (nie dodawano ich).
