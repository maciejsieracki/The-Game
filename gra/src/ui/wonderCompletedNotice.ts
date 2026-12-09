/**
 * wonderCompletedNotice.ts — powiadomienie „Cud ukończony” (TEMAT #16, klatka C).
 * Dwa warianty: nasz (złoty, laur) vs cudzy/wyścig przegrany (czerwony, „Rozumiem”).
 * Czysta prezentacja — dane liczone w main.ts z realnego stanu (completedWorldWonders/placedWorldWonders).
 *
 * Wpięty w escapeOverlayStack (Evaluator FAIL 4fc770ee, znalezisko #4, Maciej 2026-08-14): ma
 * realny przycisk zamknięcia („Zamknij"), więc kwalifikuje się identycznie jak naprawione
 * panele — commit 4fc770ee błędnie pominął go jako „bloker decyzyjny bez przycisku zamknięcia".
 * / EN: wired into escapeOverlayStack — it has a real close button ("Close"), so it qualifies
 * the same as the panels fixed in 4fc770ee, which wrongly skipped it as "a decision blocker
 * with no close button".
 */

import { bindEventViewport } from './eventViewport';
import { pushOverlay, popOverlay, top } from './escapeOverlayStack';
import { buildEntityCardData, ENTITY_CARD_CSS, renderEntityCard } from './entityCards/renderer';
import { openEventWikiHubEncyEntry } from './wikiHubHud';
import { createWonderEventLocalNavigation } from './wonderEventLocalNavigation';

export interface WonderCompletedNoticeOpts {
  variant: 'mine' | 'rival';
  nazwa: string;
  locationLabel: string; // np. "Rodos · Tura 57 · Grecy — Ty" / "Tyr · Tura 38 · Fenicjanie"
  bodyHtml: string;      // efekty (mine) lub info o przegranym wyścigu (rival)
  noteHtml?: string;
  onShowOnMap?: () => void;
  /** Only the true player-owned map completion producer may supply this. */
  placedWonderCard?: () => string | undefined;
  /** Optional same-transition era notice holds the slot until its own close. */
  onClose?: (resume: () => void) => void;
}

const STYLE_ID = 'civ-wonder-notice-css-v1';
const HOST_ID = 'civ-wonder-notice-host';

let viewportFit: ReturnType<typeof bindEventViewport> | undefined;
type Navigator = ReturnType<typeof createWonderEventLocalNavigation>;
let disposeActiveNavigation: (() => void) | undefined;
// Match the canonical providers recognized by the existing journal-linked route.
// A wonder-first session owns only its temporary baseline; never remove a shared provider.
const ENTITY_STYLE_PROVIDERS = [
  'civ-sea-peoples-entity-card-css-v1',
  'civ-unit-info-card-entity-css-v1',
  'civ-city-panel-entity-card-css-v1',
  'civ-tech-discovery-entity-card-css-v1',
] as const;
function acquireWonderCardStyle(): (() => void) | undefined {
  const hasSharedStyle = () => ENTITY_STYLE_PROVIDERS.some(id => document.getElementById(id));
  if (hasSharedStyle()) return;
  const style = document.createElement('style');
  style.id = 'civ-wonder-notice-entity-card-css-v1';
  style.textContent = ENTITY_CARD_CSS;
  document.head.append(style);
  const observer = new MutationObserver(() => { if (hasSharedStyle()) release(); });
  const release = () => { observer.disconnect(); style.remove(); };
  observer.observe(document.head, { childList: true });
  return release;
}
function releaseNoticeViewport(): void {
  viewportFit?.destroy();
  viewportFit = undefined;
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const css = `
#${HOST_ID}{position:fixed;inset:0;z-index:920;display:flex;align-items:center;justify-content:center;
  padding:20px;pointer-events:none;}
#${HOST_ID} .wn-backdrop{position:fixed;inset:0;background:rgba(2,3,6,.6);pointer-events:auto;}
#${HOST_ID} .wn-card{position:relative;width:min(480px,94vw);border-radius:14px;overflow:hidden;
  box-shadow:0 22px 60px rgba(0,0,0,.75);pointer-events:auto;font:14px 'Segoe UI',Tahoma,sans-serif;color:#e8e0c8;}
#${HOST_ID} .wn-card.mine{border:2px solid #f4e6a8;background:linear-gradient(180deg,rgba(40,34,18,.98),rgba(14,11,6,.99));
  box-shadow:0 0 40px rgba(232,216,138,.25),0 22px 60px rgba(0,0,0,.75);}
#${HOST_ID} .wn-card.rival{border:2px solid rgba(200,90,70,.55);background:linear-gradient(180deg,rgba(34,16,14,.98),rgba(12,7,6,.99));}
#${HOST_ID} .wn-nh{text-align:center;padding:16px 20px 12px;}
#${HOST_ID} .wn-kick{font-size:10px;letter-spacing:.28em;text-transform:uppercase;}
#${HOST_ID} .wn-ttl{font-family:Georgia,serif;font-size:24px;margin-top:4px;}
#${HOST_ID} .wn-sub{font-size:11.5px;color:#c8b898;margin-top:4px;}
#${HOST_ID} .wn-nb{padding:10px 22px 16px;display:flex;flex-direction:column;gap:10px;}
#${HOST_ID} .wn-fx{font-size:11.5px;color:#e8e0c8;line-height:1.55;text-align:center;}
#${HOST_ID} .wn-nt{font-size:10px;color:#8a8070;text-align:center;line-height:1.5;}
#${HOST_ID} .wn-btnrow{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:2px;}
#${HOST_ID} .wn-btn{border-radius:9px;padding:8px 15px;font-size:11px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;white-space:nowrap;cursor:pointer;border:2px solid rgba(232,216,138,.4);color:#e8d88a;
  background:linear-gradient(180deg,#161c28,#0a0d14);}
#${HOST_ID} .wn-btn:hover{border-color:#e8d88a;box-shadow:0 0 10px rgba(232,216,138,.3);}
#${HOST_ID} .wn-btn.primary{border:1px solid #6a5212;border-top-color:#f8eea8;color:#2e2708;
  background:linear-gradient(180deg,#f0dc88,#b99a28);}

#${HOST_ID}{box-sizing:border-box;padding:var(--event-top,20px) var(--event-right,20px) var(--event-bottom,20px) var(--event-left,20px);overflow:hidden;}
#${HOST_ID} .wn-card{box-sizing:border-box;width:min(480px,100%);min-width:0;max-height:var(--event-h,100%);display:flex;flex-direction:column;overflow:hidden;}
#${HOST_ID} .wn-flow{flex:1 1 auto;min-height:0;overflow:hidden auto;overscroll-behavior:contain;scrollbar-gutter:stable;overflow-wrap:anywhere;}
#${HOST_ID} .wn-btnrow{flex:none;box-sizing:border-box;margin:0;padding:0 12px 12px;}
#${HOST_ID} .wn-card.wn-card-navigation > .wn-flow:not(:has(> .wn-owned-summary)) + .wn-btnrow{display:none;}
#${HOST_ID} .wn-card-entry{display:flex;justify-content:center;padding:0 12px 12px;}
#${HOST_ID} .wn-card-navigation > .wn-flow > :has(> .entity-card),
#${HOST_ID} .wn-card-navigation > .wn-flow .entity-card{width:100%;min-width:0;max-width:100%;box-sizing:border-box;}
#${HOST_ID} .wn-card-navigation > .wn-flow .entity-card :is(.entity-card-body,.entity-card-section,.entity-card-row,.entity-card-row-key,.entity-card-row-value,.entity-card-actions,.entity-card-action){min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;white-space:normal;}
#${HOST_ID} .wn-card-navigation > .wn-flow .entity-card .entity-card-actions{flex-wrap:wrap;}
#${HOST_ID} .wn-btn{max-width:100%;white-space:normal;overflow-wrap:anywhere;}
#${HOST_ID}[data-event-compact] .wn-btnrow{padding:5px 8px;}
#${HOST_ID}[data-event-compact] .wn-btn{padding:6px 8px;line-height:1.15;}
`;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = css;
  document.head.appendChild(s);
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function laurelSvg(): string {
  return '<svg width="46" height="26" viewBox="0 0 54 30" fill="none" stroke="#e8d88a" stroke-width="1.6" style="margin:0 auto;display:block">'
    + '<path d="M6 26C10 18 12 10 12 4M12 4c2 4 1 9-1 12M12 4c3 3 7 4 10 4M48 26C44 18 42 10 42 4M42 4c-2 4-1 9 1 12M42 4c-3 3-7 4-10 4"></path>'
    + '<circle cx="27" cy="12" r="5"></circle><path d="M27 7v-3M27 20v3"></path></svg>';
}

function rivalSvg(): string {
  return '<svg width="34" height="26" viewBox="0 0 40 30" fill="none" stroke="#e08a8a" stroke-width="1.6" style="margin:0 auto;display:block">'
    + '<path d="M8 26h24M12 26V10l8-6 8 6v16"></path><path d="M14 4 26 16M26 4 14 16" stroke-width="2"></path></svg>';
}

const pendingWonderNotices: WonderCompletedNoticeOpts[] = [];
let activeWonderTicket: object | undefined;

export function showWonderCompletedNotice(opts: WonderCompletedNoticeOpts): void {
  pendingWonderNotices.push(opts);
  showNextWonderCompletedNotice();
}

function showNextWonderCompletedNotice(): void {
  if (activeWonderTicket) return;
  const opts = pendingWonderNotices.shift();
  if (!opts) return;
  const ticket = {};
  activeWonderTicket = ticket;
  const resume = (): void => {
    if (activeWonderTicket !== ticket) return;
    // Finish the old click/escape (including any navigation it performs) before
    // focusing the next notice. A stale continuation after reset cannot advance the FIFO.
    queueMicrotask(() => {
      if (activeWonderTicket !== ticket) return;
      activeWonderTicket = undefined;
      showNextWonderCompletedNotice();
    });
  };
  try { mountWonderCompletedNotice(opts, resume, () => activeWonderTicket === ticket); }
  catch (err) { resume(); throw err; }
}

function mountWonderCompletedNotice(opts: WonderCompletedNoticeOpts, resume: () => void, ownsSlot: () => boolean): void {
  ensureStyles();

  const host = document.createElement('div');
  host.id = HOST_ID;

  const backdrop = document.createElement('div');
  backdrop.className = 'wn-backdrop';

  let closed = false;
  let nav: Navigator | undefined;
  let releaseCardStyle: (() => void) | undefined;
  const disposeNavigation = () => { nav?.dispose(); releaseCardStyle?.(); releaseCardStyle = undefined; };
  const isTopNotice = () => top()?.id === 'wonder-completed-notice';
  const canActOnSummary = () => !closed && ownsSlot() && (!nav || (isTopNotice() && nav.depth() === 0));
  const close = () => {
    if (!canActOnSummary()) return;
    closed = true;
    if (disposeActiveNavigation === disposeNavigation) disposeActiveNavigation = undefined;
    disposeNavigation();
    popOverlay('wonder-completed-notice');
    releaseNoticeViewport();
    host.remove();
    try {
      if (opts.onClose) opts.onClose(resume);
      else resume();
    } catch (err) {
      resume();
      throw err;
    }
  };
  const backOrClose = () => {
    if (closed || !ownsSlot()) return;
    if (nav && !isTopNotice()) return;
    if (nav?.depth()) { nav.back(); return; }
    close();
  };
  backdrop.addEventListener('click', backOrClose);
  pushOverlay('wonder-completed-notice', backOrClose);

  const mine = opts.variant === 'mine';
  const card = document.createElement('div');
  card.className = 'wn-card ' + (mine ? 'mine' : 'rival');
  const btns: string[] = [];
  if (mine) {
    if (opts.onShowOnMap) btns.push('<button type="button" class="wn-btn primary" data-act="map">Pokaż na mapie</button>');
    btns.push('<button type="button" class="wn-btn" data-act="close">Zamknij</button>');
  } else {
    btns.push('<button type="button" class="wn-btn" data-act="close">Rozumiem</button>');
  }
  card.innerHTML = `<div class="wn-nh">${mine ? laurelSvg() : rivalSvg()}
      <div class="wn-kick" style="color:${mine ? '#e8d88a' : '#e08a8a'}">${mine ? 'Cud ukończony' : 'Cud rywala'}</div>
      <div class="wn-ttl" style="color:${mine ? '#f4e6a8' : '#e8c8c8'}">${esc(opts.nazwa)}</div>
      <div class="wn-sub">${esc(opts.locationLabel)}</div></div>
    <div class="wn-nb">
      <div class="wn-fx">${opts.bodyHtml}</div>
      ${opts.noteHtml ? `<div class="wn-nt">${opts.noteHtml}</div>` : ''}
      <div class="wn-btnrow">${btns.join('')}</div>
    </div>`;

  card.querySelector('[data-act="close"]')?.addEventListener('click', close);
  card.querySelector('[data-act="map"]')?.addEventListener('click', () => {
    if (!canActOnSummary()) return;
    opts.onShowOnMap?.();
    close();
  });

  const actions = card.querySelector('.wn-btnrow');
  if (actions) {
    actions.remove();
    const flow = document.createElement('div');
    flow.className = 'wn-flow';
    flow.tabIndex = 0;
    flow.setAttribute('role', 'region');
    flow.setAttribute('aria-label', 'Treść wydarzenia');
    if (mine && opts.placedWonderCard?.()) {
      // The CTA must be in the actual active summary, not next to the viewport.
      const summary = document.createElement('div');
      summary.className = 'wn-owned-summary';
      summary.append(...Array.from(card.childNodes));
      const entry = document.createElement('div');
      entry.className = 'wn-card-entry';
      const openCard = document.createElement('button');
      openCard.type = 'button';
      openCard.className = 'wn-btn';
      openCard.textContent = 'Otwórz kartę cudu';
      openCard.dataset.act = 'wonder-card';
      openCard.addEventListener('click', () => {
        if (!canActOnSummary()) return;
        const id = opts.placedWonderCard?.();
        if (id && nav?.open('wonder', id, openCard)) releaseCardStyle ??= acquireWonderCardStyle();
      });
      entry.append(openCard);
      summary.append(entry);
      flow.append(summary);
      card.classList.add('wn-card-navigation');
      nav = createWonderEventLocalNavigation({
        owner: host, flow, summary, ownsSlot, isTopNotice,
        render: (kind, id, navigation) => {
          const data = buildEntityCardData(kind, id);
          return data ? renderEntityCard(data, navigation) : null;
        },
        openWiki: openEventWikiHubEncyEntry,
      });
    } else {
      flow.append(...Array.from(card.childNodes));
    }
    card.append(flow, actions);
  }
  host.appendChild(backdrop);
  host.appendChild(card);
  document.body.appendChild(host);
  disposeActiveNavigation = disposeNavigation;
  viewportFit = bindEventViewport(host);
  card.querySelector<HTMLButtonElement>('[data-act="close"]')?.focus({ preventScroll: true });
}

export function hideWonderCompletedNotice(): void {
  pendingWonderNotices.length = 0;
  activeWonderTicket = undefined;
  const dispose = disposeActiveNavigation;
  disposeActiveNavigation = undefined;
  dispose?.();
  popOverlay('wonder-completed-notice');
  releaseNoticeViewport();
  document.getElementById(HOST_ID)?.remove();
}
