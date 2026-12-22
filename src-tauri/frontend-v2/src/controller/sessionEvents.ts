import type { StateChangedEvent } from './commands.ts';
import type { Transport, Unlisten } from './transport.ts';

interface TrackedEventRequest {
  sessionGeneration: number | null;
  pendingCreate: boolean;
}

class CreateSessionBusyError extends Error {
  readonly code = 'CREATE_SESSION_BUSY';
  readonly state = 'busy';

  constructor() {
    super('A create_session invocation is already in flight');
    this.name = 'CreateSessionBusyError';
  }
}

class SessionGenerationRequiredError extends Error {
  readonly code = 'SESSION_GENERATION_REQUIRED';

  constructor(command: string) {
    super(`${command} requires the sessionGeneration from a successful Rust session response`);
    this.name = 'SessionGenerationRequiredError';
  }
}

class StaleSessionResponseError extends Error {
  readonly code = 'STALE_SESSION_RESPONSE';

  constructor(command: string) {
    super(`${command} response belongs to a missing, stale, or different sessionGeneration`);
    this.name = 'StaleSessionResponseError';
  }
}

const COMMANDS_WITHOUT_STATE_EVENT = new Set([
  'get_state', 'get_tile_yield', 'get_render_layers', 'get_render_map', 'get_render_frame', 'save_game',
  'start_siege_storm', 'step_siege_battle', 'skip_siege_battle', 'abort_siege_battle',
  'set_siege_battle_speed',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSessionGeneration(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

/**
 * Prevent events from an earlier CreateSession generation from reaching the current UI.
 * CreateSession events may be delivered before invoke resolves, so keep those events until
 * the corresponding request is accepted.
 */
export function createSessionEventTransport(
  transport: Transport,
  channels: { commandName: string; eventName: string },
): Transport {
  let activeSessionGeneration: number | null = null;
  const requests = new Map<string, TrackedEventRequest>();
  const pendingEvents: StateChangedEvent<unknown>[] = [];
  const subscribers = new Set<(event: StateChangedEvent<unknown>) => void>();
  let stateListenerPromise: Promise<Unlisten> | null = null;
  let stateUnlisten: Unlisten | null = null;
  let createSessionInFlight = false;

  const notify = (event: StateChangedEvent<unknown>) => {
    for (const subscriber of subscribers) subscriber(event);
  };

  const routeEvent = (payload: StateChangedEvent<unknown>) => {
    if (!isRecord(payload) || payload.kind !== 'state_changed' || typeof payload.requestId !== 'string') return;
    const tracked = requests.get(payload.requestId);
    if (!tracked) return;
    if (!isSessionGeneration(payload.sessionGeneration)) return;
    if (tracked.pendingCreate) {
      pendingEvents.push(payload);
      return;
    }
    requests.delete(payload.requestId);
    if (tracked.sessionGeneration === payload.sessionGeneration
      && tracked.sessionGeneration === activeSessionGeneration) notify(payload);
  };

  const ensureStateListener = async (): Promise<Unlisten> => {
    if (!stateListenerPromise) {
      stateListenerPromise = transport.listen<StateChangedEvent<unknown>>(channels.eventName, routeEvent);
    }
    const registration = stateListenerPromise;
    try {
      stateUnlisten = await registration;
      return stateUnlisten;
    } catch (error) {
      // Clear only the failed registration. Another caller may already have
      // installed a newer Promise after this one rejected.
      if (stateListenerPromise === registration) stateListenerPromise = null;
      throw error;
    }
  };

  return {
    source: transport.source,
    async invoke<T>(command: string, args: Readonly<Record<string, unknown>>): Promise<T> {
      if (command !== channels.commandName || !isRecord(args) || !isRecord(args.request)) {
        return transport.invoke<T>(command, args);
      }
      const requestId = args.request.requestId;
      const engineCommand = args.request.command;
      if (typeof requestId !== 'string' || !isRecord(engineCommand) || typeof engineCommand.kind !== 'string') {
        return transport.invoke<T>(command, args);
      }

      // Zawężenie `typeof kind === 'string'` nie przeżywa domknięć (invokeTracked) — stały string.
      const commandKind: string = engineCommand.kind;
      const isCreateSession = commandKind === 'create_session';
      const needsSessionGeneration = commandKind === 'get_render_map' || commandKind === 'get_render_frame';
      if (isCreateSession && createSessionInFlight) throw new CreateSessionBusyError();
      const requestSessionGeneration = activeSessionGeneration;
      if (needsSessionGeneration && requestSessionGeneration === null) {
        throw new SessionGenerationRequiredError(engineCommand.kind);
      }
      if (isCreateSession) createSessionInFlight = true;

      const sessionGeneration = isCreateSession ? null : requestSessionGeneration;
      if (isCreateSession || !COMMANDS_WITHOUT_STATE_EVENT.has(engineCommand.kind)) {
        requests.set(requestId, { sessionGeneration, pendingCreate: isCreateSession });
      }

      const invokeArgs = needsSessionGeneration
        ? {
          ...args,
          request: { ...args.request, sessionGeneration: requestSessionGeneration },
        }
        : args;

      const invokeTracked = async (): Promise<T> => {
        try {
          const response = await transport.invoke<T>(command, invokeArgs);
          if (isCreateSession) {
            if (!isRecord(response) || response.requestId !== requestId || !isSessionGeneration(response.sessionGeneration)) {
              // CreateSession may already have mutated Rust. Without its authentic token the
              // client must fail closed; never invent a generation or repeat the mutation.
              activeSessionGeneration = null;
              throw new StaleSessionResponseError('create_session');
            }
            activeSessionGeneration = response.sessionGeneration;
            const acceptedRequest = requests.get(requestId);
            if (acceptedRequest) {
              acceptedRequest.sessionGeneration = response.sessionGeneration;
              acceptedRequest.pendingCreate = false;
            }
            for (const [id, tracked] of requests) {
              if (tracked.pendingCreate) continue;
              if (tracked.sessionGeneration !== activeSessionGeneration) requests.delete(id);
            }
            const queued = pendingEvents.splice(0);
            for (const event of queued) {
              const tracked = requests.get(event.requestId);
              if (tracked?.pendingCreate) pendingEvents.push(event);
              else if (tracked?.sessionGeneration === activeSessionGeneration) routeEvent(event);
              else if (tracked) requests.delete(event.requestId);
            }
          } else if (needsSessionGeneration) {
            if (!isRecord(response)
              || response.requestId !== requestId
              || response.sessionGeneration !== requestSessionGeneration
              || activeSessionGeneration !== requestSessionGeneration) {
              throw new StaleSessionResponseError(commandKind);
            }
          }
          return response;
        } catch (error) {
          if (isCreateSession) {
            requests.delete(requestId);
            for (let index = pendingEvents.length - 1; index >= 0; index -= 1) {
              if (pendingEvents[index]?.requestId === requestId) pendingEvents.splice(index, 1);
            }
          } else {
            requests.delete(requestId);
          }
          throw error;
        } finally {
          if (isCreateSession) createSessionInFlight = false;
        }
      };

      if (!isCreateSession) return invokeTracked();
      return invokeTracked();
    },
    async listen<T>(event: string, handler: (payload: T) => void): Promise<Unlisten> {
      if (event !== channels.eventName) return transport.listen(event, handler);
      const subscriber = handler as (payload: StateChangedEvent<unknown>) => void;
      subscribers.add(subscriber);
      let unlisten: Unlisten;
      try {
        unlisten = await ensureStateListener();
      } catch (error) {
        subscribers.delete(subscriber);
        throw error;
      }
      let subscribed = true;
      return () => {
        if (!subscribed) return;
        subscribed = false;
        subscribers.delete(subscriber);
        if (subscribers.size === 0) {
          unlisten();
          stateUnlisten = null;
          stateListenerPromise = null;
        }
      };
    },
  };
}
