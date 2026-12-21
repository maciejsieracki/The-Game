//! Terrain pipeline (R-CLAUDE-R3D-TEREN-A): draws the CPU terrain build of
//! [`crate::terrain::build_terrain`] offscreen.
//!
//! What is drawn, in this order (opaque, depth-tested, back faces culled like
//! three.js `FrontSide`):
//! 1. the ocean backdrop plane and the four world-frame bars
//!    ([`TerrainScene::backdrop`], `scene.ts:2997-3062`);
//! 2. the hex prisms, one instanced batch per terrain type
//!    ([`TerrainScene::prisms`]);
//! 3. the mountain and hill solids, one batch per variant
//!    ([`TerrainScene::gora`], [`TerrainScene::wzgorze`]; geometry
//!    [`crate::decor::relief::relief_geometria`] with its vertex colours,
//!    `TEREN_MATERIAL` = white Lambert, `scene.ts:1856-1880, 2414-2430`);
//! 4. the coast layers ("plaże", [`TerrainScene::coast`]).
//!
//! Colours: three.js multiplies `material.color` by `instanceColor` and the
//! vertex colour (all linear); the first product is precomputed per instance
//! on the CPU, the vertex colour is a vertex attribute. Shading is flat
//! `MeshLambertMaterial` under [`SceneLights`] (R-CLAUDE-R3D-TEREN-B); the
//! linear result is written into an `Rgba8UnormSrgb` target (three
//! `outputColorSpace = SRGBColorSpace`, `NoToneMapping` for roblox). Shadows,
//! scene fog and fog of war are not part of this pass yet.

use super::context::GpuContext;
use super::error::GpuError;
use super::image::RgbaImage;
use super::lighting::SceneLights;
use super::offscreen::{camera_view_proj_wgpu, read_texture_rgba8};
use crate::decor::relief::{relief_geometria, ReliefKind};
use crate::geom::Mesh;
use crate::pick::camera::PickCamera;
use crate::terrain::{InstanceLayer, PlacedMesh, SolidLayer, TerrainScene};

/// Colour format of the terrain target: sRGB-encoded RGBA8.
pub const TERRAIN_TARGET_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8UnormSrgb;

/// Depth format of the terrain pass.
pub const TERRAIN_DEPTH_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;

/// WGSL source of the terrain pipeline.
pub const TERRAIN_WGSL: &str = include_str!("terrain.wgsl");

/// Floats per instance: column-major matrix (16) + linear RGBA colour (4).
const INSTANCE_FLOATS: usize = 20;

/// Floats per vertex: position (3) + linear vertex colour (3).
const VERTEX_FLOATS: usize = 6;

/// One instanced draw: shared geometry and per-instance matrix + colour.
#[derive(Clone, Debug, PartialEq)]
pub struct TerrainBatch {
    /// Source of the batch, for diagnostics (`"prism:Laka"`, `"coast:landSand"`...).
    pub label: String,
    /// Vertex positions, xyz per vertex.
    pub positions: Vec<f32>,
    /// Linear vertex colours, rgb per vertex (white without a `color` attribute).
    pub vertex_colors: Vec<f32>,
    /// Triangle list indices (generated `0..n` for a non-indexed mesh).
    pub indices: Vec<u32>,
    /// Instance world matrices (column-major).
    pub matrices: Vec<[f32; 16]>,
    /// Instance colours: linear `material.color × instanceColor`.
    pub colors: Vec<[f32; 3]>,
}

impl TerrainBatch {
    fn vertex_bytes(&self) -> Vec<u8> {
        let n = self.positions.len() / 3;
        let mut floats = Vec::with_capacity(n * VERTEX_FLOATS);
        for i in 0..n {
            floats.extend_from_slice(&self.positions[i * 3..i * 3 + 3]);
            match self.vertex_colors.get(i * 3..i * 3 + 3) {
                Some(c) => floats.extend_from_slice(c),
                None => floats.extend_from_slice(&[1.0; 3]),
            }
        }
        floats.iter().flat_map(|f| f.to_le_bytes()).collect()
    }

    fn instance_bytes(&self) -> Vec<u8> {
        let mut floats = Vec::with_capacity(self.matrices.len() * INSTANCE_FLOATS);
        for (m, c) in self.matrices.iter().zip(&self.colors) {
            floats.extend_from_slice(m);
            floats.extend_from_slice(&[c[0], c[1], c[2], 1.0]);
        }
        floats.iter().flat_map(|f| f.to_le_bytes()).collect()
    }
}

fn mesh_indices(mesh: &Mesh) -> Vec<u32> {
    mesh.indices.clone().unwrap_or_else(|| {
        let n = u32::try_from(mesh.positions.len() / 3).unwrap_or(u32::MAX);
        (0..n).collect()
    })
}

#[allow(clippy::cast_possible_truncation)] // f64 → f32 for the GPU buffer
fn mul_color(material: [f64; 3], instance: [f32; 3]) -> [f32; 3] {
    [
        (material[0] * f64::from(instance[0])) as f32,
        (material[1] * f64::from(instance[1])) as f32,
        (material[2] * f64::from(instance[2])) as f32,
    ]
}

fn white_vertices(mesh: &Mesh) -> Vec<f32> {
    vec![1.0; mesh.positions.len()]
}

fn layer_batch(label: String, layer: &InstanceLayer) -> TerrainBatch {
    let white = [1.0f32; 3];
    let colors = (0..layer.matrices.len())
        .map(|i| mul_color(layer.material_color, *layer.colors.get(i).unwrap_or(&white)))
        .collect();
    TerrainBatch {
        label,
        positions: layer.geometry.positions.clone(),
        vertex_colors: white_vertices(&layer.geometry),
        indices: mesh_indices(&layer.geometry),
        matrices: layer.matrices.clone(),
        colors,
    }
}

fn placed_batch(label: String, mesh: &PlacedMesh, color: [f64; 3]) -> TerrainBatch {
    TerrainBatch {
        label,
        positions: mesh.geometry.positions.clone(),
        vertex_colors: white_vertices(&mesh.geometry),
        indices: mesh_indices(&mesh.geometry),
        matrices: vec![mesh.world.to_f32()],
        colors: vec![mul_color(color, [1.0; 3])],
    }
}

/// Mountain / hill solid batch: relief geometry with its vertex colours under
/// the white `TEREN_MATERIAL`, white instance colour.
fn solid_batch(label: String, kind: ReliefKind, layer: &SolidLayer) -> TerrainBatch {
    let geo = relief_geometria(kind, i32::try_from(layer.variant).unwrap_or(0));
    let mesh = &geo.mesh;
    let vertex_colors = geo
        .colors
        .as_ref()
        .filter(|c| c.len() == mesh.positions.len())
        .map_or_else(|| white_vertices(mesh), Clone::clone);
    TerrainBatch {
        label,
        positions: mesh.positions.clone(),
        vertex_colors,
        indices: mesh_indices(mesh),
        matrices: layer.matrices.clone(),
        colors: vec![[1.0; 3]; layer.matrices.len()],
    }
}

/// Draw list of a terrain scene, in draw order; empty layers are skipped.
#[must_use]
pub fn terrain_batches(scene: &TerrainScene) -> Vec<TerrainBatch> {
    let mut out = Vec::new();
    if let Some(b) = &scene.backdrop {
        out.push(placed_batch(
            "backdrop:ocean".into(),
            &b.ocean,
            b.ocean_color,
        ));
        for (i, bar) in b.frame.iter().enumerate() {
            out.push(placed_batch(
                format!("backdrop:frame{i}"),
                bar,
                b.frame_color,
            ));
        }
    }
    for (t, layer) in &scene.prisms {
        out.push(layer_batch(format!("prism:{t:?}"), layer));
    }
    for layer in &scene.gora {
        out.push(solid_batch(
            format!("solid:gora{}", layer.variant),
            ReliefKind::Gora,
            layer,
        ));
    }
    for layer in &scene.wzgorze {
        out.push(solid_batch(
            format!("solid:wzgorze{}", layer.variant),
            ReliefKind::Wzgorze,
            layer,
        ));
    }
    for (kind, layer) in &scene.coast {
        out.push(layer_batch(format!("coast:{}", kind.web_name()), layer));
    }
    out.retain(|b| !b.matrices.is_empty() && !b.indices.is_empty());
    out
}

fn check_size(ctx: &GpuContext, width: u32, height: u32) -> Result<(), GpuError> {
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

#[allow(clippy::too_many_lines)]
fn create_pipeline(device: &wgpu::Device) -> (wgpu::RenderPipeline, wgpu::BindGroupLayout) {
    let bind_group_layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("terrain bind group layout"),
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
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: Some("terrain pipeline layout"),
        bind_group_layouts: &[Some(&bind_group_layout)],
        immediate_size: 0,
    });
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("terrain.wgsl"),
        source: wgpu::ShaderSource::Wgsl(TERRAIN_WGSL.into()),
    });
    let vertex_attrs = [
        wgpu::VertexAttribute {
            format: wgpu::VertexFormat::Float32x3,
            offset: 0,
            shader_location: 0,
        },
        wgpu::VertexAttribute {
            format: wgpu::VertexFormat::Float32x3,
            offset: 12,
            shader_location: 1,
        },
    ];
    let instance_attrs: [wgpu::VertexAttribute; 5] =
        std::array::from_fn(|i| wgpu::VertexAttribute {
            format: wgpu::VertexFormat::Float32x4,
            offset: (i * 16) as u64,
            shader_location: u32::try_from(i + 2).unwrap_or(2),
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
    let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("terrain pipeline"),
        layout: Some(&layout),
        vertex: wgpu::VertexState {
            module: &module,
            entry_point: Some("vs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            buffers: &buffers,
        },
        primitive: wgpu::PrimitiveState {
            topology: wgpu::PrimitiveTopology::TriangleList,
            front_face: wgpu::FrontFace::Ccw,
            // three.js `side: FrontSide` (default of every terrain material).
            cull_mode: Some(wgpu::Face::Back),
            ..Default::default()
        },
        depth_stencil: Some(wgpu::DepthStencilState {
            format: TERRAIN_DEPTH_FORMAT,
            depth_write_enabled: Some(true),
            depth_compare: Some(wgpu::CompareFunction::LessEqual),
            stencil: wgpu::StencilState::default(),
            bias: wgpu::DepthBiasState::default(),
        }),
        multisample: wgpu::MultisampleState::default(),
        fragment: Some(wgpu::FragmentState {
            module: &module,
            entry_point: Some("fs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            targets: &[Some(wgpu::ColorTargetState {
                format: TERRAIN_TARGET_FORMAT,
                blend: None,
                write_mask: wgpu::ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    });
    (pipeline, bind_group_layout)
}

/// Renders `scene` seen through `camera` under the web world-map lights
/// ([`SceneLights::web_roblox`]) into a new `width × height` offscreen target
/// cleared to `clear_color` (sRGB-encoded bytes in `0..=1`) and reads it back
/// (sRGB-encoded RGBA8).
///
/// # Errors
///
/// [`GpuError::InvalidSize`] for a zero or oversized target and
/// [`GpuError::Readback`] when the readback fails.
pub fn render_terrain(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    scene: &TerrainScene,
    camera: &PickCamera,
    clear_color: [f64; 4],
) -> Result<RgbaImage, GpuError> {
    render_terrain_lit(
        ctx,
        width,
        height,
        scene,
        camera,
        &SceneLights::web_roblox(),
        clear_color,
    )
}

/// [`render_terrain`] with explicit lights.
///
/// # Errors
///
/// As [`render_terrain`].
#[allow(clippy::too_many_lines, clippy::cast_possible_truncation)]
pub fn render_terrain_lit(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    scene: &TerrainScene,
    camera: &PickCamera,
    lights: &SceneLights,
    clear_color: [f64; 4],
) -> Result<RgbaImage, GpuError> {
    check_size(ctx, width, height)?;
    let device = &ctx.device;

    let color = target_texture(
        device,
        "terrain color target",
        width,
        height,
        TERRAIN_TARGET_FORMAT,
        wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
    );
    let color_view = color.create_view(&wgpu::TextureViewDescriptor::default());
    let depth = target_texture(
        device,
        "terrain depth",
        width,
        height,
        TERRAIN_DEPTH_FORMAT,
        wgpu::TextureUsages::RENDER_ATTACHMENT,
    );
    let depth_view = depth.create_view(&wgpu::TextureViewDescriptor::default());

    let eye = camera.position();
    let mut uniform_floats: Vec<f32> = camera_view_proj_wgpu(camera, width, height).to_vec();
    uniform_floats.extend_from_slice(&[eye.x as f32, eye.y as f32, eye.z as f32, 1.0]);
    uniform_floats.extend(lights.uniform_floats());
    let view_proj: Vec<u8> = uniform_floats
        .iter()
        .flat_map(|f| f.to_le_bytes())
        .collect();
    let uniform = buffer_init(
        ctx,
        "terrain scene uniform",
        &view_proj,
        wgpu::BufferUsages::UNIFORM,
    );
    let (pipeline, bind_group_layout) = create_pipeline(device);
    let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("terrain bind group"),
        layout: &bind_group_layout,
        entries: &[wgpu::BindGroupEntry {
            binding: 0,
            resource: uniform.as_entire_binding(),
        }],
    });

    struct Gpu {
        vertices: wgpu::Buffer,
        indices: wgpu::Buffer,
        instances: wgpu::Buffer,
        index_count: u32,
        instance_count: u32,
    }
    let batches: Vec<Gpu> = terrain_batches(scene)
        .iter()
        .map(|b| {
            let pos = b.vertex_bytes();
            let idx: Vec<u8> = b.indices.iter().flat_map(|i| i.to_le_bytes()).collect();
            Gpu {
                vertices: buffer_init(ctx, "terrain vertices", &pos, wgpu::BufferUsages::VERTEX),
                indices: buffer_init(ctx, "terrain indices", &idx, wgpu::BufferUsages::INDEX),
                instances: buffer_init(
                    ctx,
                    "terrain instances",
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
        label: Some("terrain frame"),
    });
    {
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("terrain pass"),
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
        pass.set_pipeline(&pipeline);
        pass.set_bind_group(0, &bind_group, &[]);
        for gb in &batches {
            pass.set_vertex_buffer(0, gb.vertices.slice(..));
            pass.set_vertex_buffer(1, gb.instances.slice(..));
            pass.set_index_buffer(gb.indices.slice(..), wgpu::IndexFormat::Uint32);
            pass.draw_indexed(0..gb.index_count, 0, 0..gb.instance_count);
        }
    }
    ctx.queue.submit([encoder.finish()]);

    read_texture_rgba8(ctx, &color, width, height)
}
