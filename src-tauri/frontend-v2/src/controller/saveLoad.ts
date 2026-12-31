/**
 * controller/saveLoad.ts — zapis i wczytanie gry w UI (R-CLAUDE-SESJA-AI-B2-B-20261221).
 *
 * Web (pin `07d2fbd72`, `gra/src/ui/gamePauseMenu.ts:199-200`): menu pauzy ma „Zapisz grę” i „Wczytaj grę”
 * (wczytanie wyszarzone bez zapisu). Rust: `{kind:'save_game'}` → odpowiedź `saveGame` (tekst JSON zapisu,
 * `bridge.rs:685`), `{kind:'load_game', save}` → nowa sesja z NOWYM `sessionGeneration` (`replaces_session`).
 *
 * Front nie interpretuje zapisu: trzyma tekst w pamięci (i, jeśli dostępny, w `localStorage` — jeden
 * „ostatni zapis”; sloty plikowe to osobny temat powłoki) i oddaje go silnikowi w `load_game`.
 * Każda akcja = dokładnie jedna komenda, bez ponowień; po wczytaniu `render_session` (format 2) dla NOWEJ
 * generacji sesji.
 */
import { decodeRenderSession } from '../rendering/renderPayload.ts';
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import type { EngineCommand } from './bridgeTypes.ts';
import { LocalizedError } from './localizedError.ts';

/** Klucz „ostatniego zapisu” w `localStorage` (tylko wygoda; brak magazynu nie psuje działania). */
export const LAST_SAVE_STORAGE_KEY = 'civ.frontend-v2.lastSave';

export interface SaveStore {
  get(): string | null;
  set(text: string): void;
}

/** Magazyn ostatniego zapisu: pamięć + opcjonalnie `Storage` (każdy dostęp w try/catch). */
export function createSaveStore(storage?: Pick<Storage, 'getItem' | 'setItem'> | null): SaveStore {
  let memory: string | null = null;
  return {
    get() {
      if (memory !== null) return memory;
      try {
        const stored = storage?.getItem(LAST_SAVE_STORAGE_KEY);
        if (typeof stored === 'string' && stored.length > 0) memory = stored;
      } catch { /* magazyn niedostępny — zostaje pamięć */ }
      return memory;
    },
    set(text) {
      memory = text;
      try { storage?.setItem(LAST_SAVE_STORAGE_KEY, text); } catch { /* przepełniony/zablokowany magazyn */ }
    },
  };
}

type SendResult = { result: { state?: unknown }; sessionGeneration?: number; saveGame?: string };

export interface SaveLoadDeps {
  send: (command: EngineCommand) => Promise<SendResult>;
  renderSession: (sessionGeneration: number) => Promise<unknown>;
  store: SaveStore;
}

export interface SaveOutcome { bytes: number }
export interface SavedGame<S> {
  text: string;
  /** The state the engine saved. */
  state: S;
}
export interface LoadOutcome<S> {
  state: S;
  rendered: RenderSessionSnapshot;
  sessionGeneration: number;
}

export class NoSaveError extends LocalizedError {
  readonly code = 'NO_SAVE';
  constructor() {
    super('There is no save to load.', 'err-load-no-save');
    this.name = 'NoSaveError';
  }
}

function isGeneration(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

/** Zapis/wczytanie: jedno wywołanie w locie naraz (kolejne kliknięcia dostają ten sam Promise). */
export function createSaveLoadActions(deps: SaveLoadDeps) {
  let inFlight: Promise<unknown> | null = null;
  const guard = <T>(make: () => Promise<T>): Promise<T> => {
    if (inFlight) return inFlight as Promise<T>;
    const promise = make();
    inFlight = promise;
    const clear = () => { if (inFlight === promise) inFlight = null; };
    promise.then(clear, clear);
    return promise;
  };
  /** One `save_game`; the text becomes the last save. */
  const takeSave = async <S>(): Promise<SavedGame<S>> => {
    const response = await deps.send({ kind: 'save_game' });
    const text = response.saveGame;
    if (typeof text !== 'string' || text.length === 0) {
      throw new LocalizedError('The engine returned a game-saving response without the save text; nothing was saved.', 'err-save-no-text');
    }
    deps.store.set(text);
    return { text, state: response.result?.state as S };
  };
  return {
    get busy(): boolean { return inFlight !== null; },
    hasSave(): boolean { return deps.store.get() !== null; },
    save(): Promise<SaveOutcome> {
      return guard(async () => ({ bytes: (await takeSave()).text.length }));
    },
    /** The save of the quick save key: like the web one it holds nothing up, so `busy` stays as it was. */
    snapshot: takeSave,
    /** `text` = the save of a slot; without it the last save. */
    load<S>(text?: string): Promise<LoadOutcome<S>> {
      return guard(async () => {
        const save = text ?? deps.store.get();
        if (save === null) throw new NoSaveError();
        const response = await deps.send({ kind: 'load_game', save });
        const state = response.result?.state;
        if (state === null || typeof state !== 'object') {
          throw new LocalizedError('The engine returned a game-loading response without state; the command is not sent again.', 'err-load-no-state');
        }
        const sessionGeneration = response.sessionGeneration;
        if (!isGeneration(sessionGeneration)) {
          throw new LocalizedError('The engine returned no session generation number after loading the game; the command is not sent again.',
            'err-load-no-generation');
        }
        const rendered = decodeRenderSession(await deps.renderSession(sessionGeneration));
        if (rendered === null || typeof rendered !== 'object' || rendered.sessionGeneration !== sessionGeneration) {
          throw new LocalizedError('The preview after loading the game returned a frame from another session generation.', 'err-load-frame');
        }
        return { state: state as S, rendered, sessionGeneration };
      });
    },
  };
}
