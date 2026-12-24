/**
 * controller/foundFirstCity.ts — akcja „Załóż miasto” dla gracza bez miasta (R-CLAUDE-SESJA-AI-B2-A-20261221).
 *
 * Web (pin `07d2fbd72`, `gra/src/main.ts:16445-16530`, `tryFoundPlayerCityAt`): pierwsze miasto gracza
 * powstaje na heksie startowym (`playerStartHex`) albo na heksie wskazanym kliknięciem; po założeniu web
 * daje jednostki startowe, spawnuje rywali (AI / miasta-państwa) i odświeża mgłę oraz render. Rust robi to
 * w jednej komendzie `found_first_city` (`bridge.rs` `FoundFirstCity`); front tylko ją wysyła (jedno
 * wywołanie, bez ponowień) i odświeża `render_session` (format 2) dla TEJ SAMEJ generacji sesji.
 *
 * Bez logiki gry: o dostępności akcji rozstrzyga stan z Rust (`startPlan` + brak miasta człowieka);
 * legalność pola (`canFoundCity`) sprawdza silnik i odrzuca komendę.
 */
import { decodeRenderSession } from '../rendering/renderPayload.ts';
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import type { EngineCommand, PositionDto } from './bridgeTypes.ts';
import { foundFirstCityCommand } from './bridgeTypes.ts';
import { LocalizedError } from './localizedError.ts';

/** `HUMAN_PLAYER_ID` w `playable.rs:46` — człowiek ma id 1, AI od 2. */
export const HUMAN_OWNER_ID = 1;

/** Fragment stanu sesji (`PlayableState`, camelCase), którego potrzebuje akcja. */
export interface FirstCityState {
  cities?: ReadonlyArray<{ ownerId?: unknown; name?: unknown; position?: unknown }> | null;
  startPlan?: { playerStartHex?: unknown; playerStartCityName?: unknown } | null;
}

export type FoundFirstCityAvailability =
  | { available: true; position: PositionDto; cityName: string }
  | { available: false; reason: string; reasonKey: string };

function isPosition(value: unknown): value is PositionDto {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return Number.isInteger(v.x) && Number.isInteger(v.y);
}

/** Miasto człowieka (pierwsze na liście), jeśli już istnieje. */
export function humanCityOf(state: FirstCityState): { name: string; position: PositionDto | null } | null {
  const city = (state.cities ?? []).find((c) => c.ownerId === HUMAN_OWNER_ID);
  if (!city) return null;
  return {
    name: typeof city.name === 'string' ? city.name : '',
    position: isPosition(city.position) ? city.position : null,
  };
}

/**
 * Akcja jest dostępna wyłącznie wtedy, gdy sesja ma plan startu, a człowiek nie ma jeszcze miasta
 * (web `isAwaitingFirstPlayerCity`, `main.ts:12882-12884`).
 */
export function foundFirstCityAvailability(state: FirstCityState | null | undefined): FoundFirstCityAvailability {
  if (!state) return { available: false, reason: 'There is no session state.', reasonKey: 'err-found-city-no-state' };
  if (humanCityOf(state)) return { available: false, reason: 'The player already has a city.', reasonKey: 'err-found-city-has-city' };
  const plan = state.startPlan;
  if (!plan || !isPosition(plan.playerStartHex)) {
    return { available: false, reason: 'The session has no start plan for the first city.', reasonKey: 'err-found-city-no-plan' };
  }
  const name = typeof plan.playerStartCityName === 'string' ? plan.playerStartCityName : '';
  return { available: true, position: plan.playerStartHex, cityName: name };
}

export class FoundFirstCityUnavailableError extends LocalizedError {
  readonly code = 'FOUND_FIRST_CITY_UNAVAILABLE';
  constructor(reason: string, reasonKey: string) {
    super(reason, reasonKey);
    this.name = 'FoundFirstCityUnavailableError';
  }
}

export interface FoundFirstCityDeps {
  /** `controller.send` — jedna koperta `engine_command`. */
  send: (command: EngineCommand) => Promise<{ result: { state?: unknown }; sessionGeneration?: number }>;
  /** `invoke('render_session', { sessionGeneration, format: 2 })`. */
  renderSession: (sessionGeneration: number) => Promise<unknown>;
}

export interface FoundFirstCityOutcome<S> {
  state: S;
  rendered: RenderSessionSnapshot;
  sessionGeneration: number;
}

/**
 * Tworzy akcję „Załóż miasto”. Jedno wywołanie w locie naraz: kolejne kliknięcia w trakcie zwracają
 * ten sam Promise (komenda nie jest wysyłana drugi raz). Po błędzie komendy nic nie jest ponawiane
 * automatycznie — kolejna próba to nowa, jawna akcja gracza.
 */
export function createFoundFirstCityAction(deps: FoundFirstCityDeps) {
  let inFlight: Promise<FoundFirstCityOutcome<unknown>> | null = null;
  return {
    get busy(): boolean { return inFlight !== null; },
    run<S extends FirstCityState>(
      state: S,
      sessionGeneration: number,
      position?: PositionDto,
    ): Promise<FoundFirstCityOutcome<S>> {
      if (inFlight) return inFlight as Promise<FoundFirstCityOutcome<S>>;
      const availability = foundFirstCityAvailability(state);
      if (!availability.available) {
        return Promise.reject(new FoundFirstCityUnavailableError(availability.reason, availability.reasonKey));
      }
      const promise = (async (): Promise<FoundFirstCityOutcome<S>> => {
        const response = await deps.send(foundFirstCityCommand(position));
        const nextState = response.result?.state;
        if (nextState === null || typeof nextState !== 'object') {
          throw new LocalizedError('The engine returned a response without state after founding the first city; the command is not sent again.',
            'err-found-city-no-response-state');
        }
        if (response.sessionGeneration !== sessionGeneration) {
          throw new LocalizedError('The response to founding the first city belongs to another session generation; the command is not sent again.',
            'err-found-city-generation');
        }
        const rendered = decodeRenderSession(await deps.renderSession(sessionGeneration));
        if (rendered === null || typeof rendered !== 'object' || rendered.sessionGeneration !== sessionGeneration) {
          throw new LocalizedError('The preview after founding the first city returned a frame from another session generation.',
            'err-found-city-frame');
        }
        return { state: nextState as S, rendered, sessionGeneration };
      })();
      inFlight = promise;
      const clear = () => { if (inFlight === promise) inFlight = null; };
      promise.then(clear, clear);
      return promise;
    },
  };
}
