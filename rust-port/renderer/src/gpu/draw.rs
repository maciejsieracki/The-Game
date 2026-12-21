//! Generic mesh draw of the world map (R-CLAUDE-R3D-JEDNOSTKI-A): one
//! pipeline family (`terrain.wgsl`) for every lit / unlit mesh batch — the
//! terrain build ([`super::terrain`]) and the exported scene trees of unit
//! tokens and city models ([`super::objects`]).
//!
//! Draw order follows three.js r169 `WebGLRenderer` (`projectObject` +
//! `WebGLRenderList.sort`): first every opaque batch, stably sorted by
//! `renderOrder` (three's further sort keys — program, material id, z — only
//! reorder draws whose result the depth test already decides); then every
//! transparent batch, sorted by `renderOrder`, then back to front by the
//! view depth of the object origin (three `_vector3.setFromMatrixPosition`
//! → `applyMatrix4(_projScreenMatrix)`, `z` descending).
//!
//! Material state per batch ([`BatchMaterial`]): `side` → face culling,
//! `transparent` → three `NormalBlending` (`SRC_ALPHA, ONE_MINUS_SRC_ALPHA`
//! for colour, `ONE, ONE_MINUS_SRC_ALPHA` for alpha), `depthWrite`,
//! `depthTest` (`LessEqual`, three's default `LessEqualDepth`). A world
//! matrix with a negative determinant flips the front face, as three does
//! (`object.matrixWorld.determinant() < 0` → `setFlipSided`).

use std::collections::HashMap;

use super::context::GpuContext;
use super::error::GpuError;
use super::image::RgbaImage;
use super::lighting::SceneLights;
use super::offscreen::{camera_view_proj_wgpu, read_texture_rgba8};
use crate::pick::camera::PickCamera;

/// Colour format of the world-map target: plain RGBA8; the shader encodes
/// sRGB itself (three `linearToOutputTexel`), so blending works on encoded
/// values like WebGL drawing into the canvas.
pub const MESH_TARGET_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;

/// Depth format of the world-map pass.
pub const MESH_DEPTH_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;

/// WGSL source of the mesh pipeline.
pub const MESH_WGSL: &str = include_str!("terrain.wgsl");

/// Floats per instance: matrix (16) + colour/opacity (4) + emissive/flags (4)
/// + normal matrix columns (3 × 4).
const INSTANCE_FLOATS: usize = 36;

/// Floats per vertex: position (3) + linear vertex colour (3) + normal (3).
const VERTEX_FLOATS: usize = 9;

/// Shader flag: `MeshBasicMaterial` (no lighting).
const FLAG_UNLIT: u32 = 1;
/// Shader flag: smooth shading with the vertex normals.
const FLAG_SMOOTH: u32 = 2;

/// Which faces a batch culls (three `material.side`).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum FaceSide {
    /// `FrontSide`: back faces culled.
    Front,
    /// `BackSide`: front faces culled.
    Back,
    /// `DoubleSide`: nothing culled.
    Double,
}

/// Shading and fixed-function state of one batch.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BatchMaterial {
    /// `MeshBasicMaterial`: colour written without lighting.
    pub unlit: bool,
    /// Flat shading (face normal); otherwise the vertex normals are used.
    pub flat: bool,
    /// Linear emissive colour (added after lighting; Lambert only).
    pub emissive: [f32; 3],
    /// `material.opacity` (used when `transparent`).
    pub opacity: f32,
    /// `material.transparent`.
    pub transparent: bool,
    /// `material.depthWrite`.
    pub depth_write: bool,
    /// `material.depthTest`.
    pub depth_test: bool,
    /// `material.side`.
    pub side: FaceSide,
}

impl BatchMaterial {
    /// Opaque, flat-shaded, front-side Lambert (every terrain material).
    #[must_use]
    pub const fn lambert_flat() -> Self {
        Self {
            unlit: false,
            flat: true,
            emissive: [0.0; 3],
            opacity: 1.0,
            transparent: false,
            depth_write: true,
            depth_test: true,
            side: FaceSide::Front,
        }
    }
}

/// One instanced draw: shared geometry, per-instance matrix + colour and the
/// material state.
#[derive(Clone, Debug, PartialEq)]
pub struct MeshBatch {
    /// Source of the batch, for diagnostics (`"prism:Laka"`, `"unit:u1#3"`...).
    pub label: String,
    /// Vertex positions, xyz per vertex.
    pub positions: Vec<f32>,
    /// Linear vertex colours, rgb per vertex (white without a `color` attribute).
    pub vertex_colors: Vec<f32>,
    /// Vertex normals, xyz per vertex (empty: flat shading only).
    pub normals: Vec<f32>,
    /// Triangle list indices (generated `0..n` for a non-indexed mesh).
    pub indices: Vec<u32>,
    /// Instance world matrices (column-major).
    pub matrices: Vec<[f32; 16]>,
    /// Instance colours: linear `material.color × instanceColor`.
    pub colors: Vec<[f32; 3]>,
    /// Material state.
    pub material: BatchMaterial,
    /// `object.renderOrder`.
    pub render_order: i32,
}

fn normal_matrix(m: &[f32; 16]) -> [[f32; 4]; 3] {
    // Upper 3x3, column-major: a[c][r].
    let a: [[f64; 3]; 3] =
        std::array::from_fn(|c| std::array::from_fn(|r| f64::from(m[c * 4 + r])));
    // Inverse transpose = cofactor matrix / det.
    let cof =
        |r0: usize, r1: usize, c0: usize, c1: usize| a[c0][r0] * a[c1][r1] - a[c1][r0] * a[c0][r1];
    // Cofactor C[r][c] of element (row r, column c).
    let c = [
        [cof(1, 2, 1, 2), -cof(1, 2, 0, 2), cof(1, 2, 0, 1)],
        [-cof(0, 2, 1, 2), cof(0, 2, 0, 2), -cof(0, 2, 0, 1)],
        [cof(0, 1, 1, 2), -cof(0, 1, 0, 2), cof(0, 1, 0, 1)],
    ];
    let det = a[0][0] * c[0][0] + a[1][0] * c[0][1] + a[2][0] * c[0][2];
    let inv = if det.abs() > f64::EPSILON {
        1.0 / det
    } else {
        0.0
    };
    // (M^-1)^T = C / det; column `col` of it holds C[r][col] for r = 0..3.
    #[allow(clippy::cast_possible_truncation)]
    std::array::from_fn(|col| {
        [
            (c[0][col] * inv) as f32,
            (c[1][col] * inv) as f32,
            (c[2][col] * inv) as f32,
            0.0,
        ]
    })
}

/// Determinant of the upper 3x3 of a column-major matrix.
#[must_use]
pub fn det3(m: &[f32; 16]) -> f64 {
    let e = |c: usize, r: usize| f64::from(m[c * 4 + r]);
    e(0, 0) * (e(1, 1) * e(2, 2) - e(2, 1) * e(1, 2))
        - e(1, 0) * (e(0, 1) * e(2, 2) - e(2, 1) * e(0, 2))
        + e(2, 0) * (e(0, 1) * e(1, 2) - e(1, 1) * e(0, 2))
}

impl MeshBatch {
    fn vertex_bytes(&self) -> Vec<u8> {
        let n = self.positions.len() / 3;
        let mut floats = Vec::with_capacity(n * VERTEX_FLOATS);
        for i in 0..n {
            floats.extend_from_slice(&self.positions[i * 3..i * 3 + 3]);
            match self.vertex_colors.get(i * 3..i * 3 + 3) {
                Some(c) => floats.extend_from_slice(c),
                None => floats.extend_from_slice(&[1.0; 3]),
            }
            match self.normals.get(i * 3..i * 3 + 3) {
                Some(c) => floats.extend_from_slice(c),
                None => floats.extend_from_slice(&[0.0, 1.0, 0.0]),
            }
        }
        floats.iter().flat_map(|f| f.to_le_bytes()).collect()
    }

    fn flags(&self) -> u32 {
        let mut f = 0;
        if self.material.unlit {
            f |= FLAG_UNLIT;
        }
        if !self.material.flat && self.normals.len() == self.positions.len() {
            f |= FLAG_SMOOTH;
        }
        f
    }

    #[allow(clippy::cast_precision_loss)] // flags are tiny integers
    fn instance_bytes(&self) -> Vec<u8> {
        let opacity = if self.material.transparent {
            self.material.opacity
        } else {
            1.0
        };
        let e = self.material.emissive;
        let flags = self.flags() as f32;
        let mut floats = Vec::with_capacity(self.matrices.len() * INSTANCE_FLOATS);
        for (m, c) in self.matrices.iter().zip(&self.colors) {
            floats.extend_from_slice(m);
            floats.extend_from_slice(&[c[0], c[1], c[2], opacity]);
            floats.extend_from_slice(&[e[0], e[1], e[2], flags]);
            for col in normal_matrix(m) {
                floats.extend_from_slice(&col);
            }
        }
        floats.iter().flat_map(|f| f.to_le_bytes()).collect()
    }

    /// Whether the first instance mirrors (negative determinant): three then
    /// swaps the front face of the whole draw.
    fn flipped(&self) -> bool {
        self.matrices.first().is_some_and(|m| det3(m) < 0.0)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
struct PipelineKey {
    side: FaceSide,
    flipped: bool,
    transparent: bool,
    depth_write: bool,
    depth_test: bool,
}

impl PipelineKey {
    fn of(b: &MeshBatch) -> Self {
        Self {
            side: b.material.side,
            flipped: b.flipped(),
            transparent: b.material.transparent,
            depth_write: b.material.depth_write,
            depth_test: b.material.depth_test,
        }
    }
}

pub(super) fn check_size(ctx: &GpuContext, width: u32, height: u32) -> Result<(), GpuError> {
    let max = ctx.device.limits().max_texture_dimension_2d;
    if width == 0 || height == 0 || width > max || height > max {
        return Err(GpuError::InvalidSize { width, height, max });
    }
    Ok(())
}

fn buffer_init(
    ctx: &GpuContext,
    label: &str,
    bytes: &[u8],
    usage: wgpu::BufferUsages,
) -> wgpu::Buffer {
    let buffer = ctx.device.create_buffer(&wgpu::BufferDescriptor {
        label: Some(label),
        size: bytes.len() as u64,
        usage: usage | wgpu::BufferUsages::COPY_DST,
        mapped_at_creation: false,
    });
    ctx.queue.write_buffer(&buffer, 0, bytes);
    buffer
}

fn target_texture(
    device: &wgpu::Device,
    label: &str,
    width: u32,
    height: u32,
    format: wgpu::TextureFormat,
    usage: wgpu::TextureUsages,
) -> wgpu::Texture {
    device.create_texture(&wgpu::TextureDescriptor {
        label: Some(label),
        size: wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format,
        usage,
        view_formats: &[],
    })
}

fn bind_group_layout(device: &wgpu::Device) -> wgpu::BindGroupLayout {
    device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("mesh bind group layout"),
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
    })
}

fn create_pipeline(
    device: &wgpu::Device,
    layout: &wgpu::PipelineLayout,
    module: &wgpu::ShaderModule,
    key: PipelineKey,
) -> wgpu::RenderPipeline {
    let vertex_attrs: [wgpu::VertexAttribute; 3] = std::array::from_fn(|i| wgpu::VertexAttribute {
        format: wgpu::VertexFormat::Float32x3,
        offset: (i * 12) as u64,
        shader_location: u32::try_from(i).unwrap_or(0),
    });
    let instance_attrs: [wgpu::VertexAttribute; 9] =
        std::array::from_fn(|i| wgpu::VertexAttribute {
            format: wgpu::VertexFormat::Float32x4,
            offset: (i * 16) as u64,
            shader_location: u32::try_from(i + 3).unwrap_or(3),
        });
    let buffers = [
        Some(wgpu::VertexBufferLayout {
            array_stride: (VERTEX_FLOATS * 4) as u64,
            step_mode: wgpu::VertexStepMode::Vertex,
            attributes: &vertex_attrs,
        }),
        Some(wgpu::VertexBufferLayout {
            array_stride: (INSTANCE_FLOATS * 4) as u64,
            step_mode: wgpu::VertexStepMode::Instance,
            attributes: &instance_attrs,
        }),
    ];
    let cull_mode = match key.side {
        FaceSide::Front => Some(wgpu::Face::Back),
        FaceSide::Back => Some(wgpu::Face::Front),
        FaceSide::Double => None,
    };
    let blend = key.transparent.then_some(wgpu::BlendState {
        color: wgpu::BlendComponent {
            src_factor: wgpu::BlendFactor::SrcAlpha,
            dst_factor: wgpu::BlendFactor::OneMinusSrcAlpha,
            operation: wgpu::BlendOperation::Add,
        },
        alpha: wgpu::BlendComponent {
            src_factor: wgpu::BlendFactor::One,
            dst_factor: wgpu::BlendFactor::OneMinusSrcAlpha,
            operation: wgpu::BlendOperation::Add,
        },
    });
    device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("mesh pipeline"),
        layout: Some(layout),
        vertex: wgpu::VertexState {
            module,
            entry_point: Some("vs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            buffers: &buffers,
        },
        primitive: wgpu::PrimitiveState {
            topology: wgpu::PrimitiveTopology::TriangleList,
            front_face: if key.flipped {
                wgpu::FrontFace::Cw
            } else {
                wgpu::FrontFace::Ccw
            },
            cull_mode,
            ..Default::default()
        },
        depth_stencil: Some(wgpu::DepthStencilState {
            format: MESH_DEPTH_FORMAT,
            depth_write_enabled: Some(key.depth_write),
            depth_compare: Some(if key.depth_test {
                wgpu::CompareFunction::LessEqual
            } else {
                wgpu::CompareFunction::Always
            }),
            stencil: wgpu::StencilState::default(),
            bias: wgpu::DepthBiasState::default(),
        }),
        multisample: wgpu::MultisampleState::default(),
        fragment: Some(wgpu::FragmentState {
            module,
            entry_point: Some("fs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            targets: &[Some(wgpu::ColorTargetState {
                format: MESH_TARGET_FORMAT,
                blend,
                write_mask: wgpu::ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    })
}

/// View depth (clip `z / w`) of the origin of the first instance.
fn view_depth(view_proj: &[f32; 16], b: &MeshBatch) -> f64 {
    let Some(m) = b.matrices.first() else {
        return 0.0;
    };
    let p = [f64::from(m[12]), f64::from(m[13]), f64::from(m[14]), 1.0];
    let row = |r: usize| {
        (0..4)
            .map(|c| f64::from(view_proj[c * 4 + r]) * p[c])
            .sum::<f64>()
    };
    let w = row(3);
    if w.abs() < f64::EPSILON {
        0.0
    } else {
        row(2) / w
    }
}

/// Draw order of `batches` (see the module docs): indices into `batches`.
#[must_use]
pub fn draw_order(batches: &[MeshBatch], view_proj: &[f32; 16]) -> Vec<usize> {
    let mut opaque: Vec<usize> = (0..batches.len())
        .filter(|&i| !batches[i].material.transparent)
        .collect();
    opaque.sort_by_key(|&i| batches[i].render_order);
    let mut transparent: Vec<(usize, f64)> = (0..batches.len())
        .filter(|&i| batches[i].material.transparent)
        .map(|i| (i, view_depth(view_proj, &batches[i])))
        .collect();
    transparent.sort_by(|a, b| {
        batches[a.0]
            .render_order
            .cmp(&batches[b.0].render_order)
            .then(b.1.total_cmp(&a.1))
    });
    opaque.extend(transparent.into_iter().map(|(i, _)| i));
    opaque
}

/// Renders `batches` seen through `camera` under `lights` into a new
/// `width × height` offscreen target cleared to `clear_color` (sRGB-encoded
/// values in `0..=1`) and reads it back (sRGB-encoded RGBA8).
///
/// # Errors
///
/// [`GpuError::InvalidSize`] for a zero or oversized target and
/// [`GpuError::Readback`] when the readback fails.
#[allow(clippy::too_many_lines, clippy::cast_possible_truncation)]
pub fn render_batches(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    camera: &PickCamera,
    lights: &SceneLights,
    clear_color: [f64; 4],
) -> Result<RgbaImage, GpuError> {
    check_size(ctx, width, height)?;
    let device = &ctx.device;

    let color = target_texture(
        device,
        "mesh color target",
        width,
        height,
        MESH_TARGET_FORMAT,
        wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
    );
    let color_view = color.create_view(&wgpu::TextureViewDescriptor::default());
    let depth = target_texture(
        device,
        "mesh depth",
        width,
        height,
        MESH_DEPTH_FORMAT,
        wgpu::TextureUsages::RENDER_ATTACHMENT,
    );
    let depth_view = depth.create_view(&wgpu::TextureViewDescriptor::default());

    let view_proj = camera_view_proj_wgpu(camera, width, height);
    let eye = camera.position();
    let mut uniform_floats: Vec<f32> = view_proj.to_vec();
    uniform_floats.extend_from_slice(&[eye.x as f32, eye.y as f32, eye.z as f32, 1.0]);
    uniform_floats.extend(lights.uniform_floats());
    let uniform_bytes: Vec<u8> = uniform_floats
        .iter()
        .flat_map(|f| f.to_le_bytes())
        .collect();
    let uniform = buffer_init(
        ctx,
        "mesh scene uniform",
        &uniform_bytes,
        wgpu::BufferUsages::UNIFORM,
    );
    let bgl = bind_group_layout(device);
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: Some("mesh pipeline layout"),
        bind_group_layouts: &[Some(&bgl)],
        immediate_size: 0,
    });
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("terrain.wgsl"),
        source: wgpu::ShaderSource::Wgsl(MESH_WGSL.into()),
    });
    let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("mesh bind group"),
        layout: &bgl,
        entries: &[wgpu::BindGroupEntry {
            binding: 0,
            resource: uniform.as_entire_binding(),
        }],
    });

    struct Gpu {
        key: PipelineKey,
        vertices: wgpu::Buffer,
        indices: wgpu::Buffer,
        instances: wgpu::Buffer,
        index_count: u32,
        instance_count: u32,
    }
    let mut pipelines: HashMap<PipelineKey, wgpu::RenderPipeline> = HashMap::new();
    let draws: Vec<Gpu> = draw_order(batches, &view_proj)
        .into_iter()
        .map(|i| &batches[i])
        .filter(|b| !b.matrices.is_empty() && !b.indices.is_empty())
        .map(|b| {
            let key = PipelineKey::of(b);
            pipelines
                .entry(key)
                .or_insert_with(|| create_pipeline(device, &layout, &module, key));
            let pos = b.vertex_bytes();
            let idx: Vec<u8> = b.indices.iter().flat_map(|i| i.to_le_bytes()).collect();
            Gpu {
                key,
                vertices: buffer_init(ctx, "mesh vertices", &pos, wgpu::BufferUsages::VERTEX),
                indices: buffer_init(ctx, "mesh indices", &idx, wgpu::BufferUsages::INDEX),
                instances: buffer_init(
                    ctx,
                    "mesh instances",
                    &b.instance_bytes(),
                    wgpu::BufferUsages::VERTEX,
                ),
                index_count: u32::try_from(b.indices.len()).unwrap_or(u32::MAX),
                instance_count: u32::try_from(b.matrices.len()).unwrap_or(u32::MAX),
            }
        })
        .collect();

    let [r, g, b, a] = clear_color;
    let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
        label: Some("mesh frame"),
    });
    {
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("mesh pass"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: &color_view,
                depth_slice: None,
                resolve_target: None,
                ops: wgpu::Operations {
                    load: wgpu::LoadOp::Clear(wgpu::Color { r, g, b, a }),
                    store: wgpu::StoreOp::Store,
                },
            })],
            depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                view: &depth_view,
                depth_ops: Some(wgpu::Operations {
                    load: wgpu::LoadOp::Clear(1.0),
                    store: wgpu::StoreOp::Discard,
                }),
                stencil_ops: None,
            }),
            timestamp_writes: None,
            occlusion_query_set: None,
            multiview_mask: None,
        });
        pass.set_bind_group(0, &bind_group, &[]);
        for gb in &draws {
            pass.set_pipeline(&pipelines[&gb.key]);
            pass.set_vertex_buffer(0, gb.vertices.slice(..));
            pass.set_vertex_buffer(1, gb.instances.slice(..));
            pass.set_index_buffer(gb.indices.slice(..), wgpu::IndexFormat::Uint32);
            pass.draw_indexed(0..gb.index_count, 0, 0..gb.instance_count);
        }
    }
    ctx.queue.submit([encoder.finish()]);

    read_texture_rgba8(ctx, &color, width, height)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn batch(order: i32, transparent: bool, z: f32) -> MeshBatch {
        let mut m = [0.0f32; 16];
        m[0] = 1.0;
        m[5] = 1.0;
        m[10] = 1.0;
        m[15] = 1.0;
        m[14] = z;
        MeshBatch {
            label: String::new(),
            positions: vec![0.0; 9],
            vertex_colors: Vec::new(),
            normals: Vec::new(),
            indices: vec![0, 1, 2],
            matrices: vec![m],
            colors: vec![[1.0; 3]],
            material: BatchMaterial {
                transparent,
                ..BatchMaterial::lambert_flat()
            },
            render_order: order,
        }
    }

    #[test]
    fn opaque_first_then_transparent_back_to_front() {
        // view_proj = identity → depth = world z.
        let mut id = [0.0f32; 16];
        id[0] = 1.0;
        id[5] = 1.0;
        id[10] = 1.0;
        id[15] = 1.0;
        let b = vec![
            batch(0, true, 0.2),
            batch(5, false, 0.0),
            batch(0, false, 0.0),
            batch(0, true, 0.8),
            batch(-1, true, 0.1),
        ];
        assert_eq!(draw_order(&b, &id), vec![2, 1, 4, 3, 0]);
    }

    #[test]
    fn normal_matrix_is_inverse_transpose() {
        // Non-uniform scale (2, 4, 1): normals scale by (1/2, 1/4, 1).
        let mut m = [0.0f32; 16];
        m[0] = 2.0;
        m[5] = 4.0;
        m[10] = 1.0;
        m[15] = 1.0;
        let n = normal_matrix(&m);
        assert!((n[0][0] - 0.5).abs() < 1e-6);
        assert!((n[1][1] - 0.25).abs() < 1e-6);
        assert!((n[2][2] - 1.0).abs() < 1e-6);
        assert!(n[0][1].abs() < 1e-6 && n[1][0].abs() < 1e-6);
        // A rotation is its own inverse transpose.
        let (s, c) = (0.6f32, 0.8f32);
        let mut r = [0.0f32; 16];
        r[0] = c;
        r[1] = s;
        r[4] = -s;
        r[5] = c;
        r[10] = 1.0;
        r[15] = 1.0;
        let n = normal_matrix(&r);
        assert!((n[0][0] - c).abs() < 1e-6 && (n[0][1] - s).abs() < 1e-6);
        assert!((n[1][0] + s).abs() < 1e-6 && (n[1][1] - c).abs() < 1e-6);
        assert!(det3(&r) > 0.0);
        r[10] = -1.0;
        assert!(det3(&r) < 0.0);
    }
}
