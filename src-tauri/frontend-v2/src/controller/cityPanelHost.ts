/**
 * controller/cityPanelHost.ts — the place of the city panel in `main.ts` (R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224):
 * loads the panel (`cityPanelMount.ts`) with the first city and listens to the 3D map window.
 *
 * The map window sends an empty own city that was clicked, and each clicked hex while the panel is open
 * (`src-tauri/src/gpu3d/city_panel.rs`). The arrows pressed there change the city, as in `cityUxFrame.ts:131-146`.
 */
import { t } from '../i18n';
import { EVENT_CITY_ATTACK } from './cityAttack.ts';
import type { CityPanelMount, CityPanelMountDeps } from './cityPanelMount';
import { installBuildingCardRulesSource } from './entityCardRules.ts';
import { EVENT_CITY_PICK } from './cityPick.ts';
import { showHintMessage } from './hintToast.ts';
import { EVENT_MAP_KEY } from './mapWindowKeys.ts';
import { installStaticCatalog, staticCatalog } from './staticCatalog';
import type { Transport } from './transport.ts';

/** `CITY_PANEL_EVENT` in `city_panel.rs`. */
export const EVENT_CITY_PANEL = 'map3d://city-panel';

/** `CityPanelClick` in `city_panel.rs`. */
type CityPanelClick =
  | { kind: 'open'; sessionGeneration: number; cityId: number }
  | { kind: 'hex'; sessionGeneration: number; q: number; r: number };

export interface CityPanelHostDeps extends Omit<CityPanelMountDeps, 'shownForMap'> {
  transport: Pick<Transport, 'invoke' | 'listen'>;
}

export interface CityPanelHost {
  /** From the order to open to the end of the panel; web `isCityPanelOpen`. */
  readonly active: boolean;
  /** Web `openCityPanelForPlayer`; `false` = nothing will open. */
  open(cityId: number): boolean;
  /** Web `hideCityPanelFull`; `focusMap` brings the map window to the front. */
  close(focusMap: boolean): void;
  /** Call after every new state of the shown game. */
  refresh(): void;
  /** Texts again after a language change. */
  redraw(): void;
}

/**
 * Tables that modules imported by the panel (entity cards, `ui/hud.ts`) read when they start and that the catalog of
 * Rust does not send. The panel shows no card of a building, a unit or a technology and mounts no other panel, so an
 * empty table shows nothing. A table of the catalog wins.
 */
const NO_TABLES = {
  buildings: [], units: [], counters: [], terrainImprovements: {}, tech: { technologie: [] }, wonders: { cuda: [] },
  labels: {},
};

/** Call once per window. */
export function createCityPanelHost(deps: CityPanelHostDeps): CityPanelHost {
  let mount: CityPanelMount | null = null;
  let loading: Promise<CityPanelMount> | null = null;
  // Building cards opened outside the panel fetch their values from the same engine command. The redraw module is
  // loaded only then: it reads the card modules, which read the catalog when they are evaluated.
  installBuildingCardRulesSource({
    sessionGeneration: () => deps.sessionGeneration(),
    send: (command) => deps.send(command),
    redraw: async (card, buildingId, state) => {
      (await import('./buildingCardRedraw.ts')).redrawBuildingCard(card, buildingId, state);
    },
  });
  /** The city to open when the panel is loaded. */
  let waiting: { cityId: number; generation: number; fromMap: boolean } | null = null;

  const load = (): Promise<CityPanelMount> => {
    if (!loading) installStaticCatalog({ ...NO_TABLES, ...staticCatalog() } as ReturnType<typeof staticCatalog>);
    loading ??= import('./cityPanelMount').then(({ createCityPanelMount }) => {
      mount = createCityPanelMount({
        ...deps,
        shownForMap: () => {
          deps.transport.invoke<void>('gpu3d_input', { input: { kind: 'cityPanelShown' } }).catch(() => {});
        },
      });
      return mount;
    }).catch((error: unknown) => {
      loading = null;
      throw error;
    });
    return loading;
  };

  const open = (cityId: number, fromMap: boolean): boolean => {
    if (!deps.canUse()) return false;
    if (mount) {
      mount.open(cityId, fromMap);
      return true;
    }
    waiting = { cityId, generation: deps.sessionGeneration(), fromMap };
    load().then((ready) => {
      const wanted = waiting;
      waiting = null;
      if (wanted?.generation === deps.sessionGeneration()) ready.open(wanted.cityId, wanted.fromMap);
    }, (error: unknown) => {
      waiting = null;
      console.error('city panel:', error);
      showHintMessage(t('city-panel-open-failed', { message: String((error as { message?: unknown } | null)?.message ?? error) }), 5000);
    });
    return true;
  };
  const close = (focusMap: boolean): void => {
    waiting = null;
    mount?.close(focusMap);
  };

  deps.transport.listen<CityPanelClick>(EVENT_CITY_PANEL, (click) => {
    if (click.sessionGeneration !== deps.sessionGeneration()) return;
    if (click.kind === 'open') open(click.cityId, true);
    else mount?.mapClick(click.q, click.r);
  }).catch(() => {});
  deps.transport.listen<{ key: string }>(EVENT_MAP_KEY, ({ key }) => {
    if (key === 'ArrowLeft') mount?.navigate(-1);
    else if (key === 'ArrowRight') mount?.navigate(1);
  }).catch(() => {});
  // A later click on another city wins over a panel that is still being read.
  for (const event of [EVENT_CITY_PICK, EVENT_CITY_ATTACK]) {
    deps.transport.listen<{ kind?: string }>(event, ({ kind }) => { if (kind !== 'close') close(false); }).catch(() => {});
  }

  return {
    get active() { return waiting !== null || mount?.active === true; },
    open: (cityId) => open(cityId, false),
    close,
    refresh: () => mount?.refresh(),
    redraw: () => mount?.redraw(),
  };
}
