// The reference rasteriser of the web frame per quality, in one place
// (R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223):
// - high: Mesa llvmpipe (ANGLE backend `gl-egl`) with MSAA 4x;
// - medium (any other value): SwiftShader, single-sampled.
// render-web.mjs launches Chromium accordingly and reads back what WebGL
// really runs on; compare.mjs refuses a frame of any other rasteriser. There is
// no fallback: a missing driver is a FAIL, never SwiftShader in high.

export function expectedReference(quality) {
  return quality === 'high'
    ? { name: 'llvmpipe', angle: 'gl-egl', renderer: /llvmpipe/i, samples: 4 }
    : { name: 'SwiftShader', angle: 'swiftshader', renderer: /swiftshader/i, samples: 0 };
}

// `gl` = web-gl.json of render-web.mjs. Returns the list of problems ([] = the
// frame was drawn by the expected reference).
export function referenceProblems(gl, quality) {
  const want = expectedReference(quality);
  if (!gl) return ['no WebGL read-back of the web frame'];
  const problems = [];
  if ((gl.quality || 'medium') !== (quality || 'medium')) {
    problems.push(`web frame rendered at quality ${gl.quality || 'medium'}, compared at ${quality || 'medium'}`);
  }
  if (typeof gl.renderer !== 'string' || !want.renderer.test(gl.renderer)) {
    problems.push(`WebGL renderer is "${gl.renderer}", expected ${want.name}`);
  }
  if (gl.samples !== want.samples) {
    problems.push(`WebGL samples = ${gl.samples}, expected ${want.samples}`);
  }
  return problems;
}
