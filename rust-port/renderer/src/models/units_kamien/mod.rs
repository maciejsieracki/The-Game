//! `models::units_kamien` — MOD-05 "Stone" package of the P4.4 model catalogue:
//! the ten Stone-age unit models of the web at `a3e12ef35`
//! (R-RUST-MODELE-KAMIEN-20261230), built as the unit-core object tree
//! ([`UnitModel`]).
//!
//! - [`bazowe`] — the warrior, javelineer, archer and scout
//!   (`kamien-bazowe-opus5.ts`, workshop [`roblox_g1`]);
//! - [`inka`] — the mace warrior (Chaska), the atlatl javelineer (Estolica)
//!   (`kamien-inka-opus5.ts`, workshop [`avatar_g2`]);
//! - [`zulu_taran`] — the Zulu javelineer (Izijula), the battering ram
//!   (`kamien-zulu-taran-opus5.ts`, workshop [`avatar_g2`]);
//! - [`lucznicy`] — the Egyptian and the Sumerian archer
//!   (`kamien-lucznicy-opus5.ts`, workshop [`ksztalty_g3`], also the ox
//!   chariot of [`crate::models::units_braz::rydwan_woly`]);
//! - [`merge`] — `mergeUnitStaticParts` of the G2 and G3 builders;
//! - [`three`] — the Three r169 operations of the workshops;
//! - [`kit`] — shared chain kinematics / IK and the Three.js operations the
//!   unit-core tree lacks (used by the Bronze and Iron packages).
//!
//! The unit-core registry ([`crate::models::unit_core::registry::build_base`])
//! and `buildCategoryModel` dispatch delegate here through [`build`].

pub mod avatar_g2;
pub mod bazowe;
pub mod inka;
pub mod kit;
pub mod ksztalty_g3;
pub mod lucznicy;
pub mod merge;
pub mod roblox_g1;
pub mod three;
pub mod zulu_taran;

use crate::models::unit_core::model::UnitModel;
use crate::models::unit_core::registry::{Base, Package};

/// Builds a MOD-05 builder for `owner`; `None` for a [`Base`] of another
/// package.
#[must_use]
pub fn build(base: Base, owner: u32) -> Option<UnitModel> {
    let m = match base {
        Base::WojownikOpus5 => bazowe::build_wojownik_opus5(owner),
        Base::OszczepnikOpus5 => bazowe::build_oszczepnik_opus5(owner),
        Base::LucznikOpus5 => bazowe::build_lucznik_opus5(owner),
        Base::ZwiadowcaOpus5 => bazowe::build_zwiadowca_opus5(owner),
        Base::MaceWarrior => inka::build_mace_warrior_opus5(owner),
        Base::InkaJavelineer => inka::build_inka_javelineer_opus5(owner),
        Base::ZuluJavelineer => zulu_taran::build_zulu_javelineer_opus5(owner),
        Base::BatteringRam => zulu_taran::build_battering_ram_opus5(owner),
        Base::EgyptianArcher => lucznicy::build_egyptian_archer_opus5(owner),
        Base::SumerianArcher => lucznicy::build_sumerian_archer_opus5(owner),
        _ => {
            debug_assert_ne!(base.package(), Package::Mod05Stone);
            return None;
        }
    };
    Some(m)
}
