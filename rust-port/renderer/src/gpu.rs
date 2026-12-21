//! `gpu` — GPU layer on top of `wgpu` (compiled only with the `gpu` feature):
//! device/queue ownership, surfaces, render passes, offscreen
//! render-to-texture for the 1:1 comparison harness.
//!
//! Topics: **RR-T1** (embedding spike under the Tauri webview), **RR-T2**
//! (first real frame), **RR-T5** (pipelines), **RR-T11** (offscreen harness).
//!
//! Implemented today (R-CLAUDE-R3D-OFFSCREEN-A):
//! - [`context`]: headless instance/adapter/device creation (works on a
//!   software adapter such as Mesa llvmpipe/lavapipe, no window needed);
//! - [`offscreen`]: render-to-texture of a given size, readback to a tightly
//!   packed RGBA buffer and PNG export, plus a minimal WGSL pipeline that draws
//!   a coloured ground quad through the camera of [`crate::pick::camera`].
//!
//! The pinned `wgpu` crate is re-exported so that tests and follow-up topics
//! use exactly the version pinned in `Cargo.toml`.

pub mod context;
pub mod error;
pub mod image;
pub mod offscreen;

pub use context::GpuContext;
pub use error::GpuError;
pub use image::RgbaImage;
pub use offscreen::{camera_view_proj_wgpu, render_ground_quad, GroundQuadScene};
pub use wgpu;
