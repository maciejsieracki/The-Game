// The reference rasteriser of the web frame per quality, in one place
// (R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223):
// - high: Mesa llvmpipe (ANGLE backend `gl-egl`) with MSAA 4x;
// - medium (any other value): SwiftShader, single-sampled.
// render-web.mjs launches Chromium accordingly and reads back what WebGL
// really runs on; compare.mjs refuses a frame of any other rasteriser. There is
// no fallback: a missing driver is a FAIL, never SwiftShader in high.
//
// Scenes with their own quality (R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-
// 20261223). One rule: the run quality picks the rasteriser, the quality the
// scene is drawn at picks the sample count (MSAA 4x only at `high`, as the web
// `antialias`, mapRenderStyle.ts `resolveRenderPreset`). The scenes that set
// `opts.renderQuality` in scene.json are listed here by name; a scene drawn at
// another quality than this list says is a FAIL, so a scene cannot leave MSAA
// (or enter it) on its own.
const SCENE_QUALITY = new Map([
  ['clouds_low', 'low'],
  ['clouds_medium', 'medium'],
  // The battle (R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224) reads no quality
  // setting: its renderer is `antialias: true` always (battleScene.ts:3413), as
  // the map is only at `high`.
  ['battle_field', 'high'],
  ['battle_desert', 'high'],
  ['battle_siege', 'high'],
  ['battle_field_near', 'high'],
  ['battle_units', 'high'],
  ['battle_units_siege', 'high'],
  ['battle_units_move', 'high'],
  ['battle_units_attack', 'high'],
  ['battle_breach_wall', 'high'],
  ['battle_breach_gate', 'high'],
  ['battle_breach_palisade', 'high'],
  ['battle_shots', 'high'],
  ['battle_shots_siege', 'high'],
  ['battle_orders', 'high'],
  ['battle_orders_preview', 'high'],
  ['battle_orders_target', 'high'],
  ['battle_towers_stone', 'high'],
  ['battle_towers_palisade', 'high'],
  ['battle_towers_destroyed', 'high'],
  ['battle_towers_volley', 'high'],
  ['battle_machines_strike', 'high'],
  ['battle_machines_recoil', 'high'],
  ['battle_deploy', 'high'],
  ['battle_deploy_hover', 'high'],
  ['battle_deploy_blocked', 'high'],
  ['battle_deploy_drag', 'high'],
  ['battle_deploy_def', 'high'],
]);

// Render quality `scene` must be drawn at in a run of `quality`.
export function drawnQuality(quality, scene) {
  return SCENE_QUALITY.get(scene) ?? (quality || 'medium');
}

export function expectedReference(quality, scene) {
  const samples = drawnQuality(quality, scene) === 'high' ? 4 : 0;
  return quality === 'high'
    ? { name: 'llvmpipe', angle: 'gl-egl', renderer: /llvmpipe/i, samples }
    : { name: 'SwiftShader', angle: 'swiftshader', renderer: /swiftshader/i, samples };
}

// `gl` = web-gl.json of render-web.mjs. Returns the list of problems ([] = the
// frame was drawn by the expected reference). `gl.renderQuality` = the option
// the page passed to `buildScene`.
export function referenceProblems(gl, quality, scene) {
  const want = expectedReference(quality, scene);
  if (!gl) return ['no WebGL read-back of the web frame'];
  const problems = [];
  if ((gl.quality || 'medium') !== (quality || 'medium')) {
    problems.push(`web frame rendered at quality ${gl.quality || 'medium'}, compared at ${quality || 'medium'}`);
  }
  const drawn = drawnQuality(quality, scene);
  if (gl.renderQuality !== drawn) {
    problems.push(`scene ${scene || '(unnamed)'} drawn at renderQuality ${gl.renderQuality}, expected ${drawn}`);
  }
  if (typeof gl.renderer !== 'string' || !want.renderer.test(gl.renderer)) {
    problems.push(`WebGL renderer is "${gl.renderer}", expected ${want.name}`);
  }
  if (gl.samples !== want.samples) {
    problems.push(`WebGL samples = ${gl.samples}, expected ${want.samples}`);
  }
  return problems;
}
