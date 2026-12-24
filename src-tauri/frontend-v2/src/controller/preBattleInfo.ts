/**
 * controller/preBattleInfo.ts — podgląd bitwy z mostu (`GetPreBattle`, R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224).
 *
 * Liczby i id liczy Rust (`view-model/src/pre_battle.rs`, `engine/src/domain/pre_battle_view.rs`). Ten moduł DEKODUJE
 * odpowiedź i składa z niej `PreBattleInfo` okna (`ui/preBattle.ts`) z tekstami webu @ pin `07d2fbd72`: tytuły stron
 * (`gra/src/main.ts:33431`, `:34087`, `:36864`, `defenderSideTitle` `game/siegeDefenders.ts:410`), miejsce
 * (`fieldBattlePlaceInfo`, `main.ts:10812`), odznaka weterana (`game/veteran.ts:160`) i rozbicie obrony
 * (`game/defenseBreakdown.ts:296`). Okna NIE podłącza (to D2) i nie woła mostu.
 *
 * Pole, którego silnik nie zna, jest pominięte (np. `defenderCanRetreat`), a jego luka jest w `gaps`.
 */
import type {
  PreBattleBridgeDto,
  PreBattleModifierBridgeDto,
  PreBattlePlaceBridgeDto,
  PreBattleSideBridgeDto,
  PreBattleUnitBridgeDto,
} from './bridgeTypes.ts';
import type { PreBattleInfo, PreBattleModifier, PreBattleSide, PreBattleUnit } from '../ui/preBattle.ts';

/** Luki podglądu w kolejności `KNOWN_PRE_BATTLE_GAPS` (`view-model/src/pre_battle.rs`; opisy przy stałych Rust). */
export const KNOWN_PRE_BATTLE_GAPS: readonly string[] = [
  'generalWSkladzie',
  'ufortyfikowanie',
  'zaokretowanie',
  'wycofanieObroncy',
  'barbarzyncyWBitwie',
  'awansEpoki',
  'flagaMiastaPanstwaStartowa',
  'terenBazowy',
  'odnowaMilicji',
  'autoRozstrzygniecie',
  'atakPrzychodzacy',
  'miastoBezMuru',
  'trybBitwy',
];

/** Błąd dekodowania odpowiedzi `GetPreBattle` (pole łamie kontrakt). */
export class PreBattleDecodeError extends Error {
  constructor(message: string) {
    super(`preBattle: ${message}`);
    this.name = 'PreBattleDecodeError';
  }
}

type Rec = Record<string, unknown>;

/** Obiekt z polami dokładnie `required` i opcjonalnie `optional`; nieznane pole jest błędem kontraktu. */
function shape(value: unknown, where: string, required: readonly string[], optional: readonly string[] = []): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new PreBattleDecodeError(`${where} nie jest obiektem.`);
  }
  for (const key of required) if (!(key in value)) throw new PreBattleDecodeError(`${where} nie ma pola "${key}".`);
  for (const key of Object.keys(value)) {
    if (!required.includes(key) && !optional.includes(key)) {
      throw new PreBattleDecodeError(`${where} ma nieznane pole "${key}".`);
    }
  }
  return value as Rec;
}

function list(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) throw new PreBattleDecodeError(`${where} musi być tablicą.`);
  return value;
}

function text(rec: Rec, key: string, where: string): string {
  const value = rec[key];
  if (typeof value !== 'string' || value === '') throw new PreBattleDecodeError(`${where}.${key} musi być niepustym napisem.`);
  return value;
}

function num(rec: Rec, key: string, where: string): number {
  const value = rec[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new PreBattleDecodeError(`${where}.${key} musi być nieujemną liczbą, dostałem ${String(value)}.`);
  }
  return value;
}

function int(rec: Rec, key: string, where: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const value = num(rec, key, where);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new PreBattleDecodeError(`${where}.${key} poza zakresem: ${value}.`);
  }
  return value;
}

/** Pole wysyłane tylko jako `true` (Rust pomija `false`). */
function flag(rec: Rec, key: string, where: string): boolean {
  if (key in rec && rec[key] !== true) throw new PreBattleDecodeError(`${where}.${key} jest tylko true albo pominięte.`);
  return key in rec;
}

function decodeUnit(raw: unknown, where: string): PreBattleUnitBridgeDto {
  const rec = shape(
    raw,
    where,
    ['unitType', 'category', 'hp', 'maxHp', 'attack', 'fieldPower'],
    ['veteranStars', 'veteranBonusPct', 'isMilitia'],
  );
  const unit: PreBattleUnitBridgeDto = {
    unitType: text(rec, 'unitType', where),
    category: text(rec, 'category', where),
    hp: num(rec, 'hp', where),
    maxHp: num(rec, 'maxHp', where),
    attack: num(rec, 'attack', where),
    fieldPower: num(rec, 'fieldPower', where),
  };
  if (unit.hp > unit.maxHp) throw new PreBattleDecodeError(`${where}.hp ponad maxHp.`);
  if ('veteranStars' in rec !== 'veteranBonusPct' in rec) {
    throw new PreBattleDecodeError(`${where}: veteranStars i veteranBonusPct występują razem.`);
  }
  if ('veteranStars' in rec) {
    unit.veteranStars = int(rec, 'veteranStars', where, 1, 3) as 1 | 2 | 3;
    unit.veteranBonusPct = int(rec, 'veteranBonusPct', where, 1, 100);
  }
  if (flag(rec, 'isMilitia', where)) unit.isMilitia = true;
  return unit;
}

function decodeSide(raw: unknown, where: string): PreBattleSideBridgeDto {
  const rec = shape(raw, where, ['ownerId', 'civId', 'era', 'bonusParamIds', 'units'], ['civLabel', 'leaderName', 'isCityState']);
  const units = list(rec['units'], `${where}.units`).map((u, i) => decodeUnit(u, `${where}.units[${i}]`));
  if (units.length === 0) throw new PreBattleDecodeError(`${where}.units jest puste.`);
  const bonusParamIds = list(rec['bonusParamIds'], `${where}.bonusParamIds`).map(id => {
    if (typeof id !== 'string' || id === '') throw new PreBattleDecodeError(`${where}.bonusParamIds: pusty id.`);
    return id;
  });
  const side: PreBattleSideBridgeDto = {
    ownerId: int(rec, 'ownerId', where),
    civId: text(rec, 'civId', where),
    era: num(rec, 'era', where),
    bonusParamIds,
    units,
  };
  if ('civLabel' in rec) side.civLabel = text(rec, 'civLabel', where);
  if ('leaderName' in rec) side.leaderName = text(rec, 'leaderName', where);
  if (flag(rec, 'isCityState', where)) side.isCityState = true;
  return side;
}

const PLACE_KINDS: readonly string[] = ['cityDefense', 'cityAttack', 'nearCity', 'field', 'storm'];

function decodePlace(raw: unknown): PreBattlePlaceBridgeDto {
  const rec = shape(raw, 'place', ['kind', 'q', 'r'], ['cityName']);
  const kind = text(rec, 'kind', 'place');
  if (!PLACE_KINDS.includes(kind)) throw new PreBattleDecodeError(`place.kind nieznany: ${kind}.`);
  if ((kind === 'field') === 'cityName' in rec) throw new PreBattleDecodeError('place.cityName jest zawsze poza otwartym polem.');
  const place: PreBattlePlaceBridgeDto = {
    kind: kind as PreBattlePlaceBridgeDto['kind'],
    q: int(rec, 'q', 'place'),
    r: int(rec, 'r', 'place'),
  };
  if ('cityName' in rec) place.cityName = text(rec, 'cityName', 'place');
  return place;
}

const MODIFIER_KEYS: Readonly<Record<string, readonly string[]>> = {
  garrisonFortify: ['pct', 'affected', 'total'],
  veteran: ['pct', 'affected', 'total'],
  civBonus: ['paramId', 'affected', 'total'],
  difficulty: ['pct'],
};

function decodeModifier(raw: unknown, index: number): PreBattleModifierBridgeDto {
  const where = `defenseModifiers[${index}]`;
  const kind = typeof raw === 'object' && raw !== null ? String((raw as Rec)['kind']) : '';
  const keys = Object.keys(MODIFIER_KEYS).includes(kind) ? MODIFIER_KEYS[kind] : undefined;
  if (!keys) throw new PreBattleDecodeError(`${where}.kind nieznany: ${kind}.`);
  const rec = shape(raw, where, ['ownerId', 'kind', ...keys], ['ownerLabel']);
  int(rec, 'ownerId', where);
  if ('ownerLabel' in rec) text(rec, 'ownerLabel', where);
  if ('pct' in rec) int(rec, 'pct', where, 1);
  if ('paramId' in rec) text(rec, 'paramId', where);
  if ('total' in rec) int(rec, 'affected', where, 1, int(rec, 'total', where, 1));
  return rec as PreBattleModifierBridgeDto;
}

/**
 * Dekoduje `BridgeResponse` z `GetPreBattle` (klucz `preBattle`): kształt, zakresy, `gaps` = [`KNOWN_PRE_BATTLE_GAPS`].
 *
 * @throws PreBattleDecodeError gdy odpowiedź łamie kontrakt.
 */
export function decodePreBattleResponse(response: unknown): PreBattleBridgeDto {
  if (typeof response !== 'object' || response === null || !('preBattle' in response)) {
    throw new PreBattleDecodeError('odpowiedź nie ma pola "preBattle".');
  }
  const rec = shape(response.preBattle, 'odpowiedź', [
    'route', 'viewerOwnerId', 'turn', 'terrain', 'place', 'attackerWinPct', 'canRetreat', 'attacker', 'defender',
    'defenseModifiers', 'gaps',
  ]);
  const route = text(rec, 'route', 'odpowiedź');
  if (route !== 'field' && route !== 'incoming' && route !== 'storm') {
    throw new PreBattleDecodeError(`route nieznane: ${route}.`);
  }
  if (typeof rec['canRetreat'] !== 'boolean') throw new PreBattleDecodeError('canRetreat musi być true albo false.');
  const gaps = list(rec['gaps'], 'gaps');
  if (gaps.length !== KNOWN_PRE_BATTLE_GAPS.length || gaps.some((g, i) => g !== KNOWN_PRE_BATTLE_GAPS[i])) {
    throw new PreBattleDecodeError('gaps musi być dokładnie znaną listą luk w tej kolejności.');
  }
  return {
    route,
    viewerOwnerId: int(rec, 'viewerOwnerId', 'odpowiedź'),
    turn: int(rec, 'turn', 'odpowiedź'),
    terrain: text(rec, 'terrain', 'odpowiedź'),
    place: decodePlace(rec['place']),
    attackerWinPct: int(rec, 'attackerWinPct', 'odpowiedź', 0, 100),
    canRetreat: rec['canRetreat'],
    attacker: decodeSide(rec['attacker'], 'attacker'),
    defender: decodeSide(rec['defender'], 'defender'),
    defenseModifiers: list(rec['defenseModifiers'], 'defenseModifiers').map(decodeModifier),
    gaps: [...KNOWN_PRE_BATTLE_GAPS],
  };
}

/** Odznaka weterana (web `veteranBadgeLabel`, `game/veteran.ts:160`); bez gwiazdek pusty napis, jak w webie. */
export function veteranBadge(unit: PreBattleUnitBridgeDto): string {
  if (unit.veteranStars === undefined || unit.veteranBonusPct === undefined) return '';
  const label = unit.veteranStars >= 3 ? 'Weteran' : 'Doświadczony';
  return `${'★'.repeat(unit.veteranStars)} ${label} +${unit.veteranBonusPct}%`;
}

/** Tytuł obrońcy miasta (web `defenderSideTitle`, `game/siegeDefenders.ts:410`). */
function cityDefenderTitle(units: readonly PreBattleUnitBridgeDto[]): string {
  const real = units.filter(u => u.isMilitia !== true);
  const militia = units.length - real.length;
  if (militia > 0 && real.length === 0) return `Milicja (${militia})`;
  const garrison = real.length > 1 ? `Garnizon (${real.length})` : (real[0]?.unitType ?? '');
  return militia > 0 ? `${garrison} + Milicja (${militia})` : garrison;
}

function sideTitle(dto: PreBattleBridgeDto, role: 'attacker' | 'defender'): string {
  const side = dto[role];
  const lead = side.units[0]?.unitType ?? '';
  const stack = (name: string): string => (side.units.length > 1 ? `${name} (${side.units.length})` : lead);
  if (dto.route === 'storm') return role === 'attacker' ? stack('Szturm') : cityDefenderTitle(side.units);
  if (dto.route === 'field') return stack('Skład');
  if (role === 'defender') return stack('Twoja obrona');
  return side.civLabel === undefined ? lead : `${side.civLabel} — atak`;
}

function toSide(dto: PreBattleBridgeDto, role: 'attacker' | 'defender'): PreBattleSide {
  const side = dto[role];
  const units: PreBattleUnit[] = side.units.map(u => ({
    nazwa: u.unitType,
    kategoria: u.category,
    hp: u.hp,
    maxHp: u.maxHp,
    atak: u.attack,
    moc: u.fieldPower,
    veteranBadge: veteranBadge(u),
  }));
  const out: PreBattleSide = {
    nazwa: sideTitle(dto, role),
    ownerId: side.ownerId,
    civId: side.civId,
    era: side.era,
    isCityState: side.isCityState === true,
    // Web pokazuje opis wpisu macierzy, czyli `Matrix:<id>` (`game/civ-bonuses.ts:293`).
    bonusChips: side.bonusParamIds.map(id => `Matrix:${id}`),
    units,
  };
  if (side.civLabel !== undefined) out.cywilizacja = side.civLabel;
  if (side.leaderName !== undefined) out.wodz = side.leaderName;
  return out;
}

/** Miejsce bitwy (web `fieldBattlePlaceInfo`, `main.ts:10812`; szturm `main.ts:36874-36875`). */
function placeTexts(dto: PreBattleBridgeDto): { miejsce: string; lokacja: string } {
  const { kind, q, r, cityName = '' } = dto.place;
  const hex = `(${q},${r})`;
  switch (kind) {
    case 'cityDefense':
      return { miejsce: `obrona miasta ${cityName}`, lokacja: `${cityName} · heks miasta` };
    case 'cityAttack':
      return { miejsce: `atak miasta ${cityName}`, lokacja: `${cityName} · heks miasta` };
    // Web pokazuje surowy id terenu: mapa `terrainLabelPl` ma klucze wielką literą, a `terenBazowy` jest małą.
    case 'nearCity':
      return { miejsce: `${dto.terrain} przy ${cityName}`, lokacja: `${cityName} · ${hex}` };
    case 'field':
      return { miejsce: dto.terrain, lokacja: hex };
    case 'storm':
      return { miejsce: `${cityName} (mur)`, lokacja: hex };
  }
}

/** Linia rozbicia obrony (web `cityDefenseBreakdownLines`, `game/defenseBreakdown.ts:296`; przedrostek `main.ts:33378`). */
export function defenseModifierLine(line: PreBattleModifierBridgeDto): PreBattleModifier {
  const prefix = line.ownerLabel === undefined ? '' : `${line.ownerLabel}: `;
  switch (line.kind) {
    case 'garrisonFortify':
      return { tekst: `${prefix}Garnizon (Ufortyfikuj) +${line.pct}% Obrony — ${line.affected} z ${line.total} jednostek`, typ: 'pos' };
    case 'veteran':
      return { tekst: `${prefix}Premia weterana +${line.pct}% Obrony — ${line.affected} z ${line.total} jednostek`, typ: 'pos' };
    case 'civBonus':
      return {
        tekst: `${prefix}Bonus cywilizacji obrońcy: Matrix:${line.paramId} — ${line.affected} z ${line.total} jednostek`,
        typ: 'pos',
      };
    case 'difficulty':
      return { tekst: `${prefix}Bonus trudności (Trudny)`, wartosc: `+${line.pct}% Atak/Obrona`, typ: 'pos' };
  }
}

/** `PreBattleInfo` okna z odpowiedzi silnika. Pola z luk (`defenderCanRetreat`, `isBarbarian`…) zostają pominięte. */
export function toPreBattleInfo(dto: PreBattleBridgeDto): PreBattleInfo {
  return {
    atakujacy: toSide(dto, 'attacker'),
    obronca: toSide(dto, 'defender'),
    teren: dto.terrain,
    szanseAtkPct: dto.attackerWinPct,
    ...placeTexts(dto),
    tura: dto.turn,
    canRetreat: dto.canRetreat,
    warunki: dto.defenseModifiers.map(defenseModifierLine),
  };
}
