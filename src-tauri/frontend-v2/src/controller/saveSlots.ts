/**
 * controller/saveSlots.ts — usługa slotów zapisu dla `saveLoadDialog.ts` (P5.2).
 *
 * Zastępuje importy `game/save.ts` (`listSaves`, `loadSaveSlotMeta`, `loadFromLocal`, `deleteLocal`,
 * `getLastPlayedSlotId`, `isIdbAvailable`, `uniqueSlotIdFromLabel`, `FSA_SLOT_PREFIX`) i
 * `game/fsa-autosave.ts` (`listFsaAutosaveFiles`, `loadFsaAutosaveFile`) — klasa IO/M z P5-0 §7.
 * Docelowo komendy powłoki P2-5 §2.10 (`list_saves`, `delete_save`; proponowane `allocate_save_slot`),
 * Tauri adapter: `createTauriSaveSlotsService` (R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224, commands in
 * `src-tauri/src/save_slots.rs`). The MOCK fixture (`mock.ts`) stays for previews and tests.
 */
import type { SaveSlotMetaDto, SaveSlotsDto, SlotId } from '../viewmodel/types';
// Typed against `commands.ts`; type-only imports keep this module loadable by `node --test`.
import type { TAURI_ALLOCATE_SAVE_SLOT, TAURI_DELETE_SAVE, TAURI_LIST_SAVES, TAURI_READ_SAVE, TAURI_SET_LAST_PLAYED, TAURI_WRITE_SAVE } from './commands.ts';
import type { Transport } from './transport.ts';
import { LocalizedError } from './localizedError.ts';

export interface SaveSlotsService {
  /** Etykieta źródła (MOCK / TAURI). */
  readonly source: 'MOCK' | 'TAURI';
  /** Sloty lokalne + zapisy z dysku + ostatnio grany + dostępność magazynu (`list_saves`). */
  list(): Promise<SaveSlotsDto>;
  /** Usuń zapis lokalny (`delete_save`). */
  delete(slot: SlotId): Promise<void>;
  /**
   * Nowy, unikalny identyfikator slotu dla etykiety — nadaje powłoka (P5-0 §6.15; web:
   * `uniqueSlotIdFromLabel`, `game/save.ts:1088`).
   */
  allocateSlotId(label: string): Promise<SlotId>;
}

/** Full service of the Tauri shell: also writes, reads and remembers the last played slot. */
export interface SaveSlotsStorage extends SaveSlotsService {
  readonly source: 'TAURI';
  /**
   * Stores the save text in a slot with its label (`write_save`); the time of the save is the
   * injected clock's `toISOString()`, as the web takes it from `new Date()` (`main.ts:37183`).
   * Returns the new meta header.
   */
  write(slot: SlotId, content: string, label: string): Promise<SaveSlotMetaDto>;
  /** Returns the save text of a slot exactly as stored (`read_save`). */
  read(slot: SlotId): Promise<string>;
  /** Remembers the last played slot (`set_last_played`); the slot must hold a save. */
  setLastPlayed(slot: SlotId): Promise<void>;
}

let current: SaveSlotsService | null = null;

export function installSaveSlotsService(service: SaveSlotsService): void {
  current = service;
}

export function saveSlotsService(): SaveSlotsService {
  if (current === null) {
    throw new Error('frontend-v2: SaveSlotsService nie zainstalowany (installSaveSlotsService przed otwarciem dialogu zapisu)');
  }
  return current;
}

// ─── Tauri adapter ───────────────────────────────────────────────────────────

const LIST_COMMAND: typeof TAURI_LIST_SAVES = 'list_saves';
const WRITE_COMMAND: typeof TAURI_WRITE_SAVE = 'write_save';
const READ_COMMAND: typeof TAURI_READ_SAVE = 'read_save';
const DELETE_COMMAND: typeof TAURI_DELETE_SAVE = 'delete_save';
const ALLOCATE_COMMAND: typeof TAURI_ALLOCATE_SAVE_SLOT = 'allocate_save_slot';
const SET_LAST_PLAYED_COMMAND: typeof TAURI_SET_LAST_PLAYED = 'set_last_played';

const BAD_RESPONSE_KEY = 'err-save-slots-bad-response';
const UNKNOWN_ERROR_KEY = 'err-save-slots-unknown';

/** Error codes of `SaveSlotError` (`save_slots.rs`) mapped to player text keys. */
const ERROR_KEYS = new Map<string, string>([
  ['invalid_slot', 'err-save-slots-invalid-slot'],
  ['not_found', 'err-save-slots-not-found'],
  ['corrupt', 'err-save-slots-corrupt'],
  ['invalid_content', 'err-save-slots-invalid-content'],
  ['invalid_meta', 'err-save-slots-invalid-meta'],
  ['forbidden_window', 'err-save-slots-forbidden-window'],
  ['permission_denied', 'err-save-slots-permission-denied'],
  ['io', 'err-save-slots-io'],
]);

/**
 * Tauri rejects with the serialized `SaveSlotError` (`{ code, message }`), not with an `Error`.
 * The message is the English log text; the code selects the player text.
 */
function commandError(error: unknown): LocalizedError {
  if (error instanceof LocalizedError) return error;
  const record = error !== null && typeof error === 'object' ? (error as Record<string, unknown>) : null;
  const message = typeof record?.message === 'string' && record.message !== '' ? record.message : String(error);
  const key = typeof record?.code === 'string' ? ERROR_KEYS.get(record.code) : undefined;
  return new LocalizedError(message, key ?? UNKNOWN_ERROR_KEY);
}

function badResponse(what: string): LocalizedError {
  return new LocalizedError(`Save slots: unexpected reply to ${what} from the shell.`, BAD_RESPONSE_KEY);
}

function asRecord(value: unknown, what: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw badResponse(what);
  return value as Record<string, unknown>;
}

function asText(value: unknown, what: string): string {
  if (typeof value !== 'string') throw badResponse(what);
  return value;
}

function asCount(value: unknown, what: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw badResponse(what);
  return value;
}

function asFlag(value: unknown, what: string): boolean {
  if (typeof value !== 'boolean') throw badResponse(what);
  return value;
}

function asArray(value: unknown, what: string): unknown[] {
  if (!Array.isArray(value)) throw badResponse(what);
  return value;
}

/** Copies exactly the fields of `SaveSlotMetaDto`; anything else in the reply is dropped. */
function decodeSlotMeta(value: unknown, what: string): SaveSlotMetaDto {
  const r = asRecord(value, what);
  return {
    slotId: asText(r.slotId, what),
    label: asText(r.label, what),
    tura: asCount(r.tura, what),
    savedAt: asText(r.savedAt, what),
    mapSize: asText(r.mapSize, what),
    worldType: asText(r.worldType, what),
    civId: asText(r.civId, what),
    unitsCount: asCount(r.unitsCount, what),
    citiesCount: asCount(r.citiesCount, what),
    seed: asCount(r.seed, what),
    saveOrigin: asText(r.saveOrigin, what),
  };
}

function decodeSaveSlots(value: unknown): SaveSlotsDto {
  const r = asRecord(value, 'list');
  return {
    slots: asArray(r.slots, 'list').map((entry) => decodeSlotMeta(entry, 'list')),
    lastPlayed: r.lastPlayed === null ? null : asText(r.lastPlayed, 'list'),
    autosaves: asArray(r.autosaves, 'list').map((entry) => decodeSlotMeta(entry, 'list')),
    storageAvailable: asFlag(r.storageAvailable, 'list'),
    diskSlotPrefix: asText(r.diskSlotPrefix, 'list'),
  };
}

function decodeNewSlotId(value: unknown): SlotId {
  const id = asText(value, 'allocate');
  if (id === '') throw badResponse('allocate');
  return id;
}

/**
 * Save slots through the Tauri commands of `save_slots.rs`. Every reply is checked before it
 * reaches the UI; a failed command rejects with a `LocalizedError` (player text by error code).
 * Save text goes to the shell and comes back unchanged. `now` supplies the save time (tests
 * inject a fixed clock); `write` sends it as `savedAt`.
 */
export function createTauriSaveSlotsService(
  transport: Pick<Transport, 'invoke'>,
  now: () => Date = () => new Date(),
): SaveSlotsStorage {
  const call = async (command: string, args: Readonly<Record<string, unknown>>): Promise<unknown> => {
    try {
      return await transport.invoke<unknown>(command, args);
    } catch (error) {
      throw commandError(error);
    }
  };
  return {
    source: 'TAURI',
    async list() {
      return decodeSaveSlots(await call(LIST_COMMAND, {}));
    },
    async delete(slot) {
      await call(DELETE_COMMAND, { slot });
    },
    async allocateSlotId(label) {
      return decodeNewSlotId(await call(ALLOCATE_COMMAND, { label }));
    },
    async write(slot, content, label) {
      const savedAt = now().toISOString();
      return decodeSlotMeta(await call(WRITE_COMMAND, { slot, content, label, savedAt }), 'write');
    },
    async read(slot) {
      return asText(await call(READ_COMMAND, { slot }), 'read');
    },
    async setLastPlayed(slot) {
      await call(SET_LAST_PLAYED_COMMAND, { slot });
    },
  };
}
