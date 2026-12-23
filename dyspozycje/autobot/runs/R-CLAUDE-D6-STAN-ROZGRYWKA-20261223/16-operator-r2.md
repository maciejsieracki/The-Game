# 16 — Operator r2 (poprawki zarzutów 2, 6, 10, 11)

STATUS: PASS-WITH-NOTES (etap Operatora: poprawki wykonane; ocenę wydaje Evaluator)
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: raport stanu rozgrywki Rust względem webu (pin 07d2fbd72) dla pozycji 2–20 D6, z dowodem plik:linia; w tej rundzie zamknięte zarzuty 2, 6, 10 i 11 z Evaluatora r1. Baza c4f14098, worktree czysty na starcie.

ZMIANY/COMMIT (allowlista: katalog runu, bez zmian w gra/):
- Zarzut 2 (G3): zastrzeżenie w `13` §3 i §5 (wiersz G3) obejmuje 16a, 16b, 17a, 17b i 19g. Dopisano 16a (hash `dataFnv.units`, `tests/p6_1d_civ_bonuses.rs:161`). Nagłówki §2c i wiersz 19g odsyłają do zastrzeżenia. DEC-6 pozostaje usunięta.
- Zarzut 6: `13` §2a wiersz 4 to B4-B-SIEGE bez zależności. Limit miast AI wydzielono jako 13a w §2b, zależności 12 i 13 (ludność w 17d, kolejki w 17e).
- Zarzut 10: pytanie zdefiniowano jako VIS-1 w `13` §3 (bez DEC). Producent klucza `diplomaticallyDiscoveredOwners` ma być zasilany zasięgiem widzenia gracza, jak web (`main.ts:13479`, `:22528`; `diplomacy-layers.ts:253`). Rust ma już `own_player_visible_hexes` (`state.rs:1353`), brakuje wpięcia. Traktowane jako wierne przeniesienie (`docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md:69`), a nie DEC. Wiersz 9 (B4-E) odsyła do VIS-1. Błędny odsyłacz „10a §3 pkt 5” poprawiono: właściwy to tabela „Zalecany podział pozycji 3”, wiersz 5.
- Zarzut 11: `10b` §8 i `12` pkt 1 mają jedno kryterium K2 (commit jest przodkiem bazy i leży w historii linii wip; sam raport nie wystarcza). Wszystkie cztery ROZPOZNANIE są TAK: `c638e4f9` i `925e0f12` to zwykłe commity, `65d73863` i `fd760eb4` to merge.
- Pliki: `13-plan-zbiorczy.md`, `10b-operator-r1.md`, `12-obrona-r1.md`, `16-operator-r2.md`.
- Commit: patrz SHA w odpowiedzi strukturalnej (commit na gałęzi claude-wip/d6-stan-rozgrywka, bez push).

TESTY:
- `git diff --check`: czysto. Zakres diffu względem c4f14098: tylko katalog runu. `git status` przed commitem: tylko cztery pliki runu.
- Cytowania sprawdzone w tej rundzie: `state.rs:1353, :1372, :1384`; `tests/p6_1d_civ_bonuses.rs:161`; `R-PROC-AUTOBOT-RUST-TAURI.md:69`; web `main.ts:13479, :22528` i `diplomacy-layers.ts:253` (wszystkie na bazie lub pinie).
- Ancestry: baza `5aa0efdb9` i cztery ROZPOZNANIE są przodkami HEAD worktree (`git merge-base --is-ancestor`).
- NIE_ZMIERZONO: cargo i testy (temat tylko do odczytu, zgodnie z dispatchem); repin i odnowienie hasha 16a (poza tematem).

BLOKADY: brak. Nierozstrzygnięte: zastrzeżenie G3. Jeśli właściciel czyta „bez regeneracji” jako zasadę ogólną, pięć wymienionych tematów wraca jako DEC.

RUNDY: 2/5 (Operator r2). Ostatni werdykt: Evaluator r1 FAIL, zarzuty 1–9. Ta runda obejmuje zarzuty 2, 6, 10, 11.

NASTĘPNY KROK: Evaluator r2 sprawdza zarzuty 2, 6, 10, 11 i cytowania z tej rundy; potem Final Control. Uwaga dla Evaluatora: `10a` (wiersz 5 tabeli „Zalecany podział”) i `12` zachowują historyczne „D7” i „D6/D7/D8 w 13”. Zostają jako historyczne, a `13` je koryguje.

DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort: high)
