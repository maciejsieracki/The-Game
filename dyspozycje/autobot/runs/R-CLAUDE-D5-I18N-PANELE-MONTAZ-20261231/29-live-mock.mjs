// Live-browser entry (scratchpad, not in the repo): the Tauri mock of main.cityPanel.test.mjs, ported to the browser.
import cityJson from '/tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta/src-tauri/src/gpu3d/testdata/city-panel.json';
import frameFixture from '/tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta/src-tauri/frontend-v2/src/rendering/fixtures/render-session-full.json';
import uiParams from '/tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta/gra/data/ui-params.json';
const [EMPTY_CITY, CITY_WITH_UNITS] = cityJson;
const clone = (x) => JSON.parse(JSON.stringify(x));
const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams,
  constants: { newGameDefaultPlayerCivId: 'rzymianie', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50] },
};
const rust = { available: true, mapUi: [], mapCity: null, generation: 0, turn: 1, game: null, calls: [], inputs: [], shown3d: 0, hold: {}, refuse: null, listeners: new Map() };
window.__rust = rust;
const state = () => ({ sessionId: `s-${rust.generation}`, turn: rust.turn,
  map: { width: frameFixture.map.width, height: frameFixture.map.height, tileCount: 1 },
  params: { civId: 'rzymianie', civName: 'Rzymianie', unsupportedFeatures: [] },
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Rzym', aiOwners: [] }, ...clone(rust.game.state) });
const rendered = (sessionGeneration) => {
  const copy = clone(frameFixture);
  Object.assign(copy.frame, { turn: rust.turn, viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 0x3b7dd8 }], ...clone(rust.game.frame) });
  return { ...copy, sessionGeneration };
};
function panelOf(cityId) {
  const city = rust.game.state.cities.find((c) => c.id === cityId && c.ownerId === 1);
  if (!city) throw Object.assign(new Error(`get_city_panel: city ${cityId} refused`), { code: 'engine_rejected' });
  return { ...clone(rust.game.cityPanel), cityId, name: city.name, population: city.population, hex: { q: city.position.x, r: city.position.y } };
}
function newSession(game = EMPTY_CITY.game) { Object.assign(rust, { generation: rust.generation + 1, turn: 1, game: clone(game), mapCity: null }); }
function engineCommand({ requestId, contractVersion, command }) {
  const extra = {};
  if (command.kind === 'get_new_game_catalog') extra.newGameCatalog = catalog;
  else if (command.kind === 'create_session' || command.kind === 'load_game') newSession();
  else if (command.kind === 'save_game') extra.saveGame = '{"save":1}';
  else if (command.kind === 'advance_turn') rust.turn += 1;
  else if (command.kind === 'get_city_panel') extra.cityPanel = panelOf(command.city_id);
  return { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: rust.game ? state() : {} }, ...extra };
}
window.__TAURI__ = {
  event: { async listen(name, handler) { rust.listeners.set(name, [...rust.listeners.get(name) ?? [], handler]); return () => {}; } },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'set_language_setting') return null;
      if (command === 'focus_map3d') rust.shown3d += 1;
      if (command === 'get_map_view' || command === 'focus_map3d') return { available: rust.available, stored: '3d', view: '3d' };
      if (command === 'gpu3d_input') {
        rust.inputs.push(clone(args.input));
        if (args.input.kind === 'mapUi' && args.input.sessionGeneration === rust.generation) rust.mapCity = args.input.cityPanel;
        return null;
      }
      const kind = command === 'render_session' ? command : args.request.command.kind;
      rust.calls.push(kind);
      return command === 'render_session' ? rendered(args.sessionGeneration) : engineCommand(args.request);
    },
  },
};
window.__ORIG = { EMPTY_CITY, CITY_WITH_UNITS };
