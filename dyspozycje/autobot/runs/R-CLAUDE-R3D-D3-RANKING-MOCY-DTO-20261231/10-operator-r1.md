STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231 (D3-71)
GOAL: Most podaje składniki Mocy i ranking państw dla nakładki Mocy, liczone przez silnik jak web (pin 07d2fbd72). Tylko dane i komenda, bez UI (D2).
ZMIANY/COMMIT: commit 78bf84b1c277a3b9fcbd47f55a857d11f4d97729 na gałęzi claude-wip/d3-ranking-mocy (baza 9c358dd4b4). Allowlista zachowana: rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/mod.rs, rust-port/engine/src/domain/power_ranking_view.rs (nowy), rust-port/engine/tests/bridge_contract.rs, rust-port/view-model/src/lib.rs, rust-port/view-model/src/power_ranking.rs (nowy), rust-port/view-model/tests/power_ranking_dto.rs (nowy), src-tauri/frontend-v2/src/controller/{bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, powerRanking.ts (nowy), powerRanking.test.mjs (nowy)}. Nie zmieniono gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. Raport (ten plik) nie jest w commicie.
TESTY:
- Tabela K1 (składnik / reguła weba / źródło w silniku / stan). Uwaga: numery linii webu w tabeli są tylko dla `buildPowerOverlayData` (ok. 19154) i `buildPowerRankingByOwner` (ok. 19245), zgodnie z komentarzami w kodzie weba. Nazwy pól webowych przy składnikach podano z komentarzy kodu portu (`brake_power.rs`, komponenty `power-objective`); numerów linii dla poszczególnych składników w pinie 07d2fbd72 NIE sprawdzono.
  - Armia (`armia`, military) / web komponent `armia` (power-objective) / `power_raw_for_owner` (jednostki) + `compute_objective_power` / JEST
  - Bitwy (`bitwy`) / web `bitwyPktSum` (EnemyMSum) lub `wygraneBitwy` / `bitwy_pkt_sum` lub `wygrane_bitwy` wg `BattlePowerModel` / JEST
  - Ludki (`ludki`) / web `sumaLudkow` / `suma_ludkow` / JEST
  - Rekruci (`rekruci`, military) / web `rekrutEkw` / `rekrut_ekw` / JEST
  - Miasta (`miasta`) / web `miasta` / `miasta` / JEST
  - Terytorium (`terytorium`) / web `heksyTerytorium` / `heksy_terytorium` / JEST
  - Infrastruktura (`infra`) / web `budynki` / `budynki` / JEST
  - Tech (`tech`) / web `techZbadane` / `tech_zbadane` / JEST
  - Ulepszenia (`ulepszenia`) / web `ulepszeniaTerenu` / `ulepszenia_terenu` / JEST
  - Kultura (`kultura`) / web `kulturaImperium` / `kultura_imperium` / JEST
  - Religia (`religia`) / web `miastaJednoscReligii` / `miasta_jednosc_religii` / JEST
  - Zdobycze (`zdobycze`, zawsze niewojskowe, waga 2) / web `zdobyczePower` / `zdobycze_power` / JEST
  - Epoka jako mnożnik: web mnożnik zawsze 1 (P-B odrzucone) / port identycznie / JEST (zgodnie z webem)
  - Podział Gospodarcza/Militarna: web filtr po fladze `military` na tej samej liście / `split_power` / JEST
  - Ranking: web `buildPowerRankingByOwner` (sort malejąco po power, numeracja od 1) / `assemble_power_ranking` / JEST (remisy: stabilne, kolejność id rosnąco; założenie: web iteruje `allPowerOwnerIds` rosnąco, do potwierdzenia)
  - Lista państw: web `filterOwnersForPowerRanking` z `showAllCivs`, miasta-państwa wykluczone, gracz zawsze / `owners_for_power_ranking` (klastry z `start_plan`) / CZĘŚCIOWO: wykluczenie miast-państw JEST, tryb mgły BRAK (luka `trybMgly`, lista pełna)
  - Mgła/kontakt: web `getDiplomaticContacts` tylko gdy `fogOn`; port nie ma `fogOn` w stanie / BRAK / luka `trybMgly`
  - Moc efektywna (armia efektywna, R-MOC-RANKING-ROZJAZD-Q1=B) / web `objectivePowerForOwnerEffective` / BRAK / luka `mocEfektywna`
  - Pozycja absolutna: web `computeAbsolutePowerRank` / `compute_absolute_power_rank` / JEST (na mocy nominalnej)
  - Wiarygodność / web `getWiarygodnosc` / BRAK / luka `wiarygodnosc`
  - Etykieta państwa / web `civDisplayNameForKey` / `owner_labels` / CZĘŚCIOWO (pominięta, gdy brak; luka `etykietaRankingu`)
  - Przykład respektu / web `respektExample` / BRAK / luka `respektPrzyklad`
  - Diagnostyka AI / web `diagMajorAi` / BRAK / luka `diagnostykaAi`
  - NIENAZWANA LUKA (do decyzji Final Control): eliminacja państw. Web wyklucza wyeliminowanych z rankingu; port nie ma zbioru eliminacji w tej ścieżce, więc wyeliminowany właściciel pozostaje na liście. Nie dodano nazwanej luki, bo wymaga to decyzji o nazwie i kształcie DTO.
- Wynik testów (pełne dokładne liczby):
  - civ-engine --lib: 289 passed, 0 failed (w tym 8 testów domain::power_ranking_view: sortowanie malejąco, remisy po id, wykluczenie miasta-państwa z listy i z sumy, pozycja absolutna liczy tylko silniejsze cywilizacje, nieznany fotel = Err, brak próbki = Err, podział wojskowy/gospodarczy z zaokrągleniem, lista luk w kolejności)
  - civ-engine --test bridge_contract: 71 passed, 0 failed (w tym `power_ranking_is_answered_read_only_for_the_active_seat`: bez zdarzenia, stan bez zmian, fotel aktywny, sześć luk, brak diploList/turnEvents; tabela COMMAND_KINDS 43 wpisy, `get_power_ranking` => 42)
  - civ-view-model (wszystkie testy): 168 passed, 0 failed (w tym 8 nowych w tests/power_ranking_dto.rs)
  - Mutacja: w power_ranking_view.rs komparator sortowania odwrócono (`a.power.cmp(&b.power)`). Czerwone: `ranking_is_sorted_descending_and_numbered_from_one` i `ties_keep_owner_id_order` (2 failed). Przywrócono z kopii (`/tmp/claude-0/s/895838939024/scratchpad/power_ranking_view.rs.bak`), zielone 8/8. Potem zmieniono na `sort_by_key(Reverse)` na żądanie clippy, testy zielone.
  - cargo +1.100.1 fmt --check: engine i view-model zielone
  - cargo +1.100.1 clippy --all-targets -D warnings: civ-engine (cały zestaw celów) zielone; civ-view-model zielone
  - cargo +1.88.0 check --locked: civ-engine --all-targets zielone; civ-view-model (domyślne cele) zielone
  - cargo check --locked --tests (src-tauri, włącza bridge.rs przez #[path]): zielone (sam check; testów i clippy src-tauri NIE uruchomiono)
  - frontend-v2: npm ci zielone; `npx tsc --noEmit` zielone; `npm run check` zielone; `node --test src/controller/powerRanking.test.mjs`: 9 pass, 0 fail
  - git diff --check: czysto
  - bramki quick: `node tools/bramki-przed-push.mjs --base 9c358dd4b4` WYNIK: szybkie bramki zielone (git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy). Pierwsza próba była czerwona w i18n-kod-en (polskie komentarze i komunikaty w nowym kodzie TS/Rust); poprawiono na angielski i bramka jest zielona.
  - NIE URUCHOMIONO (długie, bramki --pelne): engine-testy (pełny zestaw), engine-clippy w wersji bramki (zrobiono ręcznie, zielone), bridge-contract-cjs, frontend-v2-testy-node (pełny zestaw), src-tauri-clippy i testy src-tauri, client/renderer, gpu3d-lokalnie. Wymagają CI lub `--pelne`.
- Uwaga o ostrzeżeniach i18n: bramka zgłasza ostrzeżenia (nie blokują) dla polskich słów bez diakrytyków w literałach (np. "armi" jako klucz składnika, "nie ma" w komunikatach testów). Klucz `armia` jest identyfikatorem wire z webu, zostawiono.
BLOKADY: brak blokad technicznych. Luki nazwane w DTO: mocEfektywna, trybMgly, wiarygodnosc, etykietaRankingu, respektPrzyklad, diagnostykaAi. Nienazwana luka: eliminacja państw (patrz wyżej). Kolejność remisów zakłada rosnące id (do potwierdzenia w webie).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (z tym samym ID) sprawdza: (1) decyzję o nienazwanej luce eliminacji, (2) pełne bramki długie (engine-testy, frontend-v2-testy-node, bridge-contract-cjs, src-tauri-clippy/testy) przed READY_FOR_DEPLOY, (3) trailer commita: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu, a commit ma trailer z reguł systemowych `Co-Authored-By: Claude <model> <noreply@anthropic.com>` (rozstrzygnąć, który obowiązuje; przy zmianie wymagany amend lokalny, bez pusha).
DEPLOY/PUSH: NIE WYKONANO
