//! Session map objects of the fog tests (R-CLAUDE-R3D-MGLA-WOJNY-B): on the
//! 168 × 120 fixture (`super::full_map`, bands: `q < w/3` visible, else
//! `r < h/2` explored, else unexplored) one set of objects per band, on flat
//! land hexes (meadow / plains) well inside the band:
//! - own unit (owner 0 = `ME()`), enemy unit (owner 1), garrisoned enemy unit;
//! - own city, enemy city (outline included);
//! - wonder (owner 0);
//! - forest, village, copper deposit, farm.
#![allow(dead_code)]

use std::collections::HashSet;

use civ_renderer::improvements::sync::ExternalInputs;
use civ_renderer::models::cities::outline::CityMapOutlineKind;
use civ_renderer::models::cities::renderer::City;
use civ_renderer::models::wonders::PlacedWonder;
use civ_renderer::session_map::objects::SessionObjectsFrame;
use civ_view_model as vm;

use super::{FullMap, HEIGHT, WIDTH};

/// Fog band of a hex.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Band {
    Visible,
    Explored,
    Unexplored,
}

/// Every band.
pub const BANDS: [Band; 3] = [Band::Visible, Band::Explored, Band::Unexplored];

/// Object kinds placed in each band.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Kind {
    OwnUnit,
    EnemyUnit,
    GarrisonEnemy,
    OwnCity,
    EnemyCity,
    Wonder,
    Forest,
    Village,
    Deposit,
    Farm,
}

/// Every kind, in placement order.
pub const KINDS: [Kind; 10] = [
    Kind::OwnUnit,
    Kind::EnemyUnit,
    Kind::GarrisonEnemy,
    Kind::OwnCity,
    Kind::EnemyCity,
    Kind::Wonder,
    Kind::Forest,
    Kind::Village,
    Kind::Deposit,
    Kind::Farm,
];

/// One placed object.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Placed {
    pub band: Band,
    pub kind: Kind,
    pub q: i32,
    pub r: i32,
    /// Stable numeric id (unit / city / wonder).
    pub id: u64,
}

impl Placed {
    /// Draw-batch label prefix of the object.
    #[must_use]
    pub fn label(&self) -> String {
        match self.kind {
            Kind::OwnUnit | Kind::EnemyUnit | Kind::GarrisonEnemy => format!("unit:{}#", self.id),
            Kind::OwnCity | Kind::EnemyCity => format!("city:c{}#", self.id),
            Kind::Wonder => format!("wonder:{}@{},{}", wonder_id(self.id), self.q, self.r),
            Kind::Forest => "las:".into(),
            Kind::Village => format!("village:{},{}", self.q, self.r),
            Kind::Deposit => format!("deposit:{},{}", self.q, self.r),
            Kind::Farm => format!("improvement:{},{}", self.q, self.r),
        }
    }
}

fn wonder_id(id: u64) -> &'static str {
    ["piramidy", "kolos", "koloseum"][usize::try_from(id % 3).unwrap()]
}

/// Band of `(q, r)` (same rule as the fixture fog).
#[must_use]
pub fn band_of(q: i32, r: i32) -> Band {
    let (w, h) = (
        i32::try_from(WIDTH).unwrap(),
        i32::try_from(HEIGHT).unwrap(),
    );
    if q < w / 3 {
        Band::Visible
    } else if r < h / 2 {
        Band::Explored
    } else {
        Band::Unexplored
    }
}

fn flat(t: vm::Terrain) -> bool {
    matches!(t, vm::Terrain::Laka | vm::Terrain::Rownina)
}

/// Placement: per band, [`KINDS`] on flat land hexes at least 4 hexes from
/// band borders / map edges and 3 apart from each other (deterministic scan).
#[must_use]
pub fn placements(full: &FullMap) -> Vec<Placed> {
    let (w, h) = (
        i32::try_from(WIDTH).unwrap(),
        i32::try_from(HEIGHT).unwrap(),
    );
    let mut out: Vec<Placed> = Vec::new();
    let mut id = 1;
    for band in BANDS {
        let mut kinds = KINDS.iter();
        let mut next = kinds.next();
        'scan: for r in (4..h - 4).step_by(3) {
            for q in (4..w - 4).step_by(3) {
                let Some(kind) = next else {
                    break 'scan;
                };
                if band_of(q, r) != band
                    || (q - w / 3).abs() < 4
                    || ((r - h / 2).abs() < 4 && q >= w / 3)
                {
                    continue;
                }
                let i = usize::try_from(r * w + q).unwrap();
                if !flat(full.terrain[i]) {
                    continue;
                }
                out.push(Placed {
                    band,
                    kind: *kind,
                    q,
                    r,
                    id,
                });
                id += 1;
                next = kinds.next();
            }
        }
        assert!(
            next.is_none(),
            "fixture: no room for every kind in {band:?}"
        );
    }
    out
}

fn unit(p: &Placed, owner: u64, garrison: bool) -> vm::UnitViewDto {
    vm::UnitViewDto {
        id: vm::UnitId::try_new(p.id).unwrap(),
        owner_id: vm::OwnerRef::Player(vm::PlayerId::try_new(owner).unwrap()),
        type_id: "Wojownik".to_owned(),
        category: "maczuga".to_owned(),
        hex: vm::HexCoord::new(p.q, p.r),
        ruch_max: 2.0,
        ruch_left: 2.0,
        hp: 10.0,
        hp_max: Some(10.0),
        embarked: false,
        in_garnizon: garrison,
        is_general: false,
        veteran_stars: 0,
        armor_badge_level: 0,
        soft_badge_level: 0,
        dimmed: false,
    }
}

/// `ME()` of the fixture.
pub const ME: u64 = 0;

/// The objects frame of `full` with `placed`.
#[must_use]
pub fn frame(full: &FullMap, placed: &[Placed]) -> SessionObjectsFrame {
    let w = usize::try_from(WIDTH).unwrap();
    let mut hex_state = full.hex_state.clone();
    let mut units = Vec::new();
    let mut cities = Vec::new();
    let mut wonders = Vec::new();
    for p in placed {
        let i = usize::try_from(p.r).unwrap() * w + usize::try_from(p.q).unwrap();
        let d = &mut hex_state[i];
        match p.kind {
            Kind::OwnUnit => units.push(unit(p, ME, false)),
            Kind::EnemyUnit => units.push(unit(p, 1, false)),
            Kind::GarrisonEnemy => units.push(unit(p, 1, true)),
            Kind::OwnCity | Kind::EnemyCity => cities.push(City {
                id: format!("c{}", p.id),
                owner_id: if p.kind == Kind::OwnCity { 0 } else { 1 },
                q: p.q,
                r: p.r,
                population: 4.0,
            }),
            Kind::Wonder => wonders.push(PlacedWonder {
                wonder_id: wonder_id(p.id).to_string(),
                q: p.q,
                r: p.r,
                owner_id: 0,
                ruin: false,
            }),
            Kind::Forest => d.nakladka = vm::Nakladka::Las,
            Kind::Village => d.village_present = true,
            Kind::Deposit => d.zloze = Some("miedz".into()),
            Kind::Farm => d.ulepszenia = Some(vec!["farma".into()]),
        }
    }
    SessionObjectsFrame {
        hex_state,
        units,
        cities,
        wonders,
        me: i64::try_from(ME).unwrap(),
        outline_kinds: std::iter::once((1, CityMapOutlineKind::War)).collect(),
    }
}

/// External inputs of `MapObjectsLayer` (deposits shown).
#[must_use]
pub fn external() -> ExternalInputs {
    ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: HashSet::new(),
        deposit_overlay_suppressed: HashSet::new(),
        preserves_hill_relief: HashSet::new(),
    }
}
