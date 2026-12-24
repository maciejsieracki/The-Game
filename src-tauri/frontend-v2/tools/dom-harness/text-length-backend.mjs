/**
 * text-length-backend.mjs — Rust answers for the text-length measurement (measure-text-length.mjs).
 *
 * Same stub as `bootMain` in src/viewRefresh.fixture.mjs, but run in Node and exposed over HTTP, because the real
 * src/main.ts runs in Chromium here (not in jsdom). The wizard uses `wizardCatalog` from src/newGameWizard.fixture.mjs,
 * the game session uses src/rendering/fixtures/render-session-full.json plus two player units, and the diplomacy list
 * uses the "six known states, one war" step of src/diploList.fixture.mjs.
 * City scenes (`setScene`) take the state, frame and city panel of src/cityPanel.fixture.mjs (the same fixture the
 * city-panel tests play), so the panel, the city list and the city-attack choice get the same answers as in the tests.
 * Not a test (no `.test.` in the name); only measure-text-length.mjs uses it.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { wizardCatalog } from '../../src/newGameWizard.fixture.mjs';
import { DIPLO_STEPS } from '../../src/diploList.fixture.mjs';

const root = new URL('../../', import.meta.url);
const frameJson = JSON.parse(readFileSync(fileURLToPath(new URL('src/rendering/fixtures/render-session-full.json', root)), 'utf8'));
// Engine commands that only answer with the current state (the panel, the list and the attack choice ask for them).
const STATE_ONLY = ['get_state', 'select_unit'];

/**
 * Creates the Rust stub for one page load. `lang` is the language the app reads from the settings command; `view` is the
 * map view the app reads ('2d' = the SVG preview, '3d' = the 3D window, where the city panel, the city list and the
 * city-attack choice are used).
 */
export function createRustStub(lang, view = '2d') {
  const frame = structuredClone(frameJson);
  const playerUnit = (id, q, r) => ({
    id, ownerId: 1, typeId: 'Zwiadowca', hex: { q, r }, ruchMax: 2, ruchLeft: 2, hp: 10, hpMax: 10, inGarnizon: false, isGeneral: false,
  });
  Object.assign(frame.frame, {
    viewer: { ownerId: 1, fogActive: true },
    owners: [{ ownerId: 1, color: 0x3b7dd8 }, { ownerId: 2, color: 0xaa0000 }],
    units: [playerUnit(11, 3, 0), playerUnit(12, 1, 1)],
  });
  let sessionState = {
    sessionId: 's-1',
    turn: 1,
    selectedUnitId: 11,
    units: [
      { id: 11, ownerId: 1, position: { x: 3, y: 0 }, movement: 2, movementMax: 2 },
      { id: 12, ownerId: 1, position: { x: 1, y: 1 }, movement: 2, movementMax: 2 },
    ],
    map: { width: 4, height: 6, tileCount: 24 },
    params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: ['rivals'] },
    cities: [],
    startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [{ ownerId: 2, civId: 'rzym', displayName: 'Rzym' }] },
  };
  let cityPanel = null;
  const state = { generation: 0 };
  const viewAnswer = () => (view === '3d'
    ? { available: true, stored: '3d', view: '3d' }
    : { available: false, stored: null, view: '2d' });

  /** Shows a city scene: `game` is `EMPTY_CITY.game` or `CITY_WITH_UNITS.game` of src/cityPanel.fixture.mjs. */
  function setScene(game) {
    Object.assign(frame.frame, structuredClone(game.frame));
    sessionState = { ...sessionState, ...structuredClone(game.state) };
    cityPanel = structuredClone(game.cityPanel);
  }

  function respond(command, args) {
    if (command === 'get_language_setting') return lang;
    if (command === 'set_language_setting') return null;
    if (command === 'get_map_view' || command === 'focus_map3d') return viewAnswer();
    if (command === 'gpu3d_input') return null;
    if (command === 'render_session') return { ...structuredClone(frame), sessionGeneration: args.sessionGeneration };
    if (command !== 'engine_command') throw new Error(`harness: unknown command ${command}`);
    const { requestId, contractVersion, command: engine } = args.request;
    const response = {
      contractVersion, requestId, sessionGeneration: state.generation, result: { kind: 'state', state: structuredClone(sessionState) },
    };
    if (engine.kind === 'get_new_game_catalog') return { ...response, newGameCatalog: wizardCatalog(engine) };
    if (engine.kind === 'save_game') return { ...response, sessionGeneration: state.generation, saveGame: '{"save":1}' };
    if (engine.kind === 'clear_selection') return response;
    if (STATE_ONLY.includes(engine.kind)) return response;
    if (engine.kind === 'get_city_panel') {
      const city = sessionState.cities.find((c) => c.id === engine.city_id && c.ownerId === 1);
      if (!city || !cityPanel) throw Object.assign(new Error(`get_city_panel: city ${engine.city_id} refused`), { code: 'engine_rejected' });
      return {
        ...response,
        cityPanel: { ...structuredClone(cityPanel), cityId: city.id, name: city.name, population: city.population, hex: { q: city.position.x, r: city.position.y } },
      };
    }
    if (engine.kind === 'get_diplo_list') {
      const step = structuredClone(DIPLO_STEPS[1]);
      return { ...response, sessionGeneration: state.generation, diploList: step.diploList, result: { kind: 'state', state: { ...sessionState, cities: step.cities } } };
    }
    if (engine.kind !== 'create_session' && engine.kind !== 'load_game') throw new Error(`harness: unsupported ${engine.kind}`);
    state.generation += 1;
    return { ...response, sessionGeneration: state.generation };
  }
  return { respond, setScene, get generation() { return state.generation; } };
}
