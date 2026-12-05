import type { StateChangedEvent } from './commands.ts';
import type { Transport, Unlisten } from './transport.ts';

interface TrackedEventRequest {
  sessionGeneration: number;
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

const COMMANDS_WITHOUT_STATE_EVENT = new Set([
  'get_state', 'get_render_layers', 'get_render_map', 'get_render_frame', 'save_game',
  'start_siege_storm', 'step_siege_battle', 'skip_siege_battle', 'abort_siege_battle',
  'set_siege_battle_speed',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
  let nextGeneration = 0;
  let activeGeneration = 0;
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
    if (tracked.pendingCreate) {
      pendingEvents.push(payload);
      return;
    }
    requests.delete(payload.requestId);
    if (tracked.sessionGeneration === activeGeneration) notify(payload);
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

      const isCreateSession = engineCommand.kind === 'create_session';
      if (isCreateSession && createSessionInFlight) throw new CreateSessionBusyError();
      if (isCreateSession) createSessionInFlight = true;

      const sessionGeneration = isCreateSession ? ++nextGeneration : activeGeneration;
      if (isCreateSession || !COMMANDS_WITHOUT_STATE_EVENT.has(engineCommand.kind)) {
        requests.set(requestId, { sessionGeneration, pendingCreate: isCreateSession });
      }

      const invokeTracked = async (): Promise<T> => {
        try {
          const response = await transport.invoke<T>(command, args);
          if (isCreateSession) {
            const acceptedRequest = requests.get(requestId);
            if (acceptedRequest) acceptedRequest.pendingCreate = false;
            // A later CreateSession request is the newer UI generation even if its
            // invoke Promise settles first. Never let an older response move us back.
            activeGeneration = Math.max(activeGeneration, sessionGeneration);
            for (const [id, tracked] of requests) {
              if (tracked.sessionGeneration === activeGeneration) tracked.pendingCreate = false;
              else if (tracked.sessionGeneration < activeGeneration && !tracked.pendingCreate) requests.delete(id);
            }
            const queued = pendingEvents.splice(0);
            for (const event of queued) {
              const tracked = requests.get(event.requestId);
              if (tracked?.pendingCreate) pendingEvents.push(event);
              else if (tracked?.sessionGeneration === activeGeneration) routeEvent(event);
              else if (tracked) requests.delete(event.requestId);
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
