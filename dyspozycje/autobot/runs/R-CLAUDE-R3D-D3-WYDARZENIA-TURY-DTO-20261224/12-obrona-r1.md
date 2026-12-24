STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224
GOAL: Front dostaje z silnika listę wydarzeń tury aktywnego gracza w kolejności i z treścią jak w webie, z heksem i akcją kamery wtedy, gdy web je ustawia; każde źródło, którego silnik nie zapisuje, jest jawnie wymienione w `gaps`.

ZMIANY/COMMIT:
- Obrona R1 na bazie fb9f833377570291d0950ead8350d19434bdfe41 (HEAD gałęzi claude-wip/d3-wydarzenia). Worktree: /tmp/claude-0/s/895838939024/scratchpad/wt-wydarzenia. Pełny SHA commita obrony jest w polu `commit` wyniku (nie jest wpisany do tego pliku, bo leży w jego własnym commicie).
- Zmienione pliki (tylko allowlista tematu; `git add` konkretnych plików, bez `git add -A`):
  - rust-port/view-model/src/turn_events.rs: nowe luki `GAP_EPOKA_LUDOW_MORZA` (`epokaLudowMorza`, linia 27, po `zmianaEpoki`) i `GAP_LIMIT_WSPOLNY` (`limitWspolnyDziennika`, linia 85, na końcu tabeli); `KNOWN_TURN_EVENTS_GAPS: [&str; 21]` (linia 88); rozszerzone opisy `GAP_ODLOZONE_EOT` (linia 49) i `GAP_UKRYTE_WPISY` (linia 72); opis pola `events` (linie ~146-150).
  - rust-port/view-model/src/lib.rs: eksport obu nowych stałych.
  - rust-port/view-model/tests/turn_events_dto.rs: `TABLE_GAPS` z 21 pozycjami, asercje 21 (linie 56, 97 po zmianie), `gaps[21]` (linia 162).
  - rust-port/engine/src/domain/turn_events_view.rs: usunięta kopia tabeli `TURN_EVENTS_GAPS`; odpowiedź bierze `KNOWN_TURN_EVENTS_GAPS` (linia 47); komentarz modułu opisuje wspólny limit (linie 14-18).
  - rust-port/engine/src/bridge.rs: w dwóch testach asercja liczby luk 19→21 (linie 3260 i 3318). Zmiana wyłącznie w testach.
  - rust-port/engine/tests/turn_events_web_vectors.rs: `dto.gaps.len() == 21` (linia 150), `gaps[21]` (linia 244), nowy test `the_shared_limit_is_always_named_as_a_gap` (linia 156). Wektory webu bez zmian.
  - src-tauri/frontend-v2/src/controller/turnEvents.ts: stałe `GAP_EPOKA_LUDOW_MORZA` (linia 24), `GAP_LIMIT_WSPOLNY` (linia 65), `KNOWN_TURN_EVENTS_GAPS` z 21 pozycjami (linia 68); opisy `GAP_ODLOZONE_EOT` (linia 40) i `GAP_UKRYTE_WPISY` (linia 56).
  - src-tauri/frontend-v2/src/controller/turnEvents.test.mjs: `RUST_ALL_GAPS` z 21 pozycjami (linie 28, 43), nazwa i asercja testu „has 21 names”.
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224/10-operator-r1.md: nowy wiersz 7a (Epoka Ludów Morza), wiersz K2 z „PODAJE” na „LUKA `limitWspolnyDziennika`”, liczba luk 19→21, adnotacja, że tabela testów jest sprzed obrony.
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224/12-obrona-r1.md: ten plik.
- Nie zmieniano: gra/ (tylko przez `git show 07d2fbd72`), playable.rs, siege_capture_events.rs, city_capture_apply.rs (brak nowych zapisów zdarzeń w silniku), HUD, kamera, render, WERSJE.md, playbook.json. Nie dodano do DTO pól `hex`, `action`, `ownerId`.
- Plik 11-evaluator-r1.md jest nieśledzony w worktree i nie wchodzi do commita.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ. Wpis „Epoka Ludów Morza” został pominięty. Dowód z pinu 07d2fbd72 (`git show 07d2fbd72:gra/src/main.ts`, linie 43122-43130): `warEventLog.unshift(stampEventTurn({ id: \`sea-peoples-epoch-t${turn}\`, icon: '\u{1F30A}', title: 'Epoka Ludów Morza', ..., kind: 'enemy', negative: true }, turn)); trimWarEventLog();`, zapis jednorazowo, gdy działa boost Ludów Morza przy erze gracza 2 (flaga `seaPeoplesNoticeShown`).
   Poprawka: luka `GAP_EPOKA_LUDOW_MORZA = "epokaLudowMorza"` (turn_events.rs:27), na pozycji 6 w `KNOWN_TURN_EVENTS_GAPS` (turn_events.rs:94); liczba 19→21 (turn_events.rs:88) z propagacją do: front turnEvents.ts (stała linia 24, lista linia 74), turnEvents.test.mjs (linia 28, asercja 21), view-model tests/turn_events_dto.rs (TABLE_GAPS, asercje), engine tests/turn_events_web_vectors.rs (linie 150, 244), engine src/bridge.rs (linie 3260, 3318). Engine korzysta z jednej tabeli (zarzut 4). Wiersz 7a w 10-operator-r1.md.
   Dowód przeszukania po zmianie (`grep -rn "sea-peoples\|epokaLudowMorza" rust-port src-tauri/frontend-v2/src`): trafienia tylko w definicji luki, liście `KNOWN`, eksporcie, testach i komentarzach. Silnik nadal nie zapisuje wpisu (zakaz z dispatchu).

2. PRZYJMUJĘ, wariant (a). Limit nie jest wspólny w porcie, więc zamiast twierdzić zgodność dodano lukę i opis rozbieżności. Dowód z webu: main.ts:10629-10631 `function trimWarEventLog(): void { trimSidePanelEventLog(warEventLog, 8, warEventDetailOwners); }`, czyli limit obejmuje cały `warEventLog`, także wpisy bez portu.
   Poprawka: luka `GAP_LIMIT_WSPOLNY = "limitWspolnyDziennika"` (turn_events.rs:85, pozycja 21 w tabeli), zawsze obecna w `gaps`. Test `the_shared_limit_is_always_named_as_a_gap` (turn_events_web_vectors.rs:156) sprawdza to dla każdego wektora i przechodzi. Komentarz turn_events_view.rs:14-18 opisuje rozbieżność (web liczy wpisy bez portu, np. `war-*`, `era-*`, `sea-peoples-*`). Wiersz K2 w 10-operator-r1.md: „PODAJE” zastąpione przez „LUKA `limitWspolnyDziennika`”, z adnotacją korekty.
   Wariantu (b) nie wybrano: wektor z żywą luką w tej samej turze wymagałby wpisów bez portu w dzienniku silnika, których port nie niesie, a nowych zapisów silnika nie dodajemy.

3. DO DECYZJI CZŁOWIEKA. Kryterium 7 („gracz dostaje tylko swoje wydarzenia”) zależy od intencji właściciela, bo web nie filtruje `warEventLog` po właścicielu. Kodu nie zmieniano. Dowody z pinu 07d2fbd72:
   - gra/src/main.ts:18843-18935 (`collectTurnEventsUncached`): `events = [...rationAutoEventLog, ...warEventLog, ...villageEventLog, ...tradeRouteEventLog, ...borderMarchEventLog]` bez `isMe`. `isMe` występuje tylko przy miastach (`if (!isMe(city.ownerId)) continue;`), skrzynce dyplomacji (`!isMe(p.allianceWar.recipientOwnerId ?? ME())`) i stole negocjacyjnym (`!isMe(n.awaitingOwnerId)`).
   - gra/src/main.ts:13975-13980: komentarz „`SidePanelEvent` nie ma pola ownera w ogóle, filtrowanie fizycznie niemożliwe bez tagowania wszystkich push-site'ów … jawny dług do Etapu 6”.
   - `withOwnerScopeMemo` (main.ts:3490) to memo (`ownerScope.run(fn)`), nie filtr.
   - Pole `ownerId` istnieje w typie (gra/src/ui/sidePanelHud.ts, zakres 35-86), ale żaden zapis `warEventLog.unshift` (main.ts:10160, 10591, 10707, 10786, 13562, 17343, 31442, 39054, 43122, 47174) go nie ustawia.
   - Korekta do zlecenia: `origin: 'other-civs'` istnieje, ale tylko na wpisach handlu AI↔AI ze scalania odłożonych hintów (gra/src/game/eot-event-defer.ts:198), a czyta go wyłącznie renderer jako filtr zakładek (gra/src/ui/sidePanelEventFilter.ts:18 i 39; sidePanelEventTabs.ts:77). To nie jest filtr po właścicielu.
   - Port zachowuje parytet: każdy aktywny fotel dostaje tę samą listę. Test `turn_events_are_the_same_list_for_every_active_seat` (bridge.rs:3271-3290) przechodzi.
   - Opcje dla właściciela: (A) zmienić kryterium 7 na test parytetu (istniejący test go pokrywa); (B) zlecić D6 tagowanie właściciela w `PlayableSidePanelEvent` i filtr w module. Obrona nie wybiera między nimi.

4. PRZYJMUJĘ. Kopia tabeli usunięta. `rust-port/engine/src/domain/turn_events_view.rs` nie ma już `TURN_EVENTS_GAPS`; odpowiedź używa `KNOWN_TURN_EVENTS_GAPS` (linia 47). Dowód: `grep -n TURN_EVENTS_GAPS rust-port/engine/src/domain/turn_events_view.rs` zwraca tylko `KNOWN_TURN_EVENTS_GAPS` (linie 20, 22, 47). Import z `civ_view_model` obejmuje już ten symbol.

5. PRZYJMUJĘ. Opis `GAP_UKRYTE_WPISY` (turn_events.rs:72 i turnEvents.ts:56) rozszerzono o trwałe usuwanie. Dowód z pinu: main.ts:26370-26420 (`handleSidePanelEventDismiss`) ma gałęzie `war-`, `elim-cs-`, `CITY_CAPTURE_EVENT_PREFIX` (`'capture-'`, main.ts:10622) i `TECH_DONE_EVENT_PREFIX` (`'tech-done-'`, main.ts:26494), każda z `warEventLog.splice`. Następnie `dismissEotOrEraWarLogEntry(warEventLog, id)`, a w gra/src/game/eot-event-defer.ts:40 `if (!id.startsWith('eot-hint-') && !id.startsWith('era-')) return false;`, czyli `eot-hint-*` i `era-*` też są usuwane trwale. Pozostałe karty trafiają do miękkiego `dismissedSidePanelEventIds`, które czyści koniec tury (komentarz main.ts:26365-26370).

6. PRZYJMUJĘ. Opis `GAP_ODLOZONE_EOT` (turn_events.rs:49 i turnEvents.ts:40) mówi teraz, że w fazie końca tury web zwraca pustą listę dla pięciu dzienników. Dowód z pinu: main.ts:18850-18856 `const deferLogs = shouldDeferEotEvents(endTurnInProgress); const events: SidePanelEvent[] = deferLogs ? [] : [...rationAutoEventLog, ...warEventLog, ...villageEventLog, ...tradeRouteEventLog, ...borderMarchEventLog];`. Karty z samego stanu (`revolt-warn-*`, `revolt-*`, `prod-empty-*`, dyplomacja, main.ts:18858-18915) są dopisywane bez warunku `deferLogs`, i opis to również mówi.

TESTY (PRZED = wynik operatora na fb9f833, z raportu 10-operator-r1.md, nie powtarzano przed zmianą; PO = stan po obronie na worktree):
| Bramka | PRZED | PO |
|---|---|---|
| view-model `cargo test` | 147 pass, 0 fail | 147 pass, 0 fail (turn_events_dto 11/0) |
| view-model `cargo fmt --check` / `cargo clippy --all-targets -- -D warnings` | exit 0 / exit 0 | exit 0 / exit 0 |
| engine `cargo test --lib` | 243 pass, 0 fail | 243 pass, 0 fail |
| engine `bridge_contract` | 60 pass, 0 fail | 60 pass, 0 fail (po poprawce asercji 21) |
| engine `turn_events_web_vectors` | 7 pass, 0 fail | 8 pass, 0 fail (+ `the_shared_limit_is_always_named_as_a_gap`) |
| engine `city_panel_web_vectors` / `unit_card_web_vectors` / `r3d_sejw_stan_3d` | 2 / 3 / 36, 0 fail | 2 / 3 / 36, 0 fail |
| engine `cargo fmt --check` / `cargo clippy --all-targets -- -D warnings` | exit 0 / exit 0 | exit 0 (rustfmt jednego pliku, turn_events_view.rs) / exit 0 |
| client `cargo check --all-targets` | exit 0 | exit 0 |
| src-tauri `cargo check --lib` | exit 0 | exit 0 |
| front `tsc --noEmit` | exit 0 | exit 0 |
| front `npm run check` | exit 0 | exit 0 |
| front `node --test` (52 pliki `*.test.mjs` w src i tools) | 447 pass, 0 fail | 447 pass, 0 fail (turnEvents.test.mjs 15/0) |
| `git diff --check` | exit 0 | exit 0 |
Mutacje: nie wykonywano w tej rundzie. Zmiana nie dotyka logiki kolejności, wygasania ani limitu: dotyczy nazw luk, asercji liczb, eksportów i komentarzy. Mutacje M1-M5 z raportu operatora nadal dotyczą tej samej logiki.
Bramki Rust uruchomiono z prywatnym CARGO_TARGET_DIR (w katalogu worktree, `.target`), który usuwa się po bramkach.

BLOKADY:
- Kryterium 7 wymaga decyzji właściciela (pkt 3). Temat nie jest zamknięty do czasu tej decyzji. Obrona nie zmienia kryterium samodzielnie.
- Konflikt stopki commita: zlecenie (00-dispatch.md, sekcja o stopce) każe `Co-Authored-By: Claude <noreply@anthropic.com>`, a instrukcja atrybucji tej sesji każe `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linię `Claude-Session`. Zastosowano wersję sesji, tak jak w commicie fb9f833. Do decyzji orkiestratora.
- Nie użyto szerokiego `pkill`; procesy cargo tej rundy zakończyły się same.

RUNDY: 1/5 (obrona w rundzie 1, bez nowej rundy Operatora).

NASTĘPNY KROK: Evaluator (runda 2) sprawdza odpowiedzi 1, 2, 4, 5 i 6 w commicie obrony (`git diff fb9f833..<commit obrony>`). Pkt 3 wymaga decyzji właściciela: wariant (A) zmiana kryterium 7 na test parytetu albo (B) zlecenie D6. Potem Final Control; przed FC `git merge-tree` ze świeżym wip.

DEPLOY/PUSH: NIE WYKONANO.
