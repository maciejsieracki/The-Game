// Mesh pipeline of the world map (R-CLAUDE-R3D-TEREN-A/B,
// R-CLAUDE-R3D-JEDNOSTKI-A): instanced meshes of the CPU terrain build (hex
// prisms, mountain / hill solids, coast layers, ocean backdrop, world frame)
// and the exported scene trees of unit tokens and city models.
//
// Per vertex: position, linear vertex colour (white when the geometry has
// none), normal (only read for smooth shading).
// Per instance: world matrix, linear colour (material.color x instanceColor)
// with the material opacity in `w`, emissive (rgb) + flags (w), and the
// normal matrix (inverse transpose of the upper 3x3, three columns).
//
// Shading is three.js r169: MeshLambertMaterial (flat: face normal from
// screen derivatives; smooth: interpolated vertex normal, flipped on back
// faces) under the web world-map lights (see gpu/lighting.rs), or
// MeshBasicMaterial (unlit). No tone mapping (roblox style). The output is
// encoded to sRGB in the shader like three's `linearToOutputTexel` (the
// target is plain `Rgba8Unorm`), so alpha blending of transparent materials
// happens on encoded values, as in WebGL drawing to the canvas.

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
// Flag bits of `params.w`.
const FLAG_UNLIT: u32 = 1u;
const FLAG_SMOOTH: u32 = 2u;

struct VertexIn {
    @location(0) position: vec3<f32>,
    @location(1) vcolor: vec3<f32>,
    @location(2) normal: vec3<f32>,
    @location(3) m0: vec4<f32>,
    @location(4) m1: vec4<f32>,
    @location(5) m2: vec4<f32>,
    @location(6) m3: vec4<f32>,
    @location(7) color: vec4<f32>,
    @location(8) params: vec4<f32>,
    @location(9) n0: vec4<f32>,
    @location(10) n1: vec4<f32>,
    @location(11) n2: vec4<f32>,
};

struct VertexOut {
    @builtin(position) clip: vec4<f32>,
    @location(0) color: vec4<f32>,
    @location(1) world: vec3<f32>,
    @location(2) normal: vec3<f32>,
    @location(3) @interpolate(flat) params: vec4<f32>,
};

@vertex
fn vs_main(v: VertexIn) -> VertexOut {
    let model = mat4x4<f32>(v.m0, v.m1, v.m2, v.m3);
    let normal_matrix = mat3x3<f32>(v.n0.xyz, v.n1.xyz, v.n2.xyz);
    let world = model * vec4<f32>(v.position, 1.0);
    var out: VertexOut;
    out.clip = scene.view_proj * world;
    out.color = vec4<f32>(v.color.rgb * v.vcolor, v.color.a);
    out.world = world.xyz;
    out.normal = normal_matrix * v.normal;
    out.params = v.params;
    return out;
}

// three.js `sRGBTransferOETF` (r169).
fn linear_to_srgb(c: vec3<f32>) -> vec3<f32> {
    let lo = c * 12.92;
    let hi = pow(c, vec3<f32>(0.41666)) * 1.055 - vec3<f32>(0.055);
    return select(hi, lo, c <= vec3<f32>(0.0031308));
}

@fragment
fn fs_main(v: VertexOut, @builtin(front_facing) front: bool) -> @location(0) vec4<f32> {
    let flags = u32(v.params.w + 0.5);
    // Derivatives are taken in uniform control flow (WGSL rule).
    let face = cross(dpdx(v.world), dpdy(v.world));
    var rgb = v.color.rgb;
    if ((flags & FLAG_UNLIT) == 0u) {
        var n: vec3<f32>;
        if ((flags & FLAG_SMOOTH) != 0u) {
            n = normalize(v.normal);
            if (!front) {
                n = -n;
            }
        } else {
            // Flat shading: face normal oriented towards the camera.
            n = normalize(face);
            if (dot(n, scene.camera_pos.xyz - v.world) < 0.0) {
                n = -n;
            }
        }
        let w = 0.5 * dot(n, scene.hemi_dir.xyz) + 0.5;
        var irradiance = scene.ambient.rgb + mix(scene.hemi_ground.rgb, scene.hemi_sky.rgb, w);
        irradiance += saturate(dot(n, scene.sun_dir.xyz)) * scene.sun_color.rgb;
        irradiance += saturate(dot(n, scene.fill_dir.xyz)) * scene.fill_color.rgb;
        rgb = v.color.rgb * RECIPROCAL_PI * irradiance + v.params.rgb;
    }
    return vec4<f32>(linear_to_srgb(saturate(rgb)), v.color.a);
}
