//! Headless `wgpu` context: instance, adapter, device and queue without any
//! window or surface.

use super::error::GpuError;

/// Owned headless GPU context.
pub struct GpuContext {
    /// Information about the selected adapter (name, backend, driver).
    pub adapter_info: wgpu::AdapterInfo,
    /// Logical device.
    pub device: wgpu::Device,
    /// Submission queue of [`Self::device`].
    pub queue: wgpu::Queue,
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
        })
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
