//! Per-hex map objects that sit on top of the terrain prisms: improvement
//! meshes, resource (deposit) overlays and neutral villages (R4 of
//! `P4-1G-ADAPTER-ROZPOZNANIE.md` §4). See [`sync`]; the translucent building
//! under the cursor in build mode is [`ghost`].

pub mod ghost;
pub mod sync;
