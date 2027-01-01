STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72), przy całym murze i braku machin zostaje odmowa; (54) "miasto bez muru" ma własny kod odmowy w `SiegeBattleErrorDto`.
ZMIANY/COMMIT: stan oceniany a4006e1b2b16c3b0ea0a990e8b410aa182bf51ab, merge-base z bazą 3b5257c767 = 3b5257c767. Final Control nie zmieniał kodu i nie commitował.
TESTY: tabela niżej; bramki `--base 3b5257c767 --pelne` na a4006e1b2b: 16 zielonych, czerwonych 0, NIE SPRAWDZONO 1 (gpu3d-lokalnie).
BLOKADY: brak blokad kodu.
RUNDY: 6/10.
NASTĘPNY KROK: integracja przez orkiestratora (bramki na wyniku scalenia z aktualnym wip); dział dopisuje pozycję rejestru dla luk z wierszy 21-28 tabeli K1.
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

1. NAPRAW (zarzut zasadny; naprawiony w a4006e1b2b, nic więcej do zrobienia w tym temacie).
   - `apply_capture_without_battle` woła `apply_capture_to_map(..., CaptureEntry::WithoutBattle)` i pomija `enter_city_hex_after_atk_win`; ścieżka po bitwie (`apply_storm_capture`, `AfterBattle`) zachowuje krok z minimum stosu.
   - Test `capture_without_defenders_spends_movement_per_unit` z `city_capture_apply.rs` z a4006e1b2b~1: FAILED (7001: 0.0 zamiast 2.0); na a4006e1b2b: ok (2 i 0). Teza odpowiedzi potwierdzona.
   - Web `post-battle-map.ts:493-595`: `-1` każdej jednostce osobno; `:377`: minimum tylko po bitwie. Wiersz 6 tabeli K1 jest poprawny.
   - Obserwacja niżej (uwaga 2) o wyrównaniu ruchu przez HUD weba.
2. NAPRAW (zasadny; naprawiony).
   - Wiersze 10 i 16 są zawężone, wiersze 26 (`wonderGateOk`) i 27 (`naukaPool`, spichlerz) dodane z prośbą o wpis; dodatkowo wiersz 28.
   - Warunkowe wpisy `notApplied` w ścieżce zdobycia (`city_capture_apply.rs:772, 773, 791, 1423`) są w wierszach 26-28; stałe (`NOT_APPLIED_ALWAYS`, :241-251) w wierszach 13, 18 i 21-25.
3. NAPRAW (zasadny; naprawiony).
   - `git show 07d2fbd72:gra/src/main.ts`: `settleWonderTransfer` 36089, `endMapSiege` 36220, `runCapitalCapturePlunder` 36221. Wiersze 17, 8 i 16 podają te linie.

Do decyzji człowieka: nic.

## Kryteria końca (pomiar na a4006e1b2b)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: tabela skutków weba z liniami, każdy odwzorowany albo jawna luka | lektura 16-obrona-r2.md (28 wierszy) z `main.ts:36040-36232, 36368-36385`, `post-battle-map.ts:493-595` i listami `not_applied` w porcie; machiny w wierszu 8 (`endMapSiege`/`clearSiegeMachines`) i w K2 | spełnione |
| K1b: każda luka z numerem pozycji rejestru | `git show b8c6bb409e:.../ZADANIA-DZIALOW.md`: są D6-106 (wiersze 13, 18a-b) i D6-108 (18c); wiersze 19-20 mają D2-53; wiersze 21-28 mają tylko decyzje D-ZMA-4/D-ZMB-4 i temat pokrewny albo prośbę o wpis | niespełnione dla wierszy 21-28 (wpis należy do działu, uwaga 1) |
| K1c: ścieżki po bitwie użyte ponownie | `city_capture_apply.rs`: jeden `apply_capture_to_map` dla obu wejść | spełnione |
| K2: test przez most, zdobycie i zużycie machin; cały mur bez machin = odmowa bez zmiany stanu | `cargo test --test suite_g06 capture_without` (2 ok na a4006); engine-testy ZIELONA (odmowa `NoDefendersWallIntact` w istniejących testach szturmu, gpu3d `refused_storms...` ok) | spełnione |
| K3: kod "miasto bez muru" w JSON, test; inne kody bez zmian | diff: tylko dodany `CityWithoutWall`; test w `p4_1i6_dlugi.rs` (`{"code":"city_without_wall","cityId":10}`); engine-testy ZIELONA | spełnione |
| K4: zapis i odczyt po zajęciu daje ten sam stan | tymczasowy test przez most (SaveGame, LoadGame, porównanie; usunięty po pomiarze): drugi zapis identyczny z pierwszym; stan różni się wyłącznie `war_event_log` i `city_capture_details`, które web też czyści przy wczytaniu (`main.ts:10950-10954`) | spełnione (dla stanu zapisywanego) |
| K5: bridge_contract i typy frontu zgodne | bramki bridge-contract-engine, bridge-contract-cjs, frontend-v2-szybkie (typecheck), frontend-v2-testy-node: ZIELONE | spełnione |
| r2: komunikat o zdobyciu jak web, nieprawdziwy ftl poprawiony, typecheck i szybkie bramki | `cityAttack.ts` pokazuje `ccn-city-captured`; diff `locales/{pl,en}/city-attack.ftl`; frontend-v2-szybkie ZIELONA | spełnione (bez bilansu i wejścia do miasta: przyjęta luka D2-53) |
| r3.1: dwa przypadki gpu3d przeniesione bez osłabiania, test uruchomiony | `cargo test --features gpu3d --lib siege_tests` z `REQUIRE_GPU=1`: `refused_storms_answer_what_the_fixture_says` ok, `no_defenders_with_a_catapult_takes_the_city_without_battle` ok; kod `city_without_wall` (web `main.ts:36814-36817`) | spełnione |
| r3.2-3: locales w korzeniu; luk UI nie implementować | `git diff --name-only`; w `cityAttack.ts` brak nowych funkcji poza komunikatem | spełnione |
| r3.4: `inGarnizon` odwzorowane albo jawna luka | `PlayableUnit` nie ma pola; wiersz 13, D6-106 | spełnione |
| r4 i po r4: flaga miasta-państwa i `seed*/applyLive*/inGarnizon` jako jawne luki | wiersze 13 i 18; D6-106 i D6-108 w rejestrze na wip | spełnione |
| r4.3: ostrzeżenia i18n nieblokujące | i18n-kod-en ZIELONA | spełnione |
| r4.4: harness z `--pin-dir`, bramki, cargo test engine i client, clippy | `npm run harness -- --pin-dir <edb8fb56>`: 6 różnic (minimapHud, mapLoadingOverlay, saveLoadDialog), na bazie 3b5257c767 identyczne; engine-testy, client-testy, engine-clippy, client-clippy, src-tauri-clippy ZIELONE | spełnione (różnice harnessu są z bazy) |
| po r4: gpu3d, dwa przypadki siege przechodzą; reszta czerwieni znana | pełne `--lib`: 358 ok, 38 failed, 13 ignored; te same 38 testów failed na bazie 3b5257c767 (34 + 4) | spełnione dla dwóch przypadków; bramka gpu3d-lokalnie pozostaje NIE SPRAWDZONO |
| Dispatch BRAMKI: fmt, diff --check, generate.py --check, testy klienta, bramki-przed-push | `cargo +1.100.1 fmt --check` (engine, client, src-tauri): 0; `git diff --check 3b5257c767 HEAD`: 0; `generate.py --check`: OK; client-testy ZIELONA | spełnione |
| Zakres = allowlista i granice | `git diff --name-only 3b5257c767 HEAD`: brak gra/, Cargo.toml, tests/suites, bridge.rs, renderera; w src-tauri/src tylko dwa pliki objęte zgodą z r3; testy dopisane do istniejących `p6_k5loop_wiring_b.rs` i `p4_1i6_dlugi.rs` (zmienione zachowanie) | spełnione |

Nie zmierzono:
- Pozostałe cele testowe gpu3d po `--lib` (bramka zatrzymuje się na pierwszym czerwonym celu), pełny zestaw na lavapipe oraz joby tylko CI (Windows, MSRV, harnessy z Chromium): brak warunków lokalnie, sprawdza CI.
- Liczba "5919/0/8" z odpowiedzi 1: log bramki podaje tylko ZIELONA, liczby nie odczytałem.
- Zachowanie weba w przeglądarce: tylko lektura kodu z pinu.

## Uwagi (nie wymagają kolejnej rundy)

1. Rejestr D6: luki z wierszy 21-28 (`foundedByOwner`, `rebelState`, `onCityCapturedCulture`, `triggerRebelProtectionWarConsequence`, `syncCityGarnizon`, `wonderGateOk`, `naukaPool`/spichlerz, unifikacja miast-państw) potrzebują numeru pozycji, żeby K1 było spełnione dosłownie. To wpis działu, poza allowlistą tematu.
2. Ruch stosu w webie: po zdobyciu `refreshMapAfterCityCapture` zostawia zaznaczoną jednostkę prowadzącą, a panel kontekstu jednostki woła `buildArmyStackHudStateInner`, który robi `syncStackRuchLeft(stack)` (`main.ts:25697`). W grze z widocznym panelem web może więc po odświeżeniu HUD wyrównać stos do minimum. To ogólne zachowanie HUD (dotyczy każdego stosu, także przed szturmem), a nie krok zdobycia; kod zdobycia w porcie jest zgodny z funkcjami weba. Nie sprawdzone w przeglądarce. Proponuję, żeby dział ocenił to przy temacie stosów (poz. 76), bez zmian tutaj.
3. K4 nie ma testu w repo; pomiar był tymczasowy.
4. `rust-port-wip/civ3-claude-20261220` jest na b8c6bb409e, 913 commitów przed bazą tematu; `git merge-tree` bez konfliktów. Bramki mierzone były na bazie 3b5257c767, więc integracja musi je powtórzyć na wyniku scalenia.
