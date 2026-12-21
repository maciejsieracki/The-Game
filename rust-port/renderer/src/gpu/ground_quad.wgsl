// Minimal offscreen pipeline (R-CLAUDE-R3D-OFFSCREEN-A): one flat quad on the
// ground plane y = 0, projected by the map camera, filled with one colour.

struct Scene {
    // Camera view-projection, already converted to wgpu clip space (z in 0..1).
    view_proj: mat4x4<f32>,
    // x, z = quad centre in world units; w = half size; y unused.
    quad: vec4<f32>,
    // Linear RGBA written as-is into an Rgba8Unorm target.
    color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> scene: Scene;

@vertex
fn vs_main(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
    // Two triangles: (0,1,2) and (2,1,3) over corners (-1,-1) (1,-1) (-1,1) (1,1).
    var corners = array<vec2<f32>, 6>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>(1.0, -1.0),
        vec2<f32>(-1.0, 1.0),
        vec2<f32>(-1.0, 1.0),
        vec2<f32>(1.0, -1.0),
        vec2<f32>(1.0, 1.0),
    );
    let c = corners[index];
    let world = vec4<f32>(
        scene.quad.x + c.x * scene.quad.w,
        0.0,
        scene.quad.z + c.y * scene.quad.w,
        1.0,
    );
    return scene.view_proj * world;
}

@fragment
fn fs_main() -> @location(0) vec4<f32> {
    return scene.color;
}
