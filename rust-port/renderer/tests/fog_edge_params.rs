//! Fog-of-war edge parameters (R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223, K1),
//! without a GPU: the values of the web pin `07d2fbd72` and the hard,
//! per-hex step between the three fog states.
//!
//! Web (pin `07d2fbd72`):
//! - `FOG_EXPLORED_BRIGHTNESS = 0.175` (`gra/src/game/visibility.ts:31`);
//! - `FOG_HIDDEN_COLOR = new THREE.Color(0x0b0d12)` (`gra/src/render/scene.ts:165`);
//! - `fogBrightnessForHex` (`gra/src/render/fogDim.ts:16-26`): 1 / 0.175 / 0;
//! - `setFog` (`gra/src/render/scene.ts:3576-3601`): per hex prism
//!   `sig 0 → baseColor`, `sig 1 → baseColor × FOG_EXPLORED_BRIGHTNESS`,
//!   `sig 2 → FOG_HIDDEN_COLOR` + `ZERO_MATRIX`; no feathering, no
//!   transparency, no edge mesh: the edge width is 0 (the colour of a hex
//!   depends on its own state only, never on its neighbours);
//! - `scene.background = FOG_HIDDEN_COLOR` while unknown hexes remain
//!   (`gra/src/render/scene.ts:3647-3651`): the unknown side of the edge is
//!   the clear colour, opaque (alpha 1).

use std::collections::HashSet;

use civ_renderer::core::fog_dim::fog_brightness_for_hex;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::session_map::{build_session_terrain, session_fog_sets};
use civ_renderer::terrain::{
    color::Color, zero_matrix, MapDetailQuality, FOG_EXPLORED_BRIGHTNESS, FOG_HIDDEN_HEX,
};

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

/// Web values (`visibility.ts:31`, `scene.ts:165`).
#[test]
fn fog_edge_constants_match_web() {
    assert!((FOG_EXPLORED_BRIGHTNESS - 0.175).abs() < 1e-12);
    assert_eq!(FOG_HIDDEN_HEX, 0x000b_0d12);
}

/// `fogBrightnessForHex` (`fogDim.ts:16-26`): exactly three levels, no
/// intermediate value at the edge.
#[test]
fn fog_brightness_levels_are_a_hard_step() {
    let a = HexCoord::new(0, 0);
    let b = HexCoord::new(1, 0);
    let c = HexCoord::new(2, 0);
    let visible: HashSet<HexCoord> = [a].into_iter().collect();
    let explored: HashSet<HexCoord> = [a, b].into_iter().collect();
    assert!((fog_brightness_for_hex(&a, &visible, &explored, true) - 1.0).abs() < 1e-12);
    assert!((fog_brightness_for_hex(&b, &visible, &explored, true) - 0.175).abs() < 1e-12);
    assert!(fog_brightness_for_hex(&c, &visible, &explored, true).abs() < 1e-12);
    // Fog off: every hex at 1.
    assert!((fog_brightness_for_hex(&c, &visible, &explored, false) - 1.0).abs() < 1e-12);
}

/// `setFog` on the prisms of the 24 × 16 web_compare fixture: at the
/// visible / explored / unknown edges every hex keeps its own state colour
/// (edge width 0), explored = base × 0.175, unknown = zero matrix.
#[test]
fn set_fog_prism_edge_has_zero_width() {
    let full = fixture::full_map(24, 16);
    let compact = fixture::compact(&full).compact;
    let mut terrain = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let sets = session_fog_sets(&compact, true).expect("fog sets");
    let show = terrain.scene.set_fog(&sets.visible, &sets.explored, false);
    assert!(!show, "unknown hexes left → ocean backdrop hidden");
    let mut checked = [0usize; 3];
    for (t, layer) in &terrain.scene.prisms {
        for (i, h) in layer.hexes.iter().enumerate() {
            let base = terrain.scene.base_color(*h).expect("base colour");
            let state = if sets.visible.contains(h) {
                0
            } else if sets.explored.contains(h) {
                1
            } else {
                2
            };
            // Only hexes on an edge (a neighbour in another state).
            let on_edge = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, -1), (-1, 1)]
                .iter()
                .any(|(dq, dr)| {
                    let n = HexCoord::new(h.q + dq, h.r + dr);
                    let ns = if sets.visible.contains(&n) {
                        0
                    } else if sets.explored.contains(&n) {
                        1
                    } else {
                        2
                    };
                    terrain.scene.base_color(n).is_some() && ns != state
                });
            if !on_edge {
                continue;
            }
            let want: Color = match state {
                0 => base,
                1 => base.scale(FOG_EXPLORED_BRIGHTNESS),
                _ => Color::from_hex(FOG_HIDDEN_HEX),
            };
            assert_eq!(layer.colors[i], want.to_f32(), "{t:?} {h:?} state {state}");
            if state == 2 {
                assert_eq!(layer.matrices[i], zero_matrix(), "unknown hex hidden");
            } else {
                assert_ne!(layer.matrices[i], zero_matrix(), "{h:?} drawn");
            }
            checked[state] += 1;
        }
    }
    assert!(
        checked.iter().all(|&n| n > 0),
        "all three sides of the edge: {checked:?}"
    );
}
