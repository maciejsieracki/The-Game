// Terrain pipeline (R-CLAUDE-R3D-TEREN-A/B): instanced meshes of the CPU
// terrain build (hex prisms, mountain / hill solids, coast layers, ocean
// backdrop, world frame). Each instance carries its world matrix and its
// linear colour (material.color x instanceColor); each vertex its linear
// vertex colour (white when the geometry has none). Shading is three.js r169
// MeshLambertMaterial with flatShading (face normal from screen derivatives)
// under the web world-map lights (see gpu/lighting.rs). No tone mapping
// (roblox style); the sRGB target encodes the output.

struct Scene {
    // Camera view-projection, already converted to wgpu clip space (z in 0..1).
    view_proj: mat4x4<f32>,
    camera_pos: vec4<f32>,
    ambient: vec4<f32>,
    hemi_sky: vec4<f32>,
    hemi_ground: vec4<f32>,
    hemi_dir: vec4<f32>,
    sun_color: vec4<f32>,
    sun_dir: vec4<f32>,
    fill_color: vec4<f32>,
    fill_dir: vec4<f32>,
};

@group(0) @binding(0) var<uniform> scene: Scene;

const RECIPROCAL_PI: f32 = 0.3183098861837907;

struct VertexIn {
    @location(0) position: vec3<f32>,
    @location(1) vcolor: vec3<f32>,
    @location(2) m0: vec4<f32>,
    @location(3) m1: vec4<f32>,
    @location(4) m2: vec4<f32>,
    @location(5) m3: vec4<f32>,
    @location(6) color: vec4<f32>,
};

struct VertexOut {
    @builtin(position) clip: vec4<f32>,
    @location(0) color: vec3<f32>,
    @location(1) world: vec3<f32>,
};

@vertex
fn vs_main(v: VertexIn) -> VertexOut {
    let model = mat4x4<f32>(v.m0, v.m1, v.m2, v.m3);
    let world = model * vec4<f32>(v.position, 1.0);
    var out: VertexOut;
    out.clip = scene.view_proj * world;
    out.color = v.color.rgb * v.vcolor;
    out.world = world.xyz;
    return out;
}

@fragment
fn fs_main(v: VertexOut) -> @location(0) vec4<f32> {
    // Flat shading: face normal from derivatives, oriented towards the camera
    // (front faces only are drawn).
    var n = normalize(cross(dpdx(v.world), dpdy(v.world)));
    if (dot(n, scene.camera_pos.xyz - v.world) < 0.0) {
        n = -n;
    }
    let w = 0.5 * dot(n, scene.hemi_dir.xyz) + 0.5;
    var irradiance = scene.ambient.rgb + mix(scene.hemi_ground.rgb, scene.hemi_sky.rgb, w);
    irradiance += saturate(dot(n, scene.sun_dir.xyz)) * scene.sun_color.rgb;
    irradiance += saturate(dot(n, scene.fill_dir.xyz)) * scene.fill_color.rgb;
    return vec4<f32>(v.color * RECIPROCAL_PI * irradiance, 1.0);
}
