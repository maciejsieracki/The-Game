//! Headless `wgpu` context: instance, adapter, device and queue without any
//! window or surface.

use super::error::GpuError;

/// Owned headless GPU context. A clone shares the device and the queue.
#[derive(Clone)]
pub struct GpuContext {
    /// Information about the selected adapter (name, backend, driver).
    pub adapter_info: wgpu::AdapterInfo,
    /// Logical device.
    pub device: wgpu::Device,
    /// Submission queue of [`Self::device`].
    pub queue: wgpu::Queue,
    /// Highest MSAA sample count (1 or [`MSAA_SAMPLES`]) the adapter
    /// supports for both mesh target formats ([`msaa_support`]).
    pub msaa_max: u32,
    /// Sample count of the mesh pass (1 = no MSAA, the default; web
    /// `WebGLRenderer({ antialias: false })`). Set it with
    /// [`Self::set_antialias`] (R-CLAUDE-R3D-ANTYALIASING-20261222).
    pub msaa_samples: u32,
}

/// MSAA sample count of WebGL `antialias: true` (the browsers' default 4×).
pub const MSAA_SAMPLES: u32 = 4;

/// [`MSAA_SAMPLES`] when `adapter` can render and resolve 4× multisampled
/// [`super::draw::MESH_TARGET_FORMAT`] and sample 4× the
/// [`super::draw::MESH_DEPTH_FORMAT`], else 1.
#[must_use]
pub fn msaa_support(adapter: &wgpu::Adapter) -> u32 {
    let color = adapter.get_texture_format_features(super::draw::MESH_TARGET_FORMAT);
    let depth = adapter.get_texture_format_features(super::draw::MESH_DEPTH_FORMAT);
    let ok = color.flags.sample_count_supported(MSAA_SAMPLES)
        && color
            .flags
            .contains(wgpu::TextureFormatFeatureFlags::MULTISAMPLE_RESOLVE)
        && depth.flags.sample_count_supported(MSAA_SAMPLES);
    if ok {
        MSAA_SAMPLES
    } else {
        1
    }
}

impl GpuContext {
    /// Creates a headless context.
    ///
    /// Backends and adapter options honour the standard `WGPU_*` environment
    /// variables (e.g. `WGPU_BACKEND=vulkan|gl`). A software adapter (device
    /// type `Cpu`, such as Mesa llvmpipe) is accepted: this is what CI
    /// containers without a GPU provide.
    ///
    /// # Errors
    ///
    /// [`GpuError::NoAdapter`] when no adapter exists,
    /// [`GpuError::AdapterRequest`] for any other adapter failure and
    /// [`GpuError::DeviceRequest`] when the device cannot be created.
    pub fn new_headless() -> Result<Self, GpuError> {
        let instance =
            wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
        let options = wgpu::RequestAdapterOptions {
            power_preference: wgpu::PowerPreference::from_env().unwrap_or_default(),
            ..Default::default()
        };
        let adapter = match pollster::block_on(instance.request_adapter(&options)) {
            Ok(adapter) => adapter,
            Err(err @ wgpu::RequestAdapterError::NotFound { .. }) => {
                return Err(GpuError::NoAdapter(err.to_string()));
            }
            Err(other) => return Err(GpuError::AdapterRequest(format!("{other:?} ({other})"))),
        };
        let adapter_info = adapter.get_info();
        let descriptor = wgpu::DeviceDescriptor {
            label: Some("civ-renderer offscreen device"),
            required_features: wgpu::Features::empty(),
            // Downlevel defaults: the offscreen harness must also run on the
            // GL backend and on software adapters.
            required_limits: wgpu::Limits::downlevel_defaults().using_resolution(adapter.limits()),
            ..Default::default()
        };
        let (device, queue) = pollster::block_on(adapter.request_device(&descriptor))
            .map_err(|err| GpuError::DeviceRequest(err.to_string()))?;
        Ok(Self {
            adapter_info,
            device,
            queue,
            msaa_max: msaa_support(&adapter),
            msaa_samples: 1,
        })
    }

    /// Turns the mesh-pass MSAA on ([`MSAA_SAMPLES`], web
    /// `antialias: true`) or off; returns the sample count now in use. When
    /// the adapter cannot multisample the mesh formats ([`Self::msaa_max`]
    /// is 1) the pass stays single-sampled and a warning is logged.
    pub fn set_antialias(&mut self, on: bool) -> u32 {
        self.msaa_samples = if on && self.msaa_max < MSAA_SAMPLES {
            let msg = format!(
                "civ-renderer: MSAA {MSAA_SAMPLES}x not supported by adapter {:?}; antialias off (fallback 1x)",
                self.adapter_info.name
            );
            eprintln!("{msg}");
            1
        } else if on {
            MSAA_SAMPLES
        } else {
            1
        };
        self.msaa_samples
    }

    /// The same device with the mesh-pass MSAA on when the adapter supports it,
    /// whatever [`Self::msaa_samples`] is: for a picture whose web renderer is
    /// `antialias: true` at every map quality (the battle).
    #[must_use]
    pub fn antialiased(&self) -> Self {
        Self {
            msaa_samples: self.msaa_max.max(1),
            ..self.clone()
        }
    }

    /// One-line human description of the adapter (for test reports).
    #[must_use]
    pub fn describe(&self) -> String {
        let info = &self.adapter_info;
        format!(
            "name={:?} backend={:?} device_type={:?} driver={:?} driver_info={:?}",
            info.name, info.backend, info.device_type, info.driver, info.driver_info
        )
    }
}
