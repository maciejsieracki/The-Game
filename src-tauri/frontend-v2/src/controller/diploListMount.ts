/**
 * controller/diploListMount.ts — the diplomacy list in the session view (R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224).
 * Web: `createDiploListHud` and its host, `gra/src/main.ts:8365-8371`, `:8506-8517`, `:26577-26591`, `:35103-35130`
 * @07d2fbd72. The panel is the ported `ui/diploListHud.ts`, the values come from `get_diplo_list` (`diploList.ts`).
 *
 * The list is one for the whole window: like in the web it stays open over an end of turn, while the other panels of the
 * view are rebuilt. The medallion that opens it belongs to `cameraFocusPanels.ts`.
 *
 * Unlike in the web a row opens no audience: the audience has no data yet. The row says so.
 */
import { t, tryT } from '../i18n';
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import { compareDiploListEntries, createDiploListHud, setDiploListFilter } from '../ui/diploListHud';
import type { DiploListHudApi } from '../ui/diploListHud';
import { civPennantHtml, dipBrandIconHtml } from '../ui/diploUiSkin';
import { localizeOwnerLabel } from '../ui/rivalsPanel.ts';
import { getDiploList } from './bridgeTypes.ts';
import type { DiploListBridgeDto, DiploListEntryBridgeDto, DiploTreatyKindBridge, EngineCommand } from './bridgeTypes.ts';
import type { CameraFocus } from './cameraFocus.ts';
import { decodeDiploListResponse, diploListEntries } from './diploList.ts';
import { showHintMessage } from './hintToast.ts';

/** Part of the city in `PlayableState` (`playable.rs`) read here. */
interface StateCity {
  /** Grows with the order of founding. */
  id: number;
  ownerId: number;
  name: string;
  isCapital: boolean;
  position: { x: number; y: number };
}

/** The icon that `treatyChipIconId` (`ui/diploUiSkin.ts`) finds by the words of the Polish label. */
const TREATY_ICON: Readonly<Record<DiploTreatyKindBridge, string>> = {
  pakt_nieagresji: 'dip-pact',
  sojusz_defensywny: 'dip-alliance',
  sojusz_pelny: 'dip-alliance',
  umowa_wymiany: 'dip-pact',
  umowa_szlakow: 'cp-trade',
  wasalizacja: 'tb-army',
  prawo_wojskowe_przemarszu: 'dip-peace',
  otwarte_granice: 'dip-peace',
  wspolna_walka_barbarzyncy: 'dip-pact',
};

export interface DiploListPanelDeps {
  send(command: EngineCommand): Promise<{ result: { state?: unknown }; sessionGeneration?: number }>;
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** The frame of the shown session: which hexes the player knows. */
  rendered(): RenderSessionSnapshot | null;
  camera: Pick<CameraFocus, 'focusHex'>;
  /** The list was opened or closed, or its values are new: the medallion shows both. */
  changed(): void;
}

export interface DiploListPanel {
  isOpen(): boolean;
  /** Civilizations at war with the player that the player knows: web `getWarsWithPlayer`. */
  wars(): number;
  /** Reads the engine; `false` = there is no answer for the shown session. */
  read(): Promise<boolean>;
  /** Shows the values read last. */
  open(): void;
  close(): void;
  /** The shown session has a new state: the open list shows it in place. */
  refresh(): void;
  /** Another session comes: the list goes away with its values. */
  drop(): void;
  /** Texts again after a language change. */
  redraw(): void;
}

/** Call once per window. */
export function createDiploListPanel(deps: DiploListPanelDeps): DiploListPanel {
  let shown: { list: DiploListBridgeDto; cities: StateCity[] } | null = null;
  let hud: DiploListHudApi | null = null;
  const isOpen = (): boolean => hud?.isOpen() ?? false;

  const nameOf = ({ ownerId, name, isCityState }: DiploListEntryBridgeDto): string => localizeOwnerLabel(
    name, isCityState === true, (shown?.cities ?? []).filter((c) => c.ownerId === ownerId).map((c) => c.name), tryT,
  );
  const entries = () => (shown ? diploListEntries(shown.list, nameOf) : []);

  /** Web `capitalCityIdForOwner` (`:34999`): the designated capital, else the oldest city of the owner. */
  const capitalOf = (ownerId: number): StateCity | undefined => {
    const own = (shown?.cities ?? []).filter((c) => c.ownerId === ownerId).sort((a, b) => a.id - b.id);
    return own.find((c) => c.isCapital) ?? own[0];
  };

  /** Web `focusCameraOnOwnerCapital` (`:35103`), only for a capital that the player has found. */
  const focusCapital = (ownerId: number): void => {
    const capital = capitalOf(ownerId);
    hud?.hide(); // `handleDiploFocusCapital`, `:35120`
    if (!capital) {
      showHintMessage(t('dlist-capital-none'), 3500);
      return;
    }
    const { x: q, y: r } = capital.position;
    const rendered = deps.rendered();
    const at = rendered?.map.hexes.findIndex(({ coord }) => coord.q === q && coord.r === r) ?? -1;
    const fog = (rendered?.frame as { fog?: { state: number[] } } | undefined)?.fog;
    if (!fog?.state[at]) { // 0 = hidden
      showHintMessage(t('dlist-capital-unknown'), 3500);
      return;
    }
    deps.camera.focusHex({ q, r });
    showHintMessage(t('dlist-capital', { name: capital.name }), 3500);
  };

  const rows = (): HTMLElement[] => Array.from(hud?.el.querySelectorAll<HTMLElement>('.dl-item') ?? []);

  /** After every drawing of the panel: what differs from the web. */
  const adapt = (): void => {
    const sorted = entries().sort(compareDiploListEntries);
    rows().forEach((row, i) => {
      const { id, name, tier } = sorted[i]!;
      row.dataset['ownerId'] = id;
      row.title = t('dlist-no-audience', { name });
      row.style.cursor = 'default'; // no `aria-disabled`: it would cover the crosshair in the row too
      // The panel finds the emblem and the icons of the treaties by Polish words.
      const entry = shown?.list.entries.find((e) => String(e.ownerId) === id);
      const polish = entry?.name;
      const pennant = row.querySelector('.dip-pennant');
      if (pennant && polish !== undefined && polish !== name) pennant.outerHTML = civPennantHtml(polish, tier);
      row.querySelectorAll('.dip-treaty-chip > .dip-treaty-ic').forEach((icon, n) => {
        icon.outerHTML = dipBrandIconHtml(TREATY_ICON[entry!.treatyKinds![n]!], 24, 'dip-treaty-ic');
      });
    });
    const hint = hud?.el.querySelector('.dl-hint');
    if (hint) hint.textContent = t('dlist-hint');
  };

  /** Draws the open list again; the scroll position and the row with the focus stay. */
  const draw = (): void => {
    if (!hud || !isOpen()) return;
    const scrolled = hud.el.querySelector('.dl-scroll')?.scrollTop ?? 0;
    const active = hud.el.contains(document.activeElement) ? document.activeElement : null;
    const owner = active?.closest<HTMLElement>('.dl-item')?.dataset['ownerId'];
    hud.update();
    adapt();
    const list = hud.el.querySelector('.dl-scroll');
    if (list) list.scrollTop = scrolled;
    if (owner === undefined) return;
    const row = rows().find((r) => r.dataset['ownerId'] === owner);
    (active?.matches('.dip-capital-locate') ? row?.querySelector<HTMLElement>('.dip-capital-locate') : row)
      ?.focus({ preventScroll: true });
  };

  const readOnce = async (): Promise<boolean> => {
    const generation = deps.sessionGeneration();
    if (generation === 0) return false;
    const response = await deps.send(getDiploList());
    // The answer of another game is not for this view.
    if (response.sessionGeneration !== generation || deps.sessionGeneration() !== generation) return false;
    const { cities } = response.result.state as { cities: StateCity[] };
    shown = { list: decodeDiploListResponse(response), cities };
    draw();
    deps.changed();
    return true;
  };

  let reading: Promise<boolean> | null = null;
  let again = false;
  /** Orders that come during a read share the next one, so the last read follows the last order. */
  const read = (): Promise<boolean> => {
    again = true;
    reading ??= (async () => {
      try {
        let done = false;
        while (again) {
          again = false;
          done = await readOnce();
        }
        return done;
      } finally {
        reading = null;
      }
    })();
    return reading;
  };

  return {
    isOpen,
    wars: () => shown?.list.entries.filter((e) => e.tier === 0).length ?? 0,
    read,
    open() {
      hud ??= createDiploListHud({
        getEntries: entries,
        onSelectEntry: (ownerId) => {
          const entry = shown?.list.entries.find((e) => e.ownerId === ownerId);
          if (entry) showHintMessage(t('dlist-no-audience', { name: nameOf(entry) }), 3500);
        },
        onFocusCapital: focusCapital,
        onClose: deps.changed,
      });
      setDiploListFilter('all');
      hud.show();
      adapt();
      deps.changed();
    },
    close: () => hud?.hide(),
    refresh() {
      read().catch((error: unknown) => {
        console.warn('diplomacy list:', error);
        // Old values must not pass for the present ones.
        shown = null;
        if (isOpen()) showHintMessage(t('dlist-read-failed'), 5000);
        hud?.hide();
        deps.changed();
      });
    },
    drop() {
      shown = null;
      hud?.hide();
      deps.changed();
    },
    redraw: draw,
  };
}
