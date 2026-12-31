//! Presentation of a rendered frame on a window surface.
//!
//! The renderer draws into an offscreen `Rgba8Unorm` texture holding
//! display-ready (sRGB encoded) bytes. The frame reaches the swap-chain
//! texture without leaving the GPU ([`WindowFrame::draw`]):
//!
//! - [`PresentPath::GpuCopy`] (R-CLAUDE-R3D-OKNO-B): `copy_texture_to_texture`
//!   when the frame has the size of the surface. A copy keeps the bytes as
//!   they are, so it needs a surface of `Rgba8Unorm` or `Rgba8UnormSrgb` (the
//!   sRGB variant only differs in how a shader would read the bytes; the
//!   display shows the stored bytes either way) that allows `COPY_DST`;
//! - [`PresentPath::GpuBlit`] (R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223): any
//!   other surface (e.g. `Bgra8*`) and any frame of another size (pixel ratio
//!   below the DPI) is drawn as one full-screen triangle ([`Blitter`]).
//!
//! Stretching looks like the browser scaling the canvas to its CSS box: the
//! web sets no `image-rendering` (canvas style `main.ts:2114-2121`,
//! `battleScene.ts:2860-2867` @ `07d2fbd72`), so the browser default applies,
//! which is bilinear filtering of the sRGB-encoded bytes.
//!
//! Only a frame made on the CPU is uploaded from RAM ([`WindowFrame::upload`]:
//! the solid background before a session exists); reading a frame back
//! ([`read_back`]) is left to the autopilot report.

use civ_renderer::gpu::{read_texture_rgba8, wgpu, GpuContext, RgbaImage};

const BLIT_WGSL: &str = r#"
struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
};

@group(0) @binding(0) var frame_tex: texture_2d<f32>;
@group(0) @binding(1) var frame_smp: sampler;

@vertex
fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
    var p = array<vec2<f32>, 3>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>(3.0, -1.0),
        vec2<f32>(-1.0, 3.0),
    );
    var o: VsOut;
    o.pos = vec4<f32>(p[i], 0.0, 1.0);
    o.uv = vec2<f32>((p[i].x + 1.0) * 0.5, (1.0 - p[i].y) * 0.5);
    return o;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    return vec4<f32>(textureSample(frame_tex, frame_smp, in.uv).rgb, 1.0);
}

// sRGB target: the GPU encodes the output, so the (filtered) display bytes are
// decoded first and end up in the target unchanged.
@fragment
fn fs_srgb(in: VsOut) -> @location(0) vec4<f32> {
    let c = textureSample(frame_tex, frame_smp, in.uv).rgb;
    let low = c / 12.92;
    let high = pow((c + 0.055) / 1.055, vec3<f32>(2.4));
    return vec4<f32>(select(high, low, c <= vec3<f32>(0.04045)), 1.0);
}
"#;

/// What happened to one present attempt.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PresentOutcome {
    /// The frame was handed to the swap chain.
    Presented,
    /// Not presented (reason); the surface was reconfigured when needed.
    Skipped(&'static str),
    /// The surface is gone; it was configured again.
    Lost,
}

/// Log lines about pictures that do not come, per cause.
const MAX_LINES: u64 = 5;

impl PresentOutcome {
    /// The log line of a frame not shown, the `skipped`-th one. A lost surface
    /// writes none: it is told once, when the picture is back or the 3D view
    /// has ended.
    #[must_use]
    pub fn skip_line(self, skipped: u64) -> Option<String> {
        match self {
            Self::Skipped(why) if skipped <= MAX_LINES => Some(format!("present skipped: {why}")),
            _ => None,
        }
    }
}

/// How a rendered frame reaches the swap chain (always on the GPU).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PresentPath {
    /// 1:1 `copy_texture_to_texture` of the offscreen frame.
    GpuCopy,
    /// The offscreen frame drawn (converted, stretched) by [`Blitter`].
    GpuBlit,
}

/// Path of a frame of the surface size for a surface of `format` whose
/// capabilities allow `usages` (a frame of another size is always drawn).
#[must_use]
pub fn choose_path(format: wgpu::TextureFormat, usages: wgpu::TextureUsages) -> PresentPath {
    if usages.contains(wgpu::TextureUsages::COPY_DST)
        && format.remove_srgb_suffix() == wgpu::TextureFormat::Rgba8Unorm
    {
        PresentPath::GpuCopy
    } else {
        PresentPath::GpuBlit
    }
}

#[cfg(test)]
thread_local! {
    /// Calls of [`read_back`] on this thread (tests of the window loop).
    pub static READ_BACKS: std::cell::Cell<u32> = const { std::cell::Cell::new(0) };
}

/// Reads a rendered frame back to RAM: the one GPU -> RAM path of the window
/// (autopilot report only, never per frame).
///
/// # Errors
///
/// The GPU error text.
pub fn read_back(ctx: &GpuContext, texture: &wgpu::Texture) -> Result<RgbaImage, String> {
    #[cfg(test)]
    READ_BACKS.with(|n| n.set(n.get() + 1));
    read_texture_rgba8(ctx, texture, texture.width(), texture.height()).map_err(|e| e.to_string())
}

/// Records a copy of the top-left `width` x `height` texels of `src` into
/// `dst` (copy-compatible formats, see [`choose_path`]).
pub fn encode_copy(
    encoder: &mut wgpu::CommandEncoder,
    src: &wgpu::Texture,
    dst: &wgpu::Texture,
    width: u32,
    height: u32,
) {
    encoder.copy_texture_to_texture(
        src.as_image_copy(),
        dst.as_image_copy(),
        wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
    );
}

/// Blit pipeline: `Rgba8Unorm` texture of display bytes -> any colour target
/// of one format.
pub struct Blitter {
    pipeline: wgpu::RenderPipeline,
    layout: wgpu::BindGroupLayout,
    /// Target of the frame size: every texel unchanged.
    nearest: wgpu::Sampler,
    /// Any other target: the browser's canvas scaling (bilinear).
    linear: wgpu::Sampler,
}

impl Blitter {
    /// Pipeline for targets of `target_format`.
    #[must_use]
    pub fn new(device: &wgpu::Device, target_format: wgpu::TextureFormat) -> Self {
        let sampler = |filter| {
            device.create_sampler(&wgpu::SamplerDescriptor {
                label: Some("gpu3d blit sampler"),
                mag_filter: filter,
                min_filter: filter,
                ..wgpu::SamplerDescriptor::default()
            })
        };
        let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some("gpu3d blit"),
            source: wgpu::ShaderSource::Wgsl(BLIT_WGSL.into()),
        });
        let layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("gpu3d blit layout"),
            entries: &[
                wgpu::BindGroupLayoutEntry {
                    binding: 0,
                    visibility: wgpu::ShaderStages::FRAGMENT,
                    ty: wgpu::BindingType::Texture {
                        sample_type: wgpu::TextureSampleType::Float { filterable: true },
                        view_dimension: wgpu::TextureViewDimension::D2,
                        multisampled: false,
                    },
                    count: None,
                },
                wgpu::BindGroupLayoutEntry {
                    binding: 1,
                    visibility: wgpu::ShaderStages::FRAGMENT,
                    ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
                    count: None,
                },
            ],
        });
        let pipeline_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("gpu3d blit pipeline layout"),
            bind_group_layouts: &[Some(&layout)],
            immediate_size: 0,
        });
        let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
            label: Some("gpu3d blit pipeline"),
            layout: Some(&pipeline_layout),
            vertex: wgpu::VertexState {
                module: &module,
                entry_point: Some("vs_main"),
                compilation_options: wgpu::PipelineCompilationOptions::default(),
                buffers: &[],
            },
            primitive: wgpu::PrimitiveState::default(),
            depth_stencil: None,
            multisample: wgpu::MultisampleState::default(),
            fragment: Some(wgpu::FragmentState {
                module: &module,
                entry_point: Some(if target_format.is_srgb() {
                    "fs_srgb"
                } else {
                    "fs_main"
                }),
                compilation_options: wgpu::PipelineCompilationOptions::default(),
                targets: &[Some(wgpu::ColorTargetState {
                    format: target_format,
                    blend: None,
                    write_mask: wgpu::ColorWrites::ALL,
                })],
            }),
            multiview_mask: None,
            cache: None,
        });
        Self {
            pipeline,
            layout,
            nearest: sampler(wgpu::FilterMode::Nearest),
            linear: sampler(wgpu::FilterMode::Linear),
        }
    }

    /// Bind group drawing `texture` 1:1 or, when `stretched`, filtered.
    #[must_use]
    pub fn bind(
        &self,
        device: &wgpu::Device,
        texture: &wgpu::Texture,
        stretched: bool,
    ) -> wgpu::BindGroup {
        let view = texture.create_view(&wgpu::TextureViewDescriptor::default());
        let sampler = if stretched {
            &self.linear
        } else {
            &self.nearest
        };
        device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("gpu3d frame bind group"),
            layout: &self.layout,
            entries: &[
                wgpu::BindGroupEntry {
                    binding: 0,
                    resource: wgpu::BindingResource::TextureView(&view),
                },
                wgpu::BindGroupEntry {
                    binding: 1,
                    resource: wgpu::BindingResource::Sampler(sampler),
                },
            ],
        })
    }

    /// Draws the frame of `bind_group` ([`Self::bind`]) over the whole `view`.
    pub fn encode(
        &self,
        encoder: &mut wgpu::CommandEncoder,
        bind_group: &wgpu::BindGroup,
        view: &wgpu::TextureView,
    ) {
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("gpu3d blit pass"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view,
                depth_slice: None,
                resolve_target: None,
                ops: wgpu::Operations {
                    load: wgpu::LoadOp::Clear(wgpu::Color::BLACK),
                    store: wgpu::StoreOp::Store,
                },
            })],
            depth_stencil_attachment: None,
            timestamp_writes: None,
            occlusion_query_set: None,
            multiview_mask: None,
        });
        pass.set_pipeline(&self.pipeline);
        pass.set_bind_group(0, bind_group, &[]);
        pass.draw(0..3, 0..1);
    }
}

/// The frame a window shows: everything of the presentation but the swap
/// chain itself (so tests can draw it into a texture of a surface format).
pub struct WindowFrame {
    path: PresentPath,
    blitter: Blitter,
    texture: Option<wgpu::Texture>,
    /// Bind group of `texture`, with the `stretched` flag it was made for;
    /// kept while the same frame is presented again.
    bind_group: Option<(bool, wgpu::BindGroup)>,
}

impl WindowFrame {
    /// For a surface of `format` whose capabilities allow `usages`.
    #[must_use]
    pub fn new(
        device: &wgpu::Device,
        format: wgpu::TextureFormat,
        usages: wgpu::TextureUsages,
    ) -> Self {
        Self {
            path: choose_path(format, usages),
            blitter: Blitter::new(device, format),
            texture: None,
            bind_group: None,
        }
    }

    /// Sets the offscreen frame texture (`Rgba8Unorm` display bytes with
    /// `COPY_SRC | TEXTURE_BINDING`); the next [`Self::draw`] shows it.
    pub fn set_texture(&mut self, texture: wgpu::Texture) {
        self.texture = Some(texture);
        self.bind_group = None;
    }

    /// Uploads a frame made on the CPU (the solid frame before a session).
    pub fn upload(&mut self, ctx: &GpuContext, image: &RgbaImage) {
        let texture = ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("gpu3d uploaded frame"),
            size: wgpu::Extent3d {
                width: image.width,
                height: image.height,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8Unorm,
            usage: wgpu::TextureUsages::TEXTURE_BINDING
                | wgpu::TextureUsages::COPY_SRC
                | wgpu::TextureUsages::COPY_DST,
            view_formats: &[],
        });
        ctx.queue.write_texture(
            texture.as_image_copy(),
            &image.data,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(image.width * 4),
                rows_per_image: Some(image.height),
            },
            texture.size(),
        );
        self.set_texture(texture);
    }

    /// The frame to show (`None` = nothing rendered yet).
    #[must_use]
    pub const fn texture(&self) -> Option<&wgpu::Texture> {
        self.texture.as_ref()
    }

    /// Draws the frame over the whole swap-chain texture `target` (nothing
    /// without a frame) and returns the path taken.
    pub fn draw(&mut self, ctx: &GpuContext, target: &wgpu::Texture) -> Option<PresentPath> {
        let frame = self.texture.as_ref()?;
        let mut encoder = ctx
            .device
            .create_command_encoder(&wgpu::CommandEncoderDescriptor {
                label: Some("gpu3d present"),
            });
        let stretched = frame.size() != target.size();
        let path = if stretched {
            PresentPath::GpuBlit
        } else {
            self.path
        };
        match path {
            PresentPath::GpuCopy => {
                encode_copy(&mut encoder, frame, target, frame.width(), frame.height());
            }
            PresentPath::GpuBlit => {
                if self.bind_group.as_ref().map(|(s, _)| *s) != Some(stretched) {
                    let group = self.blitter.bind(&ctx.device, frame, stretched);
                    self.bind_group = Some((stretched, group));
                }
                let (_, group) = self.bind_group.as_ref()?;
                let view = target.create_view(&wgpu::TextureViewDescriptor::default());
                self.blitter.encode(&mut encoder, group, &view);
            }
        }
        ctx.queue.submit(Some(encoder.finish()));
        Some(path)
    }
}

/// Lost frames in a row after which the surface itself is given up.
const MAX_LOST_IN_ROW: u32 = 3;

/// Lost frames of one surface.
#[derive(Debug, Clone, Copy, Default)]
struct LostFrames {
    in_row: u32,
    /// How often the surface came back.
    healed: u64,
}

impl LostFrames {
    /// Configuring the same surface again did not help: a new surface and
    /// device are needed.
    const fn dead(self) -> bool {
        self.in_row >= MAX_LOST_IN_ROW
    }

    fn lost(&mut self) -> PresentOutcome {
        self.in_row += 1;
        PresentOutcome::Lost
    }

    /// A frame is shown; the log line when frames were lost before it.
    fn shown(&mut self) -> Option<String> {
        let frames = std::mem::take(&mut self.in_row);
        if frames == 0 {
            return None;
        }
        self.healed += 1;
        (self.healed <= MAX_LINES)
            .then(|| format!("surface lost, picture back after {frames} lost frame(s)"))
    }
}

/// A configured window surface plus the frame it shows.
pub struct Presenter {
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    frame: WindowFrame,
    lost: LostFrames,
}

impl Presenter {
    /// Configures `surface` for `width` x `height` physical pixels (min 1x1).
    ///
    /// # Errors
    ///
    /// When the adapter does not support the surface.
    pub fn new(
        ctx: &GpuContext,
        adapter: &wgpu::Adapter,
        surface: wgpu::Surface<'static>,
        width: u32,
        height: u32,
    ) -> Result<Self, String> {
        let mut config = surface
            .get_default_config(adapter, width.max(1), height.max(1))
            .ok_or("the adapter does not support this surface (get_default_config = None)")?;
        let caps = surface.get_capabilities(adapter);
        if caps.alpha_modes.contains(&wgpu::CompositeAlphaMode::Opaque) {
            config.alpha_mode = wgpu::CompositeAlphaMode::Opaque;
        }
        if caps.present_modes.contains(&wgpu::PresentMode::Fifo) {
            config.present_mode = wgpu::PresentMode::Fifo;
        }
        let frame = WindowFrame::new(&ctx.device, config.format, caps.usages);
        if frame.path == PresentPath::GpuCopy {
            config.usage |= wgpu::TextureUsages::COPY_DST;
        }
        surface.configure(&ctx.device, &config);
        Ok(Self {
            surface,
            config,
            frame,
            lost: LostFrames::default(),
        })
    }

    /// One-line description of the surface configuration (logs, reports).
    #[must_use]
    pub fn describe(&self) -> String {
        format!(
            "{}x{} format={:?} present_mode={:?} alpha_mode={:?} path={:?}",
            self.config.width,
            self.config.height,
            self.config.format,
            self.config.present_mode,
            self.config.alpha_mode,
            self.frame.path
        )
    }

    /// Reconfigures the swap chain for a new size (ignores zero sizes).
    pub fn resize(&mut self, ctx: &GpuContext, width: u32, height: u32) {
        if width == 0 || height == 0 {
            return;
        }
        self.config.width = width;
        self.config.height = height;
        self.surface.configure(&ctx.device, &self.config);
    }

    /// Size the swap chain is configured for.
    #[must_use]
    pub const fn size(&self) -> (u32, u32) {
        (self.config.width, self.config.height)
    }

    /// The frame shown by the next [`Self::present`].
    pub const fn frame_mut(&mut self) -> &mut WindowFrame {
        &mut self.frame
    }

    /// Why this surface cannot show anything any more; `None` = it can.
    #[must_use]
    pub const fn lost(&self) -> Option<&'static str> {
        if self.lost.dead() {
            Some("surface lost")
        } else {
            None
        }
    }

    /// Draws the frame into the next swap-chain texture and presents it.
    pub fn present(&mut self, ctx: &GpuContext) -> PresentOutcome {
        if self.frame.texture().is_none() {
            return PresentOutcome::Skipped("no frame rendered yet");
        }
        let target = match self.surface.get_current_texture() {
            wgpu::CurrentSurfaceTexture::Success(t)
            | wgpu::CurrentSurfaceTexture::Suboptimal(t) => t,
            wgpu::CurrentSurfaceTexture::Lost => {
                self.surface.configure(&ctx.device, &self.config);
                return self.lost.lost();
            }
            wgpu::CurrentSurfaceTexture::Outdated => {
                self.surface.configure(&ctx.device, &self.config);
                return PresentOutcome::Skipped("surface outdated (reconfigured)");
            }
            wgpu::CurrentSurfaceTexture::Timeout => return PresentOutcome::Skipped("timeout"),
            wgpu::CurrentSurfaceTexture::Occluded => return PresentOutcome::Skipped("occluded"),
            _ => return PresentOutcome::Skipped("other get_current_texture status"),
        };
        self.frame.draw(ctx, &target.texture);
        ctx.queue.present(target);
        if let Some(line) = self.lost.shown() {
            super::runtime::log_line(&line);
        }
        PresentOutcome::Presented
    }
}

/// A texture like the swap-chain texture of a window of `format`, readable.
#[cfg(test)]
pub(super) fn test_window(
    ctx: &GpuContext,
    format: wgpu::TextureFormat,
    size: (u32, u32),
) -> wgpu::Texture {
    ctx.device.create_texture(&wgpu::TextureDescriptor {
        label: Some("gpu3d window texture"),
        size: wgpu::Extent3d {
            width: size.0,
            height: size.1,
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format,
        usage: TEST_WINDOW_USAGES | wgpu::TextureUsages::COPY_SRC,
        view_formats: &[],
    })
}

/// Capabilities of the surface [`test_window`] stands for.
#[cfg(test)]
pub(super) const TEST_WINDOW_USAGES: wgpu::TextureUsages =
    wgpu::TextureUsages::RENDER_ATTACHMENT.union(wgpu::TextureUsages::COPY_DST);

/// The displayed bytes of a [`test_window`] in RGBA order.
#[cfg(test)]
pub(super) fn test_displayed(ctx: &GpuContext, window: &wgpu::Texture) -> RgbaImage {
    let mut image =
        read_texture_rgba8(ctx, window, window.width(), window.height()).expect("readback");
    if window.format().remove_srgb_suffix() == wgpu::TextureFormat::Bgra8Unorm {
        image
            .data
            .as_chunks_mut::<4>()
            .0
            .iter_mut()
            .for_each(|p| p.swap(0, 2));
    }
    image
}

#[cfg(test)]
mod tests {
    use super::*;
    use civ_renderer::gpu::GpuError;

    fn gradient(width: u32, height: u32) -> RgbaImage {
        let mut data = Vec::new();
        for y in 0..height {
            for x in 0..width {
                data.extend_from_slice(&[
                    u8::try_from(x * 255 / width.max(1)).unwrap_or(255),
                    u8::try_from(y * 255 / height.max(1)).unwrap_or(255),
                    u8::try_from((x + y) % 256).unwrap_or(0),
                    255,
                ]);
            }
        }
        RgbaImage {
            width,
            height,
            data,
        }
    }

    #[test]
    fn a_surface_lost_again_and_again_is_dead() {
        let mut lost = LostFrames::default();
        let mut dead = vec![lost.dead()];
        for _ in 0..4 {
            lost.lost();
            dead.push(lost.dead());
        }
        assert_eq!(dead, [false, false, false, true, true]);
    }

    /// One line per lost surface, after it, and no flood.
    #[test]
    fn a_lost_surface_is_told_once_when_the_picture_is_back() {
        let mut lost = LostFrames::default();
        assert_eq!(lost.shown(), None);
        for skipped in 1..=2 {
            assert_eq!(lost.lost().skip_line(skipped), None);
        }
        let line = "surface lost, picture back after 2 lost frame(s)";
        assert_eq!(lost.shown().as_deref(), Some(line));
        assert_eq!(lost.shown(), None);
        assert!(!lost.dead());
        let again = (0..50).filter(|_| {
            lost.lost();
            lost.shown().is_some()
        });
        assert_eq!(again.count(), 4, "at most 5 lines for one surface");
        // The other causes are told as before.
        let other = PresentOutcome::Skipped("timeout");
        let line = "present skipped: timeout";
        assert_eq!(other.skip_line(5).as_deref(), Some(line));
        assert_eq!(other.skip_line(6), None);
        assert_eq!(PresentOutcome::Presented.skip_line(1), None);
        // A real surface needs a window: its use is read from the source.
        let code = include_str!("present.rs").split_whitespace();
        let code = code.collect::<Vec<_>>().join(" ");
        let code = code.split("mod tests").next().expect("code");
        assert!(code.contains("return self.lost.lost();"));
        let back = "if let Some(line) = self.lost.shown() { super::runtime::log_line(&line); }";
        assert!(code.contains(back));
    }

    #[test]
    fn path_is_gpu_copy_for_rgba8_surfaces_with_copy_dst_only() {
        let copy = wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_DST;
        for f in [
            wgpu::TextureFormat::Rgba8Unorm,
            wgpu::TextureFormat::Rgba8UnormSrgb,
        ] {
            assert_eq!(choose_path(f, copy), PresentPath::GpuCopy, "{f:?}");
            assert_eq!(
                choose_path(f, wgpu::TextureUsages::RENDER_ATTACHMENT),
                PresentPath::GpuBlit,
                "{f:?} without COPY_DST"
            );
        }
        for f in [
            wgpu::TextureFormat::Bgra8Unorm,
            wgpu::TextureFormat::Bgra8UnormSrgb,
            wgpu::TextureFormat::Rgb10a2Unorm,
            wgpu::TextureFormat::Rgba16Float,
        ] {
            assert_eq!(choose_path(f, copy), PresentPath::GpuBlit, "{f:?}");
        }
    }

    /// The GPU copy puts the offscreen bytes into a surface-like texture of
    /// either RGBA8 format unchanged (byte for byte, no sRGB conversion).
    #[test]
    fn gpu_copy_reproduces_the_offscreen_bytes() {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [gpu3d copy]: no GPU adapter ({err})");
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let source = gradient(64, 40);
        let texture = |format, usage| {
            ctx.device.create_texture(&wgpu::TextureDescriptor {
                label: Some("gpu3d copy test"),
                size: wgpu::Extent3d {
                    width: 64,
                    height: 40,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension: wgpu::TextureDimension::D2,
                format,
                usage,
                view_formats: &[],
            })
        };
        let src = texture(
            wgpu::TextureFormat::Rgba8Unorm,
            wgpu::TextureUsages::COPY_SRC | wgpu::TextureUsages::COPY_DST,
        );
        ctx.queue.write_texture(
            src.as_image_copy(),
            &source.data,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(64 * 4),
                rows_per_image: Some(40),
            },
            src.size(),
        );
        for format in [
            wgpu::TextureFormat::Rgba8Unorm,
            wgpu::TextureFormat::Rgba8UnormSrgb,
        ] {
            let dst = texture(
                format,
                wgpu::TextureUsages::RENDER_ATTACHMENT
                    | wgpu::TextureUsages::COPY_DST
                    | wgpu::TextureUsages::COPY_SRC,
            );
            let mut encoder = ctx
                .device
                .create_command_encoder(&wgpu::CommandEncoderDescriptor { label: None });
            encode_copy(&mut encoder, &src, &dst, 64, 40);
            ctx.queue.submit(Some(encoder.finish()));
            let back = read_texture_rgba8(&ctx, &dst, 64, 40).expect("readback");
            assert_eq!(
                back.data, source.data,
                "{format:?}: bytes changed by the copy"
            );
        }
    }

    const FORMATS: [wgpu::TextureFormat; 4] = [
        wgpu::TextureFormat::Rgba8Unorm,
        wgpu::TextureFormat::Rgba8UnormSrgb,
        wgpu::TextureFormat::Bgra8Unorm,
        wgpu::TextureFormat::Bgra8UnormSrgb,
    ];

    /// `source` shown on a window of `format` and `size`: the path taken and
    /// the displayed bytes in RGBA order.
    fn shown(
        ctx: &GpuContext,
        source: &RgbaImage,
        format: wgpu::TextureFormat,
        size: (u32, u32),
    ) -> (Option<PresentPath>, RgbaImage) {
        let target = test_window(ctx, format, size);
        let mut frame = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
        assert_eq!(frame.draw(ctx, &target), None, "nothing to show yet");
        frame.upload(ctx, source);
        let path = frame.draw(ctx, &target);
        (path, test_displayed(ctx, &target))
    }

    fn worst(a: &RgbaImage, b: &RgbaImage) -> u8 {
        assert_eq!((a.width, a.height), (b.width, b.height));
        a.data
            .iter()
            .zip(&b.data)
            .map(|(a, b)| a.abs_diff(*b))
            .max()
            .unwrap_or(0)
    }

    /// A frame of the window size keeps its bytes on all four surface formats
    /// (channel order, sRGB), as on the readback path before
    /// R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223.
    #[test]
    fn equal_size_keeps_the_bytes_on_every_surface_format() {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [gpu3d blit formats]: no GPU adapter ({err})");
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        for size in [(64, 40), (257, 131)] {
            let source = gradient(size.0, size.1);
            for format in FORMATS {
                let (path, image) = shown(&ctx, &source, format, size);
                let copy = format.remove_srgb_suffix() == wgpu::TextureFormat::Rgba8Unorm;
                let want = if copy {
                    PresentPath::GpuCopy
                } else {
                    PresentPath::GpuBlit
                };
                assert_eq!(path, Some(want), "{format:?}");
                let diff = worst(&image, &source);
                assert_eq!(diff, 0, "{format:?} {size:?}");
            }
        }
    }

    /// One window shows two different frames of the same size one after the
    /// other: the second draw shows the second frame, not the cached bind
    /// group of the first (frame of the window size and a smaller one).
    #[test]
    fn next_frame_replaces_the_shown_one() {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [gpu3d next frame]: no GPU adapter ({err})");
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let size = (64, 40);
        for frame_size in [size, (32, 20)] {
            let first = gradient(frame_size.0, frame_size.1);
            let mut second = first.clone();
            for p in second.data.as_chunks_mut::<4>().0 {
                p[..3].iter_mut().for_each(|c| *c = 255 - *c);
            }
            for format in FORMATS {
                let target = test_window(&ctx, format, size);
                let mut frame = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
                for (name, source) in [("first", &first), ("second", &second)] {
                    frame.upload(&ctx, source);
                    let want = if frame_size == size {
                        source.clone()
                    } else {
                        bilinear(source, size.0, size.1)
                    };
                    // Presented twice: the second time from the cache.
                    for _ in 0..2 {
                        frame.draw(&ctx, &target);
                        let diff = worst(&test_displayed(&ctx, &target), &want);
                        let limit = if frame_size == size { 0 } else { 2 };
                        assert!(
                            diff <= limit,
                            "{format:?} {frame_size:?} {name} frame: max difference {diff}"
                        );
                    }
                }
            }
        }
    }

    /// Bilinear stretch of the stored bytes (texel centres, clamped edges).
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    fn bilinear(src: &RgbaImage, width: u32, height: u32) -> RgbaImage {
        let axis = |i: u32, to: u32, from: u32| {
            let at = (f64::from(i) + 0.5) * f64::from(from) / f64::from(to) - 0.5;
            let at = at.clamp(0.0, f64::from(from - 1));
            let lo = at.floor() as u32;
            (lo, (lo + 1).min(from - 1), at - at.floor())
        };
        let px = |x: u32, y: u32, c: u32| {
            let at = usize::try_from((y * src.width + x) * 4 + c).expect("index");
            f64::from(src.data[at])
        };
        let mut data = Vec::new();
        for y in 0..height {
            let (y0, y1, ty) = axis(y, height, src.height);
            for x in 0..width {
                let (x0, x1, tx) = axis(x, width, src.width);
                for c in 0..4 {
                    let top = px(x0, y0, c) * (1.0 - tx) + px(x1, y0, c) * tx;
                    let bottom = px(x0, y1, c) * (1.0 - tx) + px(x1, y1, c) * tx;
                    data.push((top * (1.0 - ty) + bottom * ty).round() as u8);
                }
            }
        }
        RgbaImage {
            width,
            height,
            data,
        }
    }

    /// A smaller frame is stretched like the browser stretches the canvas:
    /// bilinear on the encoded bytes, over the whole window, with the same
    /// result on every surface format. Ratios 0.5, 2/3 and an uneven one.
    #[test]
    fn smaller_frame_is_stretched_like_the_web_canvas() {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [gpu3d stretch]: no GPU adapter ({err})");
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        // Hard edges: black / colour checks, where filters and the colour
        // space of the filtering differ most.
        let mut source = gradient(32, 20);
        for (i, p) in source.data.as_chunks_mut::<4>().0.iter_mut().enumerate() {
            if (i % 32 / 3 + i / 32 / 3) % 2 == 0 {
                p[..3].copy_from_slice(&[0, 0, 0]);
            } else {
                p[..3].copy_from_slice(&[255, 128, 30]);
            }
        }
        for size in [(64, 40), (48, 30), (53, 31)] {
            let want = bilinear(&source, size.0, size.1);
            for format in FORMATS {
                let (path, image) = shown(&ctx, &source, format, size);
                assert_eq!(path, Some(PresentPath::GpuBlit), "{format:?}");
                let diff = worst(&image, &want);
                // GPU filter weights have at least 8 fraction bits.
                assert!(diff <= 2, "{format:?} {size:?}: max difference {diff}");
            }
        }
    }
}
