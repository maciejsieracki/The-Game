# 12 — Obrona r1 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231
GOAL: Poz. 141 — komunikaty i błędy silnika widoczne dla gracza → klucze Fluent (Q76). Obrona odpowiada na 5 zarzutów Evaluatora (11-evaluator-r1.md) z dowodem z drzewa roboczego; bez zmian kodu w src (zarzuty nie wymagają zmiany kodu, a poprawka K1 to pomiar i raport).
RUNDA: 1/10
BAZA: 1b2bf03006a8aa28d5bc4f6d3a30fbbd724786aa (HEAD gałęzi claude-wip/d5-teksty; commit operatora r1)

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — K1 NIE domknięte (korekta r2, zarzut 1 i 2 Evaluatora r2: kanał 5 i wykaz 5b są niekompletne, zob. BLOKADY 2 w 16-obrona-r2.md). Listy plik:linia po kanałach (częściowe) są w sekcji „LISTY PLIK:LINIA" poniżej (generowane `rg` z podanymi komendami, nie z pamięci). Stan po uzupełnieniu:
   - Kanał 1 (linia statusu, `PlayableState.status`): 13 przypisań `state.status =` (poprawka do „11", zob. zarzut 3) + 1 inicjalizacja pola w literale `playable.rs:1781`. Wszystkie 13 przypisań niesie polski tekst (literał, `format!` lub stała). Widoczność: patrz zarzut 2.
   - Kanał 2 (powiadomienia `effects.notify`): 3 wywołania w `domain/general_quick_follow.rs:137, 146, 150`. Linia 108 to deklaracja traitu, nie tekst. Widoczność (korekta r2, ustalona): konsument ustalony — w całym repo nie ma produkcyjnej implementacji traitu `GeneralQuickFollowEffects` ani produkcyjnego wywołania `issue_general_quick_follow`; jedyna implementacja to `MockEffects` w `rust-port/engine/tests/p6_repin_wojna_2_generals.rs:372` (wywołanie testowe `:409`). Wniosek: 3 `notify` NIE docierają do gracza w obecnym buildzie (martwy kod produkcyjny).
   - Kanał 3 (uzasadnienia dyplomacji, `ProposalEvaluation::reject/accept`): 66 wywołań w `domain/diplomacy.rs` (lista poniżej). Uwaga: przy wywołaniach wieloliniowych (np. `diplomacy.rs:3327, 3473, 3502, 3567, 3718, 3796, 3812, 3846, 3941, 3963`) literał jest w następnych liniach; lista podaje linię otwarcia wywołania. Widoczność: zarzut 2.
   - Kanał 4 (`reason: Some(...)`): 39 miejsc. Korekta do operatora: 9 z nich to miejsca `reason: Some(` z polskim tekstem w literale: 7 w `diplomacy.rs` (`2354, 2370, 2383, 2409, 2446, 2454, 2468`) i 2 w `diplomacy_war_peace_profile.rs` (miejsca `reason:` w liniach 643 i 661; literał tekstowy w liniach 644 i 662, korekta r3). Ta liczba 9 to WĄSKA metryka (tylko miejsca `reason: Some(`), a NIE liczba polskich literałów w `diplomacy.rs`: ten plik ma 63 linie z polskim literałem w cudzysłowie (weryfikacja r3: `grep -nP` po `[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]` w literale, plik bez modułu `cfg(test)`), m.in. `ProposalEvaluation::reject/accept` (np. linie 3345, 3926) i etykiety; te linie należą do kanału 3 i kandydatów 5b, nie do kanału 4. `diplomacy_war_peace_profile.rs:55` (`ZDROWIE_AI_PARAM_KEY`) jest kluczem, nie tekstem. `state.rs:428, 457, 515, 527` to szablony `fill(texts.*)` z danych (PL w danych, nie w Rust). `okolica/manual.rs` (12 linii) to identyfikatory snake_case (`"juz_obsadzone"` itd.), nie tekst. `diplomacy.rs` 2596–4198 (7 linii), `recruitment.rs` (4) i `pathfinding.rs` (3) to enumy/zmienne, nie tekst. Stąd operatorowe „diplomacy.rs 14" = 7 PL + 7 enumów.
   - Kanał 5 (stałe i błędy): lista stałych podana poniżej; korekta r2: z 11 pozycji 2 to klucze, nie tekst (`KEY_PROG_WZROSTU`, `ZDROWIE_AI_PARAM_KEY`), a `FIRST_CITY_START_REVEAL_DENIED` występuje dwa razy (duplikat). Stałych tekstowych jest 8 unikalnych (+1 duplikat). Pełna lista kandydatów na literały błędów/hintów/message: sekcja „KANAŁ 5b" na końcu. Literały w wywołaniach błędów (`format!`/`to_owned` w `Err`, `hint`, `message`) NIE są wyliczone w pełni w tej rundzie: wymagają klasyfikacji ręcznej per pod-temat (zob. propozycja podziału, zarzut 5). Ten punkt przyjmuję jako niedomknięty, nie jako kompletny.
   - Poz. 43 → poz. 141: w r1 przeniesiono 0 tekstów (brak zmian kodu), więc lista przeniesień jest pusta.

2. PRZYJMUJĘ — ścieżki dowodowe bridge → viewmodel → UI, ustalone w drzewie `claude-wip/d5-teksty` (HEAD 1b2bf03006):
   - Kanał 1, `state.status` (playable.rs:1149):
     - frontend-v2/src: brak odczytu pola `status` ze stanu rozgrywki (`rg '\bstatus\b' src-tauri/frontend-v2/src --glob '*.ts'` daje tylko statusy UI: `statusLabel`, `statusNote`, `status: 'idle'/'loading'`, `tileYield.status`, `fieldPower.status`, `responder`/`statusNote` itd.). Wniosek: TS nie wyświetla `state.status` jako tekstu.
     - src-tauri/src (Rust, kod nie-testowy): jedyne odczyty `state().status` to `src-tauri/src/gpu3d/map_click.rs:290` → `Hint::of_march_stop` (`src-tauri/src/gpu3d/hint.rs:107-125`). Ta funkcja NIE pokazuje tekstu: dopasowuje prefiks `STOPPED_PREFIX` (`hint.rs:26`, „Marsz przerwany: ") i porównuje resztę z tekstami danych (`ruch_jednostek_params().marsz.teksty`), po czym zwraca klucz Fluent `mh-march-*`. Czyli polski tekst jest tu tokenem protokołu, nie komunikatem.
     - Serializacja (korekta r2): `gpu3d/state_event.rs:167` jest linią w `#[cfg(test)] mod tests` (moduł od `state_event.rs:~125`), więc NIE jest dowodem produkcyjnym. Dowód produkcyjny: `PlayableState` ma `#[derive(Serialize)]` + `#[serde(rename_all = "camelCase")]` i komentarz „state DTO sent to the Tauri frontend after every command" (`rust-port/engine/src/domain/playable.rs:1131-1132`), a pole `pub status: String` (`playable.rs:1149`) nie ma atrybutu `skip`. Odczyt `get_state` idzie przez `bridge.rs:2084`. Wniosek: pole trafia do JSON; brak odczytu w TS (poniżej).
     - Wniosek: DO FRONTU TEKST `state.status` NIE DOCHODZI jako tekst; widoczny dla gracza jest tylko klucz `mh-march-*` z `hint.rs`. Zmiana tekstów kanału 1 wymaga równoległej zmiany dopasowań w `hint.rs` (poza allowlistą, zob. propozycja).
   - Kanał 3, `ProposalEvaluation.reason` (diplomacy.rs:3032):
     - Producenci: `evaluate_proposal`/`evaluate_proposal_with_params` (diplomacy.rs:3260, 3273) wołane tylko z `diplomacy_truce_flow.rs:167` (`propose`). `.propose(` w `rust-port/engine/src` poza testami: 0 wywołań (jedyne w `rust-port/engine/tests/p6_repin_rozejm_silnik.rs`).
     - Konsument UI: `responderPreview.reason` (diplomacyAudience.ts:352, 2176; diplomacyAcceptanceBalance.ts:244, 345). Źródło `responderPreview` to hak `cfg.previewNegotiation` (diplomacyAudience.ts:392, 609, 1802, 2368). Żaden plik w `src-tauri/frontend-v2/src` nie przypisuje `previewNegotiation` (grep: tylko typ i odczyty). Funkcja `showDiplomacyAudience` (diplomacyAudience.ts:2473) nie ma wywołania poza definicją w `src/`. Dlatego hak jest fail-open (diplomacyAudience.ts:1796-1802: bez haka brak ostrzeżenia).
     - Wniosek: w obecnym buildzie uzasadnienia dyplomacji (66 miejsc) do gracza NIE DOCHODZĄ. Ścieżka martwa po stronie UI.
   - Kanał 4 (`reason` DTO): `PeaceGateVerdict`/`reason` (diplomacy_war_peace_profile.rs:643, 661) i `FoundCityAffordance.reason` (state.rs:428-527): brak konsumenta w `rust-port/view-model`, `src-tauri/src` i `src-tauri/frontend-v2/src` (rg po nazwach typów: 0 trafień poza silnikiem). Pola `reason` z `okolica/manual.rs` to ID; ich konsument (`data/derived.rs`, `city_growth.rs`) NIE ustalony w tej rundzie.
   - Kanał 2 (`notify`): konsument ustalony w r2 — brak produkcyjnej implementacji traitu i brak produkcyjnego wywołania `issue_general_quick_follow` (tylko `MockEffects` w testach, `rust-port/engine/tests/p6_repin_wojna_2_generals.rs:372-409`). Nie dochodzi do gracza.
   - Kanał 5 (błędy): ścieżka ogólna istnieje: błąd bridge z polem `message` trafia do UI przez `refusal(error, ...)` (`src-tauri/frontend-v2/src/controller/cityAttack.ts:70-`) i `showHintMessage` (`controller/hintToast.ts:20`). Które konkretne stałe z kanału 5 tą drogą docierają — NIE ustalono per stała w tej rundzie.

3. PRZYJMUJĘ — poprawiona liczba: `rg -n "state\.status\s*=" rust-port/engine/src/domain` daje 13 przypisań (nie 11):
   - jednoliniowe (8): `playable/first_city.rs:149`, `playable_movement.rs:656, 753, 893`, `playable.rs:2418, 2438, 3049, 3243`;
   - wieloliniowe `format!(` (5): `playable_movement.rs:516, 689, 711, 749`, `playable.rs:2184`.
   - Wszystkie 13 zawiera polski tekst (literał, `format!` albo stała `MARCH_NO_MOVEMENT_HINT`, `playable_movement.rs:394`). Pełna lista z numerami linii: sekcja KANAŁ 1 poniżej.
   - Zarzut Evaluatora „4 jednoliniowe z polskim tekstem": zgadza się z liczbą jednoliniowych przypisań z polskimi ZNAKAMI DIAKRYTYCZNYMI (`rg "state\.status = .*[ąćęłńóśźż]"` → 4: `first_city.rs:149`, `playable_movement.rs:753`, `playable.rs:2438, 3243`). Polskie słowa bez diakrytyków ma też `playable.rs:2418` („Dodano gracza testowego."), więc łącznie 8 jednoliniowych z polskim tekstem.
   - Dodatkowo `playable.rs:1781` (`status: "Brak aktywnej sesji."`) to zapis przez literał struktury (14. zapis pola).

4. PRZYJMUJĘ — SHA poprawny: `1b2bf03006a8aa28d5bc4f6d3a30fbbd724786aa` (potwierdzone: `git cat-file -t` → commit; `git rev-parse HEAD` w worktree). Nie edytowałem `00-dispatch.md`: korektę dispatchu wykonuje orkiestrator, zgodnie z uwagą Evaluatora.

5. PRZYJMUJĘ — propozycja podziału poz. 141 na pod-tematy z allowlistami jest zapisana niżej (sekcja PROPOZYCJA PODZIAŁU). To jest propozycja do decyzji orkiestratora (zmiana zakresu tematu), nie DECISION_REQUIRED „spoza gry". Nic nie zmieniam w zakresie bez tej decyzji.

## PROPOZYCJA PODZIAŁU POZ. 141 (do decyzji orkiestratora)

Podział wg kanałów; kolejność od najmniejszego ryzyka. Każdy pod-temat: własne ID, GOAL, allowlista, K1–K3.

- D5-141a — kanał 5, stałe i błędy silnika (8 unikalnych stałych tekstowych + literały błędów wg klasyfikacji KANAŁ 5b). Allowlista: `rust-port/engine/src/**`, `rust-port/engine/tests/**`, `rust-port/i18n/**`, `locales/**`, katalog runu. Zakres widoczności: tylko te stałe/błędy, które potwierdzono w ścieżce bridge → UI (zarzut 2).
- D5-141b — kanał 1, linia statusu (13 przypisań + `playable.rs:1781`). Allowlista: `rust-port/engine/src/domain/playable*.rs`, `rust-port/engine/src/domain/playable/**`, `rust-port/engine/tests/**`, `rust-port/i18n/**`, `locales/**`, katalog runu, PLUS `src-tauri/src/gpu3d/hint.rs` i `src-tauri/src/gpu3d/map_click.rs` (protokół `STOPPED_PREFIX`, `hint.rs:26`, i dopasowania `hint.rs:114-122`). UWAGA: `src-tauri/src/**` jest POZA dotychczasową allowlistą dispatchu; rozszerzenie wymaga decyzji orkiestratora.
- D5-141c — kanał 4, pola `reason` z polskim tekstem (diplomacy.rs ×7, diplomacy_war_peace_profile.rs ×2). Allowlista: `rust-port/engine/src/domain/diplomacy*.rs`, `rust-port/engine/tests/**`, `rust-port/i18n/**`, `locales/**`, katalog runu. Najpierw ustalić konsumenta (zarzut 2: brak konsumenta w UI).
- D5-141d — kanał 3, uzasadnienia dyplomacji (66 wywołań `reject/accept`). Allowlista: `rust-port/engine/src/domain/diplomacy*.rs`, `rust-port/engine/tests/**`, `rust-port/i18n/**`, `locales/**`, `src-tauri/frontend-v2/{src,tools}/**`, katalog runu. Warunek wstępny: najpierw decyzja, czy hak `previewNegotiation` ma być wpięty (w obecnym buildzie zmiana tekstów nie zmienia nic dla gracza). Proponuję ostatni.
- Kanał 2 (3 `notify`) — wchodzi do D5-141a lub osobno, po ustaleniu konsumenta.
- Kanał 6 (pola `_pl`) — poza poz. 141: obsługiwane przez `engineTextKeys.ts` (operator r1); nie ruszać w tym temacie.

Rekomendacja: 141a → 141b (po zgodzie na allowlistę gpu3d) → 141c → 141d. Jeden kanał na rundę, z bramkami.

## POMIAR PRZED/PO
Zmian kodu w r1 nie było (0 przeniesionych). Bramki cargo/node/check-new-code-en nie były uruchamiane (K3 nie dotyczy); nie powstał prywatny `CARGO_TARGET_DIR`, nic do usunięcia.

## TESTY
Brak zmian w kodzie; komendy wykonane tylko read-only: `rg`, `git show`, `git cat-file`, `git rev-parse`, `git diff --stat e8a3b6a290..HEAD` (2 pliki, 96 wstawień, oba w katalogu runu).

## BLOKADY
1. Kanał 1 i 3 nie docierają do gracza w obecnym kodzie (zarzut 2); zmiana tekstów tam to praca bez efektu dla gracza, dopóki nie zmieni się ścieżka UI.
2. Kanał 5: pełna lista literałów błędów wymaga klasyfikacji per pod-temat (niedomknięte w r1).
3. Propozycja 141b wymaga rozszerzenia allowlisty o `src-tauri/src/gpu3d/` (decyzja orkiestratora).
4. F1/F2 z D5-43 (armyListHud, wykluczenia) nadal otwarte; poz. 141 ich nie zamyka.

## RUNDY
1/10 (limit nie wyczerpany).

## NASTĘPNY KROK
Evaluator r2 weryfikuje odpowiedzi 1–5 i listy poniżej. Orkiestrator: (a) decyzja o podziale 141a–d i o rozszerzeniu allowlisty o `src-tauri/src/gpu3d/` dla 141b; (b) korekta SHA w `00-dispatch.md` na `1b2bf03006a8aa28d5bc4f6d3a30fbbd724786aa`.

## DEPLOY/PUSH: NIE WYKONANO

## LISTY PLIK:LINIA (wygenerowane `rg` w `rust-port/engine/src`, stan HEAD 1b2bf03006)

### KANAŁ 1 — `rg -n "state\.status\s*=" domain` (13) + literał struktury
- domain/playable_movement.rs:516:        state.status = format!(
- domain/playable_movement.rs:656:        state.status = MARCH_NO_MOVEMENT_HINT.to_owned();
- domain/playable_movement.rs:689:        state.status = format!(
- domain/playable_movement.rs:711:        state.status = format!(
- domain/playable_movement.rs:749:        state.status = format!(
- domain/playable_movement.rs:753:        state.status = format!("Jednostka {unit_id} ruszyła na {to}.");
- domain/playable_movement.rs:893:    state.status = format!("Jednostka {unit_id}: marsz do {destination}.");
- domain/playable.rs:2184:        self.state.status = format!(
- domain/playable.rs:2418:        self.state.status = "Dodano gracza testowego.".to_owned();
- domain/playable.rs:2438:        self.state.status = format!("Wybrano jednostkę {}. Kliknij sąsiedni heks.", unit_id);
- domain/playable.rs:3049:                self.state.status = format!("Jednostka {unit_id} zamieniona na {new_type_id}.");
- domain/playable.rs:3243:        self.state.status = format!("Tura {} rozpoczęta.", self.state.turn);
- domain/playable/first_city.rs:149:        self.state.status = format!("Miasto {city_name} założone!");
- domain/playable.rs:1781 — literał pola `status: "Brak aktywnej sesji."` (zapis przez strukturę)

### KANAŁ 2 — `rg -n "notify\(" domain/general_quick_follow.rs` (bez deklaracji traitu, linia 108)
- 137:            effects.notify(
- 146:        effects.notify(&format!("Nie można wyznaczyć trasy do {genitive}."), 3200.0);
- 150:    effects.notify(

### KANAŁ 3 — `rg -n "(reject|accept)\(" domain/diplomacy.rs | grep -v "fn "` (66; linia = otwarcie wywołania)
- 3286:        return ProposalEvaluation::reject("Rozejm: dozwolone długości to 5, 10 lub 15 tur");
- 3327:        return ProposalEvaluation::reject(if is_truce {
- 3342:        return ProposalEvaluation::reject("Trwa wojna — ta akcja jest niedostępna");
- 3345:        return ProposalEvaluation::reject("W wojnie pieniądze tylko w ugodzie pokojowej");
- 3395:        return ProposalEvaluation::reject("Trybut niedostępny dla państwa-miasta");
- 3398:        return ProposalEvaluation::reject(RESOURCE_ACCESS_TRADE_WITHDRAWN_REASON);
- 3401:        return ProposalEvaluation::reject("Nieznana pozycja w koszyku");
- 3424:                return ProposalEvaluation::reject(format!(
- 3437:                return ProposalEvaluation::reject(format!(
- 3448:                return ProposalEvaluation::reject("Pakt nieagresji już obowiązuje");
- 3462:                return ProposalEvaluation::reject("Wiarygodność zbyt niska na sojusz");
- 3473:                return ProposalEvaluation::reject(
- 3487:                return ProposalEvaluation::reject(format!(
- 3493:                return ProposalEvaluation::reject(format!(
- 3502:                return ProposalEvaluation::reject(
- 3512:                return ProposalEvaluation::reject("Brak gotowości do sojuszu");
- 3525:                return ProposalEvaluation::reject("Sojusz tego typu już istnieje");
- 3527:            let mut result = ProposalEvaluation::accept(if kind == TreatyKind::DefensiveAlliance {
- 3539:                return ProposalEvaluation::reject(format!(
- 3547:                return ProposalEvaluation::reject(format!(
- 3556:                return ProposalEvaluation::reject(format!(
- 3567:                return ProposalEvaluation::reject(
- 3580:            let mut result = ProposalEvaluation::accept(format!("Trybut {} ¤/turę", per_turn));
- 3592:                return ProposalEvaluation::reject("Oferta trybutu zbyt niska");
- 3595:                return ProposalEvaluation::reject(format!(
- 3604:                let mut result = ProposalEvaluation::accept("Jednorazowy trybut za pokój");
- 3619:                ProposalEvaluation::accept(format!("Oferta trybutu {} ¤/turę przyjęta", amount));
- 3633:                    return ProposalEvaluation::reject(format!(
- 3640:                    return ProposalEvaluation::reject("Brak wartości w darze");
- 3642:                let mut result = ProposalEvaluation::accept("Dar przyjęty");
- 3647:                return ProposalEvaluation::reject("Relacja zbyt niska na handel");
- 3654:                return ProposalEvaluation::reject("Brak wartości w ofercie");
- 3692:                    return ProposalEvaluation::reject("Brak surowca do cyklicznej wymiany");
- 3702:                let mut result = ProposalEvaluation::accept(format!(
- 3709:            let mut result = ProposalEvaluation::accept("Wymiana PW zaakceptowana");
- 3718:                return ProposalEvaluation::reject(
- 3723:                return ProposalEvaluation::reject("Relacja zbyt niska na traktat handlowy");
- 3753:                return ProposalEvaluation::reject("Brak chęci do handlu");
- 3778:                    return ProposalEvaluation::reject("Brak surowca do cyklicznej wymiany");
- 3783:            let mut result = ProposalEvaluation::accept(if has_items {
- 3796:                return ProposalEvaluation::reject(
- 3805:                return ProposalEvaluation::reject("Brak technologii w ofercie");
- 3809:                    return ProposalEvaluation::reject("Brak oferowanej technologii w zamian");
- 3812:                    return ProposalEvaluation::reject(
- 3817:                return ProposalEvaluation::reject(format!(
- 3822:            let mut result = ProposalEvaluation::accept("Wymiana technologii zaakceptowana");
- 3831:                return ProposalEvaluation::reject(format!(
- 3840:                return ProposalEvaluation::reject(format!(
- 3846:                return ProposalEvaluation::reject(
- 3862:            let mut result = ProposalEvaluation::accept(if payload.barbarian_cooperation {
- 3875:                return ProposalEvaluation::reject("Zaufanie zbyt niskie");
- 3879:                return ProposalEvaluation::reject(format!(
- 3885:                return ProposalEvaluation::reject("Brak wskazanego wroga");
- 3887:            ProposalEvaluation::accept("Zgoda na wypowiedzenie wojny wskazanemu wrogowi")
- 3891:                return ProposalEvaluation::reject("Ultimatum wymaga wyraźnej przewagi militarnej");
- 3894:                let mut result = ProposalEvaluation::accept("Warunki ultimatum spełnione");
- 3898:                ProposalEvaluation::reject("Ultimatum odrzucone — warunki zbyt surowe")
- 3905:                return ProposalEvaluation::reject(format!(
- 3919:            let mut result = ProposalEvaluation::accept("Wasalizacja zaakceptowana");
- 3926:                return ProposalEvaluation::reject("Wchłonięcie v1 tylko miasta-państwa");
- 3941:                return ProposalEvaluation::reject(
- 3951:                return ProposalEvaluation::reject(format!(
- 3957:                return ProposalEvaluation::reject(format!(
- 3963:                return ProposalEvaluation::reject(
- 3972:                return ProposalEvaluation::reject(format!(
- 3977:            ProposalEvaluation::accept(format!("Wchłonięcie zaakceptowane ({} ¤)", cost))

### KANAŁ 4 — `rg -n "reason: Some\("` (39) z klasyfikacją
- ./domain/pathfinding.rs:2149:            stop_reason: Some(MarchStopReason::NoPath),
- ./domain/pathfinding.rs:2249:            reason: Some(reason),
- ./domain/pathfinding.rs:2391:            stop_reason: Some(reason),
- ./domain/recruitment.rs:2519:                reason: Some(UnitSpawnBlockReason::BrakManpower),
- ./domain/recruitment.rs:2530:                reason: Some(UnitSpawnBlockReason::BrakManpower),
- ./domain/recruitment.rs:2560:                reason: Some(UnitSpawnBlockReason::BrakManpower),
- ./domain/recruitment.rs:2569:                reason: Some(UnitSpawnBlockReason::BrakLudnosci),
- ./domain/okolica/manual.rs:150:                reason: Some("juz_obsadzone"),
- ./domain/okolica/manual.rs:157:                reason: Some("limit_populacji"),
- ./domain/okolica/manual.rs:167:                    reason: Some("zajete_przez_inne_miasto"),
- ./domain/okolica/manual.rs:175:                    reason: Some("obce_terytorium"),
- ./domain/okolica/manual.rs:181:                reason: Some("poza_zasiegiem"),
- ./domain/okolica/manual.rs:196:            reason: Some("brak_robotnika"),
- ./domain/okolica/manual.rs:230:            reason: Some("brak_ludnosci"),
- ./domain/okolica/manual.rs:237:            reason: Some("centrum_miasta"),
- ./domain/okolica/manual.rs:272:                reason: Some("zajete_przez_inne_miasto"),
- ./domain/okolica/manual.rs:279:                reason: Some("obce_terytorium"),
- ./domain/okolica/manual.rs:285:            reason: Some("poza_zasiegiem"),
- ./domain/okolica/manual.rs:301:        reason: Some("limit_populacji"),
- ./domain/diplomacy_war_peace_profile.rs:643:            reason: Some(format!(
- ./domain/diplomacy_war_peace_profile.rs:661:            reason: Some(
- ./domain/state.rs:428:                reason: Some(fill(
- ./domain/state.rs:457:                reason: Some(fill(
- ./domain/state.rs:515:                reason: Some(fill(
- ./domain/state.rs:527:                reason: Some(fill(
- ./domain/diplomacy.rs:2354:            reason: Some("Brak identyfikatora technologii".to_owned()),
- ./domain/diplomacy.rs:2370:            reason: Some(format!("Nieznana technologia: {id}")),
- ./domain/diplomacy.rs:2383:            reason: Some("Technologia już zbadana".to_owned()),
- ./domain/diplomacy.rs:2409:                reason: Some(format!("Brak wymaganych prerekwizytów/epoki: {id}")),
- ./domain/diplomacy.rs:2446:            reason: Some("Brak klucza surowca".to_owned()),
- ./domain/diplomacy.rs:2454:            reason: Some("Grantor = odbiorca".to_owned()),
- ./domain/diplomacy.rs:2468:            reason: Some("Aktywny grant już istnieje".to_owned()),
- ./domain/diplomacy.rs:2596:            reason: Some(ResourceTransferReason::InvalidQuantity),
- ./domain/diplomacy.rs:2603:            reason: Some(ResourceTransferReason::SameOwner),
- ./domain/diplomacy.rs:2647:            reason: Some(ResourceTransferReason::NoDonorStock),
- ./domain/diplomacy.rs:2662:            reason: Some(ResourceTransferReason::NoRecipientCity),
- ./domain/diplomacy.rs:4176:            reason: Some(SpawnTransferredUnitReason::UnknownType),
- ./domain/diplomacy.rs:4188:            reason: Some(SpawnTransferredUnitReason::UnknownType),
- ./domain/diplomacy.rs:4198:            reason: Some(SpawnTransferredUnitReason::NoCapital),

Klasyfikacja kanału 4 (korekta r3: linie `reason:` vs literał): PL-tekst = diplomacy.rs 2354, 2370, 2383, 2409, 2446, 2454, 2468; diplomacy_war_peace_profile.rs 643 (`reason: Some(format!(`, literał w 644) i 661 (`reason: Some(`, literał w 662). Szablon z danych = state.rs 428, 457, 515, 527. ID = okolica/manual.rs (12). Enumy/zmienne = diplomacy.rs 2596, 2603, 2647, 2662, 4176, 4188, 4198; recruitment.rs (4); pathfinding.rs 2149, 2249, 2391.

### KANAŁ 5 — stałe z polskim literałem (korekta r2: 11 pozycji na liście = 9 tekstowych + 1 duplikat + 2 klucze poza tekstem; wycofane pozycje oznaczone)
- ./domain/start_reveal.rs:36:pub const FIRST_CITY_START_REVEAL_DENIED: &str = "poza oświetlonym obszarem startu"; (tekst; DUPLIKAT z player.rs:91, używany w `start_reveal.rs:98` jako `reason`)
- ./domain/economy_city_params.rs:48:const KEY_PROG_WZROSTU: &str = "próg_wzrostu_wspolczynnik"; **[WYCOFANE r2: klucz JSON, nie tekst dla gracza]**
- ./domain/diplomacy_war_peace_profile.rs:55:pub const ZDROWIE_AI_PARAM_KEY: &str = "dyplomacja_zdrowie_armii_pokój"; **[WYCOFANE r2: klucz parametru, nie tekst dla gracza]**
- ./domain/playable/first_city.rs:47:const REASON_OUT_OF_MAP: &str = "Poza mapą"; (tekst; zwracany jako `Err` w `first_city.rs:207`, owinięty w `playable.rs:1971` „Nie można założyć pierwszego miasta: {reason}")
- ./domain/playable/first_city.rs:48:const REASON_SEA: &str = "Nie można założyć miasta na morzu"; (tekst; `first_city.rs:210`, jw.)
- ./domain/playable/first_city.rs:49:const REASON_MOUNTAINS: &str = "Nie można założyć miasta w górach"; (tekst; jw.)
- ./domain/playable_movement.rs:394:pub const MARCH_NO_MOVEMENT_HINT: &str = "Marsz przerwany: brak punktów ruchu"; (tekst; `playable_movement.rs:656` → `state.status`, kanał 1)
- ./domain/auto_improvements/auto_build_gate.rs:20:pub const AUTO_BUILD_DISABLED_HINT: &str = "Włącz automatyzację budowy w Ustawieniach"; (tekst; w engine/src tylko definicja; używany w `rust-port/engine/tests/p6_repin_autoimpr_terrain.rs:294-295` jako wartość w JSON `constants` — konsument UI nieustalony)
- ./domain/player.rs:91:pub const FIRST_CITY_START_REVEAL_DENIED: &str = "poza oświetlonym obszarem startu"; (DUPLIKAT z start_reveal.rs:36; użycie `player.rs:135` jako `Err`)
- ./domain/turn_economy.rs:1822: `UNIT_RECRUIT_STOCK_ONLY_HINT` = "Za mało surowca w magazynie państwa" (tekst; zwracany przez `turn_economy.rs:1900` jako hint)
- ./domain/resource_access.rs:47:pub const ZLOTO_LABEL: &str = "Złoto"; (tekst-etykieta; komentarz mówi o użyciu w `building-resource-gate.ts` — konsument nieustalony w tej rundzie)

Liczba unikalnych stałych tekstowych: 8 (+1 duplikat, +2 klucze wycofane). Widoczność dla gracza tych stałych: NIEUSTALONA per stała; ścieżka ogólna istnieje (`BridgeError.message` → UI, zob. zarzut 2 kanał 5).

### KANAŁ 5b — kandydaci na literały błędów/hintów/message (korekta r2, nowe)
Metoda (powtarzalna): `rg -n --type rust "\"[^\"]*[ąćęłńóśźż…]…\""` w `rust-port/engine/src`, filtr słów kluczowych (`hint|message|err|reason|notify|error|detail|blocked|brak|nie |Wymaga|zbyt|poza`), odrzucenie linii w `#[cfg(test)]` i w plikach `tests/`. Wynik: 98 linii. **Lista NIE jest kompletna**: literały wieloliniowe, w których słowo kluczowe i polski znak są w różnych liniach (np. `diplomacy.rs:3327-3340`, `diplomacy_locks.rs`), i literały bez słowa kluczowego nie są wyliczone; pełna klasyfikacja wymaga parsera (AST) lub ręcznego przeglądu per pod-temat.

Klasy: [TEKST] = tekst dla gracza (kandydat); [DANE] = nazwa danych/serde/i18n-allow/klucz; [ID] = identyfikator; [DEV] = tekst deweloperski/mapgen/test-helper.

- [TEKST] domain/production_units.rs:214, 2092; domain/turn_economy.rs:1822 (stała, zob. wyżej)
- [TEKST] domain/mapgen/rivers_d/checks.rs:161 [DEV]; domain/mapgen/deposits.rs:175 (`Brak reguły złoża: {}`, Display) [DEV/nieustalone]
- [TEKST] domain/siege_sortie.rs:136, 139, 171, 174, 198, 221 (`none("brak oblegającego" …)`, powód wypadu; widoczność nieustalona — zależy od `none()` i konsumenta `SortieDecision`)
- [TEKST] domain/siege_battle_apply.rs:1449 (`bad(format!("wiersz wieży {r}"))`) [DEV]
- [TEKST] domain/turn_economy_tick.rs:149 (nagłówek danych) [DANE]
- [TEKST] domain/pathfinding.rs:2460 (`własna jednostka na trasie — brak wolnego heksu w zasięgu`; widoczność nieustalona)
- [TEKST] domain/improvement_build.rs:1216, 1219, 1800 (`Some("Poza mapą.")`, `Some("Droga stoi tylko…")`, `Some("Poza terytorium…")`; `Option<&str>` — powód blokady budowy; konsument nieustalony)
- [TEKST] domain/playable_movement.rs:398 (`Armia nie może mieć więcej niż {limit} jednostek`), 750 (`dotarła do celu ataku (bitwa poza zakresem tego wycinka)` — w `state.status`, kanał 1)
- [TEKST] domain/start_reveal.rs:36, player.rs:91 (stała, duplikat)
- [TEKST] domain/negotiation_prune.rs:139 (`Propozycja wygasła — brak odpowiedzi w terminie`; `Ok(Some(...))`; konsument nieustalony)
- [DEV] domain/civ_names.rs:267 (`duplikaty we wspólnej liście nazwMiast`; walidacja danych)
- [TEKST] domain/siege_capture_events.rs:176 (`Wchłonięta dyplomatycznie u{2014} kliknij po szczegóły`), 238 (`… ostatnie miasto przejęte, cywilizacja wyeliminowana`) — komunikaty zdarzeń; widoczność nieustalona (kanał zdarzeń)
- [TEKST] domain/auto_improvements/auto_build_gate.rs:20 (stała, zob. wyżej)
- [TEKST] domain/diplomacy_war_weariness_tick.rs:406 (`pokój z wyczerpania {a}-{b} …`; zdarzenie/log; widoczność nieustalona)
- [TEKST] domain/city_capture_apply.rs:2308, 2313, 2320, 2339 (`przepadł — barbarzyńcy nie dziedziczą zdobyczy`, raport łupu `"brak"`, `"przepadła — …"`; wiersze raportu; widoczność nieustalona — raport zdobycia miasta)
- [TEKST] domain/trade.rs:1572, 1582, 1586 (`brak wspólnej granicy lądowej z {label}`, `brak fizycznego połączenia…`; `Some(format!(…))` — powód niedostępnej trasy; widoczność nieustalona)
- [TEKST] domain/diplomacy.rs:1915 (`Oswojenie zwierząt` — nazwa technologii/danych) [DANE]; 2383, 2409, 2468 (`reason: Some(…)` — kanał 4); 3328, 3330 (`Rozejm/Pokój — brak trwającej wojny`, kanał 3); 3345, 3414, 3425, 3458–3462, 3474, 3494, 3512, 3525, 3548, 3557, 3640, 3654, 3758, 3797, 3813, 3847, 3880, 3891, 3942, 3958, 3964, 3973 (kanał 3: `ProposalEvaluation::reject/accept` lub `reason`; do gracza NIE dochodzą wg zarzutu 2)
- [TEKST] domain/diplomacy_locks.rs:260, 263, 297, 317, 323 (`locked("zablokowana — …")`; blokady przycisków dyplomacji; widoczność nieustalona — sprawdzić konsumenta `locked()` w UI)
- [TEKST] domain/diplomacy_war_peace_profile.rs:644, 662 (kanał 4, `reason`; brak konsumenta w UI wg zarzutu 2)
- [TEKST] domain/general_quick_follow.rs:138, 146 (kanał 2; martwy kod produkcyjny, zarzut 2)
- [TEKST] domain/playable.rs:486 (`map_detail_quality_label: "Średnia"` — etykieta ustawienia, widoczność nieustalona; wartość w DTO) ; 1971 (`Nie można założyć pierwszego miasta: {reason}` — Display; ścieżka bridge)
- [TEKST] domain/brake_power_army.rs:34 (`rola_linia == Some("Oblężnicza")`) [DANE]
- [TEKST] domain/siege_battle_apply.rs:1449 [DEV] (duplikat wpisu wyżej)
- [DANE] domain/ai_turn_core.rs:1069–1075 (`// i18n-allow: key of terrain-yields.json`); domain/economy_city_terrain.rs:24–28, 155, 159 (klucze terenu/pola danych); data/civilizations.rs:775, 872; data/units_combat.rs:75, 169; data/terrain_map.rs:187, 195, 210, 218 (`#[serde(rename)]` nagłówki arkuszy)
- [DANE] domain/siege_capture_events.rs: (linia 176 i 238 wyżej)

Podsumowanie kanału 5b (kandydaci, nie pełny wykaz): linie oznaczone [TEKST] wymagają klasyfikacji widoczności per literał w pod-temacie 141a; linie [DANE]/[DEV]/[ID] do wykluczenia z zakresu. Liczba 98 (korekta r2, zarzut 4 Evaluatora r2; potwierdzona w r3 jako nieodtwarzalna z zapisu r1, nie użyta dalej) to SUROWE trafienia filtra słów kluczowych sprzed klasyfikacji, nie liczba kandydatów i nie liczba literałów gracza. Kandydaci [TEKST] z sekcji 5b: 22 tagi [TEKST] surowo, po czyszczeniu 16 (zob. 16-obrona-r2.md). PEŁNY wykaz kandydatów r3 (metoda: skaner literałów Rust z maskowaniem komentarzy `//`, 409 literałów z polskimi znakami diakrytycznymi + 305 literałów ASCII-only z heurystyką polskich słów kluczowych = 714 pozycji) jest w pliku `18-k1-kandydaci-r3.tsv` w katalogu runu. Klasyfikacja [TEKST]/[DANE]/[DEV] i widoczność dla gracza NIE są wykonane dla tych 714 pozycji: K1 pozostaje NIEDOMKNIĘTE (BLOKADA w 18-operator-r3.md). Wpisów z tagiem [TEKST] w tej sekcji jest 22, ale wpis `siege_battle_apply.rs:1449` jest zdublowany (raz jako [TEKST] [DEV] w linii 9 i ponownie w linii 28, właściwa klasa [DEV]), a `brake_power_army.rs:34` i `diplomacy.rs:1915` mają tag [TEKST] obok [DANE]. Ostateczna lista kandydatów [TEKST] z widocznością (nieustalona per pozycja z powodem) jest w 16-obrona-r2.md, tabela K1. Dla żadnej z tych linii w r2 nie ustalono pełnej ścieżki bridge → UI; ścieżka ogólna (`BridgeError.message` z `src-tauri/frontend-v2/src/controller/cityAttack.ts:70` i `hintToast.ts:20`) jest potwierdzona na poziomie mechanizmu, nie per literał.

Kanał 5, literały w wywołaniach błędów: NIEDOMKNIĘTE (zob. BLOKADY 2 i propozycja 141a). Przykłady podane przez operatora r1 (NIE re-weryfikowane w tej rundzie poza playable.rs:1781 i first_city.rs:149): playable.rs:1781, 1971, 4242, 4599, 5873; turn_economy.rs:1822; unit_replace_wiring.rs:23; mapgen/deposits.rs:175; trade.rs:1572.
