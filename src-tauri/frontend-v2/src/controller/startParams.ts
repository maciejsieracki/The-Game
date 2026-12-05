/** Isolated adapter for the CIV1-02-confirmed WEB fields; intentionally not wired to Start. */
type DensityTier = 'low' | 'medium' | 'high';
type DensityByPart<T> = Readonly<{
  resources: T;
  rivers: T;
  desert: T;
  forest: T;
  relief: T;
}>;

export interface ConfirmedWebStartFields {
  /** WEB sends this as decimal text; Rust StartGameParams uses u16. */
  rivals: string;
  cityStatesCount: number;
  worldDensity: DensityByPart<DensityTier>;
  /** Preserve WEB labels verbatim and separately from the normalized tiers. */
  worldDensityLabels: DensityByPart<string>;
}

export interface RustStartParamsConfirmedFields {
  rivals: number;
  cityStatesCount: number;
  worldDensity: DensityByPart<DensityTier>;
  worldDensityLabels: DensityByPart<string>;
}

const PARTS = ['resources', 'rivers', 'desert', 'forest', 'relief'] as const;
const TIERS = new Set<DensityTier>(['low', 'medium', 'high']);

function isU16(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 0xffff;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readDensityPart(value: Record<string, unknown>, field: string, part: (typeof PARTS)[number], normalized: boolean): string {
  if (!Object.prototype.hasOwnProperty.call(value, part)) {
    throw new TypeError(`${field}.${part} must be an own property`);
  }
  const item = value[part];
  if (normalized ? !TIERS.has(item as DensityTier) : typeof item !== 'string') {
    throw new TypeError(`${field}.${part} is invalid`);
  }
  return item as string;
}

function readDensityFields(value: unknown, field: string, normalized: boolean): DensityByPart<string> {
  if (!isRecord(value)) throw new TypeError(`${field} must be an object`);
  const resources = readDensityPart(value, field, 'resources', normalized);
  const rivers = readDensityPart(value, field, 'rivers', normalized);
  const desert = readDensityPart(value, field, 'desert', normalized);
  const forest = readDensityPart(value, field, 'forest', normalized);
  const relief = readDensityPart(value, field, 'relief', normalized);
  return { resources, rivers, desert, forest, relief };
}

/** Convert only the confirmed payload fields; this does not supply defaults or infer semantics. */
export function adaptConfirmedStartParams(input: ConfirmedWebStartFields): RustStartParamsConfirmedFields {
  if (!isRecord(input)) throw new TypeError('start params must be an object');
  if (typeof input.rivals !== 'string' || !/^\d+$/.test(input.rivals)) {
    throw new TypeError('rivals must be decimal text');
  }
  const rivals = Number(input.rivals);
  if (!isU16(rivals)) throw new RangeError('rivals is outside Rust u16 range');
  if (typeof input.cityStatesCount !== 'number' || !isU16(input.cityStatesCount)) {
    throw new RangeError('cityStatesCount is outside Rust u16 range');
  }
  const worldDensity = readDensityFields(input.worldDensity, 'worldDensity', true);
  const worldDensityLabels = readDensityFields(input.worldDensityLabels, 'worldDensityLabels', false);

  return {
    rivals,
    cityStatesCount: input.cityStatesCount,
    worldDensity: worldDensity as DensityByPart<DensityTier>,
    worldDensityLabels,
  };
}
