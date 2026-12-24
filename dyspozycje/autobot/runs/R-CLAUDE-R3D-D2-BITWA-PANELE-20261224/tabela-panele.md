# Panele bitwy: web → port (R-CLAUDE-R3D-D2-BITWA-PANELE-20261224)

Web: pin `07d2fbd72`, `gra/src/battle/battleScene.ts` (skrót BS), `gra/src/main.ts` (skrót WM). Silnik: `rust-port/engine/src/domain/`, DTO: `rust-port/view-model/src/battle.rs`. Port: `src-tauri/src/gpu3d/siege_end.rs` (SE), `src-tauri/frontend-v2/src/`.

## 1. Kiedy web pokazuje panele w szturmie

`_manualMode = !gate || hasCommander`, a szturm zawsze ustawia bramkę (`manualControlAllowed`, WM:36980) (BS:2718, 3572). Szturm gracza bez wodza (`isGeneral`) gra więc sam, bez fazy rozstawiania (`deploy`, WM: `new BattleScene` w `onBattlefield`). To jedyny tryb, który prowadzi dziś silnik (brak komend rozkazów).

## 2. Ekrany po walce

| Panel | Web | Widoczny | Dane | Źródło w silniku | Stan |
|---|---|---|---|---|---|
| Ekran końca | `endScreen1E.ts:103`, `_showEndScreen` BS:10666 | każdy koniec: BS:3747 (awaryjne „Pomiń”), 9478 (remis), 9496 (limit rund), 10238 (rozstrzygnięcie) | niżej, pole po polu | niżej | ZROBIONE |
| – nagłówek Zwycięstwo / Porażka / Remis | `endScreen1E.ts:128` | zawsze | `winner`, strona gracza | akcja `End { winner }` (`siege_tactics_loop.rs:1115`), `setup.playerSide` | ZROBIONE |
| – „Tura N · MM:SS” | BS:10708 | zawsze | `roundNo`, `vNow - _battleStartVNow` | `BattleFrameDto.round_no`, `v_now` ostatniej i pierwszej ramki | ZROBIONE |
| – Twoje straty / Straty wroga | `_sideEndStats` BS:10257 | zawsze | HP i maksimum obu stron | `side_end_stats` (`siege_tactics_outcome.rs:265`) na ostatniej ramce i `setup.units[].maxHp` | ZROBIONE |
| – Łupy | BS:10688-10692, `battle-loot.ts:53` | zawsze (0 bez wygranej) | złoto i surowce za zniszczone jednostki | brak: silnik ma tylko parametr `BattleLoot.recruit_cost_pct` (`data/units_combat.rs:294`), łupu nie liczy i nie dolicza graczowi | BRAK ŹRÓDŁA: kafel „— / Łupy · brak danych” (K1) |
| – bohater, „Awans → Weteran”, `winnerLabel` | BS:10693-10699, 10713 | nigdy: parametry są podawane, ale `endScreen1E.ts` ich nie rysuje | – | awans po bitwie: nieportowany (`ai_turn_attack.rs:22`) | pominięte jak w web (K2) |
| – Powrót na mapę | `onFinish` BS:10718 | zawsze | – | `FinishSiegeBattle` | ZROBIONE, zapis wyniku dopiero tutaj |
| – Rozegraj ponownie | `_replayBattle` BS:10572 | zawsze | zapisane składy | brak komendy: jest tylko `Start/Step/Skip/Finish/Abort/SetSpeed` | BRAK ŹRÓDŁA: przycisk nieaktywny z opisem, stopka mówi to samo (K3) |
| – muzyka zwycięstwa / porażki | BS:10684 | koniec | – | poza zakresem panelu | RÓŻNICA: brak (K4) |
| Szczegóły bitwy | `endDetails1E.ts:230`, BS:10425, 10388-10422 | po kliknięciu | niżej | niżej | ZROBIONE |
| – HP przed → po, los, sumy | BS:10388-10422 | jw. | HP startu i końca, `dead`, `routed` | `setup.units[].hp/maxHp`, `BattleFrameUnitDto.hp/dead/routed` | ZROBIONE, zaokrąglenia i kolejność warunków jak w web |
| – ikona klasy | BS:17486 | jw. | konnica / dystans / wręcz | `SetupUnit::is_mounted`, `is_primary_ranged`, `ranged` (`battle_setup_units.rs:124`) | ZROBIONE |
| – nazwa oddziału | BS:17595 (`bu.nazwa`) | jw. | typ; dla wodza tytuł | `setup.units[].modelName` = typ | ZROBIONE; RÓŻNICA dla wodza: typ zamiast tytułu, bo `nazwa` nie wychodzi z `battle_setup` (K5) |
| – nazwa cywilizacji strony | WM:36576 `civLabelForOwner` | jw. | etykieta właściciela | gracz: `params.civ_id` → `civs.json`; pozostali: `PlayableState.owner_labels`; bez etykiety „Gracz” / „Przeciwnik” jak BS:2736 | ZROBIONE |
| – wynik przy remisie | BS:10437-10443 | remis | `winner`, strona gracza | akcja `End { winner }`, `setup.playerSide` | ZROBIONE, zgodne z web: „zwycięstwo <wróg>”, wróg zaznaczony jako zwycięzca. Decyzja właściciela z 2026-12-24 ([dispatch D2-61](../R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224/00-dispatch.md)) (K6) |
| Podsumowanie na mapie | `showPostBattleSummary`, WM:33697-33759 | po „Powrocie”, szturm gracza | składy przed i po, łup, teren, portrety, epoki | częściowo: `SiegeBattleResultDto.hp/removed_unit_ids`; brak łupu, terenu, epok i portretów stron | RÓŻNICA: nie pokazujemy. Kryterium 8 oddaje po ekranie końca fokus oknu 3D; drugi modal w `main` temu przeczy. Panel `ui/postBattleSummary.ts` jest gotowy (K7) |
| Komunikaty po szturmie | WM:36650-36710 (`Szturm udany`, `mur stoi`, `odparty`, `remis`) | po podsumowaniu | wynik zdobycia | `SiegeBattleResultDto.capture`, `capture_blocked`, `siege_ended` (jest) | RÓŻNICA: brak wspólnego komunikatu (`showHintMessage`) w porcie (K8) |

## 3. Panele w trakcie walki

Okno 3D nie ma warstwy HTML (`public/map3d/index.html` ma tylko `input.js` i jest poza allowlistą), a okno `main` leży pod nim. Żaden panel z tej części nie da się więc pokazać w tym temacie; wszystkie są kandydatami. Rozstrzyga najpierw K9: gdzie w porcie mają być panele walki.

| Panel | Web | W szturmie bez ręcznego dowodzenia | Dane | Źródło w silniku | Stan |
|---|---|---|---|---|---|
| Panele boczne oblężenia (mur, siły) | `siegeHud1E.ts`, BS:7833, widoczność BS:7882 | TAK | % muru, brama, liczby machin, piechoty i garnizonu, nazwa miasta | `BattleFrameWallDto`, `BattleFrameUnitDto`, `setup.units`; nazwa miasta ze stanu | RÓŻNICA: brak miejsca (K9) |
| Pasek górny: dowódcy, zegar, tura, przewaga | BS:3012-3198, 10098 | TAK | HP i morale stron, `vNow`, `roundNo` | ramka (HP, morale), `setup` | RÓŻNICA: brak miejsca (K9); portrety stron: brak źródła |
| Minimapa i tempo | BS:3395, 11756, 11911 | TAK | teren, pozycje, prędkość | `setup.grid`, ramka, `speedIdx` | RÓŻNICA: brak miejsca (K9); prędkość ma klawisz V |
| Dziennik starć | BS:2931, 9570 | TAK | wpisy starć | akcje `Clash`, `Log` | RÓŻNICA: brak miejsca (K9) |
| Znacznik pauzy i prędkości | BS:2875, 2898 | po P / V | – | `clock` okna | RÓŻNICA: brak miejsca (K9) |
| Pasek oddziałów | BS:3589, 19254 | NIE (budowany tylko w trybie ręcznym) | skład, rozkazy | – | kandydat po D2-38 |
| Karta zaznaczonego oddziału | BS:3392, 18965 | NIE (zaznaczanie tylko w trybie ręcznym, BS:12200) | oddział, rozkaz | ramka; rozkazy: brak | kandydat po D2-38 |
| Pasek trybu (R / Spacja) | BS:3407, 3635 | NIE: w oblężeniu AUTO jest ukryty (BS:3642-3648) | – | – | nie dotyczy |
| Stan oddziałów (klawisz I) | BS:10354, 10901 | po I | składy teraz | ramka, `setup` | RÓŻNICA: brak miejsca (K9) |

## 4. Kandydaci

- K1 silnik: łup po szturmie. Port `computeBattleLoot` (`game/battle-loot.ts:53`), doliczenie graczowi w `FinishSiegeBattle` i podanie go PRZED zapisem wyniku (ekran końca jest wcześniej).
- K2 silnik: awans weterana po bitwie.
- K3 silnik: komenda powtórzenia bitwy (ta sama `ActiveSiegeBattle` od `StartSiegeStorm`, nowe losowanie jak w web).
- K4 dźwięk końca bitwy.
- K5 silnik: `nazwa` jednostki (tytuł wodza) w `BattleUnitSpawnDto`.
- K6 remis w „Szczegółach”: rozstrzygnięte, zgodne z web („zwycięstwo <wróg>”), decyzja właściciela z 2026-12-24, wykonane w [R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224](../R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224/00-dispatch.md). Oddział, który uciekł z pola: web liczy go jako „Zniszczone, 0%” (`_removeUnitFromScene` ustawia `dead`, BS:9913; warunek BS:10408), choć na mapę wraca z HP. Port zachowuje się jak web.
- K7 podsumowanie na mapie po szturmie.
- K8 komunikat o wyniku szturmu na mapie.
- K9 panele w trakcie walki: decyzja o warstwie HTML nad oknem 3D.
- K10 (zrobione w rundzie 2): teksty są w `locales/{pl,en}/battle-end.ftl` i idą wspólną funkcją `t`.
