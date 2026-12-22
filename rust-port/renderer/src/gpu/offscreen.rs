//! Offscreen render-to-texture, readback and the minimal ground-quad pipeline.

use std::sync::mpsc;

use super::context::GpuContext;
use super::error::GpuError;
use super::image::RgbaImage;
use crate::pick::camera::PickCamera;
use crate::pick::three::Mat4;

/// Colour format of the offscreen target: plain (non-sRGB) RGBA8, so the
/// fragment output is stored byte-for-byte (`round(c * 255)`).
pub const TARGET_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;

/// WGSL source of the ground-quad pipeline.
pub const GROUND_QUAD_WGSL: &str = include_str!("ground_quad.wgsl");

/// Scene for [`render_ground_quad`]: a background colour plus one flat quad on
/// the ground plane `y = 0`, seen through a map camera.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct GroundQuadScene {
    /// Camera (same model as the web `CameraController`, see `pick::camera`).
    pub camera: PickCamera,
    /// Quad centre `x` in world units.
    pub quad_center_x: f64,
    /// Quad centre `z` in world units.
    pub quad_center_z: f64,
    /// Half of the quad side in world units.
    pub quad_half_size: f64,
    /// Quad colour, linear RGBA in `0..=1`.
    pub quad_color: [f64; 4],
    /// Clear (background) colour, linear RGBA in `0..=1`.
    pub clear_color: [f64; 4],
}

/// Three.js clip space (`z` in `-1..1`) → wgpu clip space (`z` in `0..1`):
/// `z' = 0.5 z + 0.5 w`. Column-major like `Matrix4.elements`.
const GL_TO_WGPU_CLIP: Mat4 = Mat4 {
    e: [
        1.0, 0.0, 0.0, 0.0, //
        0.0, 1.0, 0.0, 0.0, //
        0.0, 0.0, 0.5, 0.0, //
        0.0, 0.0, 0.5, 1.0,
    ],
};

/// View-projection matrix of `camera` for a `width × height` target, in wgpu
/// clip space, column-major `f32` (ready for a WGSL `mat4x4<f32>` uniform).
#[must_use]
pub fn camera_view_proj_wgpu(camera: &PickCamera, width: u32, height: u32) -> [f32; 16] {
    let m = camera.matrices(f64::from(width), f64::from(height));
    view_proj_wgpu(&m.world, &m.projection)
}

/// View-projection of a camera given by its `matrixWorld` and
/// `projectionMatrix` (three conventions), in wgpu clip space, column-major
/// `f32`.
#[must_use]
pub fn view_proj_wgpu(world: &Mat4, projection: &Mat4) -> [f32; 16] {
    let view_proj = Mat4::multiply(projection, &world.invert());
    Mat4::multiply(&GL_TO_WGPU_CLIP, &view_proj).to_f32()
}

/// Size in bytes of the `Scene` uniform of `ground_quad.wgsl`
/// (`mat4x4<f32>` + 2 × `vec4<f32>`).
const SCENE_UNIFORM_SIZE: usize = 64 + 16 + 16;

#[allow(clippy::cast_possible_truncation)] // f64 → f32 for the GPU uniform
fn scene_uniform_bytes(scene: &GroundQuadScene, width: u32, height: u32) -> Vec<u8> {
    let mut floats: Vec<f32> = Vec::with_capacity(SCENE_UNIFORM_SIZE / 4);
    floats.extend_from_slice(&camera_view_proj_wgpu(&scene.camera, width, height));
    floats.extend_from_slice(&[
        scene.quad_center_x as f32,
        0.0,
        scene.quad_center_z as f32,
        scene.quad_half_size as f32,
    ]);
    floats.extend(scene.quad_color.iter().map(|&c| c as f32));
    floats.iter().flat_map(|f| f.to_le_bytes()).collect()
}

fn check_size(ctx: &GpuContext, width: u32, height: u32) -> Result<(), GpuError> {
    let max = ctx.device.limits().max_texture_dimension_2d;
    if width == 0 || height == 0 || width > max || height > max {
        return Err(GpuError::InvalidSize { width, height, max });
    }
    Ok(())
}

/// Renders [`GroundQuadScene`] into a new `width × height` offscreen texture
/// and reads it back.
///
/// # Errors
///
/// [`GpuError::InvalidSize`] for a zero or oversized target and
/// [`GpuError::Readback`] when the readback fails.
pub fn render_ground_quad(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    scene: &GroundQuadScene,
) -> Result<RgbaImage, GpuError> {
    check_size(ctx, width, height)?;
    let device = &ctx.device;

    let texture = device.create_texture(&wgpu::TextureDescriptor {
        label: Some("offscreen color target"),
        size: wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format: TARGET_FORMAT,
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
        view_formats: &[],
    });
    let view = texture.create_view(&wgpu::TextureViewDescriptor::default());

    let uniform_bytes = scene_uniform_bytes(scene, width, height);
    let uniform = device.create_buffer(&wgpu::BufferDescriptor {
        label: Some("ground quad scene uniform"),
        size: uniform_bytes.len() as u64,
        usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
        mapped_at_creation: false,
    });
    ctx.queue.write_buffer(&uniform, 0, &uniform_bytes);

    let bind_group_layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("ground quad bind group layout"),
        entries: &[wgpu::BindGroupLayoutEntry {
            binding: 0,
            visibility: wgpu::ShaderStages::VERTEX_FRAGMENT,
            ty: wgpu::BindingType::Buffer {
                ty: wgpu::BufferBindingType::Uniform,
                has_dynamic_offset: false,
                min_binding_size: None,
            },
            count: None,
        }],
    });
    let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("ground quad bind group"),
        layout: &bind_group_layout,
        entries: &[wgpu::BindGroupEntry {
            binding: 0,
            resource: uniform.as_entire_binding(),
        }],
    });
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: Some("ground quad pipeline layout"),
        bind_group_layouts: &[Some(&bind_group_layout)],
        immediate_size: 0,
    });
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("ground_quad.wgsl"),
        source: wgpu::ShaderSource::Wgsl(GROUND_QUAD_WGSL.into()),
    });
    let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("ground quad pipeline"),
        layout: Some(&layout),
        vertex: wgpu::VertexState {
            module: &module,
            entry_point: Some("vs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            buffers: &[],
        },
        primitive: wgpu::PrimitiveState {
            // The quad must be visible from above and below: no culling.
            cull_mode: None,
            ..Default::default()
        },
        depth_stencil: None,
        multisample: wgpu::MultisampleState::default(),
        fragment: Some(wgpu::FragmentState {
            module: &module,
            entry_point: Some("fs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            targets: &[Some(wgpu::ColorTargetState {
                format: TARGET_FORMAT,
                blend: None,
                write_mask: wgpu::ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    });

    let [r, g, b, a] = scene.clear_color;
    let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
        label: Some("offscreen frame"),
    });
    {
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("ground quad pass"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: &view,
                depth_slice: None,
                resolve_target: None,
                ops: wgpu::Operations {
                    load: wgpu::LoadOp::Clear(wgpu::Color { r, g, b, a }),
                    store: wgpu::StoreOp::Store,
                },
            })],
            depth_stencil_attachment: None,
            timestamp_writes: None,
            occlusion_query_set: None,
            multiview_mask: None,
        });
        pass.set_pipeline(&pipeline);
        pass.set_bind_group(0, &bind_group, &[]);
        pass.draw(0..6, 0..1);
    }
    ctx.queue.submit([encoder.finish()]);

    read_texture_rgba8(ctx, &texture, width, height)
}

/// Copies an `Rgba8Unorm` texture into a tightly packed [`RgbaImage`]
/// (rows are padded to 256 bytes on the GPU side and stripped here).
///
/// # Errors
///
/// [`GpuError::InvalidSize`] for a zero or oversized size and
/// [`GpuError::Readback`] when mapping or polling fails.
pub fn read_texture_rgba8(
    ctx: &GpuContext,
    texture: &wgpu::Texture,
    width: u32,
    height: u32,
) -> Result<RgbaImage, GpuError> {
    check_size(ctx, width, height)?;
    let device = &ctx.device;
    let unpadded = width * 4;
    let align = wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
    let padded = unpadded.div_ceil(align) * align;
    let buffer = device.create_buffer(&wgpu::BufferDescriptor {
        label: Some("offscreen readback"),
        size: u64::from(padded) * u64::from(height),
        usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
        mapped_at_creation: false,
    });
    let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
        label: Some("offscreen readback copy"),
    });
    encoder.copy_texture_to_buffer(
        wgpu::TexelCopyTextureInfo {
            texture,
            mip_level: 0,
            origin: wgpu::Origin3d::ZERO,
            aspect: wgpu::TextureAspect::All,
        },
        wgpu::TexelCopyBufferInfo {
            buffer: &buffer,
            layout: wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(padded),
                rows_per_image: Some(height),
            },
        },
        wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
    );
    ctx.queue.submit([encoder.finish()]);

    let (tx, rx) = mpsc::channel();
    buffer.map_async(wgpu::MapMode::Read, .., move |result| {
        // The receiver lives until `recv` below; a send error cannot happen.
        let _ = tx.send(result);
    });
    device
        .poll(wgpu::PollType::wait_indefinitely())
        .map_err(|e| GpuError::Readback(e.to_string()))?;
    rx.recv()
        .map_err(|e| GpuError::Readback(e.to_string()))?
        .map_err(|e| GpuError::Readback(e.to_string()))?;

    let row = unpadded as usize;
    let stride = padded as usize;
    let mut data = Vec::with_capacity(row * height as usize);
    {
        let mapped = buffer
            .get_mapped_range(..)
            .map_err(|e| GpuError::Readback(e.to_string()))?;
        for chunk in mapped.chunks(stride).take(height as usize) {
            data.extend_from_slice(&chunk[..row]);
        }
    }
    buffer.unmap();
    Ok(RgbaImage {
        width,
        height,
        data,
    })
}
