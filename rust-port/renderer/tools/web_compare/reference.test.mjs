// node --test tools/web_compare/reference.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { expectedReference, referenceProblems } from './reference.mjs';

const LLVMPIPE = 'ANGLE (Mesa, llvmpipe (LLVM 20.1.2, 256 bits), OpenGL ES 3.2)';
const SWIFTSHADER = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)';

test('backend per quality', () => {
  assert.equal(expectedReference('high').angle, 'gl-egl');
  assert.equal(expectedReference('medium').angle, 'swiftshader');
  assert.equal(expectedReference(undefined).angle, 'swiftshader');
});

test('high accepts only llvmpipe with 4 samples', () => {
  const gl = { quality: 'high', renderQuality: 'high', renderer: LLVMPIPE, samples: 4 };
  assert.deepEqual(referenceProblems(gl, 'high'), []);
  assert.equal(referenceProblems({ ...gl, renderer: SWIFTSHADER }, 'high').length, 1);
  assert.equal(referenceProblems({ ...gl, renderer: 'ANGLE (Intel, Mesa Intel UHD)' }, 'high').length, 1);
  assert.equal(referenceProblems({ ...gl, renderer: null }, 'high').length, 1);
  assert.equal(referenceProblems({ ...gl, samples: 0 }, 'high').length, 1);
  assert.equal(referenceProblems(null, 'high').length, 1);
});

test('medium accepts only single-sampled SwiftShader', () => {
  const gl = { quality: 'medium', renderQuality: 'medium', renderer: SWIFTSHADER, samples: 0 };
  assert.deepEqual(referenceProblems(gl, 'medium'), []);
  assert.deepEqual(referenceProblems(gl, undefined), []);
  assert.equal(referenceProblems({ ...gl, renderer: LLVMPIPE }, 'medium').length, 1);
  assert.equal(referenceProblems({ ...gl, samples: 4 }, 'medium').length, 1);
});

test('a medium frame is not a high reference', () => {
  assert.ok(referenceProblems({ quality: 'medium', renderQuality: 'high', renderer: LLVMPIPE, samples: 4 }, 'high').length > 0);
});

const OWN = [['clouds_low', 'low'], ['clouds_medium', 'medium']];

test('a scene with its own quality: llvmpipe without MSAA in high', () => {
  for (const [scene, renderQuality] of OWN) {
    const gl = { quality: 'high', renderQuality, renderer: LLVMPIPE, samples: 0 };
    assert.equal(expectedReference('high', scene).angle, 'gl-egl');
    assert.deepEqual(referenceProblems(gl, 'high', scene), []);
    // Drawn with MSAA, by another rasteriser, at another quality.
    assert.equal(referenceProblems({ ...gl, samples: 4 }, 'high', scene).length, 1);
    assert.equal(referenceProblems({ ...gl, renderer: SWIFTSHADER }, 'high', scene).length, 1);
    assert.equal(referenceProblems({ ...gl, renderer: null }, 'high', scene).length, 1);
    assert.equal(referenceProblems({ ...gl, renderQuality: 'high' }, 'high', scene).length, 1);
    assert.equal(referenceProblems({ ...gl, renderQuality: undefined }, 'high', scene).length, 1);
    assert.ok(referenceProblems({ ...gl, renderQuality: 'high', samples: 4 }, 'high', scene).length > 0);
    assert.equal(referenceProblems(null, 'high', scene).length, 1);
    // Medium run: SwiftShader, single-sampled, as every scene.
    const med = { ...gl, quality: 'medium', renderer: SWIFTSHADER };
    assert.deepEqual(referenceProblems(med, 'medium', scene), []);
    assert.equal(referenceProblems({ ...med, renderer: LLVMPIPE }, 'medium', scene).length, 1);
  }
});

test('no other scene leaves MSAA in high', () => {
  for (const scene of ['clouds', 'terrain', 'cities', 'fog_edge', 'constructor', '', undefined]) {
    const gl = { quality: 'high', renderQuality: 'high', renderer: LLVMPIPE, samples: 4 };
    assert.deepEqual(referenceProblems(gl, 'high', scene), []);
    assert.equal(referenceProblems({ ...gl, samples: 0 }, 'high', scene).length, 1);
    // Its scene.json asks for a lower quality by itself.
    for (const renderQuality of ['low', 'medium']) {
      assert.equal(referenceProblems({ ...gl, renderQuality, samples: 0 }, 'high', scene).length, 2);
    }
  }
});
