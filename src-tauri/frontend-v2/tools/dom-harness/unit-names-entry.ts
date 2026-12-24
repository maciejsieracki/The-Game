// unit-names-entry.ts — scene for unit-names.test.mjs (R-CLAUDE-D5-I18N-LISTA-ARMII-20261224, criteria A2, A3, A6).
// Draws the REAL army list (`armyEntries` of controller/cameraFocusPanels.ts + `createArmyListHud`), the REAL hex info
// panel (`renderHexInfoPanel`, with field power) and the REAL city attack window (`showCityAttackChoice`) in the language
// set by `setLanguage`, then returns their visible texts. The fixture is the session snapshot used by the other harnesses;
// only the unit list is replaced. Language sequence of the test: en → pl → en (the same modules, redrawn).
import fixture from '../../src/rendering/fixtures/render-session-full.json';
import type { RenderSessionSnapshot } from '../../src/rendering/renderPayload.ts';
import { armyEntries } from '../../src/controller/cameraFocusPanels.ts';
import { createArmyListHud } from '../../src/ui/armyListHud.ts';
import { renderHexInfoPanel } from '../../src/ui/hexInfoPanel.ts';
import { showCityAttackChoice, hideCityAttackChoice } from '../../src/ui/cityAttackChoice.ts';
import { setLanguage, t, tryT } from '../../src/i18n/index.ts';
import type { MapSiegeContextDto } from '../../src/viewmodel/types.ts';

type Unit = { id: number; ownerId: number; typeId: string; hex: { q: number; r: number }; ruchMax: number; ruchLeft: number; hp: number; hpMax: number | null; inGarnizon: boolean };

/** Snapshot with an own unit list: a mixed stack, a same-type stack, a single unit, a civ-special name and an unknown id. */
function snapshot(): RenderSessionSnapshot {
  const r = structuredClone(fixture) as unknown as { frame: { viewer: { ownerId: number }; units: Unit[] } };
  const owner = r.frame.viewer.ownerId;
  const unit = (id: number, typeId: string, q: number, rr: number): Unit => ({
    id, ownerId: owner, typeId, hex: { q, r: rr }, ruchMax: 2, ruchLeft: 2, hp: 10, hpMax: 10, inGarnizon: false,
  });
  r.frame.units = [
    unit(1, 'Łucznik', 2, 1),
    unit(2, 'Wojownik', 2, 1),
    unit(3, 'Jeździec chiński', 3, 2),
    unit(4, 'Łucznik', 4, 2),
    unit(5, 'Łucznik', 4, 2),
    unit(6, 'Tajemnicza jednostka', 5, 2),
    unit(7, 'Łucznik', 1, 1),
  ];
  return r as unknown as RenderSessionSnapshot;
}

const texts = (root: ParentNode, selector: string): string[] =>
  [...root.querySelectorAll(selector)].map((n) => n.textContent ?? '');

/** Visible texts of the three places in the current language. */
function collect(): Record<string, unknown> {
  const rendered = snapshot();

  // onOpenUnitCard is set so that the ⓘ buttons (with their aria-label) are rendered.
  const hud = createArmyListHud({ getArmies: () => armyEntries(rendered), onSelectArmy: () => undefined, onOpenUnitCard: () => undefined });
  hud.show();
  const armyNames = texts(hud.el, '.sl-name');
  const armyMeta = texts(hud.el, '.al-meta');
  // aria-label of the ⓘ button (A2): the unit name in the UI language, not the engine typeId.
  const armyCardLabels = [...hud.el.querySelectorAll('.sl-unit-card-btn')].map((b) => b.getAttribute('aria-label') ?? '');
  hud.destroy();

  const doc = document.createElement('div');
  const fieldPower = new Map([[1, { attack: 3, defense: 4, total: 7 }], [6, { attack: 1, defense: 1, total: 2 }]]);
  const panel = renderHexInfoPanel(document, {
    hex: { q: 2, r: 1 }, rendered, state: null, t, tryT,
    fieldPower: { status: 'ok', byUnit: fieldPower } as never,
  });
  doc.append(panel);
  const hexUnits = texts(doc, '[data-role="hex-units"]');
  // The label of a field-power row is the <dt> before its value.
  const hexPower = [...doc.querySelectorAll('dd[data-role="hex-field-power"]')]
    .map((dd) => `${dd.previousElementSibling?.textContent ?? ''}: ${dd.textContent ?? ''}`);

  const attacker = { id: '1', typeId: 'Łucznik', ownerId: 1 };
  const ctx = {
    tryb: 'oblezenie',
    city: { id: 'c1', name: 'Ateny', ownerId: 2, population: 3, maMur: false, garnizon: 0 },
    atakujacy: attacker,
    garnizonUnit: null,
    oblegajacyOwnerId: 1,
  } as unknown as MapSiegeContextDto;
  showCityAttackChoice(ctx, { onSiege: () => undefined, onStorm: () => undefined, onCancel: () => undefined });
  const attackWindow = texts(document, '.civ-cac-attacker');
  hideCityAttackChoice();

  const armyTypeIds = armyEntries(rendered).map((a) => a.unitTypeId ?? '');
  return { armyNames, armyMeta, armyCardLabels, armyTypeIds, hexUnits, hexPower, attackWindow };
}

/** Runs the three places in EN, PL and EN again; the runner prints the result as JSON. */
export function scene(): Record<string, Record<string, unknown>> {
  setLanguage('en');
  const en = collect();
  setLanguage('pl');
  const pl = collect();
  setLanguage('en');
  const back = collect();
  return { en, pl, back };
}
