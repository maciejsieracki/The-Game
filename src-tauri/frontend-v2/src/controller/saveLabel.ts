/**
 * controller/saveLabel.ts — default name of a save (R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231).
 * Web: `currentSaveLabel` (`gra/src/main.ts:37151-37167` @07d2fbd72) and `buildDefaultSaveLabel`
 * (`gra/src/game/save-label.ts`), the `quick` kind. The words are `savelabel-*` keys of `locales/<lang>/session.ftl`.
 */
import type { TryTranslate } from '../ui/dataText.ts';
import { dataText, settingOptionId } from '../ui/dataText.ts';
import type { Translate } from '../ui/hexTileYieldSection.ts';
import { humanCityOf, HUMAN_OWNER_ID } from './foundFirstCity.ts';

/** The parts of the saved state that the name is made of. */
export interface SaveLabelState {
  turn?: unknown;
  cities?: ReadonlyArray<{ ownerId?: unknown; name?: unknown; position?: unknown; isCapital?: unknown }> | null;
  startPlan?: { playerStartHex?: unknown; playerStartCityName?: unknown } | null;
  params?: { mapSize?: unknown; difficulty?: unknown } | null;
}

/** Web `maxLen` of the name field of the save dialog. */
const MAX_LENGTH = 72;

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** The name of the capital, else of the first own city, else the planned name of the first one. */
function headline(state: SaveLabelState): string {
  const capital = (state.cities ?? []).find((c) => c.ownerId === HUMAN_OWNER_ID && c.isCapital === true);
  return text(capital?.name) || text(humanCityOf(state)?.name) || text(state.startPlan?.playerStartCityName);
}

/** The difficulty of the engine is the option of the wizard or its id. */
function difficultyKey(difficulty: unknown): string {
  if (difficulty === 'easy' || difficulty === '\u0141atwy') return 'ng-level-easy';
  if (difficulty === 'hard' || difficulty === 'Trudny') return 'ng-level-hard';
  return 'ng-level-normal';
}

/** "Quick save · <city> · year N BC · turn N · <map> · <difficulty>", shortened until it fits. */
export function quickSaveLabel(state: SaveLabelState, t: Translate, tryT: TryTranslate): string {
  const turn = typeof state.turn === 'number' ? state.turn : 1;
  const name = headline(state) || t('savelabel-game');
  // Web `yearLabelFromTurn`: turn 1 = 4000 BC, then 50 years a turn.
  const year = t('savelabel-year', { year: String(Math.max(0, 4000 - (Math.max(1, turn) - 1) * 50)) });
  const turnText = t('savelabel-turn', { turn: String(turn) });
  const mapOption = text(state.params?.mapSize) || 'Standardowy'; // i18n-allow: option value of the wizard (data)
  const map = dataText(tryT, settingOptionId('map_size', mapOption), mapOption);
  const difficulty = t(difficultyKey(state.params?.difficulty));
  const prefix = t('savelabel-quick');
  const candidates = [
    [name, year, turnText, map, difficulty],
    [name, turnText, map, difficulty],
    [name, turnText, difficulty],
    [name, turnText],
  ].map((parts) => [prefix, ...parts].join(' \u00b7 '));
  return candidates.find((label) => label.length <= MAX_LENGTH) ?? candidates[candidates.length - 1]!.slice(0, MAX_LENGTH);
}
