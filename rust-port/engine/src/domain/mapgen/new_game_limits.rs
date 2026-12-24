//! D4 limity kreatora nowej gry (pozycja 28 ZADANIA-DZIALOW: LIMITY-KREATORA).
//!
//! Decyzja wlasciciela (2026-12-23 i 2026-12-24, wariant „zapas”): na mapach mniejszych niz
//! „Normalna” (Malenki i Mały) kreator ogranicza liczbe cywilizacji i miast-panstw do par, ktore
//! w pomiarze mieszcza wszystko na co najmniej 90% map. Od Standardowego w gore limitu nie ma,
//! Pangea i Ziemia nie byly mierzone (brak limitu, menu jak w webie).
//!
//! Zrodlo danych: `data/new-game-limits.json` (pole `pomiar`, generowane przez
//! `tests/p6_d4_new_game_limits_data/generate.py` z `agregat-pomiar.csv`, gen = 2). Reguła liczy
//! ten modul; kreator tylko pyta most (`GetNewGameCatalog`) i pokazuje wynik.
//!
//! Regula (kolejnosc pkt z decyzji):
//! 1. Limit cywilizacji (`civ_types_max`): najwieksza liczba K taka, ze KAZDA oferowana liczba
//!    cywilizacji `<= K` ma udzial >= 0,90 przy NAJMNIEJSZEJ oferowanej liczbie miast-panstw.
//! 2. Limit miast-panstw (`city_states_max`) zalezy od wybranej liczby cywilizacji: najwieksze C
//!    takie, ze KAZDA oferowana liczba miast-panstw `<= C` ma udzial >= 0,90 dla tej liczby cywilizacji.
//! 3. Najmniejsza opcja z menu zostaje zawsze (`params::highest_allowed`); zapas moze nie byc
//!    spelniony dla najmniejszej pary - wtedy raport to zglasza (test `d4_limity_najmniejsza_para`).
//! 4. Para bez pomiaru: wynik najblizszej zmierzonej pary z k' >= k i c' >= c (suma odleglosci,
//!    remis: mniejsze k', potem mniejsze c'). Gdy takiej nie ma, para nie jest oferowana.
//! 5. Udzial lądu: nizsza zmierzona wartosc (20..80 co 10); ponizej 20 -> 20, powyzej 80 -> 80.
//! 6. Pangea i Ziemia oraz rozmiary od Standardowego w gore: brak limitu (NIE_ZMIERZONO).
//! 7. Limity sa te same we wszystkich epokach (pomiar byl w epoce kamienia; menu referencyjne = kamien).
//! 8. Wartosc biezaca lub domyslna ponad limit schodzi do najwyzszej dozwolonej (`value_under_cap`).

use std::sync::OnceLock;

use serde::Deserialize;

use crate::data::derived::TripleRow;
use crate::domain::map_generator::WorldType;
use crate::domain::mapgen::params::{
    civ_types_triple_for_map_label, miasta_panstwa_triple_for_map_label, rozmiar_from_menu_label,
    RozmiarSwiata,
};

/// Prog udzialu „zapas” (decyzja 2026-12-24). Zmiana wymaga przegenerowania danych i testu.
pub const PROG_ZAPAS: f64 = 0.90;

/// Dane pomiaru (`pomiar` z `data/new-game-limits.json`); wygenerowane skryptem, nie edytowac.
const NEW_GAME_LIMITS_JSON: &str = include_str!("../../../data/new-game-limits.json");

#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct PomiarKomorka {
    pub rozmiar: String,
    pub typ: String,
    pub udzial: i64,
    pub k: i64,
    pub c: i64,
    pub share: f64,
}

#[derive(Debug, Deserialize)]
struct NewGameLimitsFile {
    pomiar: Vec<PomiarKomorka>,
}

/// Zmierzone komorki (rozmiary Malenki i Mały, typy kontynenty i wyspy, udzial 20..80).
pub fn pomiar() -> &'static [PomiarKomorka] {
    static TABLE: OnceLock<Vec<PomiarKomorka>> = OnceLock::new();
    TABLE
        .get_or_init(|| {
            serde_json::from_str::<NewGameLimitsFile>(NEW_GAME_LIMITS_JSON)
                .expect("new-game-limits.json must parse")
                .pomiar
        })
        .as_slice()
}

/// Zakres pomiaru dla etykiety rozmiaru i typu swiata; `None` = NIE_ZMIERZONO (bez limitu).
pub fn measured_scope(menu_label: &str, world: WorldType) -> Option<(&'static str, &'static str)> {
    let size = match rozmiar_from_menu_label(menu_label) {
        RozmiarSwiata::Malenki => "Malenki",
        RozmiarSwiata::Maly => "Mały",
        _ => return None,
    };
    let typ = match world {
        WorldType::Continents => "kontynenty",
        WorldType::Islands => "wyspy",
        WorldType::Pangea | WorldType::Earth => return None,
    };
    Some((size, typ))
}

/// Regula 5: udzial lądu w procentach ograniczony do zakresu pomiaru i zaokraglony w dol do 10.
pub fn snap_land_percent(land_percent: i64) -> i64 {
    land_percent.clamp(20, 80) / 10 * 10
}

/// Oferowane wartosci menu referencyjnego (epoka kamien, reguła 7), rosnaco, bez duplikatow.
fn sorted_distinct(triple: TripleRow) -> Vec<i64> {
    let mut values = vec![triple.min, triple.default, triple.max];
    values.sort_unstable();
    values.dedup();
    values
}

/// Liczby cywilizacji oferowane przy etykiecie mapy (menu referencyjne, epoka kamien).
pub fn reference_civ_opts(menu_label: &str) -> Vec<i64> {
    sorted_distinct(civ_types_triple_for_map_label(menu_label, Some("kamien")))
}

/// Liczby miast-panstw oferowane przy etykiecie mapy (menu referencyjne).
pub fn reference_city_states_opts(menu_label: &str) -> Vec<i64> {
    sorted_distinct(miasta_panstwa_triple_for_map_label(menu_label))
}

/// Czy para (k, c) miesci sie w zapasie: udzial zmierzony albo wynik najblizszej pary (regula 4).
fn pair_fits(size: &str, typ: &str, udzial: i64, k: i64, c: i64) -> bool {
    let cells = pomiar();
    let exact = cells
        .iter()
        .find(|m| m.rozmiar == size && m.typ == typ && m.udzial == udzial && m.k == k && m.c == c);
    if let Some(cell) = exact {
        return cell.share >= PROG_ZAPAS;
    }
    cells
        .iter()
        .filter(|m| m.rozmiar == size && m.typ == typ && m.udzial == udzial && m.k >= k && m.c >= c)
        .min_by_key(|m| ((m.k - k) + (m.c - c), m.k, m.c))
        .is_some_and(|m| m.share >= PROG_ZAPAS)
}

/// Najwieksze K: wartosci `opts` (rosnaco) do K wlacznie spelniaja `ok`; `None` = brak limitu.
fn cap_from_offered(opts: &[i64], ok: impl Fn(i64) -> bool) -> Option<i64> {
    opts.iter()
        .find(|v| !ok(**v))
        .map(|first_failing| first_failing - 1)
}

/// Regula 1: limit liczby cywilizacji dla etykiety mapy, typu swiata i udzialu lądu (procenty).
/// `None` = bez limitu (rozmiar lub typ poza pomiarem).
pub fn civ_types_max(menu_label: &str, world: WorldType, land_percent: i64) -> Option<i64> {
    let (size, typ) = measured_scope(menu_label, world)?;
    let udzial = snap_land_percent(land_percent);
    let civ_opts = reference_civ_opts(menu_label);
    let cs_min = *reference_city_states_opts(menu_label).first()?;
    cap_from_offered(&civ_opts, |k| pair_fits(size, typ, udzial, k, cs_min))
}

/// Regula 2: limit liczby miast-panstw dla wybranej liczby cywilizacji (`civ_types_count`).
/// `None` = bez limitu.
pub fn city_states_max(
    menu_label: &str,
    world: WorldType,
    land_percent: i64,
    civ_types_count: i64,
) -> Option<i64> {
    let (size, typ) = measured_scope(menu_label, world)?;
    let udzial = snap_land_percent(land_percent);
    let cs_opts = reference_city_states_opts(menu_label);
    cap_from_offered(&cs_opts, |c| {
        pair_fits(size, typ, udzial, civ_types_count, c)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn snap_land_percent_lowers_to_measured_value() {
        assert_eq!(snap_land_percent(5), 20);
        assert_eq!(snap_land_percent(25), 20);
        assert_eq!(snap_land_percent(79), 70);
        assert_eq!(snap_land_percent(95), 80);
    }

    #[test]
    fn pangea_and_earth_have_no_scope() {
        assert_eq!(measured_scope("Malenki", WorldType::Pangea), None);
        assert_eq!(measured_scope("Malenki", WorldType::Earth), None);
        assert_eq!(measured_scope("Standardowy", WorldType::Continents), None);
    }
}
