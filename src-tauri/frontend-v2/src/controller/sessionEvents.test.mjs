import assert from 'node:assert/strict';
import test from 'node:test';
import { createSessionEventTransport } from './sessionEvents.ts';

const EVENT_STATE_CHANGED = 'engine_state_changed';
const TAURI_ENGINE_COMMAND = 'engine_command';

function createFakeTransport({ holdCreates = false, holdRenderReads = false, rejectFirstListen = false, omitCreateGeneration = false } = {}) {
  const listeners = new Set();
  const calls = [];
  const releases = new Map();
  const callWaiters = [];
  const requestGenerations = new Map();
  let nextSessionGeneration = 0;
  let activeSessionGeneration = null;
  let listenCalls = 0;
  const transport = {
    source: 'TAURI',
    invoke: async (_command, args) => {
      const request = args.request;
      calls.push(request);
      for (let index = callWaiters.length - 1; index >= 0; index -= 1) {
        if (calls.length >= callWaiters[index].count) callWaiters.splice(index, 1)[0].resolve();
      }
      const kind = request.command.kind;
      let sessionGeneration;
      if (kind === 'create_session') {
        sessionGeneration = ++nextSessionGeneration;
        activeSessionGeneration = sessionGeneration;
        requestGenerations.set(request.requestId, sessionGeneration);
      } else if (kind === 'get_render_map' || kind === 'get_render_frame') {
        sessionGeneration = request.sessionGeneration;
      } else {
        sessionGeneration = activeSessionGeneration;
        requestGenerations.set(request.requestId, sessionGeneration);
      }
      const response = {
        contractVersion: 1,
        requestId: request.requestId,
        ...(kind === 'create_session' && omitCreateGeneration ? {} : sessionGeneration === null || sessionGeneration === undefined ? {} : { sessionGeneration }),
        result: kind === 'get_render_map'
          ? { kind: 'render_map', map: { token: sessionGeneration } }
          : kind === 'get_render_frame'
            ? { kind: 'render_frame', frame: { token: sessionGeneration } }
            : { kind: 'state', state: { sessionId: kind === 'create_session' ? 'same-session-id' : request.requestId } },
      };
      if (holdCreates && request.command.kind === 'create_session') {
        return new Promise((resolve, reject) => {
          releases.set(request.requestId, {
            resolve: () => resolve(response),
            reject,
          });
        });
      }
      if (holdRenderReads && (kind === 'get_render_map' || kind === 'get_render_frame')) {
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
      listenCalls += 1;
      if (rejectFirstListen && listenCalls === 1) throw new Error('listen failed');
      listeners.add(handler);
      return () => listeners.delete(handler);
    },
  };
  return {
    transport,
    calls,
    get listenCalls() { return listenCalls; },
    get activeListenerCount() { return listeners.size; },
    waitForCallCount(count) {
      if (calls.length >= count) return Promise.resolve();
      return new Promise((resolve) => callWaiters.push({ count, resolve }));
    },
    emit(requestId, sessionId) {
      for (const listener of listeners) listener({
        kind: 'state_changed', contractVersion: 1, requestId, state: { sessionId },
        sessionGeneration: requestGenerations.get(requestId) ?? activeSessionGeneration,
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
    releaseRead(requestId) {
      const release = releases.get(requestId);
      releases.delete(requestId);
      release?.resolve();
    },
  };
}

function request(requestId, kind) {
  const command = kind === 'create_session'
    ? { kind, params: { civId: 'rzymianie', civName: 'Rzymianie', seed: 42 } }
    : { kind };
  return { contractVersion: 1, requestId, command };
}

test('a rejected state listener registration can be explicitly retried and cleaned up', async () => {
  const fake = createFakeTransport({ rejectFirstListen: true });
  const transport = createSessionEventTransport(fake.transport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });
  let deliveries = 0;
  const handler = () => { deliveries += 1; };

  await assert.rejects(transport.listen(EVENT_STATE_CHANGED, handler), /listen failed/);
  assert.equal(fake.listenCalls, 1);
  assert.equal(fake.activeListenerCount, 0);

  const unlisten = await transport.listen(EVENT_STATE_CHANGED, handler);
  assert.equal(fake.listenCalls, 2, 'the next explicit listen performs one fresh registration');
  assert.equal(fake.activeListenerCount, 1);

  await transport.invoke(TAURI_ENGINE_COMMAND, { request: request('listener-retry-create', 'create_session') });
  await transport.invoke(TAURI_ENGINE_COMMAND, { request: request('listener-retry-turn', 'advance_turn') });
  fake.emit('listener-retry-turn', 'session-1');
  assert.equal(deliveries, 1, 'event is delivered exactly once');

  unlisten();
  assert.equal(fake.activeListenerCount, 0, 'cleanup removes the underlying listener');
  fake.emit('listener-retry-turn', 'session-1');
  assert.equal(deliveries, 1, 'cleaned-up subscriber receives no later events');
});

test('concurrent listens share a rejected registration and a later explicit listen registers once', async () => {
  let rejectRegistration;
  let registrationCalls = 0;
  let underlyingUnlistenCalls = 0;
  let registeredHandler;
  const firstRegistration = new Promise((_resolve, reject) => { rejectRegistration = reject; });
  const fake = {
    source: 'TAURI',
    invoke: async (_command, args) => ({
      contractVersion: 1,
      requestId: args.request.requestId,
      sessionGeneration: args.request.command.kind === 'create_session' ? 1 : undefined,
      result: { kind: 'state', state: { sessionId: 'session-1' } },
    }),
    listen: async (_event, handler) => {
      registrationCalls += 1;
      if (registrationCalls === 1) return firstRegistration;
      registeredHandler = handler;
      return () => { underlyingUnlistenCalls += 1; };
    },
  };
  const transport = createSessionEventTransport(fake, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });
  let deliveries = 0;
  const handler = () => { deliveries += 1; };

  const listenA = transport.listen(EVENT_STATE_CHANGED, handler);
  const listenB = transport.listen(EVENT_STATE_CHANGED, handler);
  assert.equal(registrationCalls, 1, 'concurrent subscribers share one pending registration');
  rejectRegistration(new Error('shared registration failed'));
  await assert.rejects(listenA, /shared registration failed/);
  await assert.rejects(listenB, /shared registration failed/);
  assert.equal(registrationCalls, 1);

  const unlisten = await transport.listen(EVENT_STATE_CHANGED, handler);
  assert.equal(registrationCalls, 2, 'one later explicit listen starts exactly one registration');
  await transport.invoke(TAURI_ENGINE_COMMAND, { request: request('shared-listen-create', 'create_session') });
  await transport.invoke(TAURI_ENGINE_COMMAND, { request: request('shared-listen-turn', 'advance_turn') });
  registeredHandler({
    kind: 'state_changed', contractVersion: 1, requestId: 'shared-listen-turn', state: { sessionId: 'session-1' },
    sessionGeneration: 1,
  });
  assert.equal(deliveries, 1, 'the event reaches the subscriber exactly once');

  unlisten();
  assert.equal(underlyingUnlistenCalls, 1, 'last-subscriber cleanup unlistens the transport once');
});

test('rejects concurrent B as busy, then accepts an explicit B and routes events with repeated sessionId', async () => {
  const fake = createFakeTransport({ holdCreates: true });
  const transport = createSessionEventTransport(fake.transport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });
  let displayedSessionId = 'initial';
  let displayedGeneration = null;
  let mapFrameRefreshes = 0;
  await transport.listen(EVENT_STATE_CHANGED, (event) => {
    displayedSessionId = event.state.sessionId;
    displayedGeneration = event.sessionGeneration;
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
  assert.equal(displayedGeneration, responseA.sessionGeneration, 'accepted state event carries the authentic Rust generation');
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
  assert.equal(displayedGeneration, responseB.sessionGeneration, 'new session event updates client state with Rust generation');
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

test('renderer reads require and carry the Rust sessionGeneration; delayed old responses are rejected', async () => {
  const fake = createFakeTransport({ holdRenderReads: true });
  const transport = createSessionEventTransport(fake.transport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });

  await assert.rejects(
    transport.invoke(TAURI_ENGINE_COMMAND, { request: request('map-without-session', 'get_render_map') }),
    (error) => error.code === 'SESSION_GENERATION_REQUIRED',
  );
  await assert.rejects(
    transport.invoke(TAURI_ENGINE_COMMAND, { request: request('frame-without-session', 'get_render_frame') }),
    (error) => error.code === 'SESSION_GENERATION_REQUIRED',
  );
  assert.equal(fake.calls.length, 0, 'missing-generation renderer commands never reach Tauri invoke');

  const createdA = await transport.invoke(TAURI_ENGINE_COMMAND, { request: request('render-session-a', 'create_session') });
  const generationA = createdA.sessionGeneration;
  assert.equal(typeof generationA, 'number');
  assert.equal(fake.calls[0].sessionGeneration, undefined, 'CreateSession does not guess or send a generation');

  const delayedMapA = transport.invoke(TAURI_ENGINE_COMMAND, { request: request('delayed-map-a', 'get_render_map') });
  await fake.waitForCallCount(2);
  assert.equal(fake.calls[1].sessionGeneration, generationA, 'the transport copies the authentic generation into the actual invoke envelope');
  assert.equal(JSON.parse(JSON.stringify(fake.calls[1])).sessionGeneration, generationA, 'camelCase JSON retains sessionGeneration');

  const createdB = await transport.invoke(TAURI_ENGINE_COMMAND, { request: request('render-session-b', 'create_session') });
  const generationB = createdB.sessionGeneration;
  assert.notEqual(generationB, generationA, 'Rust generation differs from requestId and prior session token');
  fake.releaseRead('delayed-map-a');
  await assert.rejects(delayedMapA, (error) => error.code === 'STALE_SESSION_RESPONSE');

  const pendingFrameB = transport.invoke(TAURI_ENGINE_COMMAND, { request: request('frame-session-b', 'get_render_frame') });
  await fake.waitForCallCount(4);
  fake.releaseRead('frame-session-b');
  const frameB = await pendingFrameB;
  assert.equal(fake.calls.at(-1).sessionGeneration, generationB);
  assert.equal(frameB.sessionGeneration, generationB);
});

test('CreateSession without an authentic generation fails closed and never enables renderer reads', async () => {
  const fake = createFakeTransport({ omitCreateGeneration: true });
  const transport = createSessionEventTransport(fake.transport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });

  await assert.rejects(
    transport.invoke(TAURI_ENGINE_COMMAND, { request: request('create-without-generation', 'create_session') }),
    (error) => error.code === 'STALE_SESSION_RESPONSE',
  );
  await assert.rejects(
    transport.invoke(TAURI_ENGINE_COMMAND, { request: request('map-after-missing-generation', 'get_render_map') }),
    (error) => error.code === 'SESSION_GENERATION_REQUIRED',
  );
  assert.deepEqual(fake.calls.map((call) => call.command.kind), ['create_session']);
});
