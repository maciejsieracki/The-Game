// Terrain pipeline (R-CLAUDE-R3D-TEREN-A): instanced meshes of the CPU
// terrain build (hex prisms, coast layers, ocean backdrop, world frame).
// Each instance carries its world matrix and its final linear colour
// (material.color x instanceColor, as three.js multiplies them). Lighting is
// not applied yet (unlit albedo); the sRGB target encodes the output.

struct Scene {
    // Camera view-projection, already converted to wgpu clip space (z in 0..1).
    view_proj: mat4x4<f32>,
};

@group(0) @binding(0) var<uniform> scene: Scene;

struct VertexIn {
    @location(0) position: vec3<f32>,
    @location(1) m0: vec4<f32>,
    @location(2) m1: vec4<f32>,
    @location(3) m2: vec4<f32>,
    @location(4) m3: vec4<f32>,
    @location(5) color: vec4<f32>,
};

struct VertexOut {
    @builtin(position) clip: vec4<f32>,
    @location(0) color: vec4<f32>,
};

@vertex
fn vs_main(v: VertexIn) -> VertexOut {
    let model = mat4x4<f32>(v.m0, v.m1, v.m2, v.m3);
    var out: VertexOut;
    out.clip = scene.view_proj * (model * vec4<f32>(v.position, 1.0));
    out.color = v.color;
    return out;
}

@fragment
fn fs_main(v: VertexOut) -> @location(0) vec4<f32> {
    return vec4<f32>(v.color.rgb, 1.0);
}
