export interface NewGameStartResolvers {
  clampMiastaPanstwaCount(count: number, allowZero?: boolean): number;
  defaultCivTypesFromMapLabel(mapSize: string): number;
  defaultMiastaPanstwaFromMapLabel(mapSize: string): number;
  typSwiataFromMenuLabel(label: string): string;
}

export interface NewGameStartInput {
  mapSize: string;
  worldType: string;
  typSwiata: string;
  difficulty: string;
  cityStatesCount: number;
  rivals: string;
  civTypesCount: number;
  advanced?: { cityStateDifficultyOverride?: 'easy' | 'normal' | 'hard' | 'off' | null };
}

export interface EffectiveNewGameStartSettings {
  mapSize: string;
  worldType: 'kontynenty' | 'pangea' | 'wyspy' | 'ziemia';
  difficulty: 'easy' | 'normal' | 'hard';
  civTypesCount: number;
  cityStatesCount: number;
}

/** Resolve the start values once for both the staged preflight and the committed menu state. */
export function resolveNewGameStartSettings(params: NewGameStartInput, resolvers: NewGameStartResolvers): EffectiveNewGameStartSettings {
  const validWorldTypes: EffectiveNewGameStartSettings['worldType'][] = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
  const rawWorldType = params.typSwiata || resolvers.typSwiataFromMenuLabel(params.worldType || 'Kontynenty');
  const worldType = validWorldTypes.includes(rawWorldType as EffectiveNewGameStartSettings['worldType'])
    ? rawWorldType as EffectiveNewGameStartSettings['worldType']
    : 'kontynenty';
  const difficultyMap: Record<string, EffectiveNewGameStartSettings['difficulty']> = {
    'Łatwy': 'easy', 'Normalny': 'normal', 'Trudny': 'hard',
    easy: 'easy', normal: 'normal', hard: 'hard',
  };
  const mapSize = params.mapSize || 'Standardowy';
  const override = params.advanced?.cityStateDifficultyOverride;
  const cityStatesCount = override === 'off'
    ? resolvers.clampMiastaPanstwaCount(0, true)
    : resolvers.clampMiastaPanstwaCount(
        params.cityStatesCount
        || parseInt(String(params.rivals), 10)
        || resolvers.defaultMiastaPanstwaFromMapLabel(mapSize),
      );
  const civTypesCount = params.civTypesCount || resolvers.defaultCivTypesFromMapLabel(mapSize);
  return {
    mapSize,
    worldType,
    difficulty: difficultyMap[params.difficulty] ?? 'normal',
    civTypesCount,
    cityStatesCount,
  };
}
