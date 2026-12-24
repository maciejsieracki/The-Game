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
// Shading is three.js r169 (see gpu/draw.rs): MeshLambertMaterial,
// MeshPhongMaterial (BlinnPhong), MeshStandardMaterial / Physical (GGX),
// flat (face normal from screen derivatives) or smooth (interpolated vertex
// normal, flipped on back faces), under the web world-map lights (see
// gpu/lighting.rs), or MeshBasicMaterial (unlit). A colour map (group 1)
// multiplies the diffuse colour (a 1x1 white texel when the batch has none). No tone mapping (roblox style). The output is
// encoded to sRGB in the shader like three's `linearToOutputTexel` (the
// target is plain `Rgba8Unorm`), so alpha blending of transparent materials
// happens on encoded values, as in WebGL drawing to the canvas.

struct Scene {
    // Camera view-projection, already converted to wgpu clip space (z in 0..1).
    view_proj: mat4x4<f32>,
    // World -> view (camera.matrixWorldInverse), for view-space normals.
    view: mat4x4<f32>,
    camera_pos: vec4<f32>,
    ambient: vec4<f32>,
    hemi_sky: vec4<f32>,
    hemi_ground: vec4<f32>,
    hemi_dir: vec4<f32>,
    sun_color: vec4<f32>,
    sun_dir: vec4<f32>,
    fill_color: vec4<f32>,
    fill_dir: vec4<f32>,
    // World -> shadow coordinates (u, v in 0..1 over the map, z light depth)
    // of the sun (R-CLAUDE-R3D-CIENIE-MGLA-A, gpu/effects.rs).
    shadow_matrix: mat4x4<f32>,
    // x: shadows enabled (1/0), y: map size, z: bias, w: normal bias.
    shadow_params: vec4<f32>,
    // rgb: fog colour (sRGB-encoded), w: 0 none, 1 linear, 2 exp2.
    fog_color: vec4<f32>,
    // x: near, y: far, z: density.
    fog_params: vec4<f32>,
    // x: ACESFilmicToneMapping on (1/0), y: toneMappingExposure.
    tone: vec4<f32>,
};

@group(0) @binding(0) var<uniform> scene: Scene;
@group(1) @binding(0) var map_tex: texture_2d<f32>;
@group(1) @binding(1) var map_sampler: sampler;
@group(2) @binding(0) var shadow_map: texture_depth_2d;

const PI: f32 = 3.141592653589793;
const RECIPROCAL_PI: f32 = 0.3183098861837907;
const EPSILON: f32 = 1e-6;
// Flag bits of `params.w`.
const FLAG_UNLIT: u32 = 1u;
const FLAG_SMOOTH: u32 = 2u;
const FLAG_OPAQUE: u32 = 4u;
const FLAG_RECEIVE_SHADOW: u32 = 8u;
const FLAG_NO_FOG: u32 = 16u;
// Shading models of `pbr.z`.
const MODEL_PHONG: u32 = 1u;
const MODEL_STANDARD: u32 = 2u;
const MODEL_EMISSIVE_MAP: u32 = 3u;

struct VertexIn {
    @location(0) position: vec3<f32>,
    @location(1) vcolor: vec3<f32>,
    @location(2) normal: vec3<f32>,
    @location(14) uv: vec2<f32>,
    @location(3) m0: vec4<f32>,
    @location(4) m1: vec4<f32>,
    @location(5) m2: vec4<f32>,
    @location(6) m3: vec4<f32>,
    @location(7) color: vec4<f32>,
    @location(8) params: vec4<f32>,
    @location(9) n0: vec4<f32>,
    @location(10) n1: vec4<f32>,
    @location(11) n2: vec4<f32>,
    @location(12) spec: vec4<f32>,
    @location(13) pbr: vec4<f32>,
};

struct VertexOut {
    @builtin(position) clip: vec4<f32>,
    @location(0) color: vec4<f32>,
    @location(1) world: vec3<f32>,
    @location(2) normal: vec3<f32>,
    @location(3) @interpolate(flat) params: vec4<f32>,
    @location(4) @interpolate(flat) spec: vec4<f32>,
    @location(5) @interpolate(flat) pbr: vec4<f32>,
    @location(6) uv: vec2<f32>,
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
    out.spec = v.spec;
    out.pbr = v.pbr;
    out.uv = v.uv;
    return out;
}

// three.js `sRGBTransferOETF` (r169).
fn linear_to_srgb(c: vec3<f32>) -> vec3<f32> {
    let lo = c * 12.92;
    let hi = pow(c, vec3<f32>(0.41666)) * 1.055 - vec3<f32>(0.055);
    return select(hi, lo, c <= vec3<f32>(0.0031308));
}

// three r169 `RRTAndODTFit` + `ACESFilmicToneMapping` (tonemapping_pars).
fn rrt_and_odt_fit(v: vec3<f32>) -> vec3<f32> {
    let a = v * (v + 0.0245786) - 0.000090537;
    let b = v * (0.983729 * v + 0.4329510) + 0.238081;
    return a / b;
}

fn aces_filmic(color: vec3<f32>, exposure: f32) -> vec3<f32> {
    let input_mat = mat3x3<f32>(
        vec3<f32>(0.59719, 0.07600, 0.02840),
        vec3<f32>(0.35458, 0.90834, 0.13383),
        vec3<f32>(0.04823, 0.01566, 0.83777),
    );
    let output_mat = mat3x3<f32>(
        vec3<f32>(1.60475, -0.10208, -0.00327),
        vec3<f32>(-0.53108, 1.10813, -0.07276),
        vec3<f32>(-0.07367, -0.00605, 1.07602),
    );
    var c = color * (exposure / 0.6);
    c = input_mat * c;
    c = rrt_and_odt_fit(c);
    c = output_mat * c;
    return saturate(c);
}

// three r169 `F_Schlick` (spherical-gaussian approximation).
fn f_schlick(f0: vec3<f32>, f90: f32, dot_vh: f32) -> vec3<f32> {
    let fresnel = exp2((-5.55473 * dot_vh - 6.98316) * dot_vh);
    return f0 * (1.0 - fresnel) + vec3<f32>(f90 * fresnel);
}

// three r169 `BRDF_GGX` (V_GGX_SmithCorrelated x D_GGX x F_Schlick).
fn brdf_ggx(l: vec3<f32>, v: vec3<f32>, n: vec3<f32>, f0: vec3<f32>, roughness: f32) -> vec3<f32> {
    let alpha = roughness * roughness;
    let h = normalize(l + v);
    let dot_nl = saturate(dot(n, l));
    let dot_nv = saturate(dot(n, v));
    let dot_nh = saturate(dot(n, h));
    let dot_vh = saturate(dot(v, h));
    let f = f_schlick(f0, 1.0, dot_vh);
    let a2 = alpha * alpha;
    let gv = dot_nl * sqrt(a2 + (1.0 - a2) * dot_nv * dot_nv);
    let gl = dot_nv * sqrt(a2 + (1.0 - a2) * dot_nl * dot_nl);
    let vis = 0.5 / max(gv + gl, EPSILON);
    let denom = dot_nh * dot_nh * (a2 - 1.0) + 1.0;
    let d = RECIPROCAL_PI * a2 / (denom * denom);
    return f * (vis * d);
}

// three r169 `BRDF_BlinnPhong` (G_BlinnPhong_Implicit = 0.25).
fn brdf_blinn_phong(l: vec3<f32>, v: vec3<f32>, n: vec3<f32>, spec: vec3<f32>, shininess: f32) -> vec3<f32> {
    let h = normalize(l + v);
    let dot_nh = saturate(dot(n, h));
    let dot_vh = saturate(dot(v, h));
    let f = f_schlick(spec, 1.0, dot_vh);
    let d = RECIPROCAL_PI * (shininess * 0.5 + 1.0) * pow(dot_nh, shininess);
    return f * (0.25 * d);
}

// three `texture2DCompare` on a NearestFilter / ClampToEdge depth map:
// 1 when the fragment is not behind the stored depth.
fn shadow_compare(uv: vec2<f32>, z: f32) -> f32 {
    let size = scene.shadow_params.y;
    let n = i32(size + 0.5);
    let texel = clamp(vec2<i32>(floor(uv * size)), vec2<i32>(0), vec2<i32>(n - 1));
    let depth = textureLoad(shadow_map, texel, 0);
    return step(z, depth);
}

// three r169 `getShadow` with SHADOWMAP_TYPE_PCF_SOFT.
fn sun_shadow(world: vec3<f32>, normal: vec3<f32>) -> f32 {
    let p = world + normal * scene.shadow_params.w;
    let c = scene.shadow_matrix * vec4<f32>(p, 1.0);
    let coord = vec3<f32>(c.xy / c.w, c.z / c.w + scene.shadow_params.z);
    let in_frustum = coord.x >= 0.0 && coord.x <= 1.0 && coord.y >= 0.0 && coord.y <= 1.0;
    if (!(in_frustum && coord.z <= 1.0)) {
        return 1.0;
    }
    let size = scene.shadow_params.y;
    let t = 1.0 / size;
    let f = fract(coord.xy * size + 0.5);
    let uv = coord.xy - f * t;
    let z = coord.z;
    let s = shadow_compare(uv, z)
        + shadow_compare(uv + vec2<f32>(t, 0.0), z)
        + shadow_compare(uv + vec2<f32>(0.0, t), z)
        + shadow_compare(uv + vec2<f32>(t, t), z)
        + mix(shadow_compare(uv + vec2<f32>(-t, 0.0), z),
              shadow_compare(uv + vec2<f32>(2.0 * t, 0.0), z), f.x)
        + mix(shadow_compare(uv + vec2<f32>(-t, t), z),
              shadow_compare(uv + vec2<f32>(2.0 * t, t), z), f.x)
        + mix(shadow_compare(uv + vec2<f32>(0.0, -t), z),
              shadow_compare(uv + vec2<f32>(0.0, 2.0 * t), z), f.y)
        + mix(shadow_compare(uv + vec2<f32>(t, -t), z),
              shadow_compare(uv + vec2<f32>(t, 2.0 * t), z), f.y)
        + mix(mix(shadow_compare(uv + vec2<f32>(-t, -t), z),
                  shadow_compare(uv + vec2<f32>(2.0 * t, -t), z), f.x),
              mix(shadow_compare(uv + vec2<f32>(-t, 2.0 * t), z),
                  shadow_compare(uv + vec2<f32>(2.0 * t, 2.0 * t), z), f.x), f.y);
    return s * (1.0 / 9.0);
}

// three r169 `fog_fragment` on the sRGB-encoded colour.
fn apply_fog(srgb: vec3<f32>, world: vec3<f32>) -> vec3<f32> {
    let mode = u32(scene.fog_color.w + 0.5);
    if (mode == 0u) {
        return srgb;
    }
    let depth = -(scene.view * vec4<f32>(world, 1.0)).z;
    var factor: f32;
    if (mode == 2u) {
        let d = scene.fog_params.z;
        factor = 1.0 - exp(-d * d * depth * depth);
    } else {
        factor = smoothstep(scene.fog_params.x, scene.fog_params.y, depth);
    }
    return mix(srgb, scene.fog_color.rgb, factor);
}

@fragment
fn fs_main(v: VertexOut, @builtin(front_facing) front: bool) -> @location(0) vec4<f32> {
    let flags = u32(v.params.w + 0.5);
    let model = u32(v.pbr.z + 0.5);
    // Derivatives and the implicit-LOD sample are taken in uniform control
    // flow (WGSL rule).
    let face = cross(dpdx(v.world), dpdy(v.world));
    let nview = (scene.view * vec4<f32>(normalize(v.normal), 0.0)).xyz;
    let dxy = max(abs(dpdx(nview)), abs(dpdy(nview)));
    let texel = textureSample(map_tex, map_sampler, v.uv);
    let diffuse = v.color * texel;
    var rgb = diffuse.rgb;
    if ((flags & FLAG_UNLIT) == 0u) {
        var n: vec3<f32>;
        // three `geometryRoughness`: 0 for flat shading (the face normal is
        // constant over the primitive).
        var geometry_roughness = 0.0;
        if ((flags & FLAG_SMOOTH) != 0u) {
            n = normalize(v.normal);
            if (!front) {
                n = -n;
            }
            geometry_roughness = max(max(dxy.x, dxy.y), dxy.z);
        } else {
            // Flat shading: face normal oriented towards the camera.
            n = normalize(face);
            if (dot(n, scene.camera_pos.xyz - v.world) < 0.0) {
                n = -n;
            }
        }
        let view_dir = normalize(scene.camera_pos.xyz - v.world);
        let w = 0.5 * dot(n, scene.hemi_dir.xyz) + 0.5;
        let indirect = scene.ambient.rgb + mix(scene.hemi_ground.rgb, scene.hemi_sky.rgb, w);
        var shadow = 1.0;
        if (scene.shadow_params.x > 0.5 && (flags & FLAG_RECEIVE_SHADOW) != 0u) {
            shadow = sun_shadow(v.world, normalize(v.normal));
        }
        let sun = saturate(dot(n, scene.sun_dir.xyz)) * scene.sun_color.rgb * shadow;
        let fill = saturate(dot(n, scene.fill_dir.xyz)) * scene.fill_color.rgb;
        if (model == MODEL_STANDARD) {
            let metalness = v.pbr.x;
            let diffuse_color = diffuse.rgb * (1.0 - metalness);
            let f0 = mix(vec3<f32>(0.04), diffuse.rgb, metalness);
            let roughness = min(max(v.pbr.y, 0.0525) + geometry_roughness, 1.0);
            rgb = diffuse_color * RECIPROCAL_PI * (indirect + sun + fill)
                + sun * brdf_ggx(scene.sun_dir.xyz, view_dir, n, f0, roughness)
                + fill * brdf_ggx(scene.fill_dir.xyz, view_dir, n, f0, roughness);
        } else if (model == MODEL_EMISSIVE_MAP) {
            // Black dielectric (F0 0.04, roughness 1) + emissive x emissiveMap.
            let f0 = vec3<f32>(0.04);
            rgb = diffuse.rgb
                + sun * brdf_ggx(scene.sun_dir.xyz, view_dir, n, f0, 1.0)
                + fill * brdf_ggx(scene.fill_dir.xyz, view_dir, n, f0, 1.0);
        } else if (model == MODEL_PHONG) {
            rgb = diffuse.rgb * RECIPROCAL_PI * (indirect + sun + fill)
                + sun * brdf_blinn_phong(scene.sun_dir.xyz, view_dir, n, v.spec.rgb, v.spec.w)
                + fill * brdf_blinn_phong(scene.fill_dir.xyz, view_dir, n, v.spec.rgb, v.spec.w);
        } else {
            rgb = diffuse.rgb * RECIPROCAL_PI * (indirect + sun + fill);
        }
        rgb += v.params.rgb;
    }
    var alpha = diffuse.a;
    if ((flags & FLAG_OPAQUE) != 0u) {
        alpha = 1.0;
    }
    // tonemapping_fragment, then colorspace_fragment, then fog_fragment.
    if (scene.tone.x > 0.5) {
        rgb = aces_filmic(rgb, scene.tone.y);
    }
    var out_rgb = linear_to_srgb(saturate(rgb));
    if ((flags & FLAG_NO_FOG) == 0u) {
        out_rgb = apply_fog(out_rgb, v.world);
    }
    return vec4<f32>(out_rgb, alpha);
}
