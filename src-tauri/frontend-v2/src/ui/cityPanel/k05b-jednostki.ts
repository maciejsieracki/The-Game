/**
 * K05B (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K05B-Q1, runda 2): karty jednostek i rekrutacji z DOM — partia 3 (3 jednostki z 19).
 * Każdy blok poprzedzony markerem `// pin edb8fb56 gra/src/ui/cityPanel.ts:A-B` jest kopią linii A..B pinu, łącznie
 * z komentarzami (bramka `tools/dom-harness/verify-k05b-copies.mjs`). Jedyna zmiana bajtowa: `export ` przy deklaracji.
 * Reguły gry (pula rekrutów, koszt Manpower, łańcuch ulepszeń, mnożniki) przez `k05b-host.ts` (K05B-Z8); UI ich nie liczy.
 */
import { appendDetailSection, el, gridDetailRow } from './k01b-dom';
import { appendDetailGrid } from './k03-detail';
import { YIELD_BRAND } from './k01b-t';
import { formatBuildingYieldDetailValue, formatBuildingYieldScaleRow } from './k01b-r';
import { cityPanelChipIconWrap, isEmptyDataVal } from './k01a-fundament';
import { unitExtraField } from './k03-model';
import { unitInfographicMedallionHtml } from '../unitInfographic';
import { appendTechDetailBlock } from './k05b-karty';
import {
  cfg,
  civManpowerMaxMult,
  cumulativeMnoznikForBuildingId,
  buildingUiDisplayLevel,
  formatManpower,
  getProd,
  mnoznikRoleForBuildingId,
  unitManpowerCost,
  unitResourceUpkeep,
  upgradeChainSteps,
  upgradeCompositionLines,
  formatResourceUpkeepSummary,
} from './k05b-host';
import type { BuildingDef, City, GameData, UnitDef } from './k05b-host';
// REPIN UI-3-E: web `formatManpowerCompact` (game/manpower.ts:912-914) — kopia w adapterze k-ui3e-web.
import { formatManpowerCompact } from './k-ui3e-web';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay
// pin 07d2fbd72 gra/src/ui/cityPanel.ts:9499-9550
export function buildUpgradeBonusDetailCard(
  def: BuildingDef,
  data: GameData,
  city?: City,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', `<span>${t('k05b-jednostki-sklad-bonusow')} ${def.nazwa}</span>`));
  const chain = upgradeChainSteps(def.id, data.buildings);
  if (chain.length > 1) {
    appendDetailSection(card, t('k05b-jednostki-lancuch-upgrade'));
    const g0 = appendDetailGrid(card);
    gridDetailRow(g0, t('k05b-jednostki-poziomy'), chain.map(c => c.nazwa).join(' → '));
    for (const line of upgradeCompositionLines(def.id, data.buildings)) {
      const note = el('div', 'dc-note');
      note.style.fontStyle = 'normal';
      note.textContent = line;
      card.appendChild(note);
    }
  }
  const displayLevel = buildingUiDisplayLevel(def, city);
  appendDetailSection(card, t('k05b-jednostki-statystyki-silnik'));
  const g1 = appendDetailGrid(card);
  let anyStat = false;
  for (const y of YIELD_BRAND) {
    const baza = def.baza[y.key] ?? 0;
    const przyrost = def.przyrost[y.key] ?? 0;
    if (baza === 0 && przyrost === 0) continue;
    anyStat = true;
    gridDetailRow(
      g1,
      y.label,
      formatBuildingYieldDetailValue(baza, przyrost, displayLevel),
    );
    const scale = formatBuildingYieldScaleRow(def, baza, przyrost);
    if (scale) gridDetailRow(g1, `${y.label} — ${t('k05b-jednostki-skala')}`, scale);
  }
  const role = mnoznikRoleForBuildingId(def.id);
  if (role) {
    const cumulative = cumulativeMnoznikForBuildingId(def.id, data.buildings);
    if (cumulative !== 0) {
      anyStat = true;
      const label = role === 'pancerz' ? t('k05b-jednostki-pancerz-jednostki') : t('k05b-jednostki-parametry-poza-pancerzem-jedno');
      gridDetailRow(g1, label, `+${cumulative}%`);
    }
  }
  if (!anyStat) {
    const note = el('div', 'dc-note');
    note.textContent = t('k05b-jednostki-brak-statow-bazowych-w');
    card.appendChild(note);
  }
  return card;
}

// pin 07d2fbd72 gra/src/ui/cityPanel.ts:8112-8191
/** Stara implementacja (DOM-builder własny) — zachowana pod prywatną nazwą jako fallback
 * (wzorem `_legacyBuildBuildingDetailCard`/`_legacyBuildUnitInfoCard`). ZERO zmian treści. */
export function _legacyBuildUnitDetailCard(u: UnitDef, data: GameData): HTMLDivElement {
  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  const thumb = el('span');
  thumb.innerHTML = unitInfographicMedallionHtml(u, u.Jednostka, 28);
  head.appendChild(thumb);
  const ht = el('span');
  const role = u['Rola (linia)'] ?? '';
  ht.textContent = `${u.Jednostka}${role ? ' · ' + role : ''}`;
  head.appendChild(ht);
  card.appendChild(head);

  appendDetailSection(card, t('k05b-jednostki-charakterystyka'));
  const gChar = appendDetailGrid(card);
  if (role) gridDetailRow(gChar, t('k05b-jednostki-linia'), role);
  if (u.Epoka) gridDetailRow(gChar, t('k05b-jednostki-epoka'), valueLabel(u.Epoka));
  if (u.Kultura && !isEmptyDataVal(u.Kultura)) gridDetailRow(gChar, t('k05b-jednostki-wymaga-kultura'), String(u.Kultura));
  const typ = unitExtraField(u, 'Typ');
  if (typ) gridDetailRow(gChar, t('k05b-jednostki-typ'), String(typ));
  const klasa = unitExtraField(u, 'Klasa');
  if (klasa) gridDetailRow(gChar, t('k05b-jednostki-klasa'), String(klasa));
  if (u['Super-jednostka'] === 'TAK') gridDetailRow(gChar, t('k05b-jednostki-super-jednostka'), t('k05b-jednostki-tak'));
  const wZa = u['W zamian za'];
  if (wZa && !isEmptyDataVal(wZa)) gridDetailRow(gChar, t('k05b-jednostki-w-zamian-za'), String(wZa));

  appendDetailSection(card, t('k05b-jednostki-walka'));
  const gFight = appendDetailGrid(card);
  const fight = (label: string, val: string | number | null | undefined, fmt?: (n: number) => string) => {
    if (val == null || isEmptyDataVal(val)) return;
    gridDetailRow(gFight, label, fmt && typeof val === 'number' ? fmt(val) : String(val));
  };
  fight(t('k05b-jednostki-atak-w-zwarciu'), u.Atak);
  fight(t('k05b-jednostki-obrona'), u.Obrona);
  fight(t('k05b-jednostki-obrazenia-broni'), u.Uderzenie);
  fight(t('k05b-jednostki-pancerz'), u.Pancerz);
  fight(t('k05b-jednostki-przebicie'), u.Przebicie);
  fight(t('k05b-jednostki-bonus-szarzy'), unitExtraField(u, 'Bonus szarży'));
  fight(t('k05b-jednostki-atak-dystansowy'), u['Atak dystansowy']);
  fight('HP', u.Health);
  fight(t('k05b-jednostki-ruch-mapa'), u.Ruch, n => t('hex-liczba', { count: String(n), countNum: n }));
  fight(t('k05b-jednostki-ruch-bitwa'), u['Ruch w bitwie (heksy)'], n => t('hex-liczba', { count: String(n), countNum: n }));
  fight(t('k05b-jednostki-zasieg'), u['Zasięg ataku (hex)']);
  fight(t('k05b-jednostki-pociski'), u['Ilość pocisków']);
  fight(t('k05b-jednostki-widok-pola'), u['Widok pola'], n => t('hex-liczba', { count: String(n), countNum: n }));
  fight(t('k05b-jednostki-kara-flanki'), u['Kara obrony z flanki (%)'], n => `${n}%`);
  fight(t('k05b-jednostki-kara-od-tylu'), u['Kara obrony z tyłu (%)'], n => `${n}%`);
  fight(t('k05b-jednostki-prog-dezercji'), u['Próg dezercji (% health)'], n => `${Math.round(n * 100)}% HP`);
  fight(t('k05b-jednostki-morale-bazowe'), unitExtraField(u, 'Morale bazowe'));
  fight(t('k05b-jednostki-morale-ucieczki'), unitExtraField(u, 'Morale ucieczki'));

  appendDetailSection(card, t('k05b-jednostki-ekonomia'));
  const gEco = appendDetailGrid(card);
  gridDetailRow(gEco, t('k05b-jednostki-koszt-rekrutacji'), u['Pieniądz (koszt)'] != null ? `${u['Pieniądz (koszt)']} 💰` : null);
  gridDetailRow(gEco, t('k05b-jednostki-utrzymanie'), u['Utrzymanie (Pieniądz/turę)'] != null
    ? `${u['Utrzymanie (Pieniądz/turę)']} ${cityPanelChipIconWrap('res-treasury', 14)}`
    : null);
  const resUpkeep = unitResourceUpkeep(u);
  const resUpkeepKeys = Object.keys(resUpkeep);
  if (resUpkeepKeys.length > 0) {
    gridDetailRow(
      gEco,
      t('k05b-jednostki-utrzymanie-surowcow'),
      formatResourceUpkeepSummary(resUpkeep) + '/t',
    );
  }
  gridDetailRow(gEco, t('k05b-jednostki-zywnosc'), u['żywność/turę'] != null ? `${u['żywność/turę']}` : null);
  gridDetailRow(gEco, t('k05b-jednostki-ludnosc'), u.Ludność != null ? String(u.Ludność) : null);
  const surow = u.Surowiec;
  const surowIl = u['Surowiec (ilość)'];
  if (surow && !isEmptyDataVal(surow)) {
    gridDetailRow(gEco, t('k05b-jednostki-surowiec'), surowIl != null ? `${surow} × ${surowIl}` : String(surow));
  }

  appendDetailSection(card, t('k05b-jednostki-technologie'));
  appendTechDetailBlock(card, data, u.Tech);

  return card;
}

// pin 07d2fbd72 gra/src/ui/cityPanel.ts:9364-9394
export function buildRecruitTabDetailCard(city: City, unitCount: number, skarb: number | undefined): HTMLDivElement {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const mpSnap = cfg.getManpowerSnapshot?.(city.id);
  const multipliers = cfg.getManpowerMultipliers?.(city.ownerId);
  const maxMult = multipliers?.maxMult ?? civManpowerMaxMult(cfg.getCivBonusy?.(city.ownerId));
  const mpCostStd = unitManpowerCost(epoch, multipliers?.costMult ?? maxMult);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k05b-jednostki-rekrutacja-szczegoly')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k05b-jednostki-jednostki-kupujesz-za-pieniadz')} ` +
    /*q'*/`${t('k05b-jednostki-werb-zuzywa-tylko-rekrutow')} ` +
    t('k05b-jednostki-oplacone-pozycje-trafiaja-do');
  card.appendChild(intro);
  appendDetailSection(card, t('k05b-jednostki-stan'));
  const g = appendDetailGrid(card);
  gridDetailRow(g, t('k05b-jednostki-dostepne-jednostki'), String(unitCount));
  gridDetailRow(g, t('k05b-jednostki-skarb-imperium'), skarb != null ? `${skarb} 💰` : '—');
  if (mpSnap) {
    gridDetailRow(g, t('k05b-jednostki-rekruci-pula-miasta'), `${formatManpowerCompact(mpSnap.manpowerBiezacy)} / ${formatManpowerCompact(mpSnap.manpowerMax)}`);
    gridDetailRow(g, t('k05b-jednostki-odnowa-rekrutow-miasto-ture'), `+${formatManpowerCompact(mpSnap.regenPerTurn)}`);
    gridDetailRow(g, t('k05b-jednostki-koszt-manpower-typowy'), `${formatManpowerCompact(mpSnap.kosztJednostki)} · ${t('k05b-jednostki-epoka-2')} ${mpSnap.epoka}`);
  } else {
    gridDetailRow(g, t('k05b-jednostki-koszt-manpower-typowy'), `${formatManpowerCompact(mpCostStd)} · ${t('k05b-jednostki-epoka-2')} ${epoch}`);
  }
  const rq = getProd(city.id).rekrutacja?.length ?? 0;
  gridDetailRow(g, t('k05b-jednostki-w-kolejce'), String(rq));
  return card;
}
