# Tabela: klik obcego miasta bez zaznaczonej jednostki (D2-72)

Pin web: `07d2fbd72` (tylko `git show`). Port: worktree `claude-wip/d2-obce-miasto`, baza `92c0d6b7c6`.

| # | Element web (plik:linia @07d2fbd72) | Port PRZED (plik:linia, baza 92c0d6b7c6) | Port PO (ten commit) | Status |
|---|---|---|---|---|
| 1 | Klik obcego miasta bez zaznaczenia, widoczne: `offerForeignCityInteraction(clickedCity)` (`gra/src/main.ts:32664`) | `src-tauri/src/gpu3d/map_click.rs:362-375` (`let selected = selected?;`): bez zaznaczenia klik daje `None`, nic się nie dzieje | `map_click.rs` `click_order`: `ClickOrder::ForeignCity` dla widocznego miasta bez atakującego i bez zaznaczenia; `run_click` -> `ClickEffect::ForeignCity` | ZROBIONE |
| 2 | Okno wyboru „informacja czy dyplomacja” (`gra/src/main.ts:13289-13305`, `showCityForeignPick`) | Okno istnieje jako `src-tauri/frontend-v2/src/ui/cityForeignPick.ts`, ale NIC go nie wywołuje (tylko eksport w `ui/portLevel2.ts`) | Zdarzenie `map3d://foreign-city-pick` (`gpu3d/foreign_city_pick.rs`) -> `frontend-v2/src/controller/foreignCityPick.ts` -> `showCityForeignPick`; podłączone w `frontend-v2/src/main.ts` (`createForeignCityPick`) | ZROBIONE |
| 3 | Odpowiedź okna `cityPickShown` / `cityPickClosed`, ten sam bramkownik co „miasto czy jednostka” | `city_pick.rs` `answer` + `CityPickGate` | Ten sam mechanizm: `foreign_city_pick` dzieli `CityPickGate`; `cancel_city_pick` zamyka właściwe okno (`city_pick_foreign`) | ZROBIONE |
| 4 | Klik na mapę przy otwartym oknie zamyka je (tło okna, `main.ts` + `cityForeignPick.ts`) | Dotyczy tylko okna „miasto czy jednostka” | `runtime.rs` `cancel_city_pick` wysyła `ForeignCityPick::Close` gdy otwarte jest okno obcego miasta | ZROBIONE (test Rust) |
| 5 | Esc / klik obok / „Anuluj” okna (`ui/cityForeignPick.ts:157, 208, 242`, `onCancel`) | n/d | `onCancel: () => close(true)` w `controller/foreignCityPick.ts` | ZROBIONE (kod; bez testu JS okna) |
| 6 | Przycisk „Informacja” -> `showForeignCityHexContext` -> `showHexContextPanel(q, r)` (`gra/src/main.ts:13284-13286`, `:13688`) | Brak otwieracza panelu heksu/miasta (runda 1: `onInfo` tylko zamykał okno) | Runda 2: `foreign_city_pick.rs` niesie `q`, `r` miasta (`city.position`); `controller/foreignCityPick.ts` `onInfo` -> `deps.showHex({q, r})` -> `main.ts` `showForeignCityHex` -> `hexOutline.select(hex)` + `pickHex(hex)` (ten sam kod co klik w heks: obrys, `fillHexInfo`) -> panel `[data-hex-selection]` (`hex-info`) dla heksu miasta, potem zamknięcie okna z `focusMap: true`. Wiersz miasta (`hex-city`: nazwa, właściciel, ludność) pojawia się tylko wtedy, gdy miasto jest w klatce mapy (`frame.cities`, `ui/hexInfoPanel.ts:146-152`); test „information at a foreign city…” NIE sprawdza wiersza miasta, bo fixture ma w klatce wyłącznie miasta gracza (`main.mapState.test.mjs` ok. linia 87 i 111). Test sprawdza: obrys heksu, `[data-hex-selection] [data-role="hex-info"]`, zamknięcie okna i wpis `cityPickClosed` (prawdziwy klik `[data-act="info"]`; czerwieni się po cofnięciu wywołania `showHex`) | ZROBIONE z RÓŻNICAMI (sekcja poniżej) |
| 7 | Przycisk „Dyplomacja” -> `openDiplomacyAudience(ownerId)` (`gra/src/main.ts:25326`, wywołanie `:13302`) | `showDiplomacyAudience` (`ui/diplomacyAudience.ts:2473`) nie ma żadnego wywołującego; `diplomacyPanel.ts:416` wymaga `onOpenAudience`, a nikt go nie dostarcza | `onDiplomacy: () => close(true)`, komentarz „MISSING (BRAK, D6-98)” | BRAK, numer D6-98 (zamyka okno, nie otwiera audiencji; wg dopisku rundy 2 nie blokuje zamknięcia tematu) |
| 8 | `diplomacyAvailable: !isBarbarian(ownerId)` (`gra/src/main.ts:13296`) | Stan portu nie ma barbarzyńców (`map_click.rs` `at_war_with`: „the state has no barbarians”) | `diplomacy_available: true` w `foreign_city_pick.rs` | ZROBIONE (stała, bo port nie ma barbarzyńców) |
| 9 | Nazwa cywilizacji właściciela (`ownerDiploLabel`, `gra/src/main.ts:13295`) | brak | `civ_name` z `PlayablePlayer.civilization` (`foreign_city_pick.rs::new`) | ZROBIONE |
| 10 | Miasto we mgle: podpowiedź z nazwą „{miasto} — cel niewidoczny (mgła).” (web `showHintMessage(action.cityName + ' — cel niewidoczny (mgła).', 3500)`, `gra/src/main.ts:32542-32543`; klik `:32631`) | `map_click.rs:378`: `Hint::city_hidden(&city.name)`, 3500 ms (`hint.rs:145-146`); tekst `locales/pl/map-hint.ftl:19` = „{ $city } — cel niewidoczny (mgła).” | Bez zmian; okno nie otwiera się dla miasta we mgle (`ClickOrder::Hint` przed `ForeignCity`); test `city in the fog` przechodzi | ZROBIONE (bez zmiany; sprawdzone w rundzie 2) |
| 11 | Z zaznaczoną jednostką: marsz / atak jak dotąd (`gra/src/main.ts:32595-32603`) | `map_click.rs:369-388` | Bez zmian; test `click_on_a_foreign_city_marches_next_to_it` przechodzi | ZROBIONE (bez zmiany) |
| 12 | Teksty PL/EN okna `cfp-*` | `locales/pl/ui-notices.ftl`, `locales/en/ui-notices.ftl` (klucze `cfp-*` istnieją) | Bez zmian w locales (brak nowych tekstów) | ZROBIONE (brak potrzeby) |

Podsumowanie: klik i okno wyboru są po stronie portu. Dwa przyciski okna (Informacja, Dyplomacja) nie mają celu w porcie (wiersze 6 i 7: BRAK). Natywne okno Tauri i Windows: NIE_ZMIERZONO.

## Runda 2: RÓŻNICE panelu „Informacja” (wiersz 6)

Web `buildHexContextPanelMessage` (`gra/src/main.ts:6788`) i `buildHexContextTooltipHtml` pokazują więcej niż panel portu (`ui/hexInfoPanel.ts` + `controller/hexInfoPresenter.ts`). Różnice, których port nie ma:

- `hexWorkedForMagazyn` (heks w pracy magazynu, `collectWorkedHexOwnerMap`): BRAK;
- `cityIsCityState` / `startCityState` (miasto-państwo): BRAK;
- `konImperialUnlocked` (bramka stadniny konia) i `hasBuiltOwnStudNeighbor` (sąsiedztwo stadniny): BRAK;
- `daninaLabel` (danina heksu) i `playerCivType`: BRAK;
- panel pokazuje się w sekcji mapy SVG `main`, a nie jako HUD `refreshD1bHud` jak w web; skrót B przy panelu (`lastBHex`) nie jest przeniesiony.

Zgodne: heks miasta zostaje wybrany, panel pokazuje wiersz miasta (nazwa, właściciel, ludność) z ramki stanu.
Nie porównano linia po linii całego HTML tooltipa; lista dotyczy pól zidentyfikowanych w `buildHexContextPanelMessage`.
