import fleetImage from '../assets/events/sea-peoples.webp';
import { bindEventViewport } from './eventViewport';
import { LUDY_MORZA_BARB_UNIT_IDS } from '../game/barbarians';
import { ENTITY_CARD_CSS, openEntityCard } from './entityCards/renderer';
import { resolveUnitRow, unitToSlug } from './entityCards/registry';

export const seaPeoplesTitle = 'Ludy Morza nadciągają';
export const seaPeoplesSummary = 'W epoce brązu morskie rajdy mogą niszczyć nadmorskie ulepszenia na mapie. Jeśli masz takie pola, sprawdzaj ich stan po rajdach.';

export function isSeaPeoplesEpochEntry(id: string): boolean {
  return /^sea-peoples-epoch-t\d+$/.test(id);
}

const SEA_PEOPLES_ENTITY_CARD_STYLE_ID = 'civ-sea-peoples-entity-card-css-v1';
const EXISTING_ENTITY_CARD_STYLE_IDS = [
  SEA_PEOPLES_ENTITY_CARD_STYLE_ID,
  'civ-unit-info-card-entity-css-v1',
  'civ-city-panel-entity-card-css-v1',
  'civ-tech-discovery-entity-card-css-v1',
] as const;

/** Ensure the canonical shared card styles exist before opening a journal-linked card. */
function ensureSeaPeoplesEntityCardStyles(): void {
  if (EXISTING_ENTITY_CARD_STYLE_IDS.some(id => document.getElementById(id))) return;
  const style = document.createElement('style');
  style.id = SEA_PEOPLES_ENTITY_CARD_STYLE_ID;
  style.textContent = ENTITY_CARD_CSS;
  document.head.appendChild(style);
}

function ensureSeaPeoplesRouteStyles(): void {
  const id = 'civ-sea-peoples-route-fit';
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = `
.entity-card-backdrop.sea-peoples-event-route{box-sizing:border-box;align-items:center;overflow:hidden;padding:var(--event-top,16px) var(--event-right,16px) var(--event-bottom,16px) var(--event-left,16px);}
.sea-peoples-event-route > .entity-card-dialog{box-sizing:border-box;width:min(660px,100%);max-width:100%;height:min(80dvh,var(--event-h,100%));max-height:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;}
.sea-peoples-event-route .entity-card{min-width:0;max-width:100%;overflow-wrap:anywhere;}`;
  document.head.appendChild(style);
}

/** Artwork is mounted before the journal title on each panel refresh. */
export function createSeaPeoplesImage(): HTMLImageElement {
  const image = document.createElement('img');
  image.className = 'sp-sea-peoples-image';
  image.src = fleetImage;
  image.alt = 'Flota na horyzoncie widziana ze strażnicy.';
  return image;
}

/** One journal row; its content is retained across the side panel's periodic DOM refresh. */
export function createSeaPeoplesDescription(returnFocus: (id: string) => void): HTMLElement {
  const section = document.createElement('section');
  section.className = 'sp-sea-peoples';

  const history = document.createElement('p');
  history.textContent = 'U schyłku epoki brązu egipskie kroniki wspominają o grupach nazywanych dziś Ludami Morza. Część osiedlała się na nowych ziemiach, część napadała na wybrzeża; nie wiemy dokładnie, skąd przybyły ani co je połączyło.';
  section.appendChild(history);
  const impact = document.createElement('p');
  impact.textContent = seaPeoplesSummary;
  section.appendChild(impact);

  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Zobacz wpływ na grę';
  details.appendChild(summary);
  const fullImpact = document.createElement('p');
  fullImpact.textContent = 'Po 20 turach od Twojego wejścia w epokę brązu limity liczebności barbarzyńców w obozach i morskich rajdach są potrojone. Ten mnożnik dotyczy liczebności, nie siły pojedynczego wojownika. Gdy wejdziesz w epokę żelaza, mnożnik przestanie działać, ale rajderzy obecni na mapie nadal mogą atakować. Ich celem mogą być również ulepszenia innych cywilizacji.';
  details.appendChild(fullImpact);
  for (const name of LUDY_MORZA_BARB_UNIT_IDS) {
    const id = unitToSlug(name);
    if (!resolveUnitRow(id)) continue;
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'sp-act-btn';
    link.dataset.seaUnit = id;
    link.textContent = name;
    link.addEventListener('click', () => {
      // `openEntityCard` builds DOM only; its canonical CSS is normally installed lazily
      // by the unit/tech/city entry points. This journal route must install the same
      // shared stylesheet itself when it is the first real consumer in a fresh game.
      ensureSeaPeoplesEntityCardStyles();
      const dismiss = openEntityCard('unit', id, { mode: 'dialog' });
      const card = document.querySelector<HTMLElement>(`.entity-card-backdrop [data-entity-kind="unit"][data-entity-id="${id}"]`);
      const backdrop = card?.closest<HTMLElement>('.entity-card-backdrop');
      if (!card || !backdrop) return;
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'entity-card-action entity-card-action-secondary';
      back.textContent = 'Wróć';
      // Keep the event-specific return control outside the card's scrollable content.
      // The entity-card dialog itself scrolls; a sticky first child remains available
      // after the player reaches the end of a long unit card. This is only added for
      // navigation launched from this journal entry, not to ordinary entity cards.
      back.style.position = 'sticky';
      back.style.top = '0';
      back.style.zIndex = '3';
      back.style.display = 'flex';
      back.style.width = 'fit-content';
      back.style.margin = '8px auto 0';
      back.addEventListener('click', dismiss);
      backdrop.querySelector<HTMLElement>('.entity-card-dialog')?.prepend(back);
      ensureSeaPeoplesRouteStyles();
      backdrop.classList.add('sea-peoples-event-route');
      const fit = bindEventViewport(backdrop);
      back.focus({ preventScroll: true });
      const observer = new MutationObserver(() => {
        if (backdrop.isConnected) return;
        fit.destroy();
        observer.disconnect();
        returnFocus(id);
      });
      observer.observe(document.body, { childList: true });
    });
    details.appendChild(link);
  }
  section.appendChild(details);
  section.addEventListener('click', e => e.stopPropagation());
  return section;
}
