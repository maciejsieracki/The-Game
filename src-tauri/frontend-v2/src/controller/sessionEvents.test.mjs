import assert from 'node:assert/strict';
import test from 'node:test';
import { createSessionEventTransport } from './sessionEvents.ts';

const EVENT_STATE_CHANGED = 'engine_state_changed';
const TAURI_ENGINE_COMMAND = 'engine_command';

function createFakeTransport({ holdCreates = false } = {}) {
  const listeners = new Set();
  const calls = [];
  const releases = new Map();
  const callWaiters = [];
  const transport = {
    source: 'TAURI',
    invoke: async (_command, args) => {
      const request = args.request;
      calls.push(request);
      for (let index = callWaiters.length - 1; index >= 0; index -= 1) {
        if (calls.length >= callWaiters[index].count) callWaiters.splice(index, 1)[0].resolve();
      }
      const response = {
        contractVersion: 1,
        requestId: request.requestId,
        result: { kind: 'state', state: { sessionId: request.command.kind === 'create_session' ? 'same-session-id' : request.requestId } },
      };
      if (holdCreates && request.command.kind === 'create_session') {
        return new Promise((resolve, reject) => {
          releases.set(request.requestId, {
            resolve: () => resolve(response),
            reject,
          });
        });
      }
      return response;
    },
    listen: async (_event, handler) => {
      listeners.add(handler);
      return () => listeners.delete(handler);
    },
  };
  return {
    transport,
    calls,
    waitForCallCount(count) {
      if (calls.length >= count) return Promise.resolve();
      return new Promise((resolve) => callWaiters.push({ count, resolve }));
    },
    emit(requestId, sessionId) {
      for (const listener of listeners) listener({
        kind: 'state_changed', contractVersion: 1, requestId, state: { sessionId },
      });
    },
    releaseCreate(requestId) {
      const release = releases.get(requestId);
      releases.delete(requestId);
      release?.resolve();
    },
    rejectCreate(requestId, error) {
      const release = releases.get(requestId);
      releases.delete(requestId);
      release?.reject(error);
    },
  };
}

function request(requestId, kind) {
  const command = kind === 'create_session'
    ? { kind, params: { civId: 'rzymianie', civName: 'Rzymianie', seed: 42 } }
    : { kind };
  return { contractVersion: 1, requestId, command };
}

test('rejects concurrent B as busy, then accepts an explicit B and routes events with repeated sessionId', async () => {
  const fake = createFakeTransport({ holdCreates: true });
  const transport = createSessionEventTransport(fake.transport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });
  let displayedSessionId = 'initial';
  let mapFrameRefreshes = 0;
  await transport.listen(EVENT_STATE_CHANGED, (event) => {
    displayedSessionId = event.state.sessionId;
    mapFrameRefreshes += 1;
  });

  const requestA = request('session-a-create', 'create_session');
  const requestB = request('session-b-create', 'create_session');
  assert.notEqual(requestA.requestId, requestB.requestId);
  assert.deepEqual(requestA.command.params, requestB.command.params, 'A and B use identical civilization and normalized seed');
  const startA = transport.invoke(TAURI_ENGINE_COMMAND, { request: requestA });
  const startB = transport.invoke(TAURI_ENGINE_COMMAND, { request: requestB });
  await fake.waitForCallCount(1);
  await assert.rejects(startB, (error) => {
    assert.equal(error.code, 'CREATE_SESSION_BUSY');
    assert.equal(error.state, 'busy');
    return true;
  });
  assert.equal(fake.calls.length, 1, 'busy B never reaches the base invoke');

  fake.emit('session-a-create', 'same-session-id');
  fake.releaseCreate('session-a-create');
  const responseA = await startA;
  assert.equal(responseA.requestId, 'session-a-create');
  assert.equal(displayedSessionId, 'same-session-id');
  assert.equal(mapFrameRefreshes, 1);

  const explicitB = transport.invoke(TAURI_ENGINE_COMMAND, { request: requestB });
  await fake.waitForCallCount(2);
  assert.equal(fake.calls[1].requestId, 'session-b-create');

  fake.emit('session-b-create', 'same-session-id');
  assert.equal(mapFrameRefreshes, 1, 'early B event waits for B response');
  fake.releaseCreate('session-b-create');
  const responseB = await explicitB;
  assert.equal(responseB.requestId, 'session-b-create');
  assert.equal(displayedSessionId, 'same-session-id', 'B early event is delivered after B acceptance');
  assert.equal(mapFrameRefreshes, 2);

  fake.emit('session-a-create', 'same-session-id');
  assert.equal(displayedSessionId, 'same-session-id');
  assert.equal(mapFrameRefreshes, 2, 'late A event is rejected even when its sessionId matches');

  await transport.invoke(TAURI_ENGINE_COMMAND, { request: request('session-b-turn', 'advance_turn') });
  fake.emit('session-b-turn', 'same-session-id');
  assert.equal(displayedSessionId, 'same-session-id');
  assert.equal(mapFrameRefreshes, 3, 'current-session events continue to reach the view');
});

test('a rejected A is not retried and an explicit B succeeds after A settles', async () => {
  const fake = createFakeTransport({ holdCreates: true });
  const transport = createSessionEventTransport(fake.transport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });

  const startA = transport.invoke(TAURI_ENGINE_COMMAND, { request: request('failed-a-create', 'create_session') });
  const startB = transport.invoke(TAURI_ENGINE_COMMAND, { request: request('busy-b-create', 'create_session') });
  await fake.waitForCallCount(1);
  await assert.rejects(startB, { code: 'CREATE_SESSION_BUSY', state: 'busy' });
  assert.deepEqual(fake.calls.map((call) => call.requestId), ['failed-a-create'], 'busy B is not sent');

  fake.rejectCreate('failed-a-create', new Error('create A rejected'));
  await assert.rejects(startA, /create A rejected/);

  const explicitB = transport.invoke(TAURI_ENGINE_COMMAND, { request: request('explicit-b-create', 'create_session') });
  await fake.waitForCallCount(2);
  assert.deepEqual(fake.calls.map((call) => call.requestId), ['failed-a-create', 'explicit-b-create']);
  fake.releaseCreate('explicit-b-create');
  const responseB = await explicitB;
  assert.equal(responseB.requestId, 'explicit-b-create');
  assert.equal(fake.calls.filter((call) => call.requestId === 'failed-a-create').length, 1, 'A was not retried');
});

test('buffers an early CreateSession event until invoke accepts the start', async () => {
  const fake = createFakeTransport({ holdCreates: true });
  const transport = createSessionEventTransport(fake.transport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });
  let displayedSessionId = 'initial';
  await transport.listen(EVENT_STATE_CHANGED, (event) => { displayedSessionId = event.state.sessionId; });

  const startPromise = transport.invoke(TAURI_ENGINE_COMMAND, { request: request('early-create', 'create_session') });
  await fake.waitForCallCount(1);
  fake.emit('early-create', 'new-session');
  assert.equal(displayedSessionId, 'initial', 'early event waits for successful CreateSession response');
  fake.releaseCreate('early-create');
  const response = await startPromise;
  assert.equal(response.requestId, 'early-create', 'ordinary start resolves without waiting on the event handler');
  assert.equal(displayedSessionId, 'new-session', 'buffered event is delivered after acceptance');
});
