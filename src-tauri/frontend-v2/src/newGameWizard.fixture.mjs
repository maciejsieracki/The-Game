// Rust answers for the real new-game wizard (not a test: no `.test.`). Data from rust-port/engine/data; the menus are
// small stand-ins of the engine rules, but they depend on the question, so a wizard that asks for the wrong map, epoch
// or world gets other values.
import { readFileSync } from 'node:fs';

const repo = new URL('../../../', import.meta.url);
const data = (name) => JSON.parse(readFileSync(new URL(`rust-port/engine/data/${name}.json`, repo), 'utf8'));
const civs = data('civs');
const uiParams = data('ui-params');
// Web row (`gra/data/ui-params.json` @07d2fbd72) that the Rust data does not have yet; the wizard already reads it.
uiParams.nowa_gra.ustawienia.push({
  key: 'auto_build_enabled', label: 'Automatyzacja budowy', opts: ['Włączona', 'Wyłączona'], descs: ['', ''], domyslny: 1,
});
const setting = (key) => uiParams.nowa_gra.ustawienia.find((s) => s.key === key);
const EPOCHS = ['kamien', 'braz', 'zelazo'];
const WORLDS = { Kontynenty: ['kontynenty', 30], Pangea: ['pangea', 40], Wyspy: ['wyspy', 20], Ziemia: ['ziemia', 20] };
const TIERS = { Mało: 'low', Normalnie: 'medium', Dużo: 'high' };
const LAND = [20, 30, 40, 50, 60, 70, 80];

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
  return {
    ...catalog,
    newGameQueries: {
      mapSizeMenuLabel: map,
      defaultMiastaPanstwaFromMapLabel: cityStates[1],
      miastaPanstwaMenuForMapLabel: menu(cityStates),
      civTypes: {
        startEpochId: query.start_epoch_id, maxCivTypesForStartEpoch: 15,
        defaultCivTypesFromMapLabel: civTypes[1], civTypesMenuForMapLabel: menu(civTypes),
      },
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
