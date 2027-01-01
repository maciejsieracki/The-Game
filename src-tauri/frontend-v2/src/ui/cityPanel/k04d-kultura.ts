/**
 * K04D (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K04D-Q1, runda 1): karty paska gornego — Kultura i Religia.
 *
 * Pin `gra/src/ui/cityPanel.ts` (07d2fbd72): `buildTopBarKulturaDetailCard` :5949-5990,
 * `buildTopBarReligiaDetailCard` :5992-6046. 1:1 DOM i tekst.
 *
 * ZALOZENIA K04D (rozstrzygniete w P5-8-K04D.md):
 * - Dane stanu miasta (`cfg.getCultureState`, `cfg.getReligionState`) z K04C-Z2 (`k04c.kultura.culture/religion`).
 * - Skala Szczescia epoki (`kultReligScaleForEra`) z K04C-Z3 (`k04c.kultura.skalaSzEpoki`).
 * - `relParams` (pin :6003, `loadReligionParams`) NIEczytany w karcie pina — nie portowany.
 */
import type { CityView } from './k01b-t';
import type { EmpireHudSnap } from './k01a-fundament';
import type { CultureDetailDto, ReligionDetailDto } from '../../viewmodel/types';
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow } from './k01b-dom';
import { appendDetailGrid } from './k03-detail';
import { signed } from './k01a-fundament';
import { t } from '../../i18n'; // i18n-overlay

/** Wejscia karty Kultura (pin :5949). */
export interface KulturaCardInputK {
  view: CityView;
  empire: EmpireHudSnap;
  /** `CityPanelK04CDto.kultura.culture` (K04C-Z2); `null` = brak stanu kultury (pin: `cultState` falsy). */
  culture: CultureDetailDto | null;
}

/** Pin :5949-5990 `buildTopBarKulturaDetailCard`. */
export function buildTopBarKulturaDetailCardK(i: KulturaCardInputK): HTMLDivElement {
  const { view, empire, culture } = i;
  const empRate = Math.round(empire.kulturaRate ?? view.kultura);
  const cityKult = Math.round(view.kultura);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>🎭 ${t('k04d-kultura-kultura-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k04d-kultura-kultura-poszerza-granice-miast');
  card.appendChild(intro);

  appendDetailSection(card, t('k04d-kultura-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k04d-kultura-duza-liczba')} 🎭`, `${empRate} — ${t('k04d-kultura-suma-kultury-imperium')}`);
  gridDetailRow(g0, t('k04d-kultura-dopisek-x'), `${signed(cityKult)} — ${t('k04d-kultura-ten-grod')}`);

  if (culture) {
    appendDetailSection(card, t('k04d-kultura-stan-miasta-silnik'));
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, t('k04d-kultura-suma-kultury'), String(culture.kulturaSuma));
    gridDetailRow(g1, t('k04d-kultura-przyrost'), `+${culture.przyrost}`);
    gridDetailRow(g1, t('k04d-kultura-granice'), `${t('k04d-kultura-borderradius-pierscieni-wokol', { borderRadius: String(culture.borderRadius), borderRadiusNum: culture.borderRadius })}`);
  } else {
    appendDetailSection(card, t('k04d-kultura-skad-bierze-sie-kultura'));
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, t('k04d-kultura-plony-budynki'), t('k04d-kultura-teatr-swiatynia-cuda-patrz'));
    gridDetailRow(g1, t('k04d-kultura-efekt'), t('k04d-kultura-wiecej-kultury-dalsze-granice'));
  }

  appendDetailAlgo(card, t('k04d-kultura-gdzie-zarzadzac'), [
    t('k04d-kultura-prawa-kolumna-kultura-i'),
    t('k04d-kultura-mapa-okolicy-fioletowe-piersci'),
    t('k04d-kultura-budynki-kulturalne-w-lewej'),
  ]);
  return card;
}

/** Wejscia karty Religia (pin :5992). */
export interface ReligiaCardInputK {
  empire: EmpireHudSnap;
  /** `CityPanelK04CDto.kultura.religion` (K04C-Z3); `null` = brak stanu religii. */
  religion: ReligionDetailDto | null;
  /** `CityPanelK04CDto.kultura.skalaSzEpoki` (pin `kultReligScaleForEra(epoka, skala)`). */
  skalaSzEpoki: number;
}

/** Pin :5992-6046 `buildTopBarReligiaDetailCard` (bez `view` i `relParams` — nieczytane w pinie). */
export function buildTopBarReligiaDetailCardK(i: ReligiaCardInputK): HTMLDivElement {
  const { empire, religion: relSt } = i;
  const relName = empire.stateReligion ?? relSt?.dominujaca ?? '—';
  const relStock = Math.round(empire.religionStock ?? 0);
  const cityRel = Math.round(relSt?.przyrostWiernych ?? 0);
  const relRateEmp = Math.round(empire.religionRate ?? 0);
  const share = empire.religionSharePct ?? relSt?.udzialPct ?? 0;
  const xRelTop = i.skalaSzEpoki;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>🛕 ${t('k04d-kultura-religia-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k04d-kultura-religia-panstwowa-to-tozsamosc');
  card.appendChild(intro);

  appendDetailSection(card, t('k04d-kultura-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k04d-kultura-duza-liczba')} 🛕`, `${relStock} — ${t('k04d-kultura-wierni-relname-w-panstwie', { relName: String(relName) })}`);
  gridDetailRow(g0, t('k04d-kultura-udzial-wiary'), `${share}${t('k04d-kultura-ludnosci')}`);
  gridDetailRow(g0, t('k04d-kultura-dopisek-x'), `${signed(cityRel)} — ${t('k04d-kultura-ten-grod-szerzy-religie')}`);
  gridDetailRow(g0, t('k04d-kultura-imperium-lacznie'), `${signed(relRateEmp)}`);

  appendDetailSection(card, t('k04d-kultura-po-co-religia-w'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k04d-kultura-szczescie-z-wiary'), `${t('k04d-kultura-proporcjonalnie-do-udzialu-100', { xRelTop: String(xRelTop) })}${xRelTop}`);
  gridDetailRow(g1, t('k04d-kultura-szerzenie'), t('k04d-kultura-sasiednie-miasta-swiatynia-prz'));

  appendDetailAlgo(card, t('k04d-kultura-gdzie-zarzadzac'), [
    t('k04d-kultura-prawa-kolumna-ikona-religia'),
    t('k04d-kultura-buduj-swiatynie-wiecej-presji'),
    t('k04d-kultura-podboj-stopniowa-konwersja-ku'),
  ]);
  return card;
}
