//! Errors of the GPU layer.

use std::fmt;

/// Error returned by the offscreen GPU layer.
#[derive(Debug)]
pub enum GpuError {
    /// No adapter matched the request (e.g. a container without a Vulkan ICD,
    /// EGL or `/dev/dri`). Callers (tests) treat this as "skip", never as pass
    /// of a rendering check.
    NoAdapter(String),
    /// Any other adapter request failure (misconfiguration, not a skip).
    AdapterRequest(String),
    /// `Adapter::request_device` failed.
    DeviceRequest(String),
    /// Requested target size is zero or above the device limit.
    InvalidSize {
        /// Requested width in pixels.
        width: u32,
        /// Requested height in pixels.
        height: u32,
        /// `max_texture_dimension_2d` of the device.
        max: u32,
    },
    /// Mapping the readback buffer or waiting for the device failed.
    Readback(String),
    /// Writing the PNG file failed.
    Png(String),
}

impl GpuError {
    /// `true` when the error only means that no GPU adapter exists here.
    #[must_use]
    pub fn is_no_adapter(&self) -> bool {
        matches!(self, Self::NoAdapter(_))
    }
}

impl fmt::Display for GpuError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NoAdapter(msg) => write!(f, "no GPU adapter available: {msg}"),
            Self::AdapterRequest(msg) => write!(f, "GPU adapter request failed: {msg}"),
            Self::DeviceRequest(msg) => write!(f, "GPU device request failed: {msg}"),
            Self::InvalidSize { width, height, max } => write!(
                f,
                "invalid offscreen target size {width}x{height} (each side must be 1..={max})"
            ),
            Self::Readback(msg) => write!(f, "GPU readback failed: {msg}"),
            Self::Png(msg) => write!(f, "PNG export failed: {msg}"),
        }
    }
}

impl std::error::Error for GpuError {}
