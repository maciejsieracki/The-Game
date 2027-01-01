/** Normal frontend-v2 entry point for the Rust-backed New Game flow. */
import { createController, createTauriTransport, installStaticCatalog, isTauriAvailable } from './controller';
import type { StaticCatalogDto } from './viewmodel/types';
import type { NewGameFlowQueryInput } from './ui/newGameFlow';
import type { NewGameParams } from './ui/newGameFlow';
import type { NewGameCatalogReader } from './controller/newGameCatalog.ts';
import { createNewGameCatalogReader } from './controller/newGameCatalog.ts';
import { availabilityMapFromBatch, createRustNewGameQueriesProvider, planCivAvailabilityBatch } from './controller/newGameQueries';
import type { CivAvailabilityQueryDto, NewGameCatalogDto, NewGameLimitsRequestDto } from './controller/newGameCatalog.ts';
import { createSessionEventTransport } from './controller/sessionEvents.ts';
import { EVENT_STATE_CHANGED, TAURI_ENGINE_COMMAND } from './controller/commands';
import type { EngineCommand, StartGameParams } from './controller/commands';
import { projectVisibleMap } from './rendering/visibleMap.ts';
import type { MapCoord } from './rendering/visibleMap.ts';
import { decodeRenderSession } from './rendering/renderPayload.ts';
import type { RenderSessionSnapshot } from './rendering/renderPayload.ts';
import { renderVisibleMapSvg } from './rendering/visibleMapSvg.ts';
import { attachHexInfoSlot } from './controller/hexInfoSlot.ts';
import type { HexInfoSlot } from './controller/hexInfoSlot.ts';
import { createFoundFirstCityAction, foundFirstCityAvailability } from './controller/foundFirstCity.ts';
import { showHintMessage } from './controller/hintToast.ts';
import { createUnplacedCivsNotice } from './controller/unplacedCivsNotice.ts';
import { renderFoundFirstCityPanel, setFoundCityTarget } from './ui/foundFirstCityPanel.ts';
import { presentHexInfo } from './controller/hexInfoPresenter.ts';
import { tileIcon } from './ui/hexTileYieldIcons.ts';
import type { FirstCityState } from './controller/foundFirstCity.ts';
import { attachBattleAudio } from './controller/battleAudio.ts';
import { attachMarchAudio } from './controller/marchAudio.ts';
import { attachCameraKeys } from './controller/cameraKeys.ts';
import { attachGameKeys, createEndTurn, listenMapKeys } from './controller/mapWindowKeys.ts';
import { createSaveLoadActions, createSaveStore } from './controller/saveLoad.ts';
import type { LoadOutcome } from './controller/saveLoad.ts';
import { createSaveKeys } from './controller/saveKeys.ts';
import { createTauriSaveSlotsService } from './controller/saveSlots.ts';
import { hideSaveLoadDialog } from './ui/saveLoadDialog';
import { renderSaveLoadPanel } from './ui/saveLoadPanel.ts';
import { civColorsFromCatalog, renderRivalsPanel } from './ui/rivalsPanel.ts';
import type { RivalsState } from './ui/rivalsPanel.ts';
import { createMapViewClient, EVENT_MAP_VIEW_CHANGED, EVENT_MAP3D_FIRST_FRAME } from './controller/mapView.ts';
import type { MapViewStatus } from './controller/mapView.ts';
import { showMapLoadingOverlay } from './ui/mapLoadingOverlay.ts';
import type { MapLoadingOverlayHandle, MapLoadingOverlayMode, MapLoadingOverlayOptions } from './ui/mapLoadingOverlay.ts';
import { createMapViewToggle } from './ui/mapViewToggle.ts';
import { createCameraFocus } from './controller/cameraFocus.ts';
import { createCityAttack } from './controller/cityAttack.ts';
import { createCityPanelHost } from './controller/cityPanelHost.ts';
import { createCityPick } from './controller/cityPick.ts';
import { createForeignCityPick } from './controller/foreignCityPick.ts';
import { listenMapPress } from './controller/mapPress.ts';
import { createSiegeEnd } from './controller/siegeEnd.ts';
import { createMapStateRefresh, listenMinimapView, listenUnitArrived } from './controller/mapStateEvents.ts';
import { createMapUi } from './controller/mapUiState.ts';
import { createCameraFocusPanels, FOG_EXPLORED_BRIGHTNESS } from './controller/cameraFocusPanels.ts';
import type { FocusCommand } from './controller/cameraFocusPanels.ts';
import { availableLanguages, getLanguage, onLanguageChange, setLanguage, t, tryT } from './i18n';
import { createLanguageSetting, reportSystemLanguage } from './controller/languageSetting.ts';
import { createLanguageSwitch, createSettingsPanel } from './ui/languageSwitch.ts';
import { createStartScreenLock, keepViewState } from './viewRefresh.ts';
import { LocalizedError } from './controller/localizedError.ts';
import { createNewGameErrorScreen } from './ui/newGameError.ts';

type SessionState = FirstCityState & RivalsState & {
  sessionId?: unknown;
  turn?: unknown;
  selectedUnitId?: number | null;
  // R-CLAUDE-KATALOG-PAYLOAD-B: odpowiedz State nie niesie `tiles` (mapa idzie przez render_session), tylko `tileCount`.
  map?: { width?: unknown; height?: unknown; tileCount?: unknown };
  params?: { civId?: unknown; civName?: unknown; unsupportedFeatures?: unknown; mapSize?: unknown; difficulty?: unknown };
};


function isSessionGeneration(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

/** Czy wynik renderu należy jeszcze zaprezentować (ta sama próba i ta sama generacja sesji). */
function shouldPresentRenderResult(
  attempt: number,
  latestAttempt: number,
  expectedGeneration: number,
  result: RenderSessionSnapshot,
): boolean {
  return attempt === latestAttempt
    && Number.isSafeInteger(expectedGeneration)
    && expectedGeneration > 0
    && result !== null
    && typeof result === 'object'
    && Number.isSafeInteger(result.sessionGeneration)
    && result.sessionGeneration === expectedGeneration;
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Sets the element text from `text()` now and again on every redraw of the view (language change). */
function bindText<E extends Element>(redraws: Array<() => void>, element: E, text: () => string): E {
  const draw = () => { element.textContent = text(); };
  draw();
  redraws.push(draw);
  return element;
}

function createParams(params: NewGameParams): StartGameParams {
  // `rivals` is deliberately omitted. Serde's documented StartGameParams default is 6,
  // and Rust marks that feature NOT_IMPLEMENTED; it is not mapped from cityStatesCount.
  return {
    civId: params.civId,
    civName: params.civName,
    epoch: params.epoch,
    epochId: params.epochId,
    difficulty: params.difficulty,
    mapSize: params.mapSize,
    speed: params.speed,
    worldType: params.worldType,
    typSwiata: params.typSwiata,
    seed: params.seed,
    mapQualityLabel: params.mapQualityLabel,
    mapQuality: params.mapQuality,
    renderQualityLabel: params.renderQualityLabel,
    renderQuality: params.renderQuality,
    mapDetailQualityLabel: params.mapDetailQualityLabel,
    mapDetailQuality: params.mapDetailQuality,
    civTypesCount: params.civTypesCount,
    cityStatesCount: params.cityStatesCount,
    worldDensity: params.worldDensity,
    worldDensityLabels: params.worldDensityLabels,
    landFractionPercent: params.landFractionPercent,
    advanced: params.advanced,
    selectedAiCivIds: params.selectedAiCivIds,
    villageRewardsEnabled: params.villageRewardsEnabled,
  };
}

async function boot(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) throw new Error('frontend-v2: brak #app');
  app.replaceChildren(node('h1', 'Civ The Game'), node('p', t('boot-connecting')));
  if (!isTauriAvailable()) {
    app.replaceChildren(node('h1', t('boot-rust-unavailable-title')), node('p', t('boot-rust-unavailable-text')));
    return;
  }

  const tauriTransport = createTauriTransport();
  const commandTransport = createSessionEventTransport(tauriTransport, {
    commandName: TAURI_ENGINE_COMMAND,
    eventName: EVENT_STATE_CHANGED,
  });
  const controller = createController(commandTransport);
  // Language (R-CLAUDE-I18N-WYBOR-JEZYKA-A): stored choice before the first translated view,
  // otherwise the system language (EN fallback).
  // The system language, before any stored choice is applied (the 3D window title follows it).
  await reportSystemLanguage(tauriTransport, getLanguage());
  const languageSetting = createLanguageSetting(tauriTransport, { availableLanguages, getLanguage, setLanguage });
  await languageSetting.load();
  const languageSwitchOptions = {
    t,
    current: getLanguage,
    languages: availableLanguages(),
    choose: languageSetting.choose,
  };
  let initialCatalog: NewGameCatalogDto;
  try {
    initialCatalog = await createNewGameCatalogReader(tauriTransport).load();
  } catch (error) {
    app.replaceChildren(node('h1', t('boot-rust-connect-failed')), node('p', errorText(error)));
    return;
  }

  // NewGameFlow, the camera focus panels and the diplomacy list consume only these exact catalog sections. Other panels stay unmounted.
  installStaticCatalog({
    ...initialCatalog,
    constants: { ...initialCatalog.constants, fogExploredBrightness: FOG_EXPLORED_BRIGHTNESS },
  } as unknown as StaticCatalogDto);
  // After the catalog: a module of the panel reads it when it is evaluated (`ui/leaderPortraits.ts`).
  const { createDiploListPanel } = await import('./controller/diploListMount.ts');
  const { createCityListPanel } = await import('./controller/cityListMount.ts');
  const { createFieldBattle } = await import('./controller/fieldBattle.ts');
  // The summary module reads the catalog when evaluated (`ui/leaderPortraits.ts`): import it after the catalog, as above.
  const { isPostBattleSummaryOpen } = await import('./ui/postBattleSummary.ts');
  const shell = node('section');
  shell.style.cssText = 'display:flex;flex-direction:column;gap:12px;padding:24px;min-width:320px;';
  // Ekran startowy jest `inert`, gdy otwarty jest kreator (nakładka zasłania przełącznik; Tab wraca pod spód).
  const startLock = createStartScreenLock(shell);
  // Start screen texts; re-read on a language change.
  const startRedraws: Array<() => void> = [];
  shell.append(bindText(startRedraws, node('h1'), () => t('start-title')));
  let statusText = () => t('start-catalog-read');
  const status = bindText(startRedraws, node('p'), () => statusText());
  const setStatus = (text: () => string) => {
    statusText = text;
    status.textContent = text();
  };
  shell.append(status);
  const newGame = bindText(startRedraws, node('button'), () => t('start-new-game'));
  newGame.type = 'button';
  shell.append(newGame);
  const startLanguageSwitch = createLanguageSwitch(document, languageSwitchOptions);
  shell.append(startLanguageSwitch.element);
  app.replaceChildren(shell);

  // Map view switch 2D SVG <-> 3D window (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221).
  // The 2D map below stays rendered in both views; 3D lives in the separate `map3d` window.
  // Loading board of the 3D window (owner decision 2026-12-31, A): it stays in `main` from the start of a
  // 3D session until the first presented frame of that session (`map3d://first-frame`). A switch to 2D, a
  // failure or the timeout hides it; a switch back to 3D shows it again while that frame is still pending.
  // The signal names its session and may arrive before the answer that starts that session in `main` (the
  // render thread gets the session first), so every announced generation is remembered.
  const MAP3D_BOARD_TIMEOUT_MS = 90_000;
  let map3dBoard: MapLoadingOverlayHandle | null = null;
  let map3dBoardTimer = 0;
  let map3dBoardOptions: MapLoadingOverlayOptions | null = null;
  let map3dFirstFramePending = false;
  let map3dBoardGeneration = 0;
  const map3dShownGenerations = new Set<number>();
  // Rust keeps `main` above the 3D window while the board is up (gpu3d/board_order.rs): the board state goes
  // there with every show and hide, so the 3D window comes back on top when the board is taken down.
  const reportMap3dBoard = (up: boolean) => {
    tauriTransport.invoke<void>('gpu3d_input', { input: { kind: 'boardUp', up } }).catch(() => {});
  };
  const hideMap3dBoard = () => {
    window.clearTimeout(map3dBoardTimer);
    if (!map3dBoard) return;
    map3dBoard.hide();
    map3dBoard = null;
    reportMap3dBoard(false);
  };
  const showMap3dBoard = (status: MapViewStatus) => {
    if (status.view !== '3d') {
      hideMap3dBoard();
      return;
    }
    if (!map3dFirstFramePending || !map3dBoardOptions || map3dBoard) return;
    map3dBoard = showMapLoadingOverlay(map3dBoardOptions);
    dropDanglingTypeSeparator();
    reportMap3dBoard(true);
    map3dBoardTimer = window.setTimeout(hideMap3dBoard, MAP3D_BOARD_TIMEOUT_MS);
  };
  // The overlay joins size and map type with a separator. The session carries no type label yet, so the
  // separator would hang after the size. mapLoadingOverlay.ts is a pinned copy of web (repin-ui3-manifest.json),
  // so the trailing separator is removed here instead of in the copy.
  const dropDanglingTypeSeparator = () => {
    document.querySelectorAll<HTMLElement>('.civ-map-load-overlay .civ-map-load-meta').forEach((meta) => {
      meta.textContent = (meta.textContent ?? '').replace(/\s*·\s*$/u, '');
    });
  };
  /** A session starts in `main` (new game or load): its board waits for the first frame of this session. */
  const beginMap3dBoard = (
    mode: MapLoadingOverlayMode, state: SessionState, sessionGeneration: number, saveLabel?: string,
  ) => {
    hideMap3dBoard();
    const width = Number(state.map?.width);
    const height = Number(state.map?.height);
    map3dBoardOptions = {
      seed: 0,
      rozmiarLabel: width > 0 && height > 0 ? `${width}×${height}` : '',
      // The session carries no map type label yet: the meta line shows the size only (see the report).
      typLabel: '',
      mode,
      // A load from a slot shows the label of the save instead of size and type (web `loadGameFromSlot`).
      saveLabel,
    };
    map3dBoardGeneration = sessionGeneration;
    map3dFirstFramePending = !map3dShownGenerations.has(sessionGeneration);
    showMap3dBoard(mapViewToggle.status());
  };
  const mapViewClient = createMapViewClient(tauriTransport);
  const mapViewToggle = createMapViewToggle(document, mapViewClient, await mapViewClient.load(), {
    switchTo: (target) => t(target === '3d' ? 'map-view-switch-to-3d' : 'map-view-switch-to-2d'),
    unavailable: () => t('map-view-3d-unavailable'),
  }, showMap3dBoard);
  shell.insertBefore(mapViewToggle.element, newGame);
  // The 3D window was closed or its surface gave up: ask Rust again, because 3D may now be unavailable.
  // Asked once more when the listener is ready, so a change between `load()` and `listen()` is not lost.
  const reloadMapView = async () => {
    mapViewToggle.update(await mapViewClient.load());
    focusPanels.redrawToolbar();
  };
  void tauriTransport
    .listen<unknown>(EVENT_MAP_VIEW_CHANGED, () => { void reloadMapView(); })
    .then(reloadMapView)
    .catch(() => {});
  void tauriTransport
    .listen<{ sessionGeneration?: unknown } | null>(EVENT_MAP3D_FIRST_FRAME, (payload) => {
      const generation = payload?.sessionGeneration;
      if (!isSessionGeneration(generation)) return;
      map3dShownGenerations.add(generation);
      // A late signal of an earlier session leaves the board of the current one.
      if (generation !== map3dBoardGeneration) return;
      map3dFirstFramePending = false;
      hideMap3dBoard();
    })
    .catch(() => {});

  // Views built from `t()` are re-read in place on a language change; the session and its DOM stay.
  let refreshSessionView: () => void = () => {};
  // The perf report chip (perfReport.ts) sets its labels at creation; refresh them here without changing the pinned file.
  const refreshPerfReportChip = () => {
    const chip = document.getElementById('civ-perf-chip');
    if (!chip) return;
    chip.textContent = t('prr-title-short');
    chip.title = t('prr-chip-title');
  };
  const refreshTranslatedViews = () => {
    document.documentElement.lang = getLanguage();
    for (const draw of startRedraws) draw();
    startLanguageSwitch.refresh();
    mapViewToggle.update(mapViewToggle.status());
    refreshSessionView();
    refreshPerfReportChip();
  };
  refreshTranslatedViews();
  onLanguageChange(refreshTranslatedViews);

  const catalogReads = new Map<string, Promise<NewGameCatalogDto>>();
  type CatalogReadOptions = {
    map?: string;
    epoch?: string;
    world?: string;
    densities?: NewGameFlowQueryInput['worldDensityLabels'];
    extras?: {
      cityStatesCountRaw?: number;
      civMatrixCivKey?: string;
      civStartEpochs?: readonly string[];
      civSelectedEpochId?: string;
      civAvailabilityBatch?: readonly CivAvailabilityQueryDto[];
      newGameLimits?: NewGameLimitsRequestDto;
    };
  };
  const readCatalog = (
    key: string,
    args: CatalogReadOptions,
  ): Promise<NewGameCatalogDto> => {
    const cached = catalogReads.get(key);
    if (cached) return cached;
    const reader: NewGameCatalogReader = createNewGameCatalogReader(
      tauriTransport, args.map, args.epoch, args.world, args.densities, args.extras,
    );
    const promise = reader.load().catch((error) => {
      if (catalogReads.get(key) === promise) catalogReads.delete(key);
      throw error;
    });
    catalogReads.set(key, promise);
    return promise;
  };

  const prepareQueries = async (input: NewGameFlowQueryInput) => {
    const missingEpochs = input.civilizations.find((civ) => civ.startEpochs.length === 0);
    if (missingEpochs) throw new Error(t('error-missing-epochs', { civId: missingEpochs.id }));
    const selected = input.civilizations.find((civ) => civ.id === input.civKey);
    if (!selected) throw new Error(t('error-missing-civ', { civKey: input.civKey }));
    // K2: cała macierz cywilizacja×epoka w JEDNYM żądaniu (`civ_availability_batch`), razem z resztą katalogu kreatora.
    const plan = planCivAvailabilityBatch(input.civilizations, input.epochIds);
    // D4 wizard limits: the land share and the chosen civ count are part of the request, so they are part of the key too.
    const limitsRequest: NewGameLimitsRequestDto = {
      worldTypeMenuLabel: input.worldTypeLabel,
      landFractionPercent: input.landFractionPercent,
      ...(input.civTypesCount === undefined ? {} : { civTypesCount: input.civTypesCount }),
      cityStatesCount: input.cityStatesCountRaw,
    };
    const baseKey = JSON.stringify(['base', input.mapSizeLabel, input.startEpochId, input.worldTypeLabel,
      input.worldDensityLabels, input.cityStatesCountRaw, input.landFractionPercent, input.civTypesCount,
      input.civKey, plan.queries]);
    const base = await readCatalog(baseKey, {
      map: input.mapSizeLabel,
      epoch: input.startEpochId,
      world: input.worldTypeLabel,
      densities: input.worldDensityLabels,
      extras: {
        cityStatesCountRaw: input.cityStatesCountRaw,
        civMatrixCivKey: input.civKey,
        civAvailabilityBatch: plan.queries,
        newGameLimits: limitsRequest,
      },
    });
    const availability = availabilityMapFromBatch(plan.keys, base.civAvailabilityBatch);
    return createRustNewGameQueriesProvider(base, { ...input, epochId: input.startEpochId }, availability);
  };

  // Akcja „Załóż miasto” (SESJA-AI-B2-A): jedna komenda `found_first_city` + odświeżenie `render_session` (format 2).
  const foundFirstCity = createFoundFirstCityAction({
    send: (command) => controller.send<SessionState>(command),
    renderSession: (sessionGeneration) => tauriTransport.invoke<unknown>('render_session', { sessionGeneration, format: 2 }),
  });

  // Zapis/wczytanie (SESJA-AI-B2-B): `save_game` raz → tekst zapisu; `load_game` raz → nowa generacja + render_session.
  let saveStorage: Storage | null = null;
  try { saveStorage = window.localStorage; } catch { saveStorage = null; }
  const saveLoad = createSaveLoadActions({
    send: (command) => controller.send<SessionState>(command),
    renderSession: (sessionGeneration) => tauriTransport.invoke<unknown>('render_session', { sessionGeneration, format: 2 }),
    store: createSaveStore(saveStorage),
  });
  // Civilisations that did not fit on the map: said once, after the first city (main button or 3D window).
  const unplacedCivsNotice = createUnplacedCivsNotice((count) => {
    showHintMessage(t('session-unplaced-civs', { count: String(count) }), 8000);
  });
  // Kolory rywali: `kolorHex` cywilizacji z katalogu Rust (walidowane przez `safeKolorHex`).
  const civColors = civColorsFromCatalog(initialCatalog.civs);

  const renderSession = async (sessionGeneration: number) => decodeRenderSession(
    await tauriTransport.invoke<unknown>('render_session', { sessionGeneration, format: 2 }),
  );
  const endTurn = createEndTurn<SessionState>({
    sessionGeneration: () => activeGeneration,
    isLoading: () => saveLoad.busy,
    send: (command) => controller.send<SessionState>(command),
    renderSession,
    present: (state, rendered) => {
      const before = shownFrame;
      presentSession(state, rendered);
      focusPanels.showNewUnit(before);
    },
  });

  // Minimap, army list and Space move the 3D camera (R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223).
  const cameraFocus = createCameraFocus(tauriTransport);
  const mapUi = createMapUi(tauriTransport);
  const diploList = createDiploListPanel({
    send: (command) => controller.send(command),
    sessionGeneration: () => activeGeneration,
    rendered: () => shownFrame,
    camera: cameraFocus,
    changed: () => focusPanels.redrawToolbar(),
  });
  // The list of the player's cities (web `createCityListHud`, `main.ts:26530`); its medallion is in `cameraFocusPanels.ts`.
  const cityList = createCityListPanel({
    send: (command) => controller.send(command),
    sessionGeneration: () => activeGeneration,
    renderSession,
    openCity: (cityId) => {
      focusPanels.hideLists();
      cityPanelHost.open(cityId);
    },
    changed: () => focusPanels.redrawToolbar(),
  });
  const focusPanels = createCameraFocusPanels({
    camera: cameraFocus,
    mapUi,
    has3d: () => mapViewToggle.status().available,
    send: (command: FocusCommand) => controller.send(command as EngineCommand),
    renderSession,
    isTurnEnding: () => endTurn.busy,
    isCityPickOpen: () => cityPick.active || foreignCityPick.active || siegeEnd.active || fieldBattle.active || cityPanelHost.active,
    closeCityPanel: () => cityPanelHost.close(false),
    isCityPanelOpen: () => cityPanelHost.active,
    diploList,
    cityList,
  });
  // The frame on the minimap follows the camera of the 3D window.
  listenMinimapView(tauriTransport, (view) => focusPanels.cameraView(view));

  let flow: typeof import('./ui/newGameFlow') | null = null;
  let nextStartAttempt = 0;
  let latestStartAttempt = 0;
  let activeGeneration = 0;
  let activeAttempt = 0;
  const is3dGame = () => activeGeneration > 0 && mapViewToggle.status().view === '3d';
  /** Re-reads the save buttons of the session view on the screen. */
  let redrawSaveButtons = (): void => {};
  // Ctrl or Meta with S and L: quick save and the list of saves.
  const saveKeys = createSaveKeys<SessionState>({
    actions: saveLoad,
    slots: createTauriSaveSlotsService(tauriTransport),
    sessionGeneration: () => activeGeneration,
    showLoaded: (outcome, saveLabel) => showLoaded(outcome, saveLabel),
    lastSaveChanged: () => redrawSaveButtons(),
    mapWindow: {
      bringMainForward: () => { tauriTransport.invoke<void>('gpu3d_input', { input: { kind: 'loadListShown' } }).catch(() => {}); },
      focus: () => { if (is3dGame()) mapViewClient.focus3d().catch(() => {}); },
    },
    t,
    tryT,
    hint: showHintMessage,
  });
  // Pan keys of the 3D camera while this window has the focus; not on the start screen, in the wizard or in the 2D view.
  // The list of saves follows the battle signal too.
  attachCameraKeys(tauriTransport, is3dGame, (open) => saveKeys.battleChanged(open));
  attachBattleAudio(tauriTransport);
  // The march of the units in the 3D window.
  const marchAudio = attachMarchAudio(tauriTransport);
  // Escape, N and the save keys of the game; the same keys and Space pressed in the 3D window.
  attachGameKeys({
    quickSave: () => { void saveKeys.quickSave(); },
    openLoadList: (fromMap) => { void saveKeys.openLoadList(fromMap); },
    dismissSelection: () => {
      if (siegeEnd.active || fieldBattle.active) return; // `isBattleSceneOpen`
      // Pressed before the choice is on the screen; later the window itself takes Escape.
      if (cityPick.active) cityPick.close(true);
      else if (foreignCityPick.active) foreignCityPick.close(true);
      else if (is3dGame()) focusPanels.dismissSelection();
    },
    endTurn: () => { if (!siegeEnd.active && !fieldBattle.active) void endTurn.run(); },
  });
  /** The frame of the session view on the screen. */
  let shownFrame: RenderSessionSnapshot | null = null;
  // The one place that opens the panel of an own city: a click on an empty city in the 3D window, "City" in the choice
  // "city or unit?".
  const cityPanelHost = createCityPanelHost({
    transport: tauriTransport,
    send: (command) => controller.send(command),
    canUse: () => activeGeneration > 0 && !saveLoad.busy && !siegeEnd.active && !fieldBattle.active,
    turnEnd: () => endTurn.running,
    sessionGeneration: () => activeGeneration,
    rendered: () => shownFrame,
    camera: cameraFocus,
    mapUi,
    panels: focusPanels,
    closeChoices: () => { cityPick.close(false); foreignCityPick.close(false); },
    coverPage: (covered) => {
      app.style.visibility = covered ? 'hidden' : '';
      app.toggleAttribute('inert', covered);
    },
    focusMap: () => { if (is3dGame()) mapViewClient.focus3d().catch(() => {}); },
  });
  // Click on an own city with units in the 3D window.
  const cityPick = createCityPick({
    transport: tauriTransport,
    canUse: () => is3dGame() && !saveLoad.busy && !siegeEnd.active && !fieldBattle.active,
    turnEnd: () => endTurn.running,
    sessionGeneration: () => activeGeneration,
    panels: focusPanels,
    openCityPanel: (cityId) => cityPanelHost.open(Number(cityId)),
  });
  // Hex panel of the foreign city for "information"; set when the map is rendered (below).
  let showForeignCityHex: ((hex: MapCoord) => void) | null = null;
  // Click on a visible foreign city with no unit selected in the 3D window.
  const foreignCityPick = createForeignCityPick({
    transport: tauriTransport,
    canUse: () => is3dGame() && !saveLoad.busy && !siegeEnd.active && !fieldBattle.active,
    sessionGeneration: () => activeGeneration,
    showHex: (hex) => showForeignCityHex?.(hex),
  });
  // Click on a foreign city with a wall in the 3D window.
  const cityAttack = createCityAttack({
    transport: tauriTransport,
    send: (command) => {
      if (command.kind === 'start_siege_storm') cityPanelHost.close(false);
      return controller.send(command);
    },
    mapView: mapViewClient,
    canUse: () => is3dGame() && !saveLoad.busy && !siegeEnd.active && !fieldBattle.active,
    turnEnd: () => endTurn.running,
    sessionGeneration: () => activeGeneration,
    panels: focusPanels,
  });
  // End of a siege battle fought in the 3D window.
  const siegeEnd = createSiegeEnd({
    transport: tauriTransport,
    sessionGeneration: () => activeGeneration,
    is3dView: () => mapViewToggle.status().view === '3d',
    closeChoices: () => {
      cityPick.close(false);
      foreignCityPick.close(false);
      cityAttack.close();
      cityPanelHost.close(false);
      focusPanels.hideLists(); // in the web no list is open over a battle
    },
  });
  // The field battle that waits after a march with an attack, in both views of the map.
  const fieldBattle = createFieldBattle({
    send: (command) => controller.send(command),
    refresh: () => focusPanels.refresh((state, rendered) => refreshSession(state, rendered)),
    closeChoices: () => {
      cityPick.close(false);
      foreignCityPick.close(false);
      cityAttack.close();
      cityPanelHost.close(false);
      focusPanels.hideLists();
    },
    opened: () => {
      if (is3dGame()) tauriTransport.invoke<void>('gpu3d_input', { input: { kind: 'fieldBattleShown' } }).catch(() => {});
    },
    focusMap: () => { if (is3dGame()) mapViewClient.focus3d().catch(() => {}); },
    save: () => saveKeys.quickSave(),
  });
  listenMapKeys(tauriTransport, is3dGame);
  listenMapPress({ transport: tauriTransport, sessionGeneration: () => activeGeneration, panels: focusPanels });
  // Orders given in the 3D window refresh the view in place.
  let refreshSession: (state: SessionState, rendered: RenderSessionSnapshot) => void = () => {};
  /** The shown state is newer than the open city panel and the diplomacy list. */
  let panelsDue = false;
  const isBusy = () => foundFirstCity.busy || saveLoad.busy || endTurn.busy;
  // A march of the 3D window that used up the moves leads to the next army.
  listenUnitArrived({
    transport: tauriTransport,
    sessionGeneration: () => activeGeneration,
    isBusy: () => isBusy() || !is3dGame(),
    arrived: (march) => focusPanels.marchFinished(march),
  });
  const mapState = createMapStateRefresh({
    transport: tauriTransport,
    sessionGeneration: () => activeGeneration,
    isBusy,
    refresh: () => focusPanels.refresh((state, rendered) => refreshSession(state, rendered)),
    // A march and the selection dropped by the panel arrive as two events: the panels are read once, after the last one.
    settled: () => {
      if (panelsDue) {
        cityPanelHost.refresh();
        diploList.refresh();
        cityList.refresh();
      }
      panelsDue = false;
    },
  });
  // Settings section of the current session view; its open state survives a rebuild of the view.
  let sessionSettings: HTMLDetailsElement | null = null;

  // Prezentacja stanu sesji; wołana po CreateSession i po `found_first_city` (ta sama generacja, nowy stan).
  const presentSession = (
    state: SessionState,
    rendered: RenderSessionSnapshot,
    notice?: 'session-notice-founded' | 'session-notice-loaded',
  ): void => {
    // Generacja i próba bieżącej sesji (ustawiane przy CreateSession i LoadGame); zamknięte na czas tej prezentacji.
    const sessionGeneration = activeGeneration;
    const attempt = activeAttempt;
    shownFrame = rendered;
    unplacedCivsNotice(state, sessionGeneration);
    focusPanels.unmount();
    fieldBattle.sync(state, rendered);
    const unsupported = Array.isArray(state.params?.unsupportedFeatures)
      ? state.params.unsupportedFeatures.map(String).join('\n')
      : null;
    const result = node('section');
    // `#app` centres its child (index.html); auto margins keep a tall view scrollable from its top
    // instead of pushing the title, settings and city action above the screen.
    result.style.margin = 'auto 0';
    // The minimap covers the bottom left corner: the end of the view can be scrolled above it.
    result.style.paddingBottom = '210px';
    // Every text of this view is re-read on a language change (`refreshSessionView`); state stays.
    const redraws: Array<() => void> = [];
    const append = (tag: 'h1' | 'h2' | 'p' | 'pre', text: () => string) => {
      result.append(bindText(redraws, node(tag), text));
    };
    append('h1', () => t('session-title'));
    const settingsPanel = createSettingsPanel(document, t, createLanguageSwitch(document, languageSwitchOptions));
    settingsPanel.element.open = sessionSettings?.open ?? false;
    sessionSettings = settingsPanel.element;
    // The same 2D/3D switch as on the start screen; it moves here, because this view replaces that screen.
    settingsPanel.element.append(mapViewToggle.element);
    let redrawHexInfo: () => void = () => {};
    refreshSessionView = () => {
      settingsPanel.refresh();
      for (const draw of redraws) draw();
      redrawHexInfo();
      // Lista armii przebudowuje się w miejscu: przewinięcie i fokus klawiatury wraca przez keepViewState.
      keepViewState(document.querySelector<HTMLElement>('.civ-army-list-hud'), () => focusPanels.redraw());
      cityPanelHost.redraw();
      diploList.redraw();
      cityList.redraw();
      fieldBattle.redraw();
    };
    result.append(settingsPanel.element);
    append('p', () => t('session-id', { id: String(state.sessionId) }));
    append('p', () => t('session-civ-id', {
      value: typeof state.params?.civId === 'string' ? state.params.civId : t('session-civ-id-missing'),
    }));
    append('p', () => t('session-civ-name', {
      value: typeof state.params?.civName === 'string' ? state.params.civName : t('session-civ-name-missing'),
    }));
    append('p', () => t('session-turn', { turn: typeof state.turn === 'number' ? String(state.turn) : '—' }));
    append('p', () => typeof state.map?.width === 'number' && typeof state.map?.height === 'number'
      ? t('session-map-summary', {
        width: String(state.map.width),
        height: String(state.map.height),
        count: typeof state.map.tileCount === 'number' ? String(state.map.tileCount) : t('session-map-count-missing'),
        countNum: typeof state.map.tileCount === 'number' ? state.map.tileCount : Number.NaN,
      })
      : t('session-map-missing'));
    // Gracz bez miasta (web `isAwaitingFirstPlayerCity`): akcja zakłada stolicę na heksie zaznaczonym kliknięciem
    // (R-CLAUDE-MAPA-KLIK-B; web `handleFoundCityMapClick`), a bez zaznaczenia — na heksie startowym z planu Rust.
    // The picked hex lives in the hex panel slot (`controller/hexInfoSlot.ts`), attached once the map is drawn.
    let hexSlot: HexInfoSlot | null = null;
    const createCityPanel = () => renderFoundFirstCityPanel(document, {
      state,
      sessionGeneration,
      action: foundFirstCity,
      getSelectedHex: () => hexSlot?.picked() ?? null,
      t,
      registerRedraw: (draw) => { redraws.push(draw); },
      // Nowy start gry w trakcie zakładania unieważnia wynik (jak render po CreateSession).
      isCurrent: () => attempt === latestStartAttempt,
      onFounded: (outcome) => {
        if (!shouldPresentRenderResult(attempt, latestStartAttempt, sessionGeneration, outcome.rendered)) return;
        presentSession(outcome.state, outcome.rendered, 'session-notice-founded');
      },
    });
    let foundAvailability = foundFirstCityAvailability(state);
    let cityPanel = createCityPanel();
    if (cityPanel) result.append(cityPanel);
    // Rywale AI i miasta-państwa z DTO (`startPlan.aiOwners`, `cities`); kolor z katalogu.
    let rivalsPanel = renderRivalsPanel(document, state, civColors, t, tryT);
    if (rivalsPanel) result.append(rivalsPanel);
    const saveLoadPanel = renderSaveLoadPanel<SessionState>(document, {
      actions: saveLoad,
      t,
      registerRedraw: (draw) => {
        redraws.push(draw);
        redrawSaveButtons = draw;
      },
      isCurrent: () => attempt === latestStartAttempt,
      onLoaded: (outcome) => { showLoaded(outcome); },
    });
    result.append(saveLoadPanel);
    redraws.push(() => {
      const next = renderRivalsPanel(document, state, civColors, t, tryT);
      rivalsPanel?.remove();
      if (next) saveLoadPanel.before(next);
      rivalsPanel = next;
    });
    const noticeLine = node('p');
    const drawNotice = () => {
      noticeLine.textContent = notice ? t(notice) : '';
      noticeLine.hidden = !notice;
    };
    drawNotice();
    redraws.push(drawNotice);
    result.append(noticeLine);
    append('p', () => t('session-render-info', {
      width: String(rendered.map.width),
      height: String(rendered.map.height),
      turn: String(rendered.frame.turn),
      generation: String(rendered.sessionGeneration),
    }));
    append('p', () => t('session-map-preview'));
    let projection: ReturnType<typeof projectVisibleMap>;
    try {
      projection = projectVisibleMap(rendered.map);
    } catch (error) {
      // Sesja już istnieje w Rust (CreateSession potwierdzony, ta sama generacja) — nie udawaj błędu mutacji.
      append('p', () => t('session-map-error', { message: errorText(error) }));
      app.replaceChildren(result);
      return;
    }
    const mapFigure = node('figure');
    mapFigure.style.cssText = 'margin:12px 0;padding:12px;background:#101923;border:1px solid #43505c;border-radius:8px;';
    const svg = renderVisibleMapSvg(document, projection, {
      width: rendered.map.width,
      height: rendered.map.height,
      sessionGeneration: rendered.sessionGeneration,
    });
    const drawMapLabel = () => svg.setAttribute('aria-label', t('session-map-aria', {
      width: String(rendered.map.width),
      height: String(rendered.map.height),
      generation: String(rendered.sessionGeneration),
    }));
    drawMapLabel();
    redraws.push(drawMapLabel);
    mapFigure.append(svg);
    // Wybór heksa kliknięciem (odwrotna projekcja, R-CLAUDE-MAPA-KLIK-A): obrys + zdarzenie `hexSelected`; część B użyje go do stolicy/panelu kafla.
    // Panel at once, then the yields (`get_tile_yield`) and field power (`get_field_power`) from the engine.
    const fillHexInfo = (hex: MapCoord, hexInfo: HTMLElement, isCurrent: () => boolean): Promise<void> => presentHexInfo({
      doc: document, container: hexInfo, hex, rendered, state, t, tryT, icon: tileIcon,
      send: (command) => controller.send(command),
      isCurrent,
      registerRedraw: (redraw) => { redrawHexInfo = redraw; },
    });
    const hexInfo = node('div');
    hexInfo.setAttribute('data-hex-selection', '');
    const hexHint = bindText(redraws, node('p'), () => t('session-click-hex'));
    hexInfo.append(hexHint);
    // Right click (web `contextmenu`, `main.ts:32218-32230`): nothing happens while the post-battle summary is open.
    // The gallery and animation flags of the web have no counterpart in this window (no reader in frontend-v2); the
    // city panel is not under the map `svg`, so the web gate for it is structural. Unit selection (web
    // `dismissPlayerUnitSelectionIfAny`) goes through the focus panels only in the 3D game, as the Escape key does above.
    hexSlot = attachHexInfoSlot(svg, {
      width: rendered.map.width,
      height: rendered.map.height,
      container: hexInfo,
      hint: hexHint,
      fill: fillHexInfo,
      onPicked: (hex) => {
        if (cityPanel && foundAvailability.available) setFoundCityTarget(cityPanel, hex, foundAvailability.position, t);
      },
      isBlocked: () => isPostBattleSummaryOpen(),
      onDismissSelection: () => { if (is3dGame()) focusPanels.dismissSelection(); },
    });
    // "Information" at a foreign city (web `showForeignCityHexContext`, `main.ts:13284`): the hex of the city is picked.
    showForeignCityHex = (hex) => hexSlot?.pick(hex);
    mapFigure.append(hexInfo);
    result.append(mapFigure);
    const renderData = node('details');
    renderData.append(bindText(redraws, node('summary'), () => t('session-render-data')));
    const renderJson = node('pre');
    // Surowe DTO (MB przy dużych mapach) serializujemy dopiero po rozwinięciu — nie blokuje pierwszego rysunku.
    const drawRenderJson = () => {
      if (!renderData.open || renderJson.textContent) return;
      renderJson.textContent = JSON.stringify({
        sessionGeneration: rendered.sessionGeneration,
        map: rendered.map,
        frame: rendered.frame,
      }, null, 2);
    };
    renderData.addEventListener('toggle', drawRenderJson);
    renderData.append(renderJson);
    result.append(renderData);
    append('h2', () => t('session-unsupported-title'));
    append('pre', () => unsupported ?? t('session-unsupported-missing'));
    app.replaceChildren(result);
    focusPanels.mount(rendered, state.selectedUnitId ?? null);
    // Every text above reads `state` and `rendered`, so the elements, the picked hex and the scroll position stay.
    refreshSession = (nextState, nextRendered) => {
      state = nextState;
      rendered = nextRendered;
      shownFrame = rendered;
      panelsDue = true;
      fieldBattle.sync(state, rendered);
      unplacedCivsNotice(state, activeGeneration);
      const availability = foundFirstCityAvailability(state);
      if (availability.available !== foundAvailability.available) {
        foundAvailability = availability;
        const next = createCityPanel();
        if (next) cityPanel?.replaceWith(next);
        else cityPanel?.remove();
        cityPanel = next;
        if (!availability.available) notice = 'session-notice-founded';
      }
      for (const draw of redraws) draw();
      renderJson.textContent = '';
      drawRenderJson();
      hexSlot?.refill();
    };
    mapState.presented();
    cityPanelHost.refresh();
    diploList.refresh();
    cityList.refresh();
  };

  /** A loaded game takes the place of the shown one (web `loadGameFromSlot`), also from the start screen. */
  const showLoaded = (outcome: LoadOutcome<SessionState>, saveLabel?: string): boolean => {
    // Wczytanie zastępuje sesję: nowa generacja, nowa „próba” (unieważnia wyniki starej sesji).
    const loadAttempt = ++nextStartAttempt;
    latestStartAttempt = loadAttempt;
    if (!shouldPresentRenderResult(loadAttempt, latestStartAttempt, outcome.sessionGeneration, outcome.rendered)) return false;
    activeGeneration = outcome.sessionGeneration;
    activeAttempt = loadAttempt;
    mapUi.newSession(activeGeneration); // `prepareSessionForLoad`, `:9792`
    marchAudio.newGame(); // `startGameMusic`, `:14114`
    hideSaveLoadDialog(); // `:9702`
    closeWizard(); // `hideNewGameFlow`, `:9703`
    cityPick.close(false); // `resetStuckInteractiveState`, `:9705`
    cityAttack.close(); // `prepareSessionForLoad`, `:9790`
    cityPanelHost.close(false); // `:9704`
    diploList.drop();
    cityList.drop();
    siegeEnd.drop();
    beginMap3dBoard('load', outcome.state, outcome.sessionGeneration, saveLabel);
    presentSession(outcome.state, outcome.rendered, 'session-notice-loaded');
    return true;
  };

  /** Closes the wizard. A failing `hideNewGameFlow` leaves the overlay visible, so it is hidden directly. */
  const closeWizard = () => {
    const open = flow;
    flow = null;
    try {
      open?.hideNewGameFlow();
    } catch {
      const overlay = document.querySelector<HTMLElement>('.civ-newgame');
      if (overlay) overlay.style.display = 'none';
    }
    startLock.unlock();
  };

  // A new game that did not start: plain words and one way out, back to the wizard with the same choices.
  // The wizard is reachable from the start screen only, so that screen returns under it.
  const showNewGameError = (error: unknown, params: NewGameParams) => {
    console.error('frontend-v2: the new game did not start', error);
    closeWizard();
    cityPick.close(false);
    foreignCityPick.close(false);
    cityAttack.close();
    cityPanelHost.close(false);
    diploList.drop();
    cityList.drop();
    siegeEnd.drop();
    fieldBattle.drop();
    focusPanels.unmount();
    const screen = createNewGameErrorScreen(document, {
      t,
      error,
      languageSwitch: createLanguageSwitch(document, languageSwitchOptions),
      onReturn: () => {
        refreshSessionView = () => {};
        shell.insertBefore(mapViewToggle.element, newGame); // the game view may have taken it over
        app.replaceChildren(shell);
        newGame.disabled = false;
        void startButton(params);
      },
    });
    refreshSessionView = screen.refresh;
    app.replaceChildren(screen.element);
    screen.focus();
  };

  const startButton = async (resume?: NewGameParams) => {
    // `newGame.disabled` też chroni okres między kliknięciem a przypisaniem `flow` (await importu): drugi klik nie otwiera drugiego kreatora.
    if (flow || newGame.disabled) return;
    newGame.disabled = true;
    setStatus(() => t('start-opening-wizard'));
    try {
      flow = await import('./ui/newGameFlow');
      startLock.lock();
      flow.showNewGameFlow({
        previewAvailable: false,
        hotSeatSupported: false,
        startNotice: t('start-notice'),
        prepareQueries,
        resume,
        onCancel: () => {
          latestStartAttempt = ++nextStartAttempt;
          closeWizard();
          newGame.disabled = false;
          // Blokada (inert) odebrała fokus przyciskowi, który otworzył kreator: wraca na niego (jak zamknięcie okna dialogowego).
          newGame.focus();
          setStatus(() => t('start-wizard-closed'));
        },
        onStart: async (newGameParams) => {
          const attempt = ++nextStartAttempt;
          // A newer user start supersedes any older render request immediately,
          // before the new CreateSession response can be delayed or rejected.
          latestStartAttempt = attempt;
          const params = createParams(newGameParams);
          setStatus(() => t('start-sending'));
          try {
            const response = await controller.send<SessionState>({ kind: 'create_session', params });
            const state = response.result.state;
            if (!state || typeof state.sessionId !== 'string') {
              throw new LocalizedError('The engine response has no session ID.', 'error-no-session-id');
            }
            if (!isSessionGeneration(response.sessionGeneration)) {
              throw new LocalizedError('The engine response has no session generation.', 'error-no-generation');
            }
            const sessionGeneration = response.sessionGeneration;
            // format 2 = kompaktowe DTO (R-CLAUDE-RENDER-PAYLOAD); dekoder przywraca pełne typy, a odpowiedź bez formatu 2 przechodzi bez zmian.
            const rendered = decodeRenderSession(await tauriTransport.invoke<unknown>('render_session', {
              sessionGeneration,
              format: 2,
            }));
            if (attempt !== latestStartAttempt) return;
            if (!shouldPresentRenderResult(attempt, latestStartAttempt, sessionGeneration, rendered)) {
              throw new LocalizedError('The map or frame belongs to another session.', 'error-stale-render');
            }
            activeGeneration = sessionGeneration;
            activeAttempt = attempt;
            mapUi.newSession(activeGeneration);
            marchAudio.newGame();
            cityPick.close(false);
            foreignCityPick.close(false);
            cityAttack.close();
            cityPanelHost.close(false);
            diploList.drop();
            cityList.drop();
            siegeEnd.drop();
            hideSaveLoadDialog();
            closeWizard();
            beginMap3dBoard('create', state, sessionGeneration);
            presentSession(state, rendered);
          } catch (error) {
            if (attempt !== latestStartAttempt) return;
            // The error screen shows no game: no key, no click in the 3D window and no late answer may reach one.
            activeGeneration = 0;
            showNewGameError(error, newGameParams);
          }
        },
      });
    } catch (error) {
      // Błąd po przypisaniu `flow` albo po dodaniu nakładki do DOM: `flow` zerujemy (inaczej `if (flow) return;` blokuje
      // każde kolejne otwarcie), a częściowo zbudowaną nakładkę ukrywamy (`hideNewGameFlow` zostawia ją w DOM z display:none
      // i kolejne `showNewGameFlow` ją przebudowuje). Błąd `hideNewGameFlow` nie może przerwać odblokowania przycisku.
      // Nakładka mogła też nie powstać (brak elementu); odblokowanie niżej musi się wykonać mimo to.
      closeWizard();
      newGame.disabled = false;
      setStatus(() => t('start-wizard-open-failed', { message: errorText(error) }));
    }
  };
  newGame.addEventListener('click', () => { void startButton(); });
}

void boot();
