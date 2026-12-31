//! Bundled medallion images of the city map badge
//! (R-CLAUDE-R3D-MEDALION-OBRAZY-20261222).
//!
//! The web injects the badge images in `main.ts:10361-10362` (pin
//! `07d2fbd72`): `setCityMapBadgeCivSigil((id) => civIconSvg(id, 40))` and
//! `setCityMapBadgeLeaderPortrait((civId, era) => leaderPortraitUrl(civId,
//! era))`. [`BundledBadgeAssets`] is the same pair over byte copies of the pin
//! files compiled into the crate (`assets/badge/`, see its `SOURCES.txt`):
//! offline, no file system or network access at run time.
//!
//! - [`civ_icon_svg`] is `civIconSvg` (`ui/icons/brandAssets.ts:198-204`) —
//!   `civ-icon-map.json` lookup by the exact `ikonaId`, `_default` fallback,
//!   `normalizeSvg(raw, size)` (`:50-60`).
//! - [`leader_portrait_jpeg`] is `leaderPortraitUrl`
//!   (`ui/leaderPortraits.ts:195-207`) — trimmed lower-cased civ id, epoch
//!   `clamp(round(era) - 1)` and the nearest EARLIER epoch with a file.
//!
//! Production icons (`prodIconSvgFn`) are not bundled: `prod_icon_svg` is
//! `None`, so a badge keeps its production row without the icon.

use std::collections::HashMap;
use std::sync::OnceLock;

use super::js_round;
use super::stat_chip::CityMapBadgeAssets;

/// The civ sigil SVGs of pin `gra/src/ui/icons/brand/civilizations/`, by
/// file name.
const CIV_SVGS: &[(&str, &str)] = &[
    (
        "civ-asyria.svg",
        include_str!("../../../assets/badge/civilizations/civ-asyria.svg"),
    ),
    (
        "civ-babilonia.svg",
        include_str!("../../../assets/badge/civilizations/civ-babilonia.svg"),
    ),
    (
        "civ-celtowie.svg",
        include_str!("../../../assets/badge/civilizations/civ-celtowie.svg"),
    ),
    (
        "civ-chinczycy.svg",
        include_str!("../../../assets/badge/civilizations/civ-chinczycy.svg"),
    ),
    (
        "civ-default.svg",
        include_str!("../../../assets/badge/civilizations/civ-default.svg"),
    ),
    (
        "civ-egipt.svg",
        include_str!("../../../assets/badge/civilizations/civ-egipt.svg"),
    ),
    (
        "civ-fenicjanie.svg",
        include_str!("../../../assets/badge/civilizations/civ-fenicjanie.svg"),
    ),
    (
        "civ-germanie.svg",
        include_str!("../../../assets/badge/civilizations/civ-germanie.svg"),
    ),
    (
        "civ-grecy.svg",
        include_str!("../../../assets/badge/civilizations/civ-grecy.svg"),
    ),
    (
        "civ-harappa.svg",
        include_str!("../../../assets/badge/civilizations/civ-harappa.svg"),
    ),
    (
        "civ-hetyci.svg",
        include_str!("../../../assets/badge/civilizations/civ-hetyci.svg"),
    ),
    (
        "civ-inkowie.svg",
        include_str!("../../../assets/badge/civilizations/civ-inkowie.svg"),
    ),
    (
        "civ-rzymianie.svg",
        include_str!("../../../assets/badge/civilizations/civ-rzymianie.svg"),
    ),
    (
        "civ-slowianie.svg",
        include_str!("../../../assets/badge/civilizations/civ-slowianie.svg"),
    ),
    (
        "civ-sumer.svg",
        include_str!("../../../assets/badge/civilizations/civ-sumer.svg"),
    ),
    (
        "civ-zulusi.svg",
        include_str!("../../../assets/badge/civilizations/civ-zulusi.svg"),
    ),
];

/// The leader portraits of pin `gra/src/assets/portrety/`, by file name.
const PORTRAITS: &[(&str, &[u8])] = &[
    (
        "portrait-asyria-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-asyria-braz.jpg"),
    ),
    (
        "portrait-asyria-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-asyria-kamien.jpg"),
    ),
    (
        "portrait-asyria-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-asyria-zelazo.jpg"),
    ),
    (
        "portrait-babilonia-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-babilonia-braz.jpg"),
    ),
    (
        "portrait-babilonia-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-babilonia-kamien.jpg"),
    ),
    (
        "portrait-babilonia-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-babilonia-zelazo.jpg"),
    ),
    (
        "portrait-celtowie-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-celtowie-braz.jpg"),
    ),
    (
        "portrait-celtowie-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-celtowie-kamien.jpg"),
    ),
    (
        "portrait-celtowie-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-celtowie-zelazo.jpg"),
    ),
    (
        "portrait-chinczycy-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-chinczycy-braz.jpg"),
    ),
    (
        "portrait-chinczycy-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-chinczycy-kamien.jpg"),
    ),
    (
        "portrait-chinczycy-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-chinczycy-zelazo.jpg"),
    ),
    (
        "portrait-egipt-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-egipt-braz.jpg"),
    ),
    (
        "portrait-egipt-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-egipt-kamien.jpg"),
    ),
    (
        "portrait-egipt-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-egipt-zelazo.jpg"),
    ),
    (
        "portrait-fenicjanie-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-fenicjanie-braz.jpg"),
    ),
    (
        "portrait-fenicjanie-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-fenicjanie-kamien.jpg"),
    ),
    (
        "portrait-fenicjanie-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-fenicjanie-zelazo.jpg"),
    ),
    (
        "portrait-germanie-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-germanie-braz.jpg"),
    ),
    (
        "portrait-germanie-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-germanie-kamien.jpg"),
    ),
    (
        "portrait-germanie-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-germanie-zelazo.jpg"),
    ),
    (
        "portrait-grecy-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-grecy-braz.jpg"),
    ),
    (
        "portrait-grecy-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-grecy-kamien.jpg"),
    ),
    (
        "portrait-grecy-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-grecy-zelazo.jpg"),
    ),
    (
        "portrait-harappa-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-harappa-braz.jpg"),
    ),
    (
        "portrait-harappa-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-harappa-kamien.jpg"),
    ),
    (
        "portrait-harappa-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-harappa-zelazo.jpg"),
    ),
    (
        "portrait-hetyci-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-hetyci-braz.jpg"),
    ),
    (
        "portrait-hetyci-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-hetyci-kamien.jpg"),
    ),
    (
        "portrait-hetyci-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-hetyci-zelazo.jpg"),
    ),
    (
        "portrait-inkowie-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-inkowie-braz.jpg"),
    ),
    (
        "portrait-inkowie-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-inkowie-kamien.jpg"),
    ),
    (
        "portrait-inkowie-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-inkowie-zelazo.jpg"),
    ),
    (
        "portrait-rzymianie-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-rzymianie-braz.jpg"),
    ),
    (
        "portrait-rzymianie-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-rzymianie-kamien.jpg"),
    ),
    (
        "portrait-rzymianie-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-rzymianie-zelazo.jpg"),
    ),
    (
        "portrait-slowianie-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-slowianie-braz.jpg"),
    ),
    (
        "portrait-slowianie-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-slowianie-kamien.jpg"),
    ),
    (
        "portrait-slowianie-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-slowianie-zelazo.jpg"),
    ),
    (
        "portrait-sumer-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-sumer-braz.jpg"),
    ),
    (
        "portrait-sumer-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-sumer-kamien.jpg"),
    ),
    (
        "portrait-sumer-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-sumer-zelazo.jpg"),
    ),
    (
        "portrait-zulusi-braz.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-zulusi-braz.jpg"),
    ),
    (
        "portrait-zulusi-kamien.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-zulusi-kamien.jpg"),
    ),
    (
        "portrait-zulusi-zelazo.jpg",
        include_bytes!("../../../assets/badge/portrety/portrait-zulusi-zelazo.jpg"),
    ),
];

/// `civ-icon-map.json` of the pin (`ikonaId` → `eksport/icons/civilizations/…`).
const CIV_ICON_MAP_JSON: &str = include_str!("../../../assets/badge/civ-icon-map.json");

/// `EPOCH_BY_ERA` (`leaderPortraits.ts`): era 1..4 → epoch file suffix
/// (`antyk` has no files in the pin).
const EPOCH_BY_ERA: [&str; 4] = ["kamien", "braz", "zelazo", "antyk"];

fn civ_map() -> &'static HashMap<String, String> {
    static MAP: OnceLock<HashMap<String, String>> = OnceLock::new();
    MAP.get_or_init(|| {
        // The pin file is a flat `{"note": "…", "map": {"k": "v", …}}` with
        // plain ASCII strings: one `"k": "v"` pair per line inside `map`.
        let body = CIV_ICON_MAP_JSON
            .split_once("\"map\"")
            .map_or("", |(_, rest)| rest);
        body.lines()
            .filter_map(|line| {
                let parts: Vec<&str> = line.split('"').collect();
                // ["  ", key, ": ", value, ",?"]
                (parts.len() >= 4 && parts[2].trim() == ":")
                    .then(|| (parts[1].to_owned(), parts[3].to_owned()))
            })
            .collect()
    })
}

/// `findSvgRaw(suffix)`: the bundled file whose path ends with `suffix`
/// (`''` when none).
fn find_svg_raw(suffix: &str) -> &'static str {
    CIV_SVGS
        .iter()
        .find(|(name, _)| format!("civilizations/{name}").ends_with(suffix))
        .map_or("", |(_, raw)| raw)
}

/// Replaces the first match of ` <attr>="…"` (`/\s<attr>="[^"]*"/`) with
/// ` <attr>="<value>"`.
fn replace_first_attr(s: &str, attr: &str, value: &str) -> String {
    let bytes = s.as_bytes();
    let pat = format!("{attr}=\"");
    let mut from = 0;
    while let Some(off) = s[from..].find(&pat) {
        let at = from + off;
        if at > 0 && bytes[at - 1].is_ascii_whitespace() {
            if let Some(end) = s[at + pat.len()..].find('"') {
                let stop = at + pat.len() + end + 1;
                return format!("{} {attr}=\"{value}\"{}", &s[..at - 1], &s[stop..]);
            }
            return s.to_owned();
        }
        from = at + pat.len();
    }
    s.to_owned()
}

/// Case-insensitive `stroke="#e8d88a"` → `stroke="currentColor"` (`/gi`).
fn replace_gold_stroke(s: &str) -> String {
    const NEEDLE: &str = "stroke=\"#e8d88a\"";
    let lower = s.to_ascii_lowercase();
    let mut out = String::with_capacity(s.len());
    let mut last = 0;
    for (at, _) in lower.match_indices(NEEDLE) {
        out.push_str(&s[last..at]);
        out.push_str("stroke=\"currentColor\"");
        last = at + NEEDLE.len();
    }
    out.push_str(&s[last..]);
    out
}

/// `normalizeSvg(raw, size)` (`brandAssets.ts:50-60`). The
/// `stroke-width="1.5"` replacement of the web is an identity.
pub(crate) fn normalize_svg(raw: &str, size: Option<u32>) -> String {
    if raw.is_empty() {
        return String::new();
    }
    let mut out = replace_gold_stroke(raw);
    if let Some(n) = size {
        out = replace_first_attr(&out, "width", &n.to_string());
        out = replace_first_attr(&out, "height", &n.to_string());
    }
    out
}

/// `civSvgRel(ikonaId)` (`brandAssets.ts:189-196`).
fn civ_svg_rel(ikona_id: &str) -> String {
    let map = civ_map();
    let raw = map
        .get(ikona_id)
        .or_else(|| map.get("_default"))
        .map_or("", String::as_str);
    let raw = raw.strip_prefix("eksport/icons/").unwrap_or(raw);
    raw.strip_prefix("icons/").unwrap_or(raw).to_owned()
}

/// `civIconSvg(ikonaId, size)` (`brandAssets.ts:198-204`).
#[must_use]
pub fn civ_icon_svg(ikona_id: &str, size: u32) -> String {
    let default = || normalize_svg(find_svg_raw("civilizations/civ-default.svg"), Some(size));
    let rel = civ_svg_rel(ikona_id);
    if rel.is_empty() {
        return default();
    }
    let svg = normalize_svg(find_svg_raw(&rel), Some(size));
    if svg.is_empty() {
        default()
    } else {
        svg
    }
}

/// `leaderPortraitUrl(civId, era)` (`leaderPortraits.ts:195-207`) as the
/// bytes of the bundled JPG; `None` = the web `null`.
#[must_use]
pub fn leader_portrait_jpeg(civ_id: &str, era: f64) -> Option<&'static [u8]> {
    let key = civ_id.trim().to_lowercase();
    if key.is_empty() {
        return None;
    }
    let file = |epoch: &str| format!("portrait-{key}-{epoch}.jpg");
    if !PORTRAITS
        .iter()
        .any(|(n, _)| n.starts_with(&format!("portrait-{key}-")))
    {
        return None;
    }
    // Math.max(0, Math.min(3, Math.round(era) - 1)); NaN → 0 (`Math.max` of
    // NaN is NaN, `byEpoch[undefined]` is skipped, the loop never runs).
    let r = js_round(era) - 1.0;
    if r.is_nan() {
        return None;
    }
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let start = r.clamp(0.0, 3.0) as usize;
    (0..=start).rev().find_map(|i| {
        let f = file(EPOCH_BY_ERA[i]);
        PORTRAITS.iter().find(|(n, _)| *n == f).map(|(_, b)| *b)
    })
}

/// The web image functions of the city badge (`main.ts:10361-10362`) over
/// the bundled pin files.
#[derive(Clone, Copy, Debug, Default)]
pub struct BundledBadgeAssets;

impl CityMapBadgeAssets for BundledBadgeAssets {
    fn civ_sigil_svg(&self, civ_icon_id: &str) -> Option<String> {
        Some(civ_icon_svg(civ_icon_id, 40))
    }
    fn leader_portrait_jpeg(&self, civ_icon_id: &str, era: f64) -> Option<Vec<u8>> {
        leader_portrait_jpeg(civ_icon_id, era).map(<[u8]>::to_vec)
    }
    fn prod_icon_svg(&self, _kind: &str, _id: &str) -> Option<String> {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn civ_icon_follows_the_map_and_default() {
        let g = civ_icon_svg("grecy", 40);
        assert!(g.contains(" width=\"40\"") && g.contains(" height=\"40\""));
        assert!(!g.to_ascii_lowercase().contains("stroke=\"#e8d88a\""));
        // Unknown / differently cased id → civ-default (exact-key lookup).
        let d = civ_icon_svg("nieznana", 40);
        assert_eq!(civ_icon_svg("Grecy", 40), d);
        assert_ne!(g, d);
        assert_eq!(CIV_SVGS.len(), 16);
        assert_eq!(PORTRAITS.len(), 45);
        assert_eq!(civ_map().len(), 16);
        assert_eq!(civ_svg_rel("zulusi"), "civilizations/civ-zulusi.svg");
    }

    #[test]
    fn portraits_fall_back_to_earlier_epochs() {
        let k = |c: &str, e: f64| leader_portrait_jpeg(c, e).map(<[u8]>::len);
        let file = |n: &str| PORTRAITS.iter().find(|(f, _)| *f == n).unwrap().1.len();
        assert_eq!(k(" Grecy ", 1.0), Some(file("portrait-grecy-kamien.jpg")));
        assert_eq!(k("grecy", 2.0), Some(file("portrait-grecy-braz.jpg")));
        assert_eq!(k("grecy", 4.0), Some(file("portrait-grecy-zelazo.jpg")));
        assert_eq!(k("grecy", -3.0), Some(file("portrait-grecy-kamien.jpg")));
        assert_eq!(k("atlantyda", 1.0), None);
        assert_eq!(k("", 1.0), None);
        assert_eq!(k("grecy", f64::NAN), None);
    }

    #[test]
    fn normalize_replaces_first_size_attrs_only() {
        let s = r##"<svg width="24" height="24"><rect width="5" STROKE="#E8D88A"/></svg>"##;
        assert_eq!(
            normalize_svg(s, Some(40)),
            r##"<svg width="40" height="40"><rect width="5" stroke="currentColor"/></svg>"##
        );
        assert_eq!(
            normalize_svg(r##"<g stroke="#E8D88A"/>"##, None),
            r##"<g stroke="currentColor"/>"##
        );
    }

    /// The badge painted with the bundled images carries the medallion
    /// pixels: sigil + portrait loaded (version 3 = 1 + 2 repaints, as the
    /// two web `onload` repaints) and a different canvas than the first paint.
    #[test]
    fn badge_has_medallion_pixels() {
        use crate::cities::overlay::stat_chip::render_city_map_badge;
        use crate::raster::atlas::keys::CityMapBadgeInput;
        let input = CityMapBadgeInput {
            city_name: "Roma".to_owned(),
            population: 4.0,
            civ_icon_id: "grecy".to_owned(),
            owner_color: Some(0x00c8_a040),
            era: Some(1.0),
            ..CityMapBadgeInput::default()
        };
        let none = render_city_map_badge(&input, None, Some(1.0)).expect("paint");
        let with =
            render_city_map_badge(&input, Some(&BundledBadgeAssets), Some(1.0)).expect("paint");
        assert_eq!(none.texture.version, 1);
        assert_eq!(with.texture.version, 3);
        assert_eq!(
            (with.texture.width, with.texture.height),
            (none.texture.width, none.texture.height)
        );
        let changed = with
            .texture
            .rgba
            .as_chunks::<4>()
            .0
            .iter()
            .zip(none.texture.rgba.as_chunks::<4>().0.iter())
            .filter(|(a, b)| a != b)
            .count();
        assert!(changed > 200, "medallion pixels changed: {changed}");
        // City-state: sigil only (no portrait request).
        let cs = CityMapBadgeInput {
            is_city_state: true,
            ..input
        };
        let cs = render_city_map_badge(&cs, Some(&BundledBadgeAssets), Some(1.0)).expect("paint");
        assert_eq!(cs.texture.version, 2);
    }
}
