/**
 * controller/cityAttack.ts — "besiege or storm?" after a click on a foreign city with a wall in the 3D map window
 * (R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224). Web: `gra/src/main.ts:32524-32531` and `launchSiegeStormFromMap`,
 * `:36799-37024` @07d2fbd72; the window itself is the ported `ui/cityAttackChoice.ts`.
 *
 * The map window decides whether the click is an attack and with which unit (`src-tauri/src/gpu3d/city_attack.rs`). This
 * window shows the choice and sends `start_siege_storm`; the map window then runs the whole battle
 * (`gpu3d/siege_lead.rs`) and reports its result with `mapStateEvents.ts`. Nobody else runs it and a battle blocks the
 * end of the turn, so nothing is sent without that window.
 *
 * Unlike in the web:
 * - The storm starts from the choice, without `ui/preBattle.ts`: the engine gives neither the chances nor the armies.
 * - "Besiege" is off: the engine has no such command (D6-35).
 *
 * Like in the web the choice does not cover the map and stays open over an end of turn. The engine checks the order
 * against the state it has when the player gives it.
 */
import { t } from '../i18n';
import { hideCityAttackChoice, showCityAttackChoice } from '../ui/cityAttackChoice';
import { showCaptureReportNotice } from '../ui/cityCaptureNotice';
import type { EngineCommand, SiegeBattleErrorDto, SiegeBattlePayload } from './bridgeTypes.ts';
import { startSiegeStorm } from './bridgeTypes.ts';
import { decodeCityCaptureReport } from './cityCaptureReport.ts';
import type { CameraFocusPanels } from './cameraFocusPanels.ts';
import { EVENT_CITY_PICK } from './cityPick.ts';
import { showHintMessage } from './hintToast.ts';
import type { MapViewClient, MapViewStatus } from './mapView.ts';
import type { Transport } from './transport.ts';

/** `CITY_ATTACK_EVENT` in `city_attack.rs`. */
export const EVENT_CITY_ATTACK = 'map3d://city-attack';

interface AttackUnit {
  id: number;
  ownerId: number;
  typeId: string;
}

/** `CityAttack` in `city_attack.rs`: the state at the moment of the click. */
interface CityAttackData {
  sessionGeneration: number;
  cityId: number;
  cityName: string;
  cityOwnerId: number;
  cityPopulation: number;
  attacker: AttackUnit;
  garrison: AttackUnit | null;
}

export interface CityAttackDeps {
  transport: Pick<Transport, 'invoke' | 'listen'>;
  send(command: EngineCommand): Promise<unknown>;
  mapView: Pick<MapViewClient, 'load' | 'focus3d'>;
  /** The game of the 3D map is shown and no load is running. */
  canUse(): boolean;
  /** The running end of turn, `null` = none. */
  turnEnd(): Promise<void> | null;
  /** Generation of the shown session. */
  sessionGeneration(): number;
  panels: Pick<CameraFocusPanels, 'readState' | 'hideLists'>;
}

export interface CityAttack {
  /** Closes the choice without an order. */
  close(): void;
}

/** The 3D window works and is the view in use, so it will run the battle. An unknown state counts as no. */
const runsBattles = (status: MapViewStatus): boolean => status.available && status.view === '3d';

/** Message and time on the screen; the same as in the web where the web has the case. */
function refusal(error: unknown, cityName: string): [string, number] {
  const { siegeBattle, message } = (error ?? {}) as { siegeBattle?: SiegeBattleErrorDto; message?: unknown };
  switch (siegeBattle?.code) {
    case 'no_defenders_wall_intact':
      return [t('storm-wall-intact', { city: cityName }), 5000];
    case 'no_defenders_capture_requested':
      return [t('storm-no-defenders', { city: cityName }), 5000];
    case 'city_not_found':
    case 'unit_not_found':
      return [t('storm-target-gone'), 4000];
    case 'not_human_besieger':
      return [t('storm-only-besieger'), 5000];
    case 'city_without_wall':
      return [t('storm-no-wall'), 4000];
    case 'not_enemy_city':
    case 'not_adjacent':
    case 'not_siege_anchor':
    case 'anchor_cannot_attack':
    case 'not_at_war':
      return [t('storm-outdated', { city: cityName }), 5000];
    default:
  }
  return [t('storm-failed', { message: typeof message === 'string' ? message : String(error) }), 5000];
}

/** The engine cannot besiege (D6-35): the button says so instead of closing the window without an effect. */
function turnSiegeOff(): void {
  const choice = document.getElementById('civ-city-attack-choice');
  const button = choice?.querySelector<HTMLButtonElement>('[data-act="siege"]');
  if (!choice || !button) return;
  button.disabled = true;
  button.style.cssText = 'cursor:default;pointer-events:none;';
  button.querySelector<HTMLElement>('.civ-cac-act-lbl')?.style.setProperty('opacity', '.45');
  button.querySelector('.civ-cac-kb')?.remove();
  const text = button.querySelector<HTMLElement>('.civ-cac-act-desc');
  if (text) {
    text.textContent = t('storm-siege-off');
    text.style.color = 'var(--sub)';
  }
  // "1 = Besiege · " of the line with the keys.
  const keys = choice.querySelector('.civ-cac-keys');
  const storm = keys?.querySelectorAll('b')[1];
  while (keys?.firstChild && storm && keys.firstChild !== storm) keys.firstChild.remove();
}

/** Call once per window. */
export function createCityAttack(deps: CityAttackDeps): CityAttack {
  let current: CityAttackData | null = null;
  /** From the storm button to the answer of the engine. */
  let storming = false;

  const close = (): void => {
    if (!current) return;
    current = null;
    hideCityAttackChoice();
  };

  const storm = async (attack: CityAttackData): Promise<void> => {
    let read: Awaited<ReturnType<typeof deps.panels.readState>>;
    let view: MapViewStatus;
    do {
      await deps.turnEnd();
      read = await deps.panels.readState();
      view = await deps.mapView.load();
    } while (deps.turnEnd());
    if (!runsBattles(view)) {
      showHintMessage(t('storm-needs-3d'), 5000);
      return;
    }
    // `start_siege_storm` names no session: another game may have the same city and unit.
    if (!deps.canUse() || read?.sessionGeneration !== attack.sessionGeneration
      || deps.sessionGeneration() !== attack.sessionGeneration) {
      showHintMessage(t('storm-outdated', { city: attack.cityName }), 5000);
      return;
    }
    let sent: unknown;
    try {
      sent = await deps.send(startSiegeStorm(attack.cityId, attack.attacker.id));
    } catch (error) {
      showHintMessage(...refusal(error, attack.cityName));
      return;
    }
    // No defenders and ready machines: the engine has taken the city at once, there is no scene (web:
    // `captureCityWithoutBattle`, `main.ts:36368`, and its notice `showCityCaptureNotice`). Nothing goes to the battle.
    const noBattle = (sent as { siegeBattle?: SiegeBattlePayload } | undefined)?.siegeBattle?.noBattleCapture;
    if (noBattle) {
      // The capture report comes from the engine (`CityCaptureResultDto.report`); a reply without it shows no rows.
      const report = decodeCityCaptureReport(noBattle.capture);
      showCaptureReportNotice({ title: t('ccn-city-captured'), cityName: attack.cityName, rows: report?.rows ?? [] });
      return;
    }
    // Now V, H and P go to the battle.
    const shown = await deps.mapView.focus3d().catch(() => deps.mapView.load());
    if (runsBattles(shown)) return;
    // The window has gone since the check: nobody would end the battle.
    await deps.send({ kind: 'abort_siege_battle' }).catch(() => {});
    showHintMessage(t('storm-needs-3d'), 5000);
  };

  const open = (attack: CityAttackData): void => {
    if (storming || !deps.canUse() || attack.sessionGeneration !== deps.sessionGeneration()) return;
    current = attack;
    const { attacker, garrison } = attack;
    const unit = ({ id, ownerId, typeId }: AttackUnit) => ({ id: String(id), ownerId, typeId });
    /** Only the first answer of this choice counts. */
    const answer = (action: () => void) => () => {
      if (current !== attack) return;
      current = null;
      action();
    };
    deps.panels.hideLists(); // `dismissMapOverlayModes`, `:32478`
    showCityAttackChoice({
      tryb: 'oblezenie',
      city: {
        id: String(attack.cityId), name: attack.cityName, ownerId: attack.cityOwnerId, population: attack.cityPopulation,
        maMur: true,
      },
      atakujacy: unit(attacker),
      garnizonUnit: garrison && unit(garrison),
      oblegajacyOwnerId: attacker.ownerId,
    }, {
      onSiege: () => {}, // off, see `turnSiegeOff`
      onStorm: answer(() => {
        storming = true;
        void storm(attack)
          .catch((error: unknown) => { showHintMessage(...refusal(error, attack.cityName)); })
          .finally(() => { storming = false; });
      }),
      onCancel: answer(() => { deps.mapView.focus3d().catch(() => {}); }),
    });
    turnSiegeOff();
    deps.transport.invoke<void>('gpu3d_input', { input: { kind: 'cityAttackShown' } }).catch(() => {});
  };

  // Before the listener of the window (`document`): 1 would close it without an effect.
  window.addEventListener('keydown', (event) => {
    if (!current || event.key !== '1') return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  deps.transport.listen<CityAttackData>(EVENT_CITY_ATTACK, open).catch(() => {});
  // Both windows read the keys 1 and 2; the later one stays.
  deps.transport.listen<{ kind: string }>(EVENT_CITY_PICK, ({ kind }) => { if (kind === 'open') close(); }).catch(() => {});

  return { close };
}
