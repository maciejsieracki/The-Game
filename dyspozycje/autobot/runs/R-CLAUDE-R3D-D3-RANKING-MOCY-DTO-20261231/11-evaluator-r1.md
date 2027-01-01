STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231 (D3-71)
GOAL: Most podaje składniki Mocy i ranking państw dla nakładki Mocy, liczone przez silnik jak web (pin 07d2fbd72). Tylko dane i komenda, bez UI (D2).
ZMIANY/COMMIT: ocenia commit 78bf84b1c277a3b9fcbd47f55a857d11f4d97729 (baza 9c358dd4b4, gałąź claude-wip/d3-ranking-mocy). Diff przeczytany w całości: 12 plików, zakres zgodny z allowlistą z dispatchu (bridge.rs, domain/mod.rs, domain/power_ranking_view.rs, tests/bridge_contract.rs, view-model/src/lib.rs, view-model/src/power_ranking.rs, view-model/tests/power_ranking_dto.rs, controller/bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, powerRanking.ts, powerRanking.test.mjs). Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. Brak zmian poza allowlistą. Worktree oceny: /tmp/claude-0/s/895838939024/scratchpad/kontrola/eval-ANKING-MOCY-DTO-20261231-r1 (usunięty po raporcie).
TESTY (własne, świeży worktree na 78bf84b1c2):
- civ-view-model `cargo test --locked --test power_ranking_dto`: 8 passed, 0 failed.
- civ-engine `cargo test --locked --lib power_ranking`: 8 passed, 0 failed (domain::power_ranking_view::tests).
- civ-engine `cargo test --locked --test bridge_contract`: 71 passed, 0 failed.
- frontend-v2 `npm ci` zielone; `npx tsc --noEmit` zielone (exit 0); `node --test src/controller/powerRanking.test.mjs`: 9 pass, 0 fail.
- Zgodność z raportem operatora: potwierdzona dla powyższych zestawów. Operator podał też mutację komparatora sortowania (2 czerwone, przywrócone), fmt/clippy/check 1.88.0 i szybkie bramki; nie powtarzałem ich, nie znalazłem sprzeczności.
- NIE uruchomiono przez Evaluatora (wymagane przez K4 dispatchu lub bramki długie): testy src-tauri (`cargo test`) i clippy src-tauri; pełny zestaw civ-engine (`--lib` bez filtra, poza tematem); pełny zestaw frontend-v2 node (tylko powerRanking.test.mjs); bridge-contract-cjs; `node tools/bramki-przed-push.mjs --pelne`. Operator sam zapisał, że te bramki są NIE URUCHOMIONE.
BLOKADY:
1. Zgodność z webem: lista państw w rankingu nie respektuje mgły (patrz ustalenie 1). Dane wrażliwe (Moc niekontaktowanych państw) trafiają do odpowiedzi.
2. Nienazwana luka: zakres właścicieli (patrz ustalenie 2). Dispatch wymaga nazwanej luki, nie cichej różnicy.
3. K4 niespełnione: brak testów src-tauri i pełnych bramek długich (patrz ustalenie 3).
RUNDY: 1/10
NASTĘPNY KROK: Operator (ten sam ID) usuwa ustalenia 1-3 (ustalenia 4-5 nit, do poprawy w tej samej rundzie). Potem Evaluator r2 i Final Control. Nie integrować, nie pushować.
DEPLOY/PUSH: NIE WYKONANO

## Tabela K1 (składnik / reguła weba / źródło w silniku / stan)
- Składniki Mocy (armia, bitwy, ludki, rekruci, miasta, terytorium, infra, tech, ulepszenia, kultura, religia, zdobycze): web `buildObjectivePowerForOwnerEffective` (main.ts:2795) i `computeObjectivePower` (gra/src/game/power-objective.ts:223) / `power_raw_for_owner` + `compute_objective_power` (brake_power.rs:195) / JEST. Zgodne co do listy kluczy i flagi `military` (brake_power.rs:76-95 czyta `wojskowy` z JSON, jak web).
- Zaokrąglenie Mocy: web `Math.round` / brake_power.rs:35 `floor(x+0.5)` / JEST.
- Podział Militarna/Gospodarcza: web buildPowerRankingByOwner (main.ts:19220-19227, filtr flagi `military`, `Math.round`) / `split_power` (power_ranking_view.rs:51) / JEST.
- Sortowanie i numeracja: web `rows.sort((a,b)=>b.power-a.power)` (main.ts:19237) / `sort_by_key(Reverse)` stabilne (power_ranking_view.rs:92) / JEST.
- Wykluczenie miast-państw: web `filterOwnersForPowerRanking` (power-ranking.ts:33) / `owners_for_power_ranking` (ai_turn_profile.rs:129) / JEST.
- Mgła / lista państw (`showAllCivs`, `getDiplomaticContacts`): web power-ranking.ts:34 i main.ts:22523 / port: brak filtra kontaktów, lista pełna / ODCHYLENIE, nazwane `trybMgly` ale z wyciekiem danych (ustalenie 1).
- Zbiór właścicieli (`allPowerOwnerIds`): web main.ts:19124 (0 + cities + aiStartHexes) / port `all_owner_ids` (power_ranking_view.rs:142: players + city owners) / ODCHYLENIE nienazwane (ustalenie 2).
- Moc efektywna (`objectivePowerForOwnerEffective`, main.ts:19171): port nominalna / nazwana `mocEfektywna`. Akceptowalne (dispatch dopuszcza nazwaną lukę).
- Pozycja absolutna: web `computeAbsolutePowerRank` (main.ts ~22540, power-ranking.ts:55) / `compute_absolute_power_rank` / JEST na mocy nominalnej; zgodne z lukę `mocEfektywna`.
- Etykieta państwa: nazwana `etykietaRankingu`. Wiarygodność `wiarygodnosc`, respekt `respektPrzyklad`, diagnostyka AI `diagnostykaAi`: nazwane, BRAK w DTO. Akceptowalne.
- Eliminacja państw: operator wpisał jako nienazwaną lukę do decyzji Final Control. W kodzie 07d2fbd72 nie znalazłem jawnego filtra eliminacji w `filterOwnersForPowerRanking` ani w `allPowerOwnerIds`; wyjątek dotyczy zakresu właścicieli (ustalenie 2). Decyzja: nazwać lukę albo zmapować zakres właścicieli.

## Ustalenia (do naprawy przez Operatora)

1. (important) Wyciek mgły w odpowiedzi GetPowerRanking. `rust-port/engine/src/domain/power_ranking_view.rs:169` (`all`) i `rust-port/engine/src/domain/ai_turn_profile.rs:129-137` (`owners_for_power_ranking`) nie filtrują właścicieli po kontaktach. Scenariusz: gracz nie ma kontaktu z państwem X (web: `fogOn = true`, main.ts:12801, `filterOwnersForPowerRanking` pomija oid bez `discoveredOwners`, power-ranking.ts:34). Port zwraca wiersz `ranking` z mocą i składnikami X, bo `showAllCivs` nie istnieje w stanie i lista jest "pełna". Oczekiwana poprawka: przefiltrować właścicieli przez zbiór kontaktów (jak `getDiplomaticContacts`, main.ts:22523) przy włączonej mgle, albo nie zwracać wierszy niekontaktowanych państw; alternatywnie zablokować wiersze w DTO tak, by mgła nie ujawniała mocy. Opis luki `trybMgly` w `view-model/src/power_ranking.rs:16-18` ("lista pełna") trzeba poprawić, bo obecnie opisuje wyciek jako stan przewidziany. Zapis w raporcie operatora "lista pełna" nie spełnia kryterium dispatchu "jak w webie (linie)".

2. (important) Nienazwana luka zakresu właścicieli. `power_ranking_view.rs:142-157` buduje zbiór z `state.players` i właścicieli miast. Web `allPowerOwnerIds` (main.ts:19124-19129) buduje z `0`, właścicieli miast i `aiStartHexes`. Różnica może dodać do rankingu gracza bez miast (np. wyeliminowanego, jeśli nadal jest w `state.players`) z mocą z surowych danych. Oczekiwana poprawka: albo zmapować źródło jak w webie, albo dodać nazwaną lukę (np. `eliminacja`) do `KNOWN_POWER_RANKING_GAPS` (`view-model/src/power_ranking.rs:31-38`), `powerRanking.ts:13-20` i testów (`gaps_are_the_known_list_in_order`, `powerRanking.test.mjs`). Dispatch wymaga "nazwana luka w DTO, nie zero"; cicha rozbieżność nie spełnia tego.

3. (important, K4) Brak wymaganych bramek przed READY_FOR_DEPLOY: `cargo test` i `cargo clippy` w `src-tauri` (K4 "src-tauri testy"); pełny zestaw `frontend-v2` node (`npm run test` lub odpowiednik, nie tylko powerRanking.test.mjs); `bridge-contract-cjs`; `node tools/bramki-przed-push.mjs --pelne` (lub zapis, że bramki długie są przeniesione do CI z wyraźnym odnotowaniem). Oczekiwana poprawka: uruchomić i zapisać dokładne wyniki w TESTY.

4. (nit) Zamiana dokumentacji testu w `rust-port/engine/src/bridge.rs`. Blok `/// So the war partners ...` (linia 4135) i dokumentacja `GetPowerRanking` (4136-4138) wstawiły się między dokumentację testu `diplo_list_follows_the_active_seat` a jego funkcję (4172). Efekt: test diplo traci swój opis, a test `power_ranking_is_answered_read_only_for_the_active_seat` (4139) dziedziczy cudzy opis. Oczekiwana poprawka: przenieść linie 4136-4138 tuż przed `#[test]` nowego testu, a linie 4130-4135 przywrócić przed testem diplo.

5. (nit) Dokumentacja `absolute_rank` niezgodna z kodem. `rust-port/view-model/src/power_ranking.rs:106-107` mówi "omitted when the player is not in the ranking", ale `assemble_power_ranking` (`power_ranking_view.rs:130`) zawsze ustawia `Some(...)`. Oczekiwana poprawka: poprawić komentarz (pole zawsze obecne), albo zmienić kod, jeśli takie jest zamierzone; decoder TS (`powerRanking.ts:130`) akceptuje obie wersje.

6. (nit, proces, do rozstrzygnięcia przez orkiestratora) Stopka commita. Dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu ("rozstrzygnięte"), a commit ma `Co-Authored-By: Claude <model> <noreply@anthropic.com>` zgodnie z regułą atrybucji systemu. Kod nie jest tym dotknięty. Decyzja, która stopka obowiązuje, należy do orkiestratora; przy zmianie amend lokalny, bez pusha.

## Ocena K1-K4 (dispatch)
- K1 tabela: wykonana, ale z nienazwaną luką i odchyleniem mgły (ustalenia 1-2). NIE SPEŁNIONE.
- K2 zapytanie przez most: test `power_ranking_is_answered_read_only_for_the_active_seat` zielony. SPEŁNIONE.
- K3 testy zielone, mutacja czerwona: testy zielone po mojej weryfikacji; mutacji nie powtarzałem (raport operatora). Warunek spełniony wg raportu operatora.
- K4 bramki: częściowo. Brak src-tauri testów/clippy i pełnych bramek długich (ustalenie 3). NIE SPEŁNIONE w pełni.
