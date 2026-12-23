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
  const gl = { quality: 'high', renderer: LLVMPIPE, samples: 4 };
  assert.deepEqual(referenceProblems(gl, 'high'), []);
  assert.equal(referenceProblems({ ...gl, renderer: SWIFTSHADER }, 'high').length, 1);
  assert.equal(referenceProblems({ ...gl, renderer: 'ANGLE (Intel, Mesa Intel UHD)' }, 'high').length, 1);
  assert.equal(referenceProblems({ ...gl, renderer: null }, 'high').length, 1);
  assert.equal(referenceProblems({ ...gl, samples: 0 }, 'high').length, 1);
  assert.equal(referenceProblems(null, 'high').length, 1);
});

test('medium accepts only single-sampled SwiftShader', () => {
  const gl = { quality: 'medium', renderer: SWIFTSHADER, samples: 0 };
  assert.deepEqual(referenceProblems(gl, 'medium'), []);
  assert.deepEqual(referenceProblems(gl, undefined), []);
  assert.equal(referenceProblems({ ...gl, renderer: LLVMPIPE }, 'medium').length, 1);
  assert.equal(referenceProblems({ ...gl, samples: 4 }, 'medium').length, 1);
});

test('a medium frame is not a high reference', () => {
  assert.ok(referenceProblems({ quality: 'medium', renderer: LLVMPIPE, samples: 4 }, 'high').length > 0);
});
