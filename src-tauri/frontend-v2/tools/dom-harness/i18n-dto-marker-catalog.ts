// i18n-dto-marker-catalog.ts — static catalog for the marker measurement scene (see i18n-dto-marker-entry.ts).
// MUST be the FIRST import of the scene: UI modules read the catalog at module level (assumption P5.2-Z1).
import uiParams from '../../../../rust-port/engine/data/ui-params.json';
import civsJson from '../../../../rust-port/engine/data/civs.json';
import unitsJsonRef from '../../../../rust-port/engine/data/units.json';
import eStartParams from '../../../../rust-port/engine/data/e-start-params.json';
import { installStaticCatalog } from '../../src/controller/staticCatalog.ts';
import { MOCK_STATIC_CATALOG } from '../../src/controller/mockCatalog.ts';

export type Globals = { __D5_MARK__?: string; __D5_LANG__?: string };
export const MARK: string = (globalThis as unknown as Globals).__D5_MARK__ ?? '';
/** Field marker: applied only to the field named by `MARK` ("Owner.field"); otherwise the value is unchanged. */
export const F = (owner: string, field: string, value: string): string => (MARK === `${owner}.${field}` ? `⟦${owner}.${field}⟧${value}` : value);

// Static catalog: real `uiParams` plus MOCK for the rest (as in i18n-panels-catalog.ts). Wizard constants carry the marker too.
const BASE_CONSTANTS = MOCK_STATIC_CATALOG.constants as unknown as Record<string, unknown>;
const FIRST_UNIT = String((unitsJsonRef as unknown as Record<string, unknown>[])[0]?.Jednostka ?? '');
installStaticCatalog({
  ...MOCK_STATIC_CATALOG,
  unitCategory: { [FIRST_UNIT]: F('StaticCatalogDto', 'unitCategory', 'piechota') },
  unitCategoryNameOnly: { [FIRST_UNIT]: F('StaticCatalogDto', 'unitCategoryNameOnly', 'piechota') },
  constants: {
    ...BASE_CONSTANTS,
    newGameDefaultPlayerCivId: F('StaticCatalogConstantsDto', 'newGameDefaultPlayerCivId', eStartParams.defaulty.player_civ_id),
    newGameDefaultStartEpochId: F('StaticCatalogConstantsDto', 'newGameDefaultStartEpochId', eStartParams.defaulty.start_epoch_id),
    newGameDefaultRenderQuality: eStartParams.defaulty.render_quality_bundled,
  },
  uiParams,
} as never);

// Real civilization data from the engine (civs.json), with an optional marker on the CivDefDto fields.
type CivRaw = Record<string, unknown>;
const civsReal = civsJson as unknown as { cywilizacje: CivRaw[] };
export const civsMarked = {
  ...civsReal,
  cywilizacje: civsReal.cywilizacje.map((c) => ({
    ...c,
    Cywilizacja: F('CivDefDto', 'Cywilizacja', String(c.Cywilizacja)),
    'Styl / charakter': c['Styl / charakter'] === null || c['Styl / charakter'] === undefined
      ? c['Styl / charakter'] : F('CivDefDto', 'Styl / charakter', String(c['Styl / charakter'])),
    'Jednostka specjalna': c['Jednostka specjalna'] === null || c['Jednostka specjalna'] === undefined
      ? c['Jednostka specjalna'] : F('CivDefDto', 'Jednostka specjalna', String(c['Jednostka specjalna'])),
  })),
};
