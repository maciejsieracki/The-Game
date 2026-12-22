# R-CLAUDE-TURA-AI-D-B3-20261222 — Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy w stanie miasta i klasyfikacja odbitych miast jak web; (b) bramka hasContactWith i atWarWithCiv z właścicieli miast; (c) oblężenie i szturm AI; (d) decideAIDiplomacy, forcedWar, decideDefensiveCopyTurn. 1:1 wg pinu 07d2fbd72.

Wykonane: (a), (b), (c). (d) nie wykonane, przechodzi do B4 (dispatch na to pozwala).

## ZMIANY/COMMIT

Commit aa3e7b6969ad2b15b6eb0e97447f23c93defa168 (gałąź claude-wip/tura-ai-db3, baza d4a2c773c). 15 plików, +1883 / -33, wszystkie w rust-port/engine/src i rust-port/engine/tests.

(a) Założyciel
- `PlayableState::founded_by_city` (serde default, `foundedByCity`, pomijane gdy puste; stare sejwy czytają się jako puste).
- Zapis: start z gotową stolicą, `first_city.rs`, `exec_found_city`, obie ścieżki zdobycia w `city_capture_apply.rs`.
- `HomeWarCity.founded_by` zasila `city_founder_id` / `is_city_lost_of`.

(b) Kontakt i wojna
- `HomeWarInput.has_contact` filtruje cele odbicia; ten sam warunek przy utraconych miastach i w `army seeks`.
- `atWarWithCiv` = inny właściciel miasta jest w stanie wojny.

(c) Oblężenia
- `ai_siege.rs`: port `decideAISiegeStance` (siegeAi.ts).
- `ai_auto_siege.rs`: port `scanAutoSiegesAfterAiTurn` po pętli AI (weryfikacja trwających oblężeń, wybór postawy, start oblężenia z blokadą jednostek, zakup maszyny oblężniczej, zdobycie miasta bez obrony).
- Jednostki zablokowane na trwającym oblężeniu zostają po resecie tury z ruchem 0 (main.ts:38147). Dotyczy to także jednostek gracza z wpisem w `oblega_city_by_unit`.
- Ustalenie względem dispatchu: web nie pozwala AI wejść na obce miasto z murem (`executeAiCityMove` odrzuca ruch) i egzekutor portu robi to samo. Brakowało skanu oblężeń po turze AI.

## TESTY

PRZED (baza d4a2c773c, `cargo test --no-fail-fast`): 600 celów, 4785 passed, 1 failed, 2 ignored.
PO: 601 celów, 4803 passed (+18 nowych), 1 failed, 2 ignored.
Jedyny FAIL przed i po jest ten sam: `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (tests/bridge_contract.rs:1522, left 6 / right 2) — stan zastany.

- `cargo clippy --all-targets -- -D warnings` (rust-port/engine): EXIT 0.
- `cargo fmt --check`: czysto. `git diff --check`: czysto.
- `tests/p6_tura_ai_db3.rs`: 18/18. Wektory z wykonania kodu webowego: 233 scenariusze decideAITurn (kontakt 6, założyciel 5, atWar 2, losowe 220) i 433 przypadki decideAISiegeStance.
- Ponowne wygenerowanie wektorów: bajt w bajt identyczne.

Regeneracja (z katalogu rust-port/engine/tests):
`ESBUILD=/tmp/claude-0/s/652261097068/civ3-wt/src-tauri/frontend-v2/node_modules/.bin/esbuild node p6_tura_ai_db3_gen.mjs /tmp/claude-0/s/652261097068/scratchpad/taidb3/web 07d2fbd72f758705f8e1d59cc4968027ffbafe75 > p6_tura_ai_db3_vectors/vectors.json`
(katalog `web` = `git archive 07d2fbd72 gra/src gra/data`).

Zakres parytetu: wektory obejmują `decideAITurn` i `decideAISiegeStance`. Sam skan oblężeń (`ai_auto_siege.rs`) ma testy zachowania w Rust, bez wektorów z webu (web ma go w main.ts).

## Odstępstwa i luki (jawne)

1. Sesja Rust nie ma producenta kontaktu dyplomatycznego. Bez `diplomaticContactEstablished` z importowanego sejwu wszystkie cywilizacje są znane, więc bramka (b) działa dziś tylko dla takich sejwów.
2. Cichy szturm maszyną na obronione miasto (`finishSiegeStormBattle`) nieprzeportowany: zaczyna się oblężenie, wynik `StormDeferred`.
3. Zdobycie AI-AI bez bitwy zwraca błąd D-ZMA-7 z `apply_storm_capture`; zaczyna się oblężenie. Kapitulacja z głodu działa.
4. Oblężenie bez zapisanego oblegającego (import) zostaje bez zmian; web by je zakończył.
5. Barbarzyńcy nie są jednostkami stanu sesji, więc tu nie oblegają.
6. `foundedByOwner` nie jest wpięte w limit zakładania miast ani usunięte z list NOT_APPLIED; `founded_by` nie trafia do `war_world_view`.

## B4 (do nowego dispatchu)

- `decideAIDiplomacy`, `forcedWar`, `decideDefensiveCopyTurn` (punkt d).
- Bitwa szturmu na obronione miasto, w tym AI-AI (luki 2 i 3).
- Producent kontaktu dyplomatycznego w sesji (luka 1).
- Luka 6.

## BLOKADY

Brak. Uwaga: w worktree nie ma plików `raport-1*.md` z runu TURA-AI-D-B2 (jest tylko 00-dispatch.md), więc zakres wzięto z dispatchu B3 i kodu pinu.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator na commicie aa3e7b696.
DEPLOY/PUSH: NIE WYKONANO
