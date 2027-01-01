/**
 * K04C (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K04C-Q1, runda 1, batch 4a): karta „Kultura i Religia — szczegóły”.
 *
 * Pin `gra/src/ui/cityPanel.ts` (07d2fbd72) `buildKulturaDetailCard` :4018-4172. 1:1 DOM i tekst.
 * Parametry religii, skala epoki, stan kultury i religii przychodza z `CityPanelK04CDto.kultura` (K04C-Z3);
 * punkty wplywu religii przez `religiaSzPunktyK` (k04c-model). Modul nie liczy reguł gry.
 */
import type { CityPanelK04CDto } from '../../viewmodel/types';
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow } from './k01b-dom';
import { appendDetailGrid } from './k03-detail';
import { appendCompositionBlockK } from './k03-cards';
import { signed } from './k01a-fundament';
import { religiaSzPunktyK } from './k04c-model';
import { t as tx } from '../../i18n'; // i18n-overlay

/** Wejscia karty Kultura i Religia (pin argumenty `city`, `view`, `cultState`, `relState`, `data`). */
export type KulturaCardInputK = CityPanelK04CDto['kultura'];

/** Pin :4018-4172 `buildKulturaDetailCard`. */
export function buildKulturaDetailCardK(i: KulturaCardInputK): HTMLDivElement {
  const relParams = i.relParams;
  const cultState = i.culture;
  const relState = i.religion;
  const xRel = i.skalaSzEpoki;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${tx('k04c-kultura-kultura-i-religia-szczegoly')}</span>`));

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${tx('k04c-kultura-kultura-poszerza-granice-teryt')} ` +
    tx('k04c-kultura-religia-to-soft-power');
  card.appendChild(intro);

  appendDetailSection(card, tx('k04c-kultura-kultura-po-co'));
  appendDetailAlgo(card, tx('k04c-kultura-cel-kultury'), [
    tx('k04c-kultura-kultura-to-miekkie-rozszerzani'),
    tx('k04c-kultura-im-wiecej-kultury-zgromadzisz'),
    tx('k04c-kultura-kultura-dominujaca-wlasna-vs'),
    tx('k04c-kultura-zrodla-budynki-teatr-muzeum'),
  ]);

  if (cultState) {
    appendDetailSection(card, tx('k04c-kultura-kultura-stan-miasta'));
    const gc = appendDetailGrid(card);
    if (cultState.ownerCultureLabel) {
      gridDetailRow(gc, tx('k04c-kultura-okreg-kulturowy-wlasciciela'), cultState.ownerCultureLabel);
    }
    if (cultState.kulturaMix && cultState.kulturaMix.length > 0) {
      appendCompositionBlockK(
        card,
        tx('k04c-kultura-sklad-kultury-w-miescie'),
        cultState.kulturaMix.map(m => ({
          label: m.label,
          pct: m.pct,
          note: !m.isOwner ? tx('k04c-kultura-konwersja-w-toku') : undefined,
        })),
        cultState.cultureConverting
          ? tx('k04c-kultura-miasto-ma-mieszanke-kultur')
          : undefined,
      );
    } else if (cultState.ownCultureSharePct != null) {
      gridDetailRow(gc, tx('k04c-kultura-udzial-kultury-wlasciciela'), `${cultState.ownCultureSharePct}%`);
    }
    gridDetailRow(gc, tx('k04c-kultura-suma-kultury'), String(cultState.kulturaSuma));
    gridDetailRow(gc, tx('k04c-kultura-przyrost'), `+${cultState.przyrost}`);
    gridDetailRow(gc, tx('k04c-kultura-zasieg-granic'), `${tx('k04c-kultura-borderradius-pierscieni', { borderRadius: String(cultState.borderRadius), borderRadiusNum: cultState.borderRadius })}`);
    const next = cultState.thresholds.find(t => t > cultState.kulturaSuma);
    gridDetailRow(gc, tx('k04c-kultura-nastepny-prog'), next !== undefined ? `${next} ${tx('k04c-kultura-pkt-kultury')}` : tx('k04c-kultura-maksymalny-zasieg'));
    if (cultState.zrodla && cultState.zrodla.length > 0) {
      appendDetailSection(card, tx('k04c-kultura-zrodla-kultury'));
      const gz = appendDetailGrid(card);
      for (const z of cultState.zrodla) {
        gridDetailRow(gz, z.nazwa, `+${z.wartosc}`);
      }
    }
  } else if (i.kulturaZPlonow !== null) {
    appendDetailSection(card, tx('k04c-kultura-kultura-stan-szacunek'));
    const gc = appendDetailGrid(card);
    gridDetailRow(gc, tx('k04c-kultura-przyrost-z-plonow'), `${signed(i.kulturaZPlonow)}`);
  }

  appendDetailSection(card, tx('k04c-kultura-religia-po-co-w'));
  const relWhy = el('div', 'dc-note');
  relWhy.style.fontStyle = 'normal';
  relWhy.innerHTML =
    /*q'*/`${tx('k04c-kultura-religia-nie-jest-dekoracja')} <b>${tx('k04c-kultura-trzeci-filar-stabilnosci')}</b> ${tx('k04c-kultura-obok-podatkow-zamoznosc-i')} ` +
    /*q'*/`${tx('k04c-kultura-daje-powod-by-db')} <b>${tx('k04c-kultura-konwersji')}</b>${tx('k04c-kultura-nie-tylko-o-zdobyciu')}`;
  card.appendChild(relWhy);

  appendDetailAlgo(card, tx('k04c-kultura-sens-mechaniki-religii'), [
    tx('k04c-kultura-kazda-cywilizacja-ma-religie'),
    /*q'*/`${tx('k04c-kultura-miasta-maja-sklad-wyznawcow')} >${tx('k04c-kultura-50-ludnosci-religia-dominujaca')}`,
    /*q'*/`${tx('k04c-kultura-szczescie-z-religii-jest')} <b>${tx('k04c-kultura-proporcjonalne-do-udzialu-twoj')}</b>${tx('k04c-kultura-100-wlasnej-x-100')}`,
    tx('k04c-kultura-x-rosnie-z-epoka'),
    tx('k04c-kultura-brak-wyznawcow-w-miescie'),
    /*q'*/`${tx('k04c-kultura-religia')} <b>${tx('k04c-kultura-szerzy-sie')}</b> ${tx('k04c-kultura-na-sasiednie-miasta-co')}`,
    /*q'*/`${tx('k04c-kultura-po-podboju-miasto')} <b>${tx('k04c-kultura-konwertuje')}</b> ${tx('k04c-kultura-stopniowo-ku-religii-wlascicie')}`,
    tx('k04c-kultura-strategia-misjonerskie-imperiu'),
    tx('k04c-kultura-religia-laczy-sie-z'),
  ]);

  appendDetailSection(card, tx('k04c-kultura-religia-parametry-normal'));
  const gr = appendDetailGrid(card);
  gridDetailRow(gr, tx('k04c-kultura-prog-dominacji'), `>${relParams.progDominacjiPct}${tx('k04c-kultura-wyznawcow-opis-skladu-szczesci')}`);
  gridDetailRow(gr, tx('k04c-kultura-skala-sz-tej-epoki'), `${tx('k04c-kultura-xrel-pkt-100-wlasnej', { xRel: String(xRel), xRel2: String(xRel) })}${xRel}`);
  gridDetailRow(gr, tx('k04c-kultura-100-wlasnej-wiary'), `${tx('k04c-kultura-xrel-sz', { xRel: String(xRel) })}`);
  gridDetailRow(gr, '50/50', tx('k04c-kultura-dokladnie-0-sz'));
  gridDetailRow(gr, tx('k04c-kultura-100-obcej-wiary'), `${tx('k04c-kultura-xrel-sz-2', { xRel: String(xRel) })}`);
  gridDetailRow(gr, tx('k04c-kultura-szerzenie-bazowe'), `${relParams.szybkoscSzerzeniaBazowa} ${tx('k04c-kultura-sasiednie-miasto')}`);
  gridDetailRow(gr, tx('k04c-kultura-bonus-swiatyni-szerzenie'), `+${relParams.swiatyniaBonusSzerzenia}`);
  gridDetailRow(gr, tx('k04c-kultura-zasieg-szerzenia'), `${relParams.szerzenieMaxDystans} ${tx('k04c-kultura-heksy')}`);
  gridDetailRow(gr, tx('k04c-kultura-konwersja-po-podboju'), `${relParams.konwersjaBazaPct}${tx('k04c-kultura-konwersjaswiatyn-ze-swiatynia', { konwersjaSwiatyn: String(relParams.konwersjaSwiatyniaPct) })}`);

  if (relState) {
    appendDetailSection(card, tx('k04c-kultura-religia-stan-miasta'));
    const gs = appendDetailGrid(card);
    if (relState.stateReligion) {
      gridDetailRow(gs, tx('k04c-kultura-religia-panstwa'), relState.stateReligion);
    }
    if (relState.sklad && relState.sklad.length > 0) {
      const stateRel = relState.stateReligion;
      appendCompositionBlockK(
        card,
        tx('k04c-kultura-sklad-wyznawcow'),
        relState.sklad.map(s => ({
          label: s.name,
          pct: s.pct,
          note: stateRel && s.name !== stateRel ? tx('k04c-kultura-obca-wiara') : undefined,
        })),
        relState.sklad.some(s => stateRel && s.name !== stateRel)
          ? tx('k04c-kultura-po-podboju-obca-wiara')
          : undefined,
      );
    }
    gridDetailRow(gs, tx('k04c-kultura-dominujaca'), relState.dominujaca);
    gridDetailRow(gs, tx('k04c-kultura-udzial-wyznawcow'), `${relState.udzialPct}%`);
    const relSzPkt = religiaSzPunktyK(relState.wplywSzczescieSzPkt);
    gridDetailRow(gs, tx('k04c-kultura-wplyw-na-szczescie'), `${relSzPkt >= 0 ? '+' : ''}${relSzPkt} ${tx('k04c-kultura-pkt')}`);
    if (relState.przyrostWiernych != null) {
      gridDetailRow(gs, tx('k04c-kultura-szerzenie'), `${relState.przyrostWiernych >= 0 ? '+' : ''}${relState.przyrostWiernych} ${tx('k04c-kultura-wiernych')}`);
    }
    if (relState.zrodla && relState.zrodla.length > 0) {
      appendDetailSection(card, tx('k04c-kultura-skladniki-religii'));
      const gz = appendDetailGrid(card);
      for (const z of relState.zrodla) {
        gridDetailRow(gz, z.nazwa, `${z.wartosc >= 0 ? '+' : ''}${z.wartosc}`);
      }
    }
  } else {
    appendDetailSection(card, tx('k04c-kultura-religia-stan'));
    card.appendChild(el('div', 'dc-note', tx('k04c-kultura-brak-danych-silnika-hak')));
  }

  appendDetailSection(card, tx('k04c-kultura-polityki-plan'));
  const pol = el('div', 'dc-note');
  pol.style.fontStyle = 'normal';
  pol.textContent =
    tx('k04c-kultura-odblokowanie-polityk-spoleczny');
  card.appendChild(pol);

  return card;
}
