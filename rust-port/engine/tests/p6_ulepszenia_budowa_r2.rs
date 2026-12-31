//! R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 2 (obrona): K1 (kazda przyczyna odmowy zostawia stan bez
//! zmian), K2 (cofniecie przelicza pole `ulepszenie` heksa), K3 (wycinka: koszt startu, plon przez `advance_turn`,
//! koniec lasu, cofniecie w turze, wczesniejszy koniec przez stan zapisu) i K4 (zapis w srodku tury i wycinki,
//! sejw bez pol). Komendy: `build_improvement` / `undo_improvement`, przejscia przez `advance_turn`, zapis przez
//! `save_json` / `load_json`. Ustawienia scenariusza (teren lasu, pula, badania, cywilizacja) ida przez stan sesji,
//! a stan wycinki i warstwy nie sa wpisywane wprost.
//!
//! Web @ `07d2fbd72`: `applyBuildRequest` `main.ts:16637`, galez wycinki `:16651-16685`, `undoPendingBuildRequest`
//! `:16548`, `syncHexUlepszenieFields` `:16273`, tick `:38710-38755`, `finalizeHexClearing` `:17008`,
//! zapis `:37447-37448`, odczyt `:47314-47318`.
//!
//! ## Tabela asercji (web @ `07d2fbd72`; linie z `gra/src/main.ts`, chyba ze podano inny plik)
//!
//! | Regula | Linie web | Test (ten plik / r1 / modul `playable`) |
//! |---|---|---|
//! | Odmowa nie zmienia stanu; sprawdzenia przed mutacja | `commitBuildRequest` 16733-16797 | `k1_*` (r2), `k1_rejections_leave_state_unchanged` (r1) |
//! | Cofniecie w turze: warstwy i Praca wracaja | `undoPendingBuildRequest` 16548-16580 | `k4_zapis_w_srodku_tury_zachowuje_cofniecie_budowy`, `k2_same_turn_undo_restores_layers_and_work` (r1) |
//! | Cofniecie wycinki: stan znika, Praca tylko gdy istnial | 16558-16562, 16579-16580 | `k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu` |
//! | Po cofnieciu `ulepszenie` = ostatnia warstwa; Brak nie nadpisuje | `syncHexUlepszenieFields` 16275-16285 | `k2_cofniecie_przelicza_ulepszenie_na_ostatnia_warstwe` |
//! | Bramka terytorium przed wycinka i technologia; komunikaty | `assertPlayerTerritoryForBuild` 16607, wywolanie 16643-16648, komunikaty 16595-16605 | `k1_poza_terytorium_gracza` |
//! | Wycinka: wymaga lasu, start z kosztem, bez technologii | `applyBuildRequest` 16651-16685 | `k1_wycinka_odrzucona_poza_lasem`, `k1_wycinka_odrzucona_bez_pracy_na_koszt_startu` |
//! | Plon wycinki: `freshClearingState` i tick, DREWNO (nie Praca) | 16672, tick 38712-38753; `game/improvement-tech.ts:165,176` | `k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu`, `k7_wycinka_zgodna_z_wektorami_weba`, `tick_wycinki_trzy_tury_zgodny_z_wektorem_weba` |
//! | Wygasniecie: las znika (`k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu`); warstwy zalezne od lasu znikaja (`tartak` tylko; `oboz_lowiecki` bez testu) | `finalizeHexClearing` 17008-17017 | `k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu` |
//! | Zalozenie miasta konczy wycinke, bez Pracy | 16172-16173, 16199-16200 | `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` (modul `playable`): zalozenie w fazie AI (plon tury przed zakonczeniem, jak web: tick 38710 przed AI); zakonczenie przez hook fazy AI w `advance_turn` (bez wywolania funkcji); wymaga ZAPISU WPROST `turns_left = 2` (synthetyczny), bo dane pinu (`tury: 1`) koncza wycinke w fazie Economy przed faza AI; miasto dolozone do stanu przed `advance_turn` (odpowiednik zalozenia w fazie AI) |
//! | Koniec tury zatwierdza wpisy (cofniecie niemozliwe) | `commitTurn` 38207 | `k2_undo_after_end_of_turn_is_rejected` (r1), `k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu` |
//! | Zapis wpisow i wycinek | 37447-37448 | `k4_*` (r2) |
//! | Odczyt; brak pola = pusty | 47311-47318 | `k4_sejw_bez_pol_wczytuje_sie_jako_pusty` |
//! | Kwalifikator: wyrab odrzuca heks z wycinka (`improvement-build.ts` 1204-1205); ulepszenie stojace nie kwalifikuje (`improvement-build.ts` 1089) | kwalifikator | `k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie`, `k1_ulepszenie_juz_stoi_odrzucone_przed_mutacja` |
//! | Potwierdzenie usuniecia warstw/lasu (`needsConfirm`) | 16722 | ODROCZONE: decyzja wlasciciela (raport) |
//! | Fort / posterunek / stadnina (rejestracja wezla, 50 koni) | 16735-16790 | ODROCZONE: `k1_fort_posterunek_stadnina_odroczone_bez_zmiany_stanu` |
//! | Budowa wycinki przez AI (usuniecie lasu od razu) | 42934-42962 | NIEPORTOWANE: kandydat, bez kodu |
//! | Cap magazynu drewna przy tiku wycinki (`drewnoCap`) | 38742-38747, `ownerResourceCapFor` `turn-economy.ts:2543` | `k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu`, `k3_cap_drewna_prawie_pelny_magazyn_obcina_plon`, `k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy`, `k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap` |
//! | Nieznana etykieta trudnosci w trakcie wycinki: tura odrzucona w fazie wojny, zapis bez zmian; galaz `ResourceCapUnknown` tylko jednostkowo | `game_difficulty_of` (`turn_war_inputs.rs:143`), `human_resource_cap` (`playable.rs`) | `k3_nieznana_trudnosc_w_trakcie_wycinki_zatrzymuje_ture_w_fazie_wojny`; `k3_nieznana_trudnosc_daje_resource_cap_unknown` (`playable.rs`) |
//! | Odmowa terenem: owce tylko na wzgorzu (`is_owce_base_terrain`) | `improvement_build.rs` (`compute_improvement_build_impact`) | `k1_owce_na_rownine_odrzucone_przez_teren` |
//! | Odmowa lasem (`bydlo` na lesie): kwalifikacja konczy sie `computeImprovementBuildImpact` (`improvement-build.ts:1089` i `:617`); galaz wplywu w `commit` nieosiagalna | `k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje` |
//! | Heks innego panstwa (bramka terytorium, komunikat webu) | `assertPlayerTerritoryForBuild` `:16607`, `:16595-16605` | `k1_heks_innego_panstwa_odrzucony_przed_mutacja` |
//! | Klucze wycinki w toku i cofniecia docieraja do ramki przez most (`GetRenderFrame`); wpis tury wycina heks z podswietlenia | `refreshBuildHighlight` `main.ts:16351-16396`, `filterBuildHighlightHexes` `render/buildHighlight.ts:22-28`, `:16377` | `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` |
//! | Runda 3, zarzut 1: galezie `compute_improvement_build_impact` = None (funkcja, bez komendy) | `improvement-build.ts:617` | blokada lasu: `k1_impact_blokada_lasu_dla_kluczy_zablokowanych`; owce: `k1_impact_owce_tylko_na_wzgorzu`; oboz: `k1_impact_oboz_lowiecki_wymaga_lasu_i_tartaku`; juz stoi: `k1_impact_juz_stojace_ulepszenie_daje_none`; warstwa zywnosci: `k1_impact_warstwa_zywnosci_odrzuca_zestaw_bez_dozwolonego_ukladu`; sektor: `k1_impact_sektor_wylaczny_zdejmuje_stary_element` (galaz odmowy sektora: NIEOSIAGALNA, dowod nizej) |
//! | Runda 3: galaz sektora wylacznego w `compute_improvement_build_impact` (`if key != DROGA && sekt exclusive && after.any(sektor)`) jest NIEOSIAGALNA: wpis tego samego sektora (inny niz `key`) jest dodawany do `removed` przez `improvements_replaced_by_build` (ta sama galaz `sekt` wylaczny), a `key` juz w `after` daje `None` wczesniej; zatem `after` nigdy nie zawiera elementu tego sektora | `improvement-build.ts:575-617` | dowod z kodu; zob. `k1_impact_sektor_wylaczny_zdejmuje_stary_element` |
//! | Runda 3: galaz "brak danych wycinki dla tego ulepszenia" (`playable.rs`, `clearing_yield`) jest NIEOSIAGALNA przy danych pinu: `is_clearing` wymaga `typ == "wycinka"` z katalogu `data/terrain-improvements.json`; jedyny taki wpis to `wyrab`, a `clearing_yield` czyta ten sam plik i dla `wyrab` ma `wycinka` (`praca_per_tura`, `tury`) | `game/improvement-tech.ts:165,176`; dane pinu | dowod z kodu, test nieobowiazkowy |
//! | Runda 3, zarzut 2: komunikat "ten las jest juz w wycince" (`playable.rs:3101-3103`) jest NIEOSIAGALNY przez komendy. Dowod: `build_improvement` (`playable.rs:3023-3026`) kieruje kazde powtorzenie z wpisem tury do cofniecia (`pending_improvements.has`), wiec `commit` nie widzi wpisu tego samego heksu i klucza. Bez wpisu `clearing_hex_keys` (z `hex_clearing`, `playable.rs` `improvement_turn_keys`) odrzuca heks w kwalifikatorze (`qualifies`, galaz `WYRAB`) wczesniej, z komunikatem "nie mozna tu postawic". Zapisany stan wycinki zachowuje wiec te odmowe; test `k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie` asercje na osiagalny komunikat. Galaz do decyzji (usunac jako martwa albo zostawic jako obrone) | `main.ts:16651-16685` | `k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie`; powtorzenie w tej turze: `build_improvement` przechodzi w cofniecie (`k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu`) |
//! | Runda 3: komunikat "ulepszenie niedostepne na tym terenie" (`playable.rs`, galaz `compute` = None w `commit`) jest NIEOSIAGALNY przy spojnym stanie: `commit` dostaje ten sam `existing` co kwalifikator (`placed_improvements` buduje sie z `map.improvements`, `render_frame.rs:1504-1513`), a `create_build_request` -> `qualifies` konczy sie tym samym `compute...is_some()` (`improvement_build.rs`, koniec `qualifies`). Kwalifikator skraca przez `pending_undo` tylko dla heksu z wpisem tury, a wtedy `build_improvement` kieruje do cofniecia. Tresc galezi do decyzji (raport); sama funkcja pokryta testami `k1_impact_*` | `main.ts:16790-16797` (web: `prev.includes`) | `k1_impact_*` (funkcja) |

use std::collections::{BTreeMap, BTreeSet};

use civ_engine::domain::improvement_build::{
    compute_improvement_build_impact, get_improvement_meta,
};
use civ_engine::domain::improvements::TerrainType;
use civ_engine::domain::playable::{PlayableCity, PlayableTerrain};
use civ_engine::domain::start_position::Overlay;
use civ_engine::domain::turn_economy_loop::run_session_economy_tick;
use civ_engine::{CityId, PlayableGame, PlayerId, PositionDto, StartGameParams};
use serde_json::Value;

/// Most gry (`GetRenderFrame`, `BuildImprovement`, `AdvanceTurn`) dla testu K6 w ramce (punkt C, runda 2).
#[allow(dead_code)]
#[path = "../src/bridge.rs"]
mod bridge;
use bridge::{
    BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand, RenderUiParams,
};

/// Dane pinu: `gra/data/econ-params.json` `magazyn_baza_surowce` = 50000 (epoka 1, bez Magazynow); cap drewna
/// wlasciciela = ta baza (web `ownerResourceCapacityPerType`, `turn-economy.ts`).
const MAGAZYN_BAZA_SUROWCE: f64 = 50_000.0;

const HUMAN_OWNER: u64 = 1;
const BIG_POOL: f64 = 1_000_000.0;
const KEYS: &[&str] = &[
    "farma",
    "irygacja",
    "kopalnia_zelaza",
    "droga",
    "pastwisko",
    "tartak",
    "kamieniolom",
    "hodowla_solo",
    "owce",
    "bydlo",
    "lama",
    "wyrab",
];

fn new_plain_game() -> PlayableGame {
    PlayableGame::new_with_founded_start_city(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenariusz: sesja z miastem gracza")
}

/// Sesja z miastem gracza i zbadanymi technologiami tabeli `KEYS` (badania ustawiane w stanie sesji).
fn new_game() -> PlayableGame {
    let game = new_plain_game();
    let mut state = game.state().clone();
    let techs: BTreeSet<String> = KEYS
        .iter()
        .filter_map(|key| get_improvement_meta(key))
        .filter_map(|meta| meta.tech_id)
        .collect();
    state
        .stores
        .researched_techs_by_owner
        .insert(HUMAN_OWNER, techs);
    PlayableGame::from_state(state)
}

/// Zrzut stanu, ktory komendy budowy i tura moga zmienic: warstwy, pula Pracy, lasy, drewno miast gracza.
#[derive(Debug, Clone, PartialEq)]
struct Snap {
    layers: String,
    pool: f64,
    forest: usize,
    wood: f64,
}

fn snapshot(game: &PlayableGame) -> Snap {
    let state = game.state();
    let wood = state
        .cities
        .iter()
        .filter(|c| c.owner_id.get() == HUMAN_OWNER)
        .filter_map(|c| state.economy.city_stock.get(&c.id.get()))
        .filter_map(|stock| stock.get("drewno"))
        .sum();
    Snap {
        layers: serde_json::to_string(&state.map.improvements).expect("warstwy jako JSON"),
        pool: state
            .economy
            .praca_pool_by_owner
            .get(&HUMAN_OWNER)
            .copied()
            .unwrap_or(0.0),
        forest: state
            .map
            .tiles
            .iter()
            .filter(|t| t.terrain == PlayableTerrain::Forest)
            .count(),
        wood,
    }
}

/// Wood that the city economy alone adds to the human cities in the next turn (web `tickEmpireResourcePipeline` credits
/// `city.surowce`, `turn-economy.ts:1764-1800`, called inside `advanceCityEconomy`, `turn-economy.ts:2353`, call at `:2619`).
/// It is measured on the state before the turn, the same state the Economy phase reads (wiring check, not a pin vector).
fn economy_wood_credit(game: &PlayableGame) -> f64 {
    let state = game.state();
    let human_city_ids: BTreeSet<String> = state
        .cities
        .iter()
        .filter(|c| c.owner_id.get() == HUMAN_OWNER)
        .map(|c| c.id.get().to_string())
        .collect();
    let wood = |stock: Option<&BTreeMap<String, f64>>| {
        stock.and_then(|s| s.get("drewno")).copied().unwrap_or(0.0)
    };
    run_session_economy_tick(state)
        .cities
        .iter()
        .filter(|city| human_city_ids.contains(&city.id))
        .map(|city| {
            let id: u64 = city.id.parse().expect("numeric city id");
            wood(city.surowce.as_ref()) - wood(state.economy.city_stock.get(&id))
        })
        .sum()
}

fn capital(game: &PlayableGame) -> (i32, i32) {
    game.state()
        .cities
        .iter()
        .find(|c| c.owner_id.get() == HUMAN_OWNER)
        .map(|c| (i32::from(c.position.x()), i32::from(c.position.y())))
        .expect("scenariusz: miasto gracza")
}

/// Heksy w poblizu stolicy gracza (kandydaci do budowy w tescie).
fn candidates_near_capital(game: &PlayableGame) -> Vec<(i32, i32)> {
    let (cq, cr) = capital(game);
    game.state()
        .map
        .tiles
        .iter()
        .map(|t| (i32::from(t.position.x()), i32::from(t.position.y())))
        .filter(|(q, r)| (q - cq).abs() <= 2 && (r - cr).abs() <= 2)
        .collect()
}

fn tile_terrain(game: &PlayableGame, q: i32, r: i32) -> PlayableTerrain {
    game.state()
        .map
        .tiles
        .iter()
        .find(|t| i32::from(t.position.x()) == q && i32::from(t.position.y()) == r)
        .map(|t| t.terrain)
        .expect("heks na mapie")
}

/// Kopia sesji, w ktorej heks `(q, r)` ma las (ustawienie scenariusza przez stan), z gotowa pula i badaniami.
fn game_with_forest_at(game: &PlayableGame, q: i32, r: i32) -> PlayableGame {
    let mut state = game.state().clone();
    let tile = state
        .map
        .tiles
        .iter_mut()
        .find(|t| i32::from(t.position.x()) == q && i32::from(t.position.y()) == r)
        .expect("heks na mapie");
    tile.terrain = PlayableTerrain::Forest;
    let mut forest_game = PlayableGame::from_state(state);
    forest_game
        .set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    forest_game
}

/// Pierwszy heks w poblizu stolicy, na ktorym wycinka `wyrab` przechodzi (las ustawiony w scenariuszu).
fn forest_game_with_clearing(base: &PlayableGame) -> (PlayableGame, i32, i32) {
    for (q, r) in candidates_near_capital(base) {
        if (q, r) == capital(base) {
            continue;
        }
        let mut game = game_with_forest_at(base, q, r);
        if game.build_improvement("wyrab", q, r).is_ok() {
            game.undo_improvement("wyrab", q, r)
                .expect("cofniecie probne");
            return (game_with_forest_at(base, q, r), q, r);
        }
    }
    panic!("zaden heks w poblizu stolicy nie przyjmuje wycinki");
}

/// Odmowa: blad o oczekiwanym komunikacie, a stan (warstwy, pula, lasy, drewno) bez zmian.
fn assert_rejected_unchanged(game: &mut PlayableGame, key: &str, q: i32, r: i32, expected: &str) {
    let before = snapshot(game);
    let error = game
        .build_improvement(key, q, r)
        .expect_err(&format!("{key} @ {q},{r} powinno byc odrzucone"));
    assert!(
        error.to_string().contains(expected),
        "{key} @ {q},{r}: oczekiwano \"{expected}\", jest \"{error}\""
    );
    assert_eq!(
        snapshot(game),
        before,
        "odmowa {key} @ {q},{r} zmienila stan"
    );
}

/// Wpis heksa z mapy: `(ulepszenie, warstwy)`.
fn hex_entry(game: &PlayableGame, q: i32, r: i32) -> Option<(Option<String>, Vec<String>)> {
    game.state()
        .map
        .improvements
        .iter()
        .find(|e| i32::from(e.position.x()) == q && i32::from(e.position.y()) == r)
        .map(|e| {
            (
                e.ulepszenie.clone(),
                e.ulepszenia.clone().unwrap_or_default(),
            )
        })
}

// ---------------------------------------------------------------------------------------------
// K1: kazda przyczyna odmowy zostawia stan bez zmian.
// ---------------------------------------------------------------------------------------------

#[test]
fn k1_wycinka_odrzucona_poza_lasem() {
    let mut game = new_game();
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let (q, r) = candidates_near_capital(&game)
        .into_iter()
        .find(|&(q, r)| {
            tile_terrain(&game, q, r) != PlayableTerrain::Forest && (q, r) != capital(&game)
        })
        .expect("heks bez lasu w poblizu stolicy");
    assert_rejected_unchanged(
        &mut game,
        "wyrab",
        q,
        r,
        "wycinka wymaga lasu na tym heksie",
    );
}

#[test]
fn k1_wycinka_odrzucona_bez_pracy_na_koszt_startu() {
    let base = new_game();
    let (mut game, q, r) = forest_game_with_clearing(&base);
    game.set_owner_praca_pool(HUMAN_OWNER, 0.0).expect("pula");
    assert_rejected_unchanged(&mut game, "wyrab", q, r, "Za malo Pracy na wycinke");
}

#[test]
fn k1_ulepszenie_juz_stoi_odrzucone_przed_mutacja() {
    let mut game = new_game();
    let (key, q, r) = first_accepted(&mut game);
    game.advance_turn().expect("koniec tury zatwierdza budowe");
    // Warstwa stoi z poprzedniej tury: ponowna budowa nie jest cofnieciem (brak wpisu), tylko odmowa.
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let before = snapshot(&game);
    let error = game
        .build_improvement(key, q, r)
        .expect_err("ulepszenie juz stoi");
    // Web: kwalifikator odrzuca ulepszenie, ktore juz stoi (`improvement-build.ts:1089`), wiec `req` nie powstaje.
    // Rust daje ten sam wynik przez kwalifikacje; gałąź "juz stoi" w `commit_improvement_build` zostaje jako obrona.
    assert!(
        error.to_string().contains("nie mozna tu postawic"),
        "{error}"
    );
    assert_eq!(snapshot(&game), before, "odmowa zmienila stan");
}

#[test]
fn k1_ulepszenie_niedostepne_dla_cywilizacji() {
    let mut game = new_game();
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let (q, r) = candidates_near_capital(&game)
        .into_iter()
        .find(|&(q, r)| {
            tile_terrain(&game, q, r) != PlayableTerrain::Forest && (q, r) != capital(&game)
        })
        .expect("heks w poblizu stolicy");
    // Lama wymaga cywilizacji inkaskiej; domyslna cywilizacja sesji tego nie spelnia.
    assert_rejected_unchanged(
        &mut game,
        "lama",
        q,
        r,
        "niedostepne dla twojej cywilizacji",
    );
}

#[test]
fn k1_nie_mozna_tu_postawic_gdy_brak_kwalifikacji() {
    let mut game = new_game();
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    // Kopalnia zelaza wymaga zloza zelaza pod heksem; w poblizu stolicy zwykle go nie ma.
    let target = candidates_near_capital(&game)
        .into_iter()
        .find(|&(q, r)| {
            let before = snapshot(&game);
            let rejected = game.build_improvement("kopalnia_zelaza", q, r).is_err();
            assert_eq!(snapshot(&game), before, "proba zmienila stan");
            rejected
        })
        .expect("heks bez zloza zelaza w poblizu stolicy");
    let (q, r) = target;
    assert_rejected_unchanged(&mut game, "kopalnia_zelaza", q, r, "nie mozna tu postawic");
}

#[test]
fn k1_poza_terytorium_gracza() {
    let mut game = new_game();
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let (cq, cr) = capital(&game);
    let far = game
        .state()
        .map
        .tiles
        .iter()
        .map(|t| (i32::from(t.position.x()), i32::from(t.position.y())))
        .find(|(q, r)| (q - cq).abs() >= 8 || (r - cr).abs() >= 8)
        .expect("heks poza terytorium");
    assert_rejected_unchanged(
        &mut game,
        "farma",
        far.0,
        far.1,
        "Poza terytorium — rozszerz okolicę miasta",
    );
}

#[test]
fn k1_fort_posterunek_stadnina_odroczone_bez_zmiany_stanu() {
    let mut game = new_game();
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let (q, r) = candidates_near_capital(&game)[0];
    for key in ["fort", "posterunek", "stadnina"] {
        assert_rejected_unchanged(&mut game, key, q, r, "kolejnym etapie");
    }
}

// ---------------------------------------------------------------------------------------------
// K2: cofniecie przelicza pole `ulepszenie` jak web `syncHexUlepszenieFields`.
// ---------------------------------------------------------------------------------------------

#[test]
fn k2_cofniecie_przelicza_ulepszenie_na_ostatnia_warstwe() {
    let mut game = new_game();
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let mut checked = false;
    for (q, r) in candidates_near_capital(&game) {
        for first in KEYS {
            if game.build_improvement(first, q, r).is_err() {
                continue;
            }
            let after_first = hex_entry(&game, q, r);
            for second in KEYS {
                if second == first {
                    continue;
                }
                if game.build_improvement(second, q, r).is_err() {
                    continue;
                }
                let stacked = hex_entry(&game, q, r).expect("heks z warstwami");
                let layers_ok = stacked.1.len() == 2;
                let ulepszenie_differs =
                    stacked.0 != after_first.as_ref().and_then(|e| e.0.clone());
                if layers_ok && ulepszenie_differs && stacked.0.is_some() {
                    game.undo_improvement(second, q, r)
                        .expect("cofniecie drugiej warstwy");
                    let undone = hex_entry(&game, q, r).expect("heks z pierwsza warstwa");
                    assert_eq!(
                        undone.1,
                        vec![first.to_string()],
                        "zostaje pierwsza warstwa"
                    );
                    assert_eq!(
                        undone.0,
                        after_first.and_then(|e| e.0),
                        "ulepszenie heksa po cofnieciu {second} ma byc z ostatniej pozostalej warstwy {first}"
                    );
                    checked = true;
                    break;
                }
                game.undo_improvement(second, q, r)
                    .expect("cofniecie probne");
            }
            if checked {
                break;
            }
            game.undo_improvement(first, q, r)
                .expect("cofniecie probne");
        }
        if checked {
            break;
        }
    }
    assert!(
        checked,
        "brak pary warstw o roznych ulepszeniach na jednym heksie"
    );
}

/// Pierwsza para (klucz, heks) przyjeta przy duzej puli (wspolne dla testow z budowa).
fn first_accepted(game: &mut PlayableGame) -> (&'static str, i32, i32) {
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    for (q, r) in candidates_near_capital(game) {
        for key in KEYS {
            if game.build_improvement(key, q, r).is_ok() {
                return (key, q, r);
            }
        }
    }
    panic!("zadne ulepszenie nie przeszlo budowy w poblizu stolicy");
}

// ---------------------------------------------------------------------------------------------
// K3: wycinka przez komendy i advance_turn.
// ---------------------------------------------------------------------------------------------

#[test]
fn k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu() {
    let base = new_game();
    let (mut game, q, r) = forest_game_with_clearing(&base);
    let before = snapshot(&game);
    let cost = get_improvement_meta("wyrab").expect("wyrab").koszt_praca;

    game.build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let started = snapshot(&game);
    assert!(
        (before.pool - started.pool - cost).abs() < 1e-9,
        "koszt startu {cost} nie pobrany ({} -> {})",
        before.pool,
        started.pool
    );
    assert_eq!(started.forest, before.forest, "las stoi przed koniec tury");
    assert_eq!(started.wood, before.wood, "drewno nie plynie przed tura");

    // Ponowny klik w tej samej turze = cofniecie: Praca wraca, stan jak przed startem.
    game.build_improvement("wyrab", q, r)
        .expect("cofniecie wycinki");
    assert_eq!(
        snapshot(&game),
        before,
        "cofniecie wycinki nie przywrocilo stanu"
    );

    // Ponowny start i koniec tury: plon drewna z danych (`praca_per_tura`), las znika.
    game.build_improvement("wyrab", q, r)
        .expect("ponowny start");
    let credit = economy_wood_credit(&game);
    game.advance_turn().expect("koniec tury: plon wycinki");
    let finished = snapshot(&game);
    assert!(
        (finished.wood - before.wood - 50.0 - credit).abs() < 1e-9,
        "clearing yield: expected 50 wood and economy credit {credit}, got {}",
        finished.wood - before.wood
    );
    assert_eq!(
        finished.forest,
        before.forest - 1,
        "las nie zniknal po wycince"
    );
    assert_eq!(tile_terrain(&game, q, r), PlayableTerrain::Plains);

    // Po koncu tury cofniecie wycinki jest odrzucane i nie zmienia stanu.
    assert!(game.undo_improvement("wyrab", q, r).is_err());
    assert_eq!(snapshot(&game), finished);
}

#[test]
fn k3_zakonczona_wycinka_nie_plynie_ponownie() {
    let base = new_game();
    let (mut game, q, r) = forest_game_with_clearing(&base);
    game.build_improvement("wyrab", q, r).expect("start");
    game.advance_turn().expect("koniec tury");
    let after_first = snapshot(&game);
    let credit = economy_wood_credit(&game);
    game.advance_turn().expect("kolejna tura");
    assert!(
        (snapshot(&game).wood - after_first.wood - credit).abs() < 1e-9,
        "a finished clearing must not yield wood in later turns (except the city economy credit)"
    );
}

// ---------------------------------------------------------------------------------------------
// K4: zapis i odczyt stanu tury i wycinki.
// ---------------------------------------------------------------------------------------------

fn save_and_load(game: &PlayableGame) -> PlayableGame {
    let text = game.save_json().expect("zapis sesji");
    PlayableGame::load_json(&text).expect("odczyt sesji").0
}

/// Obiekt sesji zapisu (ten, w ktorym jest `siegeBattlesStarted`), do edycji pol w tescie.
fn playable_session_object(value: &mut Value) -> Option<&mut serde_json::Map<String, Value>> {
    match value {
        Value::Object(map) => {
            if map.contains_key("siegeBattlesStarted") {
                return Some(map);
            }
            for child in map.values_mut() {
                if let Some(found) = playable_session_object(child) {
                    return Some(found);
                }
            }
            None
        }
        Value::Array(items) => {
            for child in items.iter_mut() {
                if let Some(found) = playable_session_object(child) {
                    return Some(found);
                }
            }
            None
        }
        _ => None,
    }
}

#[test]
fn k4_zapis_w_srodku_tury_zachowuje_cofniecie_budowy() {
    let mut game = new_game();
    let (key, q, r) = first_accepted(&mut game);
    let cost = get_improvement_meta(key).expect("meta").koszt_praca;
    let built = snapshot(&game);
    let mut loaded = save_and_load(&game);
    assert_eq!(snapshot(&loaded), built, "odczyt zmienil stan");
    // Po wczytaniu cofniecie w tej samej turze dziala i zwraca Prace (przed poprawka odrzucano).
    loaded
        .build_improvement(key, q, r)
        .expect("cofniecie po wczytaniu");
    let undone = snapshot(&loaded);
    assert!(
        (undone.pool - built.pool - cost).abs() < 1e-9,
        "Praca nie wrocila po cofnieciu z wczytanego zapisu: {} -> {}, koszt {cost}",
        built.pool,
        undone.pool
    );
    assert_ne!(undone.layers, built.layers, "cofniecie nie zdjelo warstwy");
}

#[test]
fn k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg() {
    let base = new_game();
    let (mut game, q, r) = forest_game_with_clearing(&base);
    game.build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let mut loaded = save_and_load(&game);
    assert_eq!(
        snapshot(&loaded),
        snapshot(&game),
        "odczyt zmienil stan wycinki"
    );
    let credit = economy_wood_credit(&game);
    game.advance_turn().expect("tura oryginalu");
    loaded.advance_turn().expect("tura wczytanego zapisu");
    assert_eq!(
        snapshot(&loaded),
        snapshot(&game),
        "wczytany zapis w srodku wycinki prowadzi inaczej niz oryginal"
    );
    assert!(
        (snapshot(&loaded).wood - snapshot(&base).wood - 50.0 - credit).abs() < 1e-9,
        "wczytana wycinka nie dala plonu"
    );
}

#[test]
fn k4_sejw_bez_pol_wczytuje_sie_jako_pusty() {
    let mut game = new_game();
    let (key, q, r) = first_accepted(&mut game);
    let base_snap = snapshot(&game);
    let text = game.save_json().expect("zapis");
    let mut value: Value = serde_json::from_str(&text).expect("JSON zapisu");
    {
        let session = playable_session_object(&mut value).expect("obiekt sesji zapisu");
        session.remove("pendingImprovementsTurn");
        session.remove("hexClearingStates");
    }
    let mut loaded = PlayableGame::load_json(&value.to_string())
        .expect("sejw bez nowych pol wczytuje sie")
        .0;
    assert_eq!(snapshot(&loaded), base_snap, "wczytanie zmienilo stan");
    assert!(
        loaded.undo_improvement(key, q, r).is_err(),
        "bez pol zapisu wpis tury nie moze istniec"
    );
    assert_eq!(snapshot(&loaded), base_snap);
}

#[test]
fn k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie() {
    let base = new_game();
    let (_, q, r) = forest_game_with_clearing(&base);
    // Wycinka w toku z zapisu (`hexClearingStates`, jak web `meta.hexClearingStates`), bez wpisu tury.
    let mut forest = game_with_forest_at(&base, q, r);
    forest
        .build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let forest_text = forest.save_json().expect("zapis wycinki");
    let mut forest_value: Value = serde_json::from_str(&forest_text).expect("JSON zapisu");
    let clearing = playable_session_object(&mut forest_value)
        .expect("obiekt sesji zapisu")
        .get("hexClearingStates")
        .cloned()
        .expect("zapis zawiera wycinke");
    // Gra z lasem na heksie bez wycinki, do ktorej wstawiamy zapisany stan wycinki i zerowy wpis tury.
    let text = game_with_forest_at(&base, q, r)
        .save_json()
        .expect("zapis bazy z lasem");
    let mut value: Value = serde_json::from_str(&text).expect("JSON zapisu");
    {
        let session = playable_session_object(&mut value).expect("obiekt sesji zapisu");
        session.insert("hexClearingStates".to_owned(), clearing);
        session.insert(
            "pendingImprovementsTurn".to_owned(),
            Value::Array(Vec::new()),
        );
    }
    let mut loaded = PlayableGame::load_json(&value.to_string())
        .expect("odczyt")
        .0;
    let before = snapshot(&loaded);
    // Web: kwalifikator `wyrab` odrzuca heks z `clearingHexKeys` (`improvement-build.ts:1204-1205`), wiec
    // odmowa przychodzi z kwalifikacji ("nie mozna tu postawic"), a klucze wycinki z zapisu musza do niej dotrzec (K6).
    let error = loaded
        .build_improvement("wyrab", q, r)
        .expect_err("druga wycinka na tym samym lesie");
    assert!(
        error.to_string().contains("nie mozna tu postawic"),
        "{error}"
    );
    assert_eq!(snapshot(&loaded), before);
}

// ---------------------------------------------------------------------------------------------
// K7: wektory z kodu weba (generator `tests/p6_ulepszenia_budowa_vectors/gen.mjs`, pin 07d2fbd72).
// ---------------------------------------------------------------------------------------------

const WEB_VECTORS: &str = include_str!("p6_ulepszenia_budowa_vectors/clearing.json");

fn web_case(key: &str) -> Value {
    let doc: Value = serde_json::from_str(WEB_VECTORS).expect("wektory weba");
    doc["przypadki"]
        .as_array()
        .expect("przypadki")
        .iter()
        .find(|case| case["key"] == key)
        .cloned()
        .unwrap_or_else(|| panic!("brak przypadku {key} w wektorach"))
}

#[test]
fn k7_wycinka_zgodna_z_wektorami_weba() {
    let case = web_case("wyrab");
    let web_cost = case["kosztPraca"].as_f64().expect("koszt startu z weba");
    let web_total = case["totalPraca"].as_f64().expect("suma plonu z weba");
    let grants: Vec<f64> = case["grants"]
        .as_array()
        .expect("plony z weba")
        .iter()
        .map(|v| v.as_f64().expect("liczba"))
        .collect();
    assert!(
        (get_improvement_meta("wyrab").expect("wyrab").koszt_praca - web_cost).abs() < 1e-9,
        "koszt startu wycinki rozni sie od weba ({web_cost})"
    );
    assert!(
        (grants.iter().sum::<f64>() - web_total).abs() < 1e-9,
        "wektor niespojny"
    );

    let base = new_game();
    let (mut game, q, r) = forest_game_with_clearing(&base);
    let before = snapshot(&game);
    game.build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let mut expected_wood = before.wood;
    let mut credit_total = 0.0;
    for grant in &grants {
        let credit = economy_wood_credit(&game);
        game.advance_turn().expect("tura");
        expected_wood += grant + credit;
        credit_total += credit;
        assert!(
            (snapshot(&game).wood - expected_wood).abs() < 1e-9,
            "plon tury nie zgadza sie z webem (oczekiwano {expected_wood})"
        );
    }
    assert!((snapshot(&game).wood - before.wood - web_total - credit_total).abs() < 1e-9);
    assert_eq!(snapshot(&game).forest, before.forest - 1, "las po wycince");
}

// ---------------------------------------------------------------------------------------------
// K3 (zarzut A, runda 2): cap magazynu drewna przy tiku wycinki (web `drewnoCap`, `main.ts:38742-38747`).
// ---------------------------------------------------------------------------------------------

/// Kopia sesji z zapasem drewna w stolicy gracza (ustawienie scenariusza przez stan sesji).
fn game_with_capital_wood(base: &PlayableGame, wood: f64) -> PlayableGame {
    let mut state = base.state().clone();
    let capital_id = state
        .cities
        .iter()
        .find(|c| c.owner_id.get() == HUMAN_OWNER)
        .map(|c| c.id.get())
        .expect("scenariusz: miasto gracza");
    state
        .economy
        .city_stock
        .entry(capital_id)
        .or_default()
        .insert("drewno".to_owned(), wood);
    PlayableGame::from_state(state)
}

#[test]
fn k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu() {
    let base = game_with_capital_wood(&new_game(), MAGAZYN_BAZA_SUROWCE);
    let (mut game, q, r) = forest_game_with_clearing(&base);
    game.build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let before = snapshot(&game);
    assert!(
        (before.wood - MAGAZYN_BAZA_SUROWCE).abs() < 1e-9,
        "scenariusz: magazyn pelny"
    );
    game.advance_turn().expect("tura przy pelnym magazynie");
    let after = snapshot(&game);
    assert!(
        (after.wood - before.wood).abs() < 1e-9,
        "pelny magazyn przyjal plon {}",
        after.wood - before.wood
    );
    assert_eq!(after.forest, before.forest - 1, "las znika mimo capu");
}

#[test]
fn k3_cap_drewna_prawie_pelny_magazyn_obcina_plon() {
    // Zapas o 10 mniejszy od capu: z plonu 50 wpada tylko 10 (web `to_add = min(amount, cap - current)`).
    let base = game_with_capital_wood(&new_game(), MAGAZYN_BAZA_SUROWCE - 10.0);
    let (mut game, q, r) = forest_game_with_clearing(&base);
    game.build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let before = snapshot(&game);
    game.advance_turn()
        .expect("tura przy prawie pelnym magazynie");
    let after = snapshot(&game);
    assert!(
        (after.wood - MAGAZYN_BAZA_SUROWCE).abs() < 1e-9,
        "oczekiwano capu {MAGAZYN_BAZA_SUROWCE} drewna, jest {} (zapas przed tura {})",
        after.wood,
        before.wood
    );
}

// ---------------------------------------------------------------------------------------------
// K1 (zarzut B, runda 2): odmowy wplywem lasu i heks innego panstwa; stan bez zmian.
// ---------------------------------------------------------------------------------------------

/// Bydlo na heksie lasu: odmowa z kwalifikacji, stan bez zmian. Galaz wplywu lasu w `commit_improvement_build`
/// (komunikat `podpowiedz_bydlo`) jest NIEOSIAGALNA: `qualifies` konczy sie `compute_improvement_build_impact(...)
/// .is_some()` (`improvement_build.rs`, koniec `qualifies`) na tych samych wejsciach, wiec `create_build_request`
/// odrzuca pierwsze. Dowod z kodu; test pokazuje obserwowalny skutek (komunikat "nie mozna tu postawic").
#[test]
fn k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje() {
    let base = new_game();
    let (q, r) = candidates_near_capital(&base)
        .into_iter()
        .find(|&p| p != capital(&base))
        .expect("heks w poblizu stolicy");
    // Kontrola: ten sam heks bez lasu przyjmuje bydlo, wiec odmowa wynika z lasu.
    let mut plain = new_game();
    plain
        .set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    plain
        .build_improvement("bydlo", q, r)
        .expect("bydlo na heksie bez lasu");
    let mut game = game_with_forest_at(&base, q, r);
    assert_rejected_unchanged(
        &mut game,
        "bydlo",
        q,
        r,
        "nie mozna tu postawic tego ulepszenia",
    );
}

#[test]
fn k1_heks_innego_panstwa_odrzucony_przed_mutacja() {
    let base = new_game();
    let (cq, cr) = capital(&base);
    // Obce miasto (wlasciciel 101) stoi 6 heksow od stolicy: jego heks lezy poza terytorium gracza.
    let (aq, ar) = base
        .state()
        .map
        .tiles
        .iter()
        .map(|t| (i32::from(t.position.x()), i32::from(t.position.y())))
        .find(|&(q, r)| {
            let (dq, dr) = (q - cq, r - cr);
            dq.abs().max(dr.abs()).max((dq + dr).abs()) >= 6
        })
        .expect("heks 6 od stolicy");
    let mut state = base.state().clone();
    state.cities.push(PlayableCity {
        id: CityId::new(9_100),
        owner_id: PlayerId::new(101),
        name: "Obca".into(),
        position: PositionDto::new(aq as u16, ar as u16),
        is_capital: false,
        population: 3,
        culture: 0,
    });
    let mut game = PlayableGame::from_state(state);
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    assert_rejected_unchanged(
        &mut game,
        "farma",
        aq,
        ar,
        "Tylko w swoim terytorium — ten heks należy do innego państwa",
    );
}

// ---------------------------------------------------------------------------------------------
// K6 (punkt C, runda 2): klucze wycinki w toku i wpisy cofniecia docieraja do ramki przez komende mostu.
// ---------------------------------------------------------------------------------------------

/// Most z sesja wczytana komenda `LoadGame` (tekst sejwu): tylko taka sesja niesie generacje (`GetRenderFrame`).
fn bridge_from_save(save: String) -> EngineBridge<CivEngineAdapter> {
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(new_plain_game()));
    send_ok(&mut bridge, EngineCommand::LoadGame { save });
    bridge
}

fn send_ok(b: &mut EngineBridge<CivEngineAdapter>, command: EngineCommand) {
    b.handle(BridgeRequest::new("komenda", command))
        .expect("komenda mostu przyjeta");
}

/// `GetRenderFrame` z trybem budowy `key` (ramka czytana tylko z komendy mostu): zasieg podswietlenia budowy.
fn frame_highlight(b: &mut EngineBridge<CivEngineAdapter>, key: &str) -> Vec<(i32, i32)> {
    let generation = b
        .handle(BridgeRequest::new("stan", EngineCommand::GetState))
        .expect("stan mostu")
        .response
        .session_generation
        .expect("generacja sesji");
    let ui = RenderUiParams {
        build_mode_open: true,
        active_improvement_key: Some(key.to_owned()),
        ..RenderUiParams::default()
    };
    let request = BridgeRequest::new(
        "ramka",
        EngineCommand::GetRenderFrame {
            seat: None,
            ui: Some(ui),
        },
    )
    .with_session_generation(generation);
    let dispatch = b.handle(request).expect("ramka mostu");
    match dispatch.response.result {
        BridgeResult::RenderFrame { frame } => frame
            .0
            .overlays
            .build_highlight
            .hexes
            .iter()
            .map(|h| (h.q, h.r))
            .collect(),
        _ => panic!("odpowiedz mostu nie jest ramka"),
    }
}

#[test]
fn c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most() {
    let base = new_game();
    // (1) Wycinka w toku z zapisu (`hexClearingStates`, bez wpisu tury): `wyrab` nie podswietla tego heksu.
    let (mut started, q, r) = forest_game_with_clearing(&base);
    started
        .build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let text = started.save_json().expect("zapis wycinki");
    let mut value: Value = serde_json::from_str(&text).expect("JSON zapisu");
    playable_session_object(&mut value)
        .expect("obiekt sesji zapisu")
        .insert(
            "pendingImprovementsTurn".to_owned(),
            Value::Array(Vec::new()),
        );
    let mut with_clearing = bridge_from_save(value.to_string());
    assert!(
        !frame_highlight(&mut with_clearing, "wyrab").contains(&(q, r)),
        "klucz wycinki w toku nie dotarl do ramki: heks podswietlony"
    );
    let mut without_clearing = bridge_from_save(
        forest_game_with_clearing(&base)
            .0
            .save_json()
            .expect("zapis"),
    );
    assert!(
        frame_highlight(&mut without_clearing, "wyrab").contains(&(q, r)),
        "scenariusz: bez wycinki heks lasu powinien byc podswietlony"
    );

    // (2) Budowa w tej turze: wpis `pendingImprovementsTurn` (klucz `q,r:farma`) wycina heks z podswietlenia
    // (web `filterBuildHighlightHexes`, `render/buildHighlight.ts:22-28`), heks zostaje klikalny do cofniecia.
    // Zakres dowodu tej czesci (obrona r3, zarzut 1): asercje obejmuja wejscie FILTRA `pending_undo_keys`
    // (`render_frame.rs:1098`): mutacja na `HashSet::new()` daje FAILED na asercji „wpis tej tury nie dotarl do ramki”.
    // Wejscie KWALIFIKATORA (`render_frame.rs:1559`, `Some(Vec::new())`) nie zmienia podswietlenia,
    // jedynego wyjscia mierzonego w tym tescie: wynik to kwalifikowane minus cofniecia, a kwalifikator dokleja heksy z cofniecia tylko po to, by filtr je usunal;
    // mutacja tego wejscia daje PASSED. Ten test nie dowodzi wiec wejscia kwalifikatora.
    let (fq, fr) = candidates_near_capital(&base)
        .into_iter()
        .filter(|&p| p != capital(&base))
        .find(|&(x, y)| {
            let mut probe = new_game();
            probe
                .set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
                .expect("pula");
            probe.build_improvement("farma", x, y).is_ok()
        })
        .expect("heks, na ktorym farma sie stawia");
    let mut farm = new_game();
    farm.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let mut bridge_farm = bridge_from_save(farm.save_json().expect("zapis"));
    let build = || EngineCommand::BuildImprovement {
        key: "farma".to_owned(),
        q: fq,
        r: fr,
    };
    send_ok(&mut bridge_farm, build());
    assert!(
        !frame_highlight(&mut bridge_farm, "farma").contains(&(fq, fr)),
        "wpis tej tury nie dotarl do ramki: heks nadal podswietlony jako cel budowy"
    );
    // Klikniecie w ten sam heks w tej turze cofa budowe (heks wraca do podswietlenia).
    send_ok(&mut bridge_farm, build());
    assert!(
        frame_highlight(&mut bridge_farm, "farma").contains(&(fq, fr)),
        "po cofnieciu heks powinien wrocic do podswietlenia"
    );
    send_ok(&mut bridge_farm, build());
    send_ok(&mut bridge_farm, EngineCommand::AdvanceTurn);
    assert!(
        !frame_highlight(&mut bridge_farm, "farma").contains(&(fq, fr)),
        "po koncu tury wpis zatwierdzony, a warstwa stoi: heks nie jest celem budowy"
    );
}

// ---------------------------------------------------------------------------------------------
// Poprawki obrony, runda 2 (zarzuty 1, 2, 5, 6): nieznana trudnosc w trakcie wycinki, zaleznosc od lasu przy
// wygasnieciu wycinki, cap drewna (trudnosc i Magazyn), odmowa przez teren.
// ---------------------------------------------------------------------------------------------

/// Ustawia etykiete trudnosci w `params` zapisu (pierwszy obiekt `params` z kluczem `difficulty`).
fn set_save_difficulty(value: &mut Value, label: &str) -> bool {
    match value {
        Value::Object(map) => {
            let params = map.get_mut("params").and_then(Value::as_object_mut);
            if let Some(params) = params.filter(|p| p.contains_key("difficulty")) {
                params.insert("difficulty".to_owned(), Value::String(label.to_owned()));
                return true;
            }
            map.values_mut()
                .any(|child| set_save_difficulty(child, label))
        }
        Value::Array(items) => items
            .iter_mut()
            .any(|child| set_save_difficulty(child, label)),
        _ => false,
    }
}

/// Wycinka w toku w chwili `advance_turn`: zapis z `hexClearingStates`, bez wpisu biezacej tury (jak w c_ testach),
/// a etykieta trudnosci zmieniona w zapisie. Faza wojny (Diplomacy, `run_diplomacy_war_phase`) czyta te sama
/// etykiete przez `game_difficulty_of` i odrzuca ture PRZED faza Economy (`tick_hex_clearing`), wiec galaz
/// `ResourceCapUnknown` nie jest osiagalna przez `advance_turn`; ta galaz ma test jednostkowy
/// `k3_nieznana_trudnosc_daje_resource_cap_unknown` (`playable.rs`, `clearing_city_tests`).
#[test]
fn k3_nieznana_trudnosc_w_trakcie_wycinki_zatrzymuje_ture_w_fazie_wojny() {
    let base = new_game();
    let (mut game, q, r) = forest_game_with_clearing(&base);
    game.build_improvement("wyrab", q, r)
        .expect("start wycinki");
    let mut value: Value =
        serde_json::from_str(&game.save_json().expect("zapis wycinki")).expect("JSON zapisu");
    playable_session_object(&mut value)
        .expect("obiekt sesji zapisu")
        .insert(
            "pendingImprovementsTurn".to_owned(),
            Value::Array(Vec::new()),
        );
    assert!(
        set_save_difficulty(&mut value, "Koszmar"),
        "scenariusz: brak etykiety trudnosci w zapisie"
    );
    let text = value.to_string();
    assert!(
        !frame_highlight(&mut bridge_from_save(text.clone()), "wyrab").contains(&(q, r)),
        "scenariusz: wycinka w toku nie dotarla do zapisu (heks podswietlony jako cel wycinki)"
    );

    let mut broken = PlayableGame::load_json(&text)
        .expect("odczyt zapisu z nieznana trudnoscia")
        .0;
    let before = snapshot(&broken);
    let before_save = broken.save_json().expect("zapis przed tura");
    let turn_before = broken.state().turn;
    let error = broken
        .advance_turn()
        .expect_err("nieznana trudnosc musi odrzucic ture w fazie wojny");
    assert!(
        error
            .to_string()
            .contains("nieznana trudnosc gry 'Koszmar'"),
        "{error}"
    );
    assert_eq!(snapshot(&broken), before, "odrzucona tura zmienila stan");
    assert_eq!(
        broken.state().turn,
        turn_before,
        "odrzucona tura przesunela numer tury"
    );
    assert_eq!(
        broken.save_json().expect("zapis po odrzuconej turze"),
        before_save,
        "odrzucona tura zmienila zapis (wycinka w toku)"
    );
}

/// Heks lasu z tartakiem i startem wycinki w tej samej turze, wszystko przez komendy. Start wycinki nie zdejmuje
/// warstw (galaz wycinki w `commit_improvement_build` wraca przed `compute_improvement_build_impact`, jak web
/// `applyBuildRequest`, `main.ts:16651-16685`), wiec tartak (zalezny od lasu, `las.zaleznosc`) stoi do wygasniecia.
fn forest_game_with_tartak_and_clearing(base: &PlayableGame) -> (PlayableGame, i32, i32) {
    for (q, r) in candidates_near_capital(base) {
        if (q, r) == capital(base) {
            continue;
        }
        let mut game = game_with_forest_at(base, q, r);
        if game.build_improvement("tartak", q, r).is_ok()
            && game.build_improvement("wyrab", q, r).is_ok()
        {
            return (game, q, r);
        }
    }
    panic!("zaden heks lasu w poblizu stolicy nie przyjmuje tartaku i wycinki");
}

/// Web `finalizeHexClearing` (`main.ts:17008-17017`): przy wygasnieciu wycinki las znika i `stripImprovementsWhenForestRemoved`
/// zdejmuje warstwy zalezne od lasu. Test pokrywa `tartak`; `oboz_lowiecki` (tez zalezny) nie ma osobnego testu.
#[test]
fn k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu() {
    let base = new_game();
    let (mut game, q, r) = forest_game_with_tartak_and_clearing(&base);
    let has_tartak = |game: &PlayableGame| {
        hex_entry(game, q, r).is_some_and(|(_, layers)| layers.iter().any(|k| k == "tartak"))
    };
    assert!(
        has_tartak(&game),
        "scenariusz: tartak stoi po starcie wycinki"
    );
    let before = snapshot(&game);
    game.advance_turn().expect("tura: wycinka wygasa");
    let after = snapshot(&game);
    assert_eq!(after.forest, before.forest - 1, "las znika z heksu wycinki");
    assert!(
        !has_tartak(&game),
        "tartak zalezny od lasu zostal na heksie po wygasnieciu wycinki"
    );
}

/// Kopia sesji z zapasem drewna w stolicy, etykieta trudnosci `label` i opcjonalnie jednym Magazynem w stolicy
/// (ustawienie scenariusza przez stan sesji, przed startem wycinki).
fn game_with_capital_storage(
    base: &PlayableGame,
    wood: f64,
    label: &str,
    magazyn: bool,
) -> PlayableGame {
    let mut state = base.state().clone();
    let capital_id = state
        .cities
        .iter()
        .find(|c| c.owner_id.get() == HUMAN_OWNER)
        .map(|c| c.id.get())
        .expect("scenariusz: miasto gracza");
    state
        .economy
        .city_stock
        .entry(capital_id)
        .or_default()
        .insert("drewno".to_owned(), wood);
    if magazyn {
        state
            .stores
            .buildings_by_city
            .entry(capital_id)
            .or_default()
            .push("magazyn".to_owned());
    }
    state.params.difficulty = label.to_owned();
    PlayableGame::from_state(state)
}

/// Magazyn w stolicy: cap per typ = 50000 x (1 + 0.2 x 1) = 60000 (`econ-params.json`,
/// `magazyn_bonus_surowce_proc_na_budynek` = 0.2 na kazdej trudnosci). Zapas o 10 mniejszy: plon obciety do 10.
#[test]
fn k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy() {
    let base = game_with_capital_storage(&new_game(), 60_000.0 - 10.0, "Normalny", true);
    let (mut game, q, r) = forest_game_with_clearing(&base);
    game.build_improvement("wyrab", q, r)
        .expect("start wycinki");
    game.advance_turn()
        .expect("tura przy prawie pelnym magazynie z Magazynem");
    let after = snapshot(&game);
    assert!(
        (after.wood - 60_000.0).abs() < 1e-6,
        "oczekiwano capu 60000 z jednym Magazynem, jest {}",
        after.wood
    );
}

/// `magazyn_baza_surowce` = 50000 na easy i hard (plasko, jak normal): etykiety „Łatwy” i „Trudny” daja ten sam
/// bazowy cap, a zapas 10 pod capem obcina plon do 10.
#[test]
fn k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap() {
    for label in ["Łatwy", "Trudny"] {
        let base =
            game_with_capital_storage(&new_game(), MAGAZYN_BAZA_SUROWCE - 10.0, label, false);
        let (mut game, q, r) = forest_game_with_clearing(&base);
        game.build_improvement("wyrab", q, r)
            .expect("start wycinki");
        game.advance_turn()
            .expect("tura przy prawie pelnym magazynie");
        let after = snapshot(&game);
        assert!(
            (after.wood - MAGAZYN_BAZA_SUROWCE).abs() < 1e-9,
            "{label}: oczekiwano capu {MAGAZYN_BAZA_SUROWCE}, jest {}",
            after.wood
        );
    }
}

/// Kopia sesji z terenem `terrain` na heksie `(q, r)` (ustawienie scenariusza przez stan sesji) i pula Pracy.
fn game_with_terrain(
    base: &PlayableGame,
    q: i32,
    r: i32,
    terrain: PlayableTerrain,
) -> PlayableGame {
    let mut state = base.state().clone();
    let tile = state
        .map
        .tiles
        .iter_mut()
        .find(|t| i32::from(t.position.x()) == q && i32::from(t.position.y()) == r)
        .expect("heks na mapie");
    tile.terrain = terrain;
    let mut game = PlayableGame::from_state(state);
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    game
}

/// Owce stawiane tylko na wzgorzu (`is_owce_base_terrain`, `improvement_build.rs`). Kontrola: heks, ktory na
/// wzgorzu przyjmuje owce; ten sam heks na rownine ma byc odrzucony przez teren, stan bez zmian.
#[test]
fn k1_owce_na_rownine_odrzucone_przez_teren() {
    let base = new_game();
    let (q, r) = candidates_near_capital(&base)
        .into_iter()
        .find(|&(q, r)| {
            (q, r) != capital(&base)
                && game_with_terrain(&base, q, r, PlayableTerrain::Hills)
                    .build_improvement("owce", q, r)
                    .is_ok()
        })
        .expect("heks w poblizu stolicy, na ktorym owce stawia sie na wzgorzu");
    let mut plains = game_with_terrain(&base, q, r, PlayableTerrain::Plains);
    assert_rejected_unchanged(
        &mut plains,
        "owce",
        q,
        r,
        "nie mozna tu postawic tego ulepszenia",
    );
}

// ---------------------------------------------------------------------------------------------
// Poprawki obrony, runda 3 (zarzuty 1-3): galezie `compute_improvement_build_impact` = None testowane na funkcji.
// Galezie nieosiagalne przez komendy (sektor, "ten las jest juz w wycince", "ulepszenie niedostepne", "brak danych
// wycinki") maja dowod z kodu w naglowku tabeli, bez testu komendowego.
// ---------------------------------------------------------------------------------------------

/// Wywolanie `compute_improvement_build_impact` z listą `existing` (kolejnosc jak w `hex_layers`); zwraca zdjęte
/// warstwy (`removed_improvements`) albo `None` = twarda blokada.
fn impact(
    key: &str,
    teren: TerrainType,
    nakladka: Overlay,
    existing: &[&str],
) -> Option<Vec<String>> {
    let existing: Vec<String> = existing.iter().map(|s| (*s).to_owned()).collect();
    compute_improvement_build_impact(key, teren, nakladka, &existing)
        .map(|impact| impact.removed_improvements)
}

/// Zarzut 1 (runda 3), galaz blokady lasu (`is_improvement_blocked_on_forest`, `las.zablokowane`). Przez komende
/// galaz nie dochodzi: `qualifies` konczy sie tym samym `compute...is_some()` i odrzuca wczesniej. Test pokrywa
/// funkcje. Kontrola: `tartak` (z `las.wspolistnieje`) na tym samym lesie przechodzi.
#[test]
fn k1_impact_blokada_lasu_dla_kluczy_zablokowanych() {
    for key in ["farma", "irygacja", "bydlo", "owce", "tarasy"] {
        assert_eq!(
            impact(key, TerrainType::Rownina, Overlay::Las, &[]),
            None,
            "{key} na lesie powinno byc zablokowane"
        );
    }
    assert_eq!(
        impact("tartak", TerrainType::Rownina, Overlay::Las, &[]),
        Some(Vec::new())
    );
}

/// Zarzut 1 (runda 3), galaz owiec (`is_owce_base_terrain`, web `isOwceBaseTerrain` `:513`): owce tylko na wzgorzu
/// (nakladka pusta albo zloze owiec). Kontrola: wzgorze przechodzi.
#[test]
fn k1_impact_owce_tylko_na_wzgorzu() {
    assert_eq!(
        impact("owce", TerrainType::Rownina, Overlay::Brak, &[]),
        None
    );
    assert_eq!(impact("owce", TerrainType::Gory, Overlay::Brak, &[]), None);
    assert!(impact("owce", TerrainType::Wzgorza, Overlay::Brak, &[]).is_some());
    assert!(impact("owce", TerrainType::Wzgorza, Overlay::ZlozeOwiec, &[]).is_some());
}

/// Zarzut 1 (runda 3), galezie oboz lowiecki (web `:617`): poza lasem i bez tartaku -> `None`. Kontrola: las
/// z tartakiem przechodzi.
#[test]
fn k1_impact_oboz_lowiecki_wymaga_lasu_i_tartaku() {
    assert_eq!(
        impact(
            "oboz_lowiecki",
            TerrainType::Rownina,
            Overlay::Brak,
            &["tartak"]
        ),
        None
    );
    assert_eq!(
        impact("oboz_lowiecki", TerrainType::Rownina, Overlay::Las, &[]),
        None
    );
    assert!(impact(
        "oboz_lowiecki",
        TerrainType::Rownina,
        Overlay::Las,
        &["tartak"]
    )
    .is_some());
}

/// Zarzut 1 (runda 3), galaz "juz stoi" w funkcji: warstwa tego samego klucza zostaje w `after`, wiec `None`.
#[test]
fn k1_impact_juz_stojace_ulepszenie_daje_none() {
    assert_eq!(
        impact("farma", TerrainType::Rownina, Overlay::Brak, &["farma"]),
        None
    );
}

/// Zarzut 1 (runda 3), galaz warstwy zywnosci (web `canAddFoodLayer` `:808`): farma przy irygacji i bydle (dwie
/// warstwy) nie ma dozwolonego ukladu -> `None`. Kontrola: farma przy samej irygacji przechodzi.
#[test]
fn k1_impact_warstwa_zywnosci_odrzuca_zestaw_bez_dozwolonego_ukladu() {
    assert_eq!(
        impact(
            "farma",
            TerrainType::Rownina,
            Overlay::Brak,
            &["irygacja", "bydlo"]
        ),
        None
    );
    assert_eq!(
        impact("farma", TerrainType::Rownina, Overlay::Brak, &["irygacja"]),
        Some(Vec::new())
    );
}

/// Zarzut 1 (runda 3), sektor wylaczny (`militaria`): posterunek zdejmuje fort z tego samego sektora. Odmowa
/// sektorowa w funkcji jest nieosiagalna (dowod w naglowku, wiersz "galaz sektora wylacznego"), wiec test pokrywa
/// zdejmowanie, a nie odmowe.
#[test]
fn k1_impact_sektor_wylaczny_zdejmuje_stary_element() {
    assert_eq!(
        impact("posterunek", TerrainType::Rownina, Overlay::Brak, &["fort"]),
        Some(vec!["fort".to_owned()])
    );
}
