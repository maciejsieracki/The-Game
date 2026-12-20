import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
const start = source.indexOf('function shouldPresentRenderResult(');
const end = source.indexOf('\nfunction node<', start);
assert.notEqual(start, -1, 'main.ts must define the tested presentation gate');
assert.notEqual(end, -1, 'presentation gate must remain before the DOM helpers');
// main.ts to TypeScript (typy parametrów) — wycinek funkcji transpilowany do JS przed `Function`.
const gateJs = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const shouldPresentRenderResult = Function(
  `${gateJs}; return shouldPresentRenderResult;`,
)();
const onStart = source.indexOf('onStart: async (newGameParams) => {');
const currentAttemptUpdate = source.indexOf('latestStartAttempt = attempt;', onStart);
const createSessionCall = source.indexOf('await controller.send<SessionState>', onStart);
assert.notEqual(onStart, -1, 'main.ts must retain the ordinary Start callback');
assert.ok(currentAttemptUpdate > onStart && currentAttemptUpdate < createSessionCall,
  'a new attempt must supersede older renders before CreateSession is invoked');

test('a delayed prior start cannot present its otherwise valid old-generation result', () => {
  const generationA = 41;
  const generationB = 42;
  assert.equal(
    shouldPresentRenderResult(1, 2, generationA, { sessionGeneration: generationA }),
    false,
  );
  assert.equal(
    shouldPresentRenderResult(2, 2, generationB, { sessionGeneration: generationB }),
    true,
  );
});

test('a newly started B invalidates pending A before B receives its CreateSession response', () => {
  let nextAttempt = 0;
  let latestStartAttempt = 0;
  const attemptA = ++nextAttempt;
  latestStartAttempt = attemptA;
  // A has a valid CreateSession result and is awaiting render_session.
  const generationA = 51;
  const attemptB = ++nextAttempt;
  latestStartAttempt = attemptB;
  // B has begun CreateSession but has not received its response yet.
  assert.equal(
    shouldPresentRenderResult(attemptA, latestStartAttempt, generationA, {
      sessionGeneration: generationA,
    }),
    false,
  );
});

test('a current attempt rejects missing or mismatched generations', () => {
  assert.equal(shouldPresentRenderResult(3, 3, 43, {}), false);
  assert.equal(shouldPresentRenderResult(3, 3, 43, { sessionGeneration: 42 }), false);
  assert.equal(shouldPresentRenderResult(3, 3, 0, { sessionGeneration: 0 }), false);
});
