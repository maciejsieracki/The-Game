/** Normal frontend-v2 entry point for the Rust-backed New Game flow. */
import { createController, createTauriTransport, installStaticCatalog, isTauriAvailable } from './controller';
import type { StaticCatalogDto } from './viewmodel/types';
import type { NewGameFlowQueryInput } from './ui/newGameFlow';
import type { NewGameParams } from './ui/newGameFlow';
import type { NewGameCatalogReader } from './controller/newGameCatalog.ts';
import { createNewGameCatalogReader } from './controller/newGameCatalog.ts';
import { createRustNewGameQueriesProvider } from './controller/newGameQueries';
import type { NewGameCatalogDto } from './controller/newGameCatalog.ts';
import { createSessionEventTransport } from './controller/sessionEvents.ts';
import { EVENT_STATE_CHANGED, TAURI_ENGINE_COMMAND } from './controller/commands';
import type { StartGameParams } from './controller/commands';
import { projectVisibleMap } from './rendering/visibleMap.ts';
import type { RenderMapDto } from './rendering/visibleMap.ts';

type SessionState = {
  sessionId?: unknown;
  turn?: unknown;
  map?: { width?: unknown; height?: unknown; tiles?: unknown[] };
  params?: { civId?: unknown; civName?: unknown; unsupportedFeatures?: unknown };
};

type RenderSessionSnapshot = {
  sessionGeneration: number;
  map: RenderMapDto;
  frame: { turn: number; units: unknown[]; hexState: unknown[] };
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
  app.replaceChildren(shell);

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
    const baseKey = JSON.stringify(['base', input.mapSizeLabel, input.startEpochId, input.worldTypeLabel,
      input.worldDensityLabels, input.cityStatesCountRaw, input.civKey, selected.startEpochs]);
    const base = await readCatalog(baseKey, {
      map: input.mapSizeLabel,
      epoch: input.startEpochId,
      world: input.worldTypeLabel,
      densities: input.worldDensityLabels,
      extras: {
        cityStatesCountRaw: input.cityStatesCountRaw,
        civMatrixCivKey: input.civKey,
        civStartEpochs: selected.startEpochs,
        civSelectedEpochId: input.startEpochId,
      },
    });
    const uniqueAvailability = new Map<string, Promise<NewGameCatalogDto>>();
    for (const civ of input.civilizations) {
      for (const epoch of input.epochIds) {
        const key = `${JSON.stringify(civ.startEpochs)}\u0000${epoch}`;
        if (key === `${JSON.stringify(selected.startEpochs)}\u0000${input.startEpochId}`) continue;
        if (!uniqueAvailability.has(key)) {
          uniqueAvailability.set(key, readCatalog(JSON.stringify(['available', civ.startEpochs, epoch]), {
            extras: { civStartEpochs: civ.startEpochs, civSelectedEpochId: epoch },
          }));
        }
      }
    }
    const availability = new Map<string, boolean>();
    availability.set(`${JSON.stringify(selected.startEpochs)}\u0000${input.startEpochId}`, base.civAvailableAtEpoch!);
    for (const [key, promise] of uniqueAvailability) {
      const result = await promise;
      if (typeof result.civAvailableAtEpoch !== 'boolean') throw new Error(`Brak odpowiedzi dostępności Rust: ${key}`);
      availability.set(key, result.civAvailableAtEpoch);
    }
    return createRustNewGameQueriesProvider(base, { ...input, epochId: input.startEpochId }, availability);
  };

  let flow: typeof import('./ui/newGameFlow') | null = null;
  let nextStartAttempt = 0;
  let latestStartAttempt = 0;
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
            const rendered = await tauriTransport.invoke<RenderSessionSnapshot>('render_session', {
              sessionGeneration,
            });
            if (attempt !== latestStartAttempt) return;
            if (!shouldPresentRenderResult(attempt, latestStartAttempt, sessionGeneration, rendered)) {
              throw new Error('RenderClient zwrócił mapę/ramkę z innej lub nieoznaczonej generacji sesji.');
            }
            flow?.hideNewGameFlow();
            const unsupported = Array.isArray(state.params?.unsupportedFeatures)
              ? state.params.unsupportedFeatures.map(String).join('\n')
              : 'Brak listy unsupportedFeatures w odpowiedzi Rust.';
            const mapSummary = typeof state.map?.width === 'number' && typeof state.map?.height === 'number'
              ? `Rust zwrócił mapę ${state.map.width} × ${state.map.height} (${state.map.tiles?.length ?? 'brak liczby'} kafli).`
              : 'Odpowiedź nie zawierała rozmiaru mapy.';
            const result = node('section');
            result.append(node('h1', 'Sesja utworzona przez Rust'));
            result.append(node('p', `sessionId: ${state.sessionId}`));
            result.append(node('p', `Cywilizacja ID (odpowiedź Rust): ${typeof state.params?.civId === 'string' ? state.params.civId : 'brak pola civId w odpowiedzi Rust'}`));
            result.append(node('p', `Cywilizacja (odpowiedź Rust): ${typeof state.params?.civName === 'string' ? state.params.civName : 'brak pola civName w odpowiedzi Rust'}`));
            result.append(node('p', `Tura: ${typeof state.turn === 'number' ? state.turn : '—'}`));
            result.append(node('p', mapSummary));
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
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', projection.viewBox);
            svg.setAttribute('role', 'img');
            svg.setAttribute('aria-label', `Mapa ${rendered.map.width} × ${rendered.map.height}, sessionGeneration ${rendered.sessionGeneration}`);
            svg.style.cssText = 'display:block;width:100%;max-height:55vh;';
            for (const hex of projection.hexes) {
              const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
              polygon.setAttribute('points', hex.points);
              polygon.setAttribute('fill', hex.fill);
              polygon.setAttribute('stroke', '#19252c');
              polygon.setAttribute('stroke-width', '1.5');
              polygon.setAttribute('data-terrain', hex.terrain);
              svg.append(polygon);
            }
            for (const river of projection.rivers) {
              const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
              line.setAttribute('points', river.points);
              line.setAttribute('fill', 'none');
              line.setAttribute('stroke', '#55c8f3');
              line.setAttribute('stroke-width', '3');
              line.setAttribute('stroke-linecap', 'round');
              line.setAttribute('stroke-linejoin', 'round');
              svg.append(line);
            }
            mapFigure.append(svg);
            result.append(mapFigure);
            const renderData = node('details');
            renderData.append(node('summary', 'Dane mapy i pierwszej ramki RenderClient'));
            const renderJson = node('pre');
            renderJson.textContent = JSON.stringify({
              sessionGeneration: rendered.sessionGeneration,
              map: rendered.map,
              frame: rendered.frame,
            }, null, 2);
            renderData.append(renderJson);
            result.append(renderData);
            result.append(node('h2', 'Ustawienia oznaczone przez Rust jako niewykonywane'));
            result.append(node('pre', unsupported));
            app.replaceChildren(result);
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
