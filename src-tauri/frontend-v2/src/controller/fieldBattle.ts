/**
 * controller/fieldBattle.ts — the window before a field battle (R-CLAUDE-D6-BITWA-OKNO-20261231). Web:
 * `openPlayerMapUnitAttackCore`, `gra/src/main.ts:33404-33638` @07d2fbd72; the windows are the ported `ui/preBattle.ts`
 * and `ui/postBattleSummary.ts`. Import it after the static catalog: `ui/leaderPortraits.ts` reads it when evaluated.
 *
 * The engine opens the battle at the end of a march with an attack (`rust-port/engine/src/domain/field_battle.rs`) and
 * refuses the other orders until it is resolved or cancelled. So the window follows the STATE, not the click: `sync`
 * gets every state this window shows, whatever read it (order of the 3D window, end of turn, new view), and the map
 * window, which has no panels of its own, needs nothing but its usual state event.
 *
 * Gaps, shown as missing and never filled with a guess:
 * - The manual battle: the engine has none, so the button is off and says so, and Enter means Auto (web: the battle).
 *   For the same reason the note about a general, who decides how that battle is commanded, is left out.
 * - `warunki` (`cityDefenseBreakdownFor`) and the chips of the civilization bonuses: the engine does not list them.
 * - "Automatic battle" of the new game (`automaticOnly`): the state has no `battleModeSettingVersion`, without which the
 *   web ignores the setting, so the window always asks.
 * - Terrain is the label the engine counts the odds with; it knows fewer kinds of terrain than the map.
 * - A unit of the rosters that the player does not see has no card (the engine gives none); the counts include it.
 * - Loot (D6-55) and the rank of a veteran (stars only).
 */
import { t, tryT } from '../i18n';
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import { civNameDisplay, unitTypeDisplay } from '../ui/engineTextKeys.ts';
import { leaderNameFromPool } from '../ui/leaderPortraits';
import { hidePostBattleSummary, showPostBattleSummary } from '../ui/postBattleSummary';
import { configurePreBattle, hidePreBattle, showPreBattle } from '../ui/preBattle';
import type { PreBattleInfo, PreBattleSide, PreBattleUnit } from '../ui/preBattle';
import { localizeOwnerLabel, ownerLabelsFromState } from '../ui/rivalsPanel.ts';
import type { BattleSummaryDto, BattleSummarySideDto, BattleSummaryUnitCardDto } from '../viewmodel/types';
import { getUnitCard } from './bridgeTypes.ts';
import type { EngineCommand, FieldBattleOutcomeDto, FieldBattleStateFieldsDto, FieldBattleWindowDto } from './bridgeTypes.ts';
import { fetchFieldPower, fieldPowerOf } from './fieldPower.ts';
import { showHintMessage } from './hintToast.ts';
import { errorMessage } from './localizedError.ts';
import { decodeUnitCardResponse } from './unitCard.ts';

/** Part of `PlayableState` read here. */
interface BattleState extends FieldBattleStateFieldsDto {
  turn?: unknown;
  units?: ReadonlyArray<{ id: number; ownerId: number }>;
  cities?: ReadonlyArray<{ ownerId: number; name: string; position: { x: number; y: number } }>;
  ownerLabels?: unknown;
}

/** Part of `RenderLayersDto` read here. */
interface BattleFrame {
  viewer: { ownerId: number };
  owners: Array<{
    ownerId: number; civIconId: string; displayName: string | null; era: number; isCityState: boolean; isBarbarian: boolean;
  }>;
  units: Array<{
    id: number; ownerId: number; typeId: string; category: string; hp: number; hpMax: number | null; veteranStars: number;
  }>;
}

/** A state and the frame of the same session. */
interface Shown {
  state: BattleState;
  frame: BattleFrame;
  generation: number;
}

interface RosterUnit extends PreBattleUnit {
  id: number;
  typeId: string;
}

interface Side extends PreBattleSide {
  units: RosterUnit[];
  /** The whole roster, also the units without a card. */
  ids: readonly number[];
}

/** An open battle with all that its window shows. */
interface Battle {
  key: string;
  info: PreBattleInfo & { atakujacy: Side; obronca: Side };
}

export interface FieldBattleDeps {
  send(command: EngineCommand): Promise<unknown>;
  /** Reads the session again and shows it; the new state comes back through `sync`. Must not reject. */
  refresh(): Promise<void>;
  /** The window opens: the choices and lists of the map close. */
  closeChoices(): void;
  /** The window, or the result that the next battle waits for, is on the screen: it comes in front of the 3D map. */
  opened(): void;
  /** The player goes on with the map. */
  focusMap(): void;
  /** Web `doQuickSave(false)`; `false` = not saved. */
  save(): Promise<boolean>;
}

export interface FieldBattle {
  /** A battle waits, is being decided or its result is on the screen: web `isWorldMapUnitMode() === false`. */
  readonly active: boolean;
  /** Call with every state shown in this window. */
  sync(state: unknown, rendered: RenderSessionSnapshot): void;
  /** No game is shown any more. */
  drop(): void;
  /** Texts again after a language change. */
  redraw(): void;
}

/** `terrain_label` (`ai_turn_attack.rs`, web `terenBazowy`; `Rownina` off the map) → key of the terrain name. */
const TERRAIN_KEY: Readonly<Record<string, string>> = {
  laka: 'terrain-laka', rownina: 'terrain-rownina', Rownina: 'terrain-rownina', wzgorza: 'terrain-wzgorza', gory: 'terrain-gory',
  plytkie_morze: 'terrain-plytkie_morze', morze: 'terrain-morze', pustynia: 'terrain-pustynia', polarny: 'terrain-polarny',
};

/** Web `HEX_NEIGHBORS` (`units/setup.ts:595`). */
const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]] as const;

const percent = (part: number, whole: number): number => (
  whole > 0 ? Math.max(0, Math.min(100, Math.round((part / whole) * 100))) : 0
);

/** Web `unitAtak` and `armyFieldPower` for every unit the engine gives a card for. */
async function readUnits(deps: FieldBattleDeps, ids: readonly number[], frame: BattleFrame): Promise<Map<number, RosterUnit>> {
  const units = new Map<number, RosterUnit>();
  await Promise.all(ids.map(async (id) => {
    const seen = frame.units.find((u) => u.id === id);
    if (!seen) return;
    try {
      const card = decodeUnitCardResponse(await deps.send(getUnitCard(id)), id);
      const power = fieldPowerOf(await fetchFieldPower(deps, [id]), id);
      units.set(id, {
        id,
        typeId: seen.typeId,
        nazwa: unitTypeDisplay(tryT, seen.typeId),
        kategoria: seen.category,
        hp: card.vitals.hp,
        maxHp: card.vitals.hpMax,
        atak: card.combat.atakBase,
        moc: power.total,
        ...(seen.veteranStars > 0 ? { veteranBadge: '★'.repeat(seen.veteranStars) } : {}),
      });
    } catch (error) {
      console.warn(`[FieldBattle] no card of unit ${id}:`, error);
    }
  }));
  return units;
}

/** Web `preBattleSideFromRoster` (`:33318`). */
function sideOf({ state, frame }: Shown, ids: readonly number[], anchorId: number, units: ReadonlyMap<number, RosterUnit>): Side {
  const ownerId = state.units?.find((u) => u.id === anchorId)?.ownerId;
  const owner = frame.owners.find((o) => o.ownerId === ownerId);
  const label = ownerId === undefined ? undefined : ownerLabelsFromState(state.ownerLabels).get(ownerId);
  const cities = (state.cities ?? []).filter((c) => c.ownerId === ownerId).map((c) => c.name);
  // `ownerDiploLabel` (`:10500`); the engine has labels of the other owners only, the player is named by the civilization.
  const civLabel = label
    ? localizeOwnerLabel(label.label, label.isCityState, cities, tryT)
    : owner?.displayName && civNameDisplay(tryT, owner.displayName);
  // `leaderNameForOwnerId` (`:33307`): the place among the owners of the same civilization.
  const sameCiv = frame.owners.filter((o) => !o.isBarbarian && o.civIconId === owner?.civIconId)
    .map((o) => o.ownerId).sort((a, b) => a - b);
  const leader = owner && !owner.isBarbarian
    ? leaderNameFromPool(owner.civIconId, Math.max(0, sameCiv.indexOf(owner.ownerId)), owner.era)
    : null;
  return {
    // Without a card of the only unit there is no name to show but the size of the roster.
    nazwa: (ids.length === 1 ? units.get(anchorId)?.nazwa : undefined) ?? t('pbsy-sklad', { n: String(ids.length) }),
    ...(civLabel ? { cywilizacja: civLabel } : {}),
    ...(ownerId === undefined ? {} : { ownerId }),
    ...(leader ? { wodz: leader } : {}),
    ...(owner ? { civId: owner.civIconId, era: owner.era, isBarbarian: owner.isBarbarian } : {}),
    // `shouldForceCultureIconForOwner` (`game/display-names.ts:110`): never for the player.
    isCityState: !!owner?.isCityState && ownerId !== frame.viewer.ownerId,
    bonusChips: [],
    units: ids.flatMap((id) => units.get(id) ?? []),
    ids,
  };
}

/** Web `pbInfo4` (`:33431-33451`). */
function infoOf(shown: Shown, battle: FieldBattleWindowDto, units: ReadonlyMap<number, RosterUnit>): Battle['info'] {
  const { battleQ: q, battleR: r } = battle;
  const terrainKey = TERRAIN_KEY[battle.terrain];
  const terrain = terrainKey ? t(terrainKey) : battle.terrain;
  // `fieldBattlePlaceInfo` (`:10812`); a battle on the hex of a city is refused by the engine.
  const near = shown.state.cities?.find(({ position }) => NEIGHBORS.some(([dq, dr]) => position.x === q + dq && position.y === r + dr));
  return {
    atakujacy: sideOf(shown, battle.atkRosterIds, battle.attackerUnitId, units),
    obronca: sideOf(shown, battle.defRosterIds, battle.defenderUnitId, units),
    teren: terrain,
    szanseAtkPct: battle.preBattleSzanseAtkPct,
    miejsce: near ? `${terrain} · ${near.name}` : terrain,
    lokacja: `(${q},${r})`,
    ...(typeof shown.state.turn === 'number' ? { tura: shown.state.turn } : {}),
    canRetreat: battle.canRetreat,
  };
}

/** Web `buildSideUnits` (`game/battle-summary.ts`): health before from the window, after from the new frame. */
function summarySide(side: Side, dead: readonly number[], after: BattleFrame): BattleSummarySideDto {
  const units = side.units.flatMap(({ id, typeId, nazwa, kategoria, hp, maxHp }): BattleSummaryUnitCardDto[] => {
    const lost = dead.includes(id);
    const now = after.units.find((u) => u.id === id)?.hp;
    if (!lost && now === undefined) {
      console.warn(`[FieldBattle] unit ${id} (${typeId}) is out of sight: its health after the battle is unknown`);
      return [];
    }
    const hpAfter = lost ? 0 : now!;
    return [{
      typeId: nazwa,
      kategoria,
      hpBefore: hp,
      hpAfter,
      maxHp,
      hpBeforePct: percent(hp, maxHp),
      hpAfterPct: percent(hpAfter, maxHp),
      lossPct: lost ? 100 : percent(hp - hpAfter, maxHp),
      dead: lost,
    }];
  });
  return {
    label: side.cywilizacja ?? side.nazwa,
    ...(side.cywilizacja ? { civLabel: side.cywilizacja } : {}),
    ...(side.civId ? { civIconId: side.civId, era: side.era, isCityState: side.isCityState, isBarbarian: side.isBarbarian } : {}),
    units,
    totalBefore: side.ids.length,
    totalAfter: side.ids.length - dead.length,
    totalDead: dead.length,
  };
}

/** Web `buildPostBattleSummary` with `mapBattleSummaryMeta('auto')` (`:33477`). */
function summaryOf({ info }: Battle, outcome: FieldBattleOutcomeDto, after: BattleFrame): BattleSummaryDto {
  const atakujacy = summarySide(info.atakujacy, outcome.deadAttackerIds, after);
  const obronca = summarySide(info.obronca, outcome.deadDefenderIds, after);
  const winner = outcome.winner === 'attacker' ? 'atakujacy' : outcome.winner === 'defender' ? 'obronca' : 'remis';
  return {
    title: t('pbsy-wynik-auto-walki'),
    subtitle: [info.miejsce, info.lokacja].filter(Boolean).join(' · '),
    teren: info.teren,
    winner,
    winnerLabel: winner === 'remis'
      ? t('bend-draw')
      : t('bend-result-victory', { civ: (winner === 'atakujacy' ? atakujacy : obronca).label }),
    mode: 'auto',
    atakujacy,
    obronca,
    playerSide: 'atk', // only the player opens this battle
  };
}

/** The engine has no manual battle: the button stays in its place, off, and says why. */
function turnManualOff(): void {
  const button = document.querySelector<HTMLButtonElement>('.pb-overlay [data-act="deploy"]');
  if (!button) return;
  button.disabled = true;
  button.title = t('bpan-auto');
}

/** Call once per window. */
export function createFieldBattle(deps: FieldBattleDeps): FieldBattle {
  /** The newest state shown in this window. */
  let latest: Shown | null = null;
  /** The battle of the window; its values may still be on their way. */
  let openKey: string | null = null;
  let battle: Battle | null = null;
  let summary: { generation: number; draw(): void } | null = null;
  /** The battle that waits for the end of `summary`. */
  let waitingKey: string | null = null;
  /** From a button to the state after it: an older state may still be on its way and must not open the window again. */
  let deciding = false;
  /** Grows with `drop`: the answer to an order of a dropped game shows nothing. */
  let games = 0;

  const keyOf = ({ generation, state }: Shown): string | null => (
    state.fieldBattle ? JSON.stringify([generation, state.turn, state.fieldBattlesResolved ?? 0, state.fieldBattle]) : null
  );

  const hide = (): void => {
    openKey = null;
    if (battle) hidePreBattle();
    battle = null;
  };
  const hideSummary = (): void => {
    if (summary) hidePostBattleSummary();
    summary = null;
  };

  const draw = (current: Battle): void => {
    showPreBattle(current.info, {
      onAuto: () => { void decide(current, { kind: 'resolve_field_battle' }); },
      onBattlefield: () => {}, // off, see `turnManualOff`
      onCancel: () => { void decide(current, { kind: 'cancel_field_battle' }); },
      onSave: deps.save,
    }, { defaultAction: 'auto' });
    turnManualOff();
  };

  const showSummary = (current: Battle, outcome: FieldBattleOutcomeDto, after: Shown): void => {
    const show = (): void => showPostBattleSummary(summaryOf(current, outcome, after.frame), () => {
      summary = null;
      apply();
      if (openKey === null) deps.focusMap(); // otherwise the next battle opens here
    });
    summary = { generation: after.generation, draw: show };
    show();
  };

  const decide = async (
    current: Battle, command: { kind: 'resolve_field_battle' } | { kind: 'cancel_field_battle' },
  ): Promise<void> => {
    if (deciding || battle !== current) return;
    deciding = true;
    const before = latest;
    const game = games;
    let accepted = false;
    battle = null; // the window itself goes away right after its callback
    openKey = null;
    try {
      let outcome: FieldBattleOutcomeDto | undefined;
      try {
        outcome = ((await deps.send(command)) as { fieldBattle?: FieldBattleOutcomeDto }).fieldBattle;
        accepted = true;
      } catch (error) {
        console.warn('[FieldBattle]', error);
        const { message } = (error ?? {}) as { message?: unknown };
        showHintMessage(typeof message === 'string' ? message : errorMessage(error, t), 5000);
      }
      if (latest?.generation === before?.generation) latest = null;
      await deps.refresh();
      if (game !== games) return;
      const after = latest as Shown | null;
      // Refused and not read again: the battle may still wait in the engine, so the window comes back.
      if (!after) latest = accepted ? null : before;
      else if (accepted && after.generation === before?.generation) {
        if (outcome && outcome.winner !== 'none') showSummary(current, outcome, after);
        else deps.focusMap();
      }
    } finally {
      deciding = false;
      apply();
    }
  };

  const open = async (shown: Shown, key: string): Promise<void> => {
    const waiting = shown.state.fieldBattle!;
    deps.closeChoices();
    const units = await readUnits(deps, [...waiting.atkRosterIds, ...waiting.defRosterIds], shown.frame);
    if (openKey !== key) return; // over, or another game
    configurePreBattle({ isMe: (ownerId) => ownerId === shown.frame.viewer.ownerId });
    battle = { key, info: infoOf(shown, waiting, units) };
    draw(battle);
    // No button of the page may take Enter or Space under the window.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    deps.opened();
  };

  const apply = (): void => {
    if (deciding) return;
    const key = latest && keyOf(latest);
    if (key === openKey) return;
    hide();
    if (summary) {
      // The result covers the page and both windows take Enter and Escape, so the next battle waits for its end (the web
      // blocks the map until then, `isPostBattleSummaryOpen()`, `:6743`). The 3D map, where the order came from, may
      // cover the result: bring it to the front, once per battle.
      if (key !== null && key !== waitingKey) deps.opened();
      waitingKey = key;
      return;
    }
    waitingKey = null;
    if (!latest || key === null) return;
    openKey = key;
    void open(latest, key).catch((error: unknown) => { console.error('[FieldBattle]', error); });
  };

  return {
    get active() { return deciding || openKey !== null || summary !== null; },
    sync(state, rendered) {
      latest = {
        state: state as BattleState,
        frame: rendered.frame as unknown as BattleFrame,
        generation: rendered.sessionGeneration,
      };
      if (summary && summary.generation !== latest.generation) hideSummary();
      apply();
    },
    drop() {
      games += 1;
      latest = null;
      hide();
      hideSummary();
    },
    redraw() {
      summary?.draw();
      if (!latest || openKey === null || !battle) return;
      const units = new Map([...battle.info.atakujacy.units, ...battle.info.obronca.units]
        .map((u) => [u.id, { ...u, nazwa: unitTypeDisplay(tryT, u.typeId) }]));
      battle = { key: openKey, info: infoOf(latest, latest.state.fieldBattle!, units) };
      draw(battle);
    },
  };
}
