/** Normal frontend-v2 entry point for the Rust-backed New Game flow. */
import { createController, createTauriTransport, installStaticCatalog, isTauriAvailable } from './controller';
import type { StaticCatalogDto } from './viewmodel/types';
import type { NewGameFlowQueryInput } from './ui/newGameFlow';
import type { NewGameParams } from './ui/newGameFlow';
import type { NewGameCatalogReader } from './controller/newGameCatalog.ts';
import { createNewGameCatalogReader } from './controller/newGameCatalog.ts';
import { availabilityMapFromBatch, createRustNewGameQueriesProvider, planCivAvailabilityBatch } from './controller/newGameQueries';
import type { CivAvailabilityQueryDto, NewGameCatalogDto } from './controller/newGameCatalog.ts';
import { createSessionEventTransport } from './controller/sessionEvents.ts';
import { EVENT_STATE_CHANGED, TAURI_ENGINE_COMMAND } from './controller/commands';
import type { StartGameParams } from './controller/commands';
import { projectVisibleMap } from './rendering/visibleMap.ts';
import type { MapCoord } from './rendering/visibleMap.ts';
import { decodeRenderSession } from './rendering/renderPayload.ts';
import type { RenderSessionSnapshot } from './rendering/renderPayload.ts';
import { renderVisibleMapSvg } from './rendering/visibleMapSvg.ts';
import { attachHexSelection } from './controller/hexSelection.ts';
import { createFoundFirstCityAction, foundFirstCityAvailability } from './controller/foundFirstCity.ts';
import { renderFoundFirstCityPanel, setFoundCityTarget } from './ui/foundFirstCityPanel.ts';
import { presentHexInfo } from './controller/hexInfoPresenter.ts';
import { tileIcon } from './ui/hexTileYieldIcons.ts';
import type { FirstCityState } from './controller/foundFirstCity.ts';
import { createSaveLoadActions, createSaveStore } from './controller/saveLoad.ts';
import { renderSaveLoadPanel } from './ui/saveLoadPanel.ts';
import { civColorsFromCatalog, renderRivalsPanel } from './ui/rivalsPanel.ts';
import type { RivalsState } from './ui/rivalsPanel.ts';
import { createMapViewClient, EVENT_MAP_VIEW_CHANGED, isMapView, effectiveMapView } from './controller/mapView.ts';
import { createMapViewToggle } from './ui/mapViewToggle.ts';
import { availableLanguages, getLanguage, onLanguageChange, setLanguage, t } from './i18n';
import { createLanguageSetting } from './controller/languageSetting.ts';
import { createLanguageSwitch, createSettingsPanel } from './ui/languageSwitch.ts';

type SessionState = FirstCityState & RivalsState & {
  sessionId?: unknown;
  turn?: unknown;
  // R-CLAUDE-KATALOG-PAYLOAD-B: odpowiedz State nie niesie `tiles` (mapa idzie przez render_session), tylko `tileCount`.
  map?: { width?: unknown; height?: unknown; tileCount?: unknown };
  params?: { civId?: unknown; civName?: unknown; unsupportedFeatures?: unknown };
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
  app.replaceChildren(node('h1', 'Civ The Game'), node('p', 'Łączenie z silnikiem Rust…'));
  if (!isTauriAvailable()) {
    app.replaceChildren(node('h1', 'Silnik Rust niedostępny'), node('p', 'Uruchom aplikację Tauri. Tryb MOCK nie zastępuje zwykłego startu.'));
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
    app.replaceChildren(node('h1', 'Nie udało się połączyć z Rust'), node('p', errorText(error)));
    return;
  }

  // NewGameFlow consumes only these exact catalog sections. Other panels stay unmounted.
  installStaticCatalog(initialCatalog as unknown as StaticCatalogDto);
  const shell = node('section');
  shell.style.cssText = 'display:flex;flex-direction:column;gap:12px;padding:24px;min-width:320px;';
  shell.append(node('h1', 'Civ The Game — sesja Rust'));
  const status = node('p', 'Katalog startowy odczytany z Rust.');
  shell.append(status);
  const newGame = node('button', 'Nowa gra');
  newGame.type = 'button';
  shell.append(newGame);
  const startLanguageSwitch = createLanguageSwitch(document, languageSwitchOptions);
  shell.append(startLanguageSwitch.element);
  app.replaceChildren(shell);

  // Map view switch 2D SVG <-> 3D window (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221).
  // The 2D map below stays rendered in both views; 3D lives in the separate `map3d` window.
  const mapViewClient = createMapViewClient(tauriTransport);
  const mapViewToggle = createMapViewToggle(document, mapViewClient, await mapViewClient.load(), {
    switchTo: (target) => t(target === '3d' ? 'map-view-switch-to-3d' : 'map-view-switch-to-2d'),
    unavailable: () => t('map-view-3d-unavailable'),
  });
  shell.insertBefore(mapViewToggle.element, newGame);
  void tauriTransport
    .listen<unknown>(EVENT_MAP_VIEW_CHANGED, (payload) => {
      if (!isMapView(payload)) return;
      const available = mapViewToggle.status().available;
      mapViewToggle.update({ available, stored: payload, view: effectiveMapView(payload, available) });
    })
    .catch(() => {});

  // Views built from `t()` are re-read in place on a language change; the session and its DOM stay.
  let refreshSessionView: () => void = () => {};
  const refreshTranslatedViews = () => {
    document.documentElement.lang = getLanguage();
    startLanguageSwitch.refresh();
    mapViewToggle.update(mapViewToggle.status());
    refreshSessionView();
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
    if (missingEpochs) throw new Error(`Katalog Rust nie zawiera epok startu cywilizacji: ${missingEpochs.id}`);
    const selected = input.civilizations.find((civ) => civ.id === input.civKey);
    if (!selected) throw new Error(`Brak wpisu cywilizacji w katalogu Rust: ${input.civKey}`);
    // K2: cała macierz cywilizacja×epoka w JEDNYM żądaniu (`civ_availability_batch`), razem z resztą katalogu kreatora.
    const plan = planCivAvailabilityBatch(input.civilizations, input.epochIds);
    const baseKey = JSON.stringify(['base', input.mapSizeLabel, input.startEpochId, input.worldTypeLabel,
      input.worldDensityLabels, input.cityStatesCountRaw, input.civKey, plan.queries]);
    const base = await readCatalog(baseKey, {
      map: input.mapSizeLabel,
      epoch: input.startEpochId,
      world: input.worldTypeLabel,
      densities: input.worldDensityLabels,
      extras: {
        cityStatesCountRaw: input.cityStatesCountRaw,
        civMatrixCivKey: input.civKey,
        civAvailabilityBatch: plan.queries,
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
  // Kolory rywali: `kolorHex` cywilizacji z katalogu Rust (walidowane przez `safeKolorHex`).
  const civColors = civColorsFromCatalog(initialCatalog.civs);

  let flow: typeof import('./ui/newGameFlow') | null = null;
  let nextStartAttempt = 0;
  let latestStartAttempt = 0;
  let activeGeneration = 0;
  let activeAttempt = 0;

  // Prezentacja stanu sesji; wołana po CreateSession i po `found_first_city` (ta sama generacja, nowy stan).
  const presentSession = (state: SessionState, rendered: RenderSessionSnapshot, notice?: string): void => {
    // Generacja i próba bieżącej sesji (ustawiane przy CreateSession i LoadGame); zamknięte na czas tej prezentacji.
    const sessionGeneration = activeGeneration;
    const attempt = activeAttempt;
    const unsupported = Array.isArray(state.params?.unsupportedFeatures)
      ? state.params.unsupportedFeatures.map(String).join('\n')
      : 'Brak listy unsupportedFeatures w odpowiedzi Rust.';
    const mapSummary = typeof state.map?.width === 'number' && typeof state.map?.height === 'number'
      ? `Rust zwrócił mapę ${state.map.width} × ${state.map.height} (${typeof state.map.tileCount === 'number' ? state.map.tileCount : 'brak liczby'} kafli).`
      : 'Odpowiedź nie zawierała rozmiaru mapy.';
    const result = node('section');
    // `#app` centres its child (index.html); auto margins keep a tall view scrollable from its top
    // instead of pushing the title, settings and city action above the screen.
    result.style.margin = 'auto 0';
    result.append(node('h1', 'Sesja utworzona przez Rust'));
    const settingsPanel = createSettingsPanel(document, t, createLanguageSwitch(document, languageSwitchOptions));
    let redrawHexInfo: () => void = () => {};
    refreshSessionView = () => {
      settingsPanel.refresh();
      redrawHexInfo();
    };
    result.append(settingsPanel.element);
    result.append(node('p', `sessionId: ${state.sessionId}`));
    result.append(node('p', `Cywilizacja ID (odpowiedź Rust): ${typeof state.params?.civId === 'string' ? state.params.civId : 'brak pola civId w odpowiedzi Rust'}`));
    result.append(node('p', `Cywilizacja (odpowiedź Rust): ${typeof state.params?.civName === 'string' ? state.params.civName : 'brak pola civName w odpowiedzi Rust'}`));
    result.append(node('p', `Tura: ${typeof state.turn === 'number' ? state.turn : '—'}`));
    result.append(node('p', mapSummary));
    // Gracz bez miasta (web `isAwaitingFirstPlayerCity`): akcja zakłada stolicę na heksie zaznaczonym kliknięciem
    // (R-CLAUDE-MAPA-KLIK-B; web `handleFoundCityMapClick`), a bez zaznaczenia — na heksie startowym z planu Rust.
    let pickedHex: MapCoord | null = null;
    const cityPanel = renderFoundFirstCityPanel(document, {
      state,
      sessionGeneration,
      action: foundFirstCity,
      getSelectedHex: () => pickedHex,
      // Nowy start gry w trakcie zakładania unieważnia wynik (jak render po CreateSession).
      isCurrent: () => attempt === latestStartAttempt,
      onFounded: (outcome) => {
        if (!shouldPresentRenderResult(attempt, latestStartAttempt, sessionGeneration, outcome.rendered)) return;
        presentSession(outcome.state, outcome.rendered, 'Miasto założone.');
      },
    });
    if (cityPanel) result.append(cityPanel);
    // Rywale AI i miasta-państwa z DTO (`startPlan.aiOwners`, `cities`); kolor z katalogu.
    const rivalsPanel = renderRivalsPanel(document, state, civColors);
    if (rivalsPanel) result.append(rivalsPanel);
    result.append(renderSaveLoadPanel<SessionState>(document, {
      actions: saveLoad,
      isCurrent: () => attempt === latestStartAttempt,
      onLoaded: (outcome) => {
        // Wczytanie zastępuje sesję: nowa generacja, nowa „próba” (unieważnia wyniki starej sesji).
        const loadAttempt = ++nextStartAttempt;
        latestStartAttempt = loadAttempt;
        if (!shouldPresentRenderResult(loadAttempt, latestStartAttempt, outcome.sessionGeneration, outcome.rendered)) return;
        activeGeneration = outcome.sessionGeneration;
        activeAttempt = loadAttempt;
        presentSession(outcome.state, outcome.rendered, 'Gra wczytana.');
      },
    }));
    if (notice) result.append(node('p', notice));
    result.append(node('p', `RenderClient odebrał mapę ${rendered.map.width} × ${rendered.map.height} i pierwszą ramkę tury ${rendered.frame.turn} dla sessionGeneration ${rendered.sessionGeneration}.`));
    result.append(node('p', 'Mapa poniżej jest zbudowana z DTO tej odpowiedzi RenderClient. To podgląd SVG, nie obraz natywnej sceny 3D.'));
    let projection: ReturnType<typeof projectVisibleMap>;
    try {
      projection = projectVisibleMap(rendered.map);
    } catch (error) {
      // Sesja już istnieje w Rust (CreateSession potwierdzony, ta sama generacja) — nie udawaj błędu mutacji.
      result.append(node('p', `Nie można narysować mapy: ${errorText(error)}`));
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
    mapFigure.append(svg);
    // Wybór heksa kliknięciem (odwrotna projekcja, R-CLAUDE-MAPA-KLIK-A): obrys + zdarzenie `hexSelected`; część B użyje go do stolicy/panelu kafla.
    const hexInfo = node('div');
    hexInfo.setAttribute('data-hex-selection', '');
    hexInfo.append(node('p', 'Kliknij mapę, aby wybrać heks.'));
    const foundAvailability = foundFirstCityAvailability(state);
    attachHexSelection(svg, {
      width: rendered.map.width,
      height: rendered.map.height,
      onHexSelected: (hex) => {
        pickedHex = hex;
        // Panel at once, then the yields (`get_tile_yield`) and field power (`get_field_power`) from the engine.
        void presentHexInfo({
          doc: document, container: hexInfo, hex, rendered, state, t, icon: tileIcon,
          send: (command) => controller.send(command),
          isCurrent: () => pickedHex === hex,
          registerRedraw: (redraw) => { redrawHexInfo = redraw; },
        });
        if (cityPanel && foundAvailability.available) setFoundCityTarget(cityPanel, hex, foundAvailability.position);
      },
    });
    mapFigure.append(hexInfo);
    result.append(mapFigure);
    const renderData = node('details');
    renderData.append(node('summary', 'Dane mapy i pierwszej ramki RenderClient'));
    const renderJson = node('pre');
    // Surowe DTO (MB przy dużych mapach) serializujemy dopiero po rozwinięciu — nie blokuje pierwszego rysunku.
    renderData.addEventListener('toggle', () => {
      if (!renderData.open || renderJson.textContent) return;
      renderJson.textContent = JSON.stringify({
        sessionGeneration: rendered.sessionGeneration,
        map: rendered.map,
        frame: rendered.frame,
      }, null, 2);
    });
    renderData.append(renderJson);
    result.append(renderData);
    result.append(node('h2', 'Ustawienia oznaczone przez Rust jako niewykonywane'));
    result.append(node('pre', unsupported));
    app.replaceChildren(result);
  };

  const startButton = async () => {
    if (flow) return;
    newGame.disabled = true;
    status.textContent = 'Otwieranie kreatora z katalogiem Rust…';
    try {
      flow = await import('./ui/newGameFlow');
      flow.showNewGameFlow({
        previewAvailable: false,
        hotSeatSupported: false,
        startNotice: 'Pole rivals jest nieedytowalne: serde użyje wartości domyślnej Rust 6 i oznacza je NOT_IMPLEMENTED. Liczba miast-państw pozostaje osobnym parametrem. Ustawienia „Wymagaj rozpatrzenia ofert przed końcem tury”, „Wojna epoki z udziałem gracza” i „Automatyzacja budowy” nie należą do CreateSession; w tym kreatorze są nieaktywne i nie zostaną zastosowane do sesji. Podgląd i hot-seat nie są dostępne.',
        prepareQueries,
        onCancel: () => {
          latestStartAttempt = ++nextStartAttempt;
          flow?.hideNewGameFlow();
          flow = null;
          newGame.disabled = false;
          status.textContent = 'Kreator zamknięty. Brak nowej sesji.';
        },
        onStart: async (newGameParams) => {
          const attempt = ++nextStartAttempt;
          // A newer user start supersedes any older render request immediately,
          // before the new CreateSession response can be delayed or rejected.
          latestStartAttempt = attempt;
          const params = createParams(newGameParams);
          status.textContent = 'Wysyłanie jednego CreateSession do Rust…';
          try {
            const response = await controller.send<SessionState>({ kind: 'create_session', params });
            const state = response.result.state;
            if (!state || typeof state.sessionId !== 'string') {
              throw new Error('Rust zwrócił odpowiedź bez sessionId; wynik mutacji jest niejednoznaczny. Nie ponawiamy CreateSession.');
            }
            if (!isSessionGeneration(response.sessionGeneration)) {
              throw new Error('Rust nie zwrócił tokenu sessionGeneration z tej mutacji. Nie ponawiamy CreateSession.');
            }
            const sessionGeneration = response.sessionGeneration;
            // format 2 = kompaktowe DTO (R-CLAUDE-RENDER-PAYLOAD); dekoder przywraca pełne typy, a odpowiedź bez formatu 2 przechodzi bez zmian.
            const rendered = decodeRenderSession(await tauriTransport.invoke<unknown>('render_session', {
              sessionGeneration,
              format: 2,
            }));
            if (attempt !== latestStartAttempt) return;
            if (!shouldPresentRenderResult(attempt, latestStartAttempt, sessionGeneration, rendered)) {
              throw new Error('RenderClient zwrócił mapę/ramkę z innej lub nieoznaczonej generacji sesji.');
            }
            activeGeneration = sessionGeneration;
            activeAttempt = attempt;
            flow?.hideNewGameFlow();
            presentSession(state, rendered);
          } catch (error) {
            if (attempt !== latestStartAttempt) return;
            flow?.hideNewGameFlow();
            app.replaceChildren(
              node('h1', 'CreateSession nie potwierdził wyniku'),
              node('p', `Wynik może być niejednoznaczny. Nie ponowiono mutacji. ${errorText(error)}`),
            );
          }
        },
      });
    } catch (error) {
      newGame.disabled = false;
      status.textContent = `Nie udało się otworzyć kreatora: ${errorText(error)}`;
    }
  };
  newGame.addEventListener('click', () => { void startButton(); });
}

void boot();
