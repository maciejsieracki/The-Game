//! The image source of the unit token signs compiled into the crate
//! (R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223): what `main.ts:10356-10372` (pin
//! `07d2fbd72`) injects with `setUnitOwnerEmblemAssets` and
//! `setUnitUpgradeBadgeAssets`.
//!
//! Portraits and civ sigils are those of the city badge
//! ([`crate::cities::overlay::badge_assets`], the same two web functions). The
//! three brand icons are byte copies of the pin files that
//! `brandIconSvg(id, 40)` (`ui/icons/brandAssets.ts:73-84`) resolves to:
//!
//! - `chip-death` → manifest entry `"40"`: `brand/tier4/chip-death-40.svg`;
//! - `bld-koszary`, `bld-kuznia` → not in the manifest, so
//!   `findSvgRaw("<id>.svg")`: `brand/buildings/<id>.svg`.

use super::emblem::OwnerEmblemAssets;
use super::upgrade_badges::UpgradeBadgeAssets;
use crate::cities::overlay::badge_assets::{civ_icon_svg, leader_portrait_jpeg, normalize_svg};

const CHIP_DEATH: &str = include_str!("svg/chip-death-40.svg");
const BLD_KOSZARY: &str = include_str!("svg/bld-koszary.svg");
const BLD_KUZNIA: &str = include_str!("svg/bld-kuznia.svg");

/// The injected web asset functions of the unit token over bundled pin files.
#[derive(Clone, Copy, Debug, Default)]
pub struct BundledTokenAssets;

impl OwnerEmblemAssets for BundledTokenAssets {
    fn leader_portrait_jpeg(&self, civ_id: &str, era: f64) -> Option<Vec<u8>> {
        leader_portrait_jpeg(civ_id, era).map(<[u8]>::to_vec)
    }
    fn civ_sigil_svg(&self, civ_id: &str) -> String {
        civ_icon_svg(civ_id, 40)
    }
    fn barbarian_sigil_svg(&self) -> String {
        normalize_svg(CHIP_DEATH, Some(40))
    }
}

impl UpgradeBadgeAssets for BundledTokenAssets {
    fn barracks_svg(&self) -> String {
        normalize_svg(BLD_KOSZARY, Some(40))
    }
    fn forge_svg(&self) -> String {
        normalize_svg(BLD_KUZNIA, Some(40))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The strings equal the `brandIconSvg(id, 40)` output recorded by running
    /// the web (`tests/fixtures/overlay/input`, see its README).
    #[test]
    fn icons_equal_the_recorded_web_strings() {
        let a = BundledTokenAssets;
        for (got, web) in [
            (
                a.barbarian_sigil_svg(),
                include_str!("../../../tests/fixtures/overlay/input/chip-death-40.svg"),
            ),
            (
                a.barracks_svg(),
                include_str!("../../../tests/fixtures/overlay/input/bld-koszary-40.svg"),
            ),
            (
                a.forge_svg(),
                include_str!("../../../tests/fixtures/overlay/input/bld-kuznia-40.svg"),
            ),
            (
                a.civ_sigil_svg("grecy"),
                include_str!("../../../tests/fixtures/overlay/input/civ-grecy-40.svg"),
            ),
        ] {
            assert_eq!(got, web);
        }
    }
}
