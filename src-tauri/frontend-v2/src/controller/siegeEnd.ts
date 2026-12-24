/**
 * controller/siegeEnd.ts — the end screen of a siege battle fought in the 3D map window
 * (R-CLAUDE-R3D-D2-BITWA-PANELE-20261224). Web: `_showEndScreen` and `_showEndDetails`,
 * `gra/src/battle/battleScene.ts:10666-10737`, `:10425` @07d2fbd72; the panels are the ported `ui/endScreen1E.ts` and
 * `ui/endDetails1E.ts`.
 *
 * The map window runs the battle and sends the values of the engine (`src-tauri/src/gpu3d/siege_end.rs`). This window
 * shows them and answers: `siegeEndShown` (also each time the map window asks), `siegeEndClosed` when the player goes
 * back to the map — only then the engine applies the result, once — or `siegeEndRefused`. Without an answer the map
 * window ends the battle itself.
 */
import { t } from '../i18n';
import { showEndDetails1E } from '../ui/endDetails1E';
import type { EndDetailsSideData, EndDetailsUnitRow } from '../ui/endDetails1E';
import { showEndScreen1E } from '../ui/endScreen1E';
import type { EndScreenSideStats } from '../ui/endScreen1E';
import type { BattleWinnerDto } from './bridgeTypes.ts';
import type { Transport } from './transport.ts';

/** `SIEGE_END_EVENT` in `siege_end.rs`. */
export const EVENT_SIEGE_END = 'map3d://siege-end';

type Side = 'atk' | 'def';

/** `SideDetails` in `siege_end.rs`. */
interface SideDetails {
  civLabel?: string;
  totalBefore: number;
  totalAfter: number;
  units: EndDetailsUnitRow[];
}

/** `SiegeEnd` in `siege_end.rs`. */
interface SiegeEndData {
  id: number;
  sessionGeneration: number;
  winner: BattleWinnerDto;
  playerSide: Side;
  roundNo: number;
  elapsedMs: number;
  stats: Record<Side, EndScreenSideStats>;
  atk: SideDetails;
  def: SideDetails;
}

/** `ToMain` in `siege_end.rs`. */
type SiegeEndEvent =
  | { kind: 'open'; end: SiegeEndData }
  | { kind: 'ask'; id: number }
  | { kind: 'close'; id: number };

/** `FromMain` in `siege_end.rs`. */
type SiegeEndAnswer =
  | { kind: 'siegeEndShown'; id: number }
  | { kind: 'siegeEndClosed'; id: number; focusMap: boolean }
  | { kind: 'siegeEndRefused'; id: number };

export interface SiegeEndDeps {
  transport: Pick<Transport, 'invoke' | 'listen'>;
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** The 3D map is the view in use: closing the screen brings its window to the front. */
  is3dView(): boolean;
  /** Closes the choices opened by a click on the map: no key may answer them under the screen. */
  closeChoices(): void;
}

export interface SiegeEnd {
  /** The end screen covers this window; web `isBattleSceneOpen`. */
  readonly active: boolean;
  /** Another session is shown: the screen goes away and the result is not applied from here. */
  drop(): void;
}

/** Web `_fmtBattleClock` (`:10082`). */
function battleClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mm = Math.min(99, Math.floor(totalSec / 60));
  return `${String(mm).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
}

/** Call once per window. */
export function createSiegeEnd(deps: SiegeEndDeps): SiegeEnd {
  let current: { id: number; remove(): void } | null = null;

  const answer = (input: SiegeEndAnswer): void => {
    deps.transport.invoke<void>('gpu3d_input', { input }).catch(() => {});
  };

  const drop = (): void => {
    current?.remove();
    current = null;
  };

  const show = (end: SiegeEndData): void => {
    const draw = end.winner === 'remis';
    const playerWon = end.winner === (end.playerSide === 'atk' ? 'atakujacy' : 'obronca');
    const battleTitle = t('bend-title', { round: String(end.roundNo), clock: battleClock(end.elapsedMs) });
    // `_attackerCivLabel` / `_defenderCivLabel` (`:2736-2737`).
    const civ = { atk: end.atk.civLabel ?? t('bend-player'), def: end.def.civLabel ?? t('bend-opponent') };
    const sideData = (side: Side, roleLabel: string): EndDetailsSideData => ({ ...end[side], civLabel: civ[side], roleLabel });

    let details: HTMLElement | null = null;
    const screen = showEndScreen1E(document.body, {
      playerWon,
      draw,
      playerSide: end.playerSide,
      winnerLabel: '', // the screen does not draw it, in the web either
      battleTitle,
      atk: end.stats.atk,
      def: end.stats.def,
    }, {
      onDetails: () => {
        const covered = [screen.backdrop, screen.wrap];
        details?.remove();
        for (const el of covered) el.style.visibility = 'hidden';
        // As in the web (`:10437-10443`), the details of a draw name the enemy as the winner.
        const enemySide: Side = end.playerSide === 'atk' ? 'def' : 'atk';
        details = showEndDetails1E(document.body, {
          battleSubtitle: battleTitle,
          resultLabel: t('bend-result-victory', { civ: civ[playerWon ? end.playerSide : enemySide] }),
          playerWon,
          playerSide: end.playerSide,
          atk: sideData('atk', t('bend-attacker')),
          def: sideData('def', t('bend-defender')),
        }, {
          onClose: () => {
            details?.remove();
            details = null;
            for (const el of covered) el.style.visibility = '';
          },
        });
      },
      onFinish: () => {
        if (current?.id !== end.id) return;
        drop();
        answer({ kind: 'siegeEndClosed', id: end.id, focusMap: deps.is3dView() });
      },
    });
    current = {
      id: end.id,
      remove: () => {
        details?.remove();
        screen.wrap.remove();
        screen.backdrop.remove();
      },
    };
  };

  const tell = (id: number): void => {
    answer({ kind: current?.id === id ? 'siegeEndShown' : 'siegeEndRefused', id });
  };

  const open = (end: SiegeEndData): void => {
    drop();
    if (end.sessionGeneration === deps.sessionGeneration()) {
      try {
        deps.closeChoices();
        show(end);
        // The button that started the storm must not take Enter or Space under the screen.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      } catch (error) {
        console.error('[SiegeEnd]', error);
        document.querySelectorAll('[data-battle-end-screen]').forEach((el) => el.remove());
        current = null;
      }
    }
    tell(end.id);
  };

  deps.transport.listen<SiegeEndEvent>(EVENT_SIEGE_END, (event) => {
    if (event.kind === 'open') open(event.end);
    else if (event.kind === 'ask') tell(event.id);
    else if (current?.id === event.id) drop();
  }).catch(() => {});

  return {
    get active() { return current !== null; },
    drop,
  };
}
