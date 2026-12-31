// Rust answers for the real new-game wizard (not a test: no `.test.`). Data from rust-port/engine/data; the menus are
// small stand-ins of the engine rules, but they depend on the question, so a wizard that asks for the wrong map, epoch
// or world gets other values.
// The wizard limits (D4) follow the engine's bridge: the reference menus and the limit table come from
// data/new-game-limits.json, which the generator writes from the measurement CSV. Requests without `new_game_limits`
// get the stand-in menus as before.
import { readFileSync } from 'node:fs';

const repo = new URL('../../../', import.meta.url);
const data = (name) => JSON.parse(readFileSync(new URL(`rust-port/engine/data/${name}.json`, repo), 'utf8'));
const civs = data('civs');
const uiParams = data('ui-params');
const limitsData = data('new-game-limits');
// Web row (`gra/data/ui-params.json` @07d2fbd72) that the Rust data does not have yet; the wizard already reads it.
uiParams.nowa_gra.ustawienia.push({
  key: 'auto_build_enabled', label: 'Automatyzacja budowy', opts: ['Włączona', 'Wyłączona'], descs: ['', ''], domyslny: 1,
});
const setting = (key) => uiParams.nowa_gra.ustawienia.find((s) => s.key === key);
const EPOCHS = ['kamien', 'braz', 'zelazo'];
const WORLDS = { Kontynenty: ['kontynenty', 30], Pangea: ['pangea', 40], Wyspy: ['wyspy', 20], Ziemia: ['ziemia', 20] };
const TIERS = { Mało: 'low', Normalnie: 'medium', Dużo: 'high' };
// Ascending stand-in order. The engine's order (udzial_ladu.opcje_procent) is descending; the frontend does not depend on it.
const LAND = [20, 30, 40, 50, 60, 70, 80];

/** Land share as the engine snaps it (rule 5): clamped to the measured range, rounded down to 10. */
const snapLand = (land) => Math.floor(Math.min(80, Math.max(20, land)) / 10) * 10;
/** Engine `triple` order (min, default, max) of the reference values. */
const triple = (values) => [...values].sort((a, b) => a - b);
/** Engine `menu_bundle_from_triple_capped`: the smallest option always stays, the others stay up to the cap. */
const keptOpts = (values, cap) => values.filter((value, index) => index === 0 || cap === null || value <= cap);
/** Engine `highest_allowed`. */
const highestAllowed = (opts, cap) => {
  if (cap === null) return opts[opts.length - 1];
  const allowed = opts.filter((value) => value <= cap);
  return allowed.length > 0 ? Math.max(...allowed) : opts[0];
};
/** Engine `value_under_cap`. */
const valueUnderCap = (value, opts, cap) => (cap !== null && value > cap ? highestAllowed(opts, cap) : value);

/**
 * The wizard-limits answer for one request. Only Malenki and Maly on continents and islands are measured; every other
 * size or world type gets no cap (`null`), and its menus stay the stand-in ones (`menus: null`).
 */
function limitsRule(request, mapLabel, worldKey) {
  const reference = limitsData.reference_menu_stone[mapLabel];
  const measured = reference !== undefined && (worldKey === 'kontynenty' || worldKey === 'wyspy');
  const land = snapLand(request.landFractionPercent);
  const hasCiv = request.civTypesCount !== undefined;
  const hasCs = request.cityStatesCount !== undefined;
  if (!measured) {
    const answer = { measured: false, landFractionPercent: land };
    if (hasCiv) answer.civTypesEffective = request.civTypesCount;
    if (hasCs) answer.cityStatesEffective = request.cityStatesCount;
    return { menus: null, answer };
  }
  const row = limitsData.table.find((r) => r.size === mapLabel && r.world_type === worldKey && r.land === land);
  const civTriple = triple(reference.civ);
  const csTriple = triple(reference.city_states);
  const civMax = row.civ_max;
  const civKept = keptOpts(civTriple, civMax);
  const civDefault = valueUnderCap(civTriple[1], civKept, civMax);
  const civEffective = hasCiv ? valueUnderCap(request.civTypesCount, civKept, civMax) : undefined;
  const csMax = civEffective === undefined ? null : (row.city_states_max[String(civEffective)] ?? null);
  const csKept = keptOpts(csTriple, csMax);
  const csDefault = valueUnderCap(csTriple[1], csKept, csMax);
  const answer = { measured: true, landFractionPercent: land };
  if (civMax !== null) answer.civTypesMax = civMax;
  if (csMax !== null) answer.cityStatesMax = csMax;
  if (hasCiv) answer.civTypesEffective = civEffective;
  if (hasCs) answer.cityStatesEffective = valueUnderCap(request.cityStatesCount, csKept, csMax);
  return {
    menus: {
      civ: { opts: civKept, defaultValue: civDefault },
      cs: { opts: csKept, defaultValue: csDefault },
    },
    answer,
  };
}

/** `newGameCatalog` for one `get_new_game_catalog` command. */
export function wizardCatalog(query) {
  const catalog = {
    civs, uiParams, cityNamesPools: {}, eStartParams: {},
    constants: {
      newGameDefaultPlayerCivId: 'rzymianie', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
      maxTypyCywilizacjiMenu: 15, landFractionPercentOpts: LAND,
    },
  };
  const map = query.map_size_menu_label;
  if (map === undefined) return catalog;
  const size = setting('map_size').opts.indexOf(map) + 1;
  const menu = (values) => ({ opts: values.map(String), descs: values.map(() => ''), domyslny: 1 });
  const cityStates = [size * 2, size * 2 + 2, size * 2 + 4];
  const civTypes = [size + 1, size + 3, size + 5];
  const [worldType, land] = WORLDS[query.world_type_menu_label];
  const rule = query.new_game_limits === undefined ? null : limitsRule(query.new_game_limits, map, worldType);
  // A measured answer replaces the stand-in menus by the capped reference menus, as the engine does.
  const civMenu = rule?.menus ? { ...menu(rule.menus.civ.opts), domyslny: rule.menus.civ.opts.indexOf(rule.menus.civ.defaultValue) } : menu(civTypes);
  const csMenu = rule?.menus ? { ...menu(rule.menus.cs.opts), domyslny: rule.menus.cs.opts.indexOf(rule.menus.cs.defaultValue) } : menu(cityStates);
  const civDefault = rule?.menus ? rule.menus.civ.defaultValue : civTypes[1];
  const csDefault = rule?.menus ? rule.menus.cs.defaultValue : cityStates[1];
  return {
    ...catalog,
    newGameQueries: {
      mapSizeMenuLabel: map,
      defaultMiastaPanstwaFromMapLabel: csDefault,
      miastaPanstwaMenuForMapLabel: csMenu,
      civTypes: {
        startEpochId: query.start_epoch_id, maxCivTypesForStartEpoch: 15,
        defaultCivTypesFromMapLabel: civDefault, civTypesMenuForMapLabel: civMenu,
      },
      ...(rule ? { limits: rule.answer } : {}),
    },
    worldQueries: {
      worldTypeMenuLabel: query.world_type_menu_label,
      worldDensityLabels: query.world_density_labels,
      worldType,
      defaultLandFractionPercent: land,
      worldGenerationPreset: Object.fromEntries(Object.entries(query.world_density_labels).map(([k, v]) => [k, TIERS[v]])),
    },
    cityStatesCountClamped: query.city_states_count_raw,
    civMatrixProfile: {
      civilizationId: query.civ_matrix_civ_key, civilizationName: query.civ_matrix_civ_key,
      parameterCount: 0, activeCount: 0, inactiveCount: 0, cells: [],
    },
    civAvailabilityBatch: query.civ_availability_batch.map(({ startEpochs, selectedEpochId }) =>
      Math.min(...startEpochs.map((e) => EPOCHS.indexOf(e))) <= EPOCHS.indexOf(selectedEpochId)),
  };
}
