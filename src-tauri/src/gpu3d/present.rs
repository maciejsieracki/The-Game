//! Presentation of a rendered frame on a window surface.
//!
//! Default path ([`PresentPath::GpuCopy`], R-CLAUDE-R3D-OKNO-B): the renderer
//! draws into an offscreen `Rgba8Unorm` texture holding display-ready (sRGB
//! encoded) bytes and the frame is copied into the swap-chain texture with
//! `copy_texture_to_texture`, without leaving the GPU. A copy keeps the bytes
//! as they are, so it is used only for a surface of `Rgba8Unorm` or
//! `Rgba8UnormSrgb` (the sRGB variant only differs in how a shader would read
//! the bytes; the display shows the stored bytes either way) that allows
//! `COPY_DST`.
//!
//! Fallback ([`PresentPath::Readback`]): any other surface (e.g. `Bgra8*`,
//! which no copy can convert to): the frame is read back to RAM, uploaded to a
//! texture whose format follows the surface format and drawn as one
//! full-screen triangle ([`Blitter`]).

use civ_renderer::gpu::{wgpu, GpuContext, RgbaImage};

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
"#;

/// What happened to one present attempt.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PresentOutcome {
    /// The frame was handed to the swap chain.
    Presented,
    /// Not presented (reason); the surface was reconfigured when needed.
    Skipped(&'static str),
}

/// How a rendered frame reaches the swap chain.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PresentPath {
    /// GPU-only: `copy_texture_to_texture` from the offscreen frame.
    GpuCopy,
    /// Fallback: readback to RAM, upload and blit.
    Readback,
}

/// Path for a surface of `format` whose capabilities allow `usages`.
#[must_use]
pub fn choose_path(format: wgpu::TextureFormat, usages: wgpu::TextureUsages) -> PresentPath {
    if usages.contains(wgpu::TextureUsages::COPY_DST)
        && format.remove_srgb_suffix() == wgpu::TextureFormat::Rgba8Unorm
    {
        PresentPath::GpuCopy
    } else {
        PresentPath::Readback
    }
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

/// Texture format that shows RGBA8 display bytes unchanged on `surface`.
#[must_use]
pub fn upload_format(surface: wgpu::TextureFormat) -> wgpu::TextureFormat {
    if surface.is_srgb() {
        wgpu::TextureFormat::Rgba8UnormSrgb
    } else {
        wgpu::TextureFormat::Rgba8Unorm
    }
}

/// Blit pipeline: RGBA8 texture -> any colour target of one format.
pub struct Blitter {
    format: wgpu::TextureFormat,
    pipeline: wgpu::RenderPipeline,
    layout: wgpu::BindGroupLayout,
    sampler: wgpu::Sampler,
    frame: Option<UploadedFrame>,
}

struct UploadedFrame {
    texture: wgpu::Texture,
    bind_group: wgpu::BindGroup,
    size: (u32, u32),
}

impl Blitter {
    /// Pipeline for targets of `target_format`.
    #[must_use]
    pub fn new(device: &wgpu::Device, target_format: wgpu::TextureFormat) -> Self {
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
                entry_point: Some("fs_main"),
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
        let sampler = device.create_sampler(&wgpu::SamplerDescriptor {
            label: Some("gpu3d blit sampler"),
            mag_filter: wgpu::FilterMode::Nearest,
            min_filter: wgpu::FilterMode::Nearest,
            ..wgpu::SamplerDescriptor::default()
        });
        Self {
            format: target_format,
            pipeline,
            layout,
            sampler,
            frame: None,
        }
    }

    /// Uploads `image` as the frame to draw (reuses the texture of the same size).
    pub fn upload(&mut self, ctx: &GpuContext, image: &RgbaImage) {
        let size = (image.width, image.height);
        if self.frame.as_ref().map(|f| f.size) != Some(size) {
            let texture = ctx.device.create_texture(&wgpu::TextureDescriptor {
                label: Some("gpu3d frame"),
                size: wgpu::Extent3d {
                    width: image.width,
                    height: image.height,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension: wgpu::TextureDimension::D2,
                format: upload_format(self.format),
                usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
                view_formats: &[],
            });
            let view = texture.create_view(&wgpu::TextureViewDescriptor::default());
            let bind_group = ctx.device.create_bind_group(&wgpu::BindGroupDescriptor {
                label: Some("gpu3d frame bind group"),
                layout: &self.layout,
                entries: &[
                    wgpu::BindGroupEntry {
                        binding: 0,
                        resource: wgpu::BindingResource::TextureView(&view),
                    },
                    wgpu::BindGroupEntry {
                        binding: 1,
                        resource: wgpu::BindingResource::Sampler(&self.sampler),
                    },
                ],
            });
            self.frame = Some(UploadedFrame {
                texture,
                bind_group,
                size,
            });
        }
        if let Some(frame) = &self.frame {
            ctx.queue.write_texture(
                wgpu::TexelCopyTextureInfo {
                    texture: &frame.texture,
                    mip_level: 0,
                    origin: wgpu::Origin3d::ZERO,
                    aspect: wgpu::TextureAspect::All,
                },
                &image.data,
                wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(image.width * 4),
                    rows_per_image: Some(image.height),
                },
                wgpu::Extent3d {
                    width: image.width,
                    height: image.height,
                    depth_or_array_layers: 1,
                },
            );
        }
    }

    /// Whether a frame was uploaded.
    #[must_use]
    pub const fn has_frame(&self) -> bool {
        self.frame.is_some()
    }

    /// Draws the uploaded frame into `view` (stretched over the whole target).
    pub fn encode(&self, encoder: &mut wgpu::CommandEncoder, view: &wgpu::TextureView) {
        let Some(frame) = &self.frame else {
            return;
        };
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
        pass.set_bind_group(0, &frame.bind_group, &[]);
        pass.draw(0..3, 0..1);
    }
}

/// A configured window surface plus its presentation path.
pub struct Presenter {
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    path: PresentPath,
    blitter: Blitter,
    texture: Option<wgpu::Texture>,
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
        let path = choose_path(config.format, caps.usages);
        if path == PresentPath::GpuCopy {
            config.usage |= wgpu::TextureUsages::COPY_DST;
        }
        surface.configure(&ctx.device, &config);
        let blitter = Blitter::new(&ctx.device, config.format);
        Ok(Self {
            surface,
            config,
            path,
            blitter,
            texture: None,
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
            self.path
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

    /// The presentation path chosen for this surface.
    #[must_use]
    pub const fn path(&self) -> PresentPath {
        self.path
    }

    /// Uploads a new frame (readback path; the next [`Self::present`] shows it).
    pub fn upload(&mut self, ctx: &GpuContext, image: &RgbaImage) {
        self.texture = None;
        self.blitter.upload(ctx, image);
    }

    /// Sets the offscreen frame texture (GPU-copy path; the next
    /// [`Self::present`] copies it into the swap chain).
    pub fn set_texture(&mut self, texture: wgpu::Texture) {
        self.texture = Some(texture);
    }

    /// Draws the uploaded frame into the next swap-chain texture and presents it.
    pub fn present(&mut self, ctx: &GpuContext) -> PresentOutcome {
        if self.texture.is_none() && !self.blitter.has_frame() {
            return PresentOutcome::Skipped("no frame uploaded yet");
        }
        let frame = match self.surface.get_current_texture() {
            wgpu::CurrentSurfaceTexture::Success(t)
            | wgpu::CurrentSurfaceTexture::Suboptimal(t) => t,
            wgpu::CurrentSurfaceTexture::Outdated | wgpu::CurrentSurfaceTexture::Lost => {
                self.surface.configure(&ctx.device, &self.config);
                return PresentOutcome::Skipped("surface outdated or lost (reconfigured)");
            }
            wgpu::CurrentSurfaceTexture::Timeout => return PresentOutcome::Skipped("timeout"),
            wgpu::CurrentSurfaceTexture::Occluded => return PresentOutcome::Skipped("occluded"),
            _ => return PresentOutcome::Skipped("other get_current_texture status"),
        };
        let mut encoder = ctx
            .device
            .create_command_encoder(&wgpu::CommandEncoderDescriptor {
                label: Some("gpu3d present"),
            });
        match &self.texture {
            Some(src) if self.path == PresentPath::GpuCopy => {
                let width = src.width().min(frame.texture.width());
                let height = src.height().min(frame.texture.height());
                encode_copy(&mut encoder, src, &frame.texture, width, height);
            }
            _ => {
                let view = frame
                    .texture
                    .create_view(&wgpu::TextureViewDescriptor::default());
                self.blitter.encode(&mut encoder, &view);
            }
        }
        ctx.queue.submit(Some(encoder.finish()));
        ctx.queue.present(frame);
        PresentOutcome::Presented
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use civ_renderer::gpu::{read_texture_rgba8, GpuError};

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
    fn path_is_gpu_copy_for_rgba8_surfaces_with_copy_dst_only() {
        let copy = wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_DST;
        for f in [
            wgpu::TextureFormat::Rgba8Unorm,
            wgpu::TextureFormat::Rgba8UnormSrgb,
        ] {
            assert_eq!(choose_path(f, copy), PresentPath::GpuCopy, "{f:?}");
            assert_eq!(
                choose_path(f, wgpu::TextureUsages::RENDER_ATTACHMENT),
                PresentPath::Readback,
                "{f:?} without COPY_DST"
            );
        }
        for f in [
            wgpu::TextureFormat::Bgra8Unorm,
            wgpu::TextureFormat::Bgra8UnormSrgb,
            wgpu::TextureFormat::Rgb10a2Unorm,
            wgpu::TextureFormat::Rgba16Float,
        ] {
            assert_eq!(choose_path(f, copy), PresentPath::Readback, "{f:?}");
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

    #[test]
    fn upload_format_matches_the_surface_encoding() {
        assert_eq!(
            upload_format(wgpu::TextureFormat::Bgra8UnormSrgb),
            wgpu::TextureFormat::Rgba8UnormSrgb
        );
        assert_eq!(
            upload_format(wgpu::TextureFormat::Bgra8Unorm),
            wgpu::TextureFormat::Rgba8Unorm
        );
    }

    /// The blit shows the uploaded bytes unchanged on both a plain and an sRGB
    /// target (the two formats a window surface comes in).
    #[test]
    fn blit_reproduces_the_uploaded_bytes() {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [gpu3d blit]: no GPU adapter ({err})");
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let source = gradient(64, 40);
        for format in [
            wgpu::TextureFormat::Rgba8Unorm,
            wgpu::TextureFormat::Rgba8UnormSrgb,
        ] {
            let target = ctx.device.create_texture(&wgpu::TextureDescriptor {
                label: Some("gpu3d blit test target"),
                size: wgpu::Extent3d {
                    width: 64,
                    height: 40,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension: wgpu::TextureDimension::D2,
                format,
                usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
                view_formats: &[],
            });
            let view = target.create_view(&wgpu::TextureViewDescriptor::default());
            let mut blitter = Blitter::new(&ctx.device, format);
            assert!(!blitter.has_frame());
            blitter.upload(&ctx, &source);
            assert!(blitter.has_frame());
            let mut encoder = ctx
                .device
                .create_command_encoder(&wgpu::CommandEncoderDescriptor { label: None });
            blitter.encode(&mut encoder, &view);
            ctx.queue.submit(Some(encoder.finish()));
            let back = read_texture_rgba8(&ctx, &target, 64, 40).expect("readback");
            let worst = back
                .data
                .iter()
                .zip(&source.data)
                .map(|(a, b)| (i32::from(*a) - i32::from(*b)).abs())
                .max()
                .unwrap_or(0);
            assert!(worst <= 1, "{format:?}: max channel difference {worst}");
        }
    }
}
