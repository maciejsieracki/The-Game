//! Tightly packed RGBA8 image read back from the GPU, with PNG export.

use std::fs::File;
use std::io::BufWriter;
use std::path::Path;

use super::error::GpuError;

/// RGBA8 image, rows top to bottom, 4 bytes per pixel, no row padding.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct RgbaImage {
    /// Width in pixels.
    pub width: u32,
    /// Height in pixels.
    pub height: u32,
    /// `width * height * 4` bytes, row-major, top row first.
    pub data: Vec<u8>,
}

impl RgbaImage {
    /// Pixel at `(x, y)` (origin top-left), or `None` outside the image.
    #[must_use]
    pub fn pixel(&self, x: u32, y: u32) -> Option<[u8; 4]> {
        if x >= self.width || y >= self.height {
            return None;
        }
        let i = (usize::try_from(y).ok()? * usize::try_from(self.width).ok()?
            + usize::try_from(x).ok()?)
            * 4;
        let px = self.data.get(i..i + 4)?;
        Some([px[0], px[1], px[2], px[3]])
    }

    /// Writes the image as an 8-bit RGBA PNG, creating parent directories.
    ///
    /// # Errors
    ///
    /// [`GpuError::Png`] on any I/O or encoder error.
    pub fn save_png(&self, path: &Path) -> Result<(), GpuError> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| GpuError::Png(e.to_string()))?;
        }
        let file = File::create(path).map_err(|e| GpuError::Png(e.to_string()))?;
        let mut encoder = png::Encoder::new(BufWriter::new(file), self.width, self.height);
        encoder.set_color(png::ColorType::Rgba);
        encoder.set_depth(png::BitDepth::Eight);
        let mut writer = encoder
            .write_header()
            .map_err(|e| GpuError::Png(e.to_string()))?;
        writer
            .write_image_data(&self.data)
            .map_err(|e| GpuError::Png(e.to_string()))?;
        writer.finish().map_err(|e| GpuError::Png(e.to_string()))
    }
}
