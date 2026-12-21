// Sun shadow pass (R-CLAUDE-R3D-CIENIE-MGLA-A): depth of the shadow casters
// seen from the light camera (three `WebGLShadowMap`, orthographic
// `DirectionalLightShadow` camera). Same vertex / instance buffers as
// terrain.wgsl; only the position and the instance world matrix are read.

struct Light {
    // Light view-projection, wgpu clip space (z in 0..1).
    view_proj: mat4x4<f32>,
};

@group(0) @binding(0) var<uniform> light: Light;

struct VertexIn {
    @location(0) position: vec3<f32>,
    @location(3) m0: vec4<f32>,
    @location(4) m1: vec4<f32>,
    @location(5) m2: vec4<f32>,
    @location(6) m3: vec4<f32>,
};

@vertex
fn vs_shadow(v: VertexIn) -> @builtin(position) vec4<f32> {
    let model = mat4x4<f32>(v.m0, v.m1, v.m2, v.m3);
    return light.view_proj * (model * vec4<f32>(v.position, 1.0));
}
