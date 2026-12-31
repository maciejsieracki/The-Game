/**
 * controller/saveKeys.ts — what Ctrl or Meta with S and L do (R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231). The keys
 * of both windows come through `mapWindowKeys.ts`.
 *
 * Web (`gra/src/main.ts` @07d2fbd72): S is `doQuickSave(true)` (`:37512-37527`), the slot `autosave` under a default
 * name, then a hint. L is `openLoadGameDialog(true)` (`:26193-26214`): the list of saves (`ui/saveLoadDialog.ts`), or
 * a hint when there is none; the pick is loaded at once (`loadGameFromSlot`, `:46005`). The slots are those of the
 * shell (`save_slots.rs`), the save and the load go through `saveLoad.ts` like the buttons of this window.
 */
import type { TryTranslate } from '../ui/dataText.ts';
import type { Translate } from '../ui/hexTileYieldSection.ts';
import { isSaveLoadDialogOpen, saveContextLine, showLoadGameDialog } from '../ui/saveLoadDialog';
import { errorMessage } from './localizedError.ts';
import { quickSaveLabel } from './saveLabel.ts';
import type { SaveLabelState } from './saveLabel.ts';
import type { createSaveLoadActions, LoadOutcome } from './saveLoad.ts';
import { installSaveSlotsService } from './saveSlots.ts';
import type { SaveSlotsStorage } from './saveSlots.ts';

/** Web `AUTOSAVE_SLOT_ID` (`game/save.ts:166`). */
export const AUTOSAVE_SLOT_ID = 'autosave';

export interface SaveKeyDeps<S> {
  actions: Pick<ReturnType<typeof createSaveLoadActions>, 'busy' | 'snapshot' | 'load'>;
  slots: SaveSlotsStorage;
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** Shows a loaded game; `false` = a newer start has taken its place. */
  showLoaded(outcome: LoadOutcome<S>): boolean;
  /** For a list asked for in the 3D window: it opens in this window, the keyboard goes back to the map afterwards. */
  mapWindow: { bringMainForward(): void; focus(): void };
  t: Translate;
  tryT: TryTranslate;
  hint(text: string, durationMs: number): void;
}

export interface SaveKeys {
  quickSave(): Promise<void>;
  openLoadList(fromMap: boolean): Promise<void>;
}

/** Call once per window. */
export function createSaveKeys<S extends SaveLabelState>(deps: SaveKeyDeps<S>): SaveKeys {
  const { actions, slots, t, hint } = deps;
  installSaveSlotsService(slots);
  /** The list is being read: a second one would be drawn into the first. */
  let opening = false;
  let returnToMap = false;

  const backToMap = (): void => {
    if (returnToMap) deps.mapWindow.focus();
    returnToMap = false;
  };

  const loadSlot = async (slot: string): Promise<void> => {
    if (actions.busy) return;
    let content: string;
    try {
      content = await slots.read(slot);
    } catch (error) {
      console.warn('[Load]', error);
      hint(t('quickload-missing'), 3000);
      return;
    }
    try {
      const meta = (await slots.list()).slots.find((entry) => entry.slotId === slot);
      const outcome = await actions.load<S>(content);
      if (!deps.showLoaded(outcome)) return;
      const done = t('quickload-done', { label: meta?.label || slot, turn: String(outcome.state.turn) });
      hint(meta ? `${done}\n${saveContextLine(meta)}` : done, 4500);
      await slots.setLastPlayed(slot).catch(() => {});
    } catch (error) {
      console.warn('[Load]', error);
      hint(t('quickload-failed'), 3000);
    }
  };

  return {
    async quickSave() {
      // Without a shown game there is nothing to save.
      if (deps.sessionGeneration() === 0) return;
      try {
        const { text, state } = await actions.snapshot<S>();
        await slots.write(AUTOSAVE_SLOT_ID, text, quickSaveLabel(state, t, deps.tryT));
        await slots.setLastPlayed(AUTOSAVE_SLOT_ID).catch(() => {});
        hint(t('quicksave-done', { turn: String(state.turn) }), 3000);
      } catch (error) {
        hint(t('quicksave-failed', { message: errorMessage(error, t) }), 3000);
      }
    },
    async openLoadList(fromMap) {
      if (opening) return;
      opening = true;
      try {
        const saved = await slots.list();
        if (saved.slots.length === 0 && saved.autosaves.length === 0) {
          hint(t('sld-empty'), 3500);
          return;
        }
        returnToMap = fromMap || (returnToMap && isSaveLoadDialogOpen());
        if (fromMap) deps.mapWindow.bringMainForward();
        await showLoadGameDialog({
          onLoad: (slot) => { void loadSlot(slot).finally(backToMap); },
          onCancel: backToMap,
        });
      } catch (error) {
        console.warn('[Load]', error);
        hint(t('quickload-failed'), 3000);
      } finally {
        opening = false;
      }
    },
  };
}
