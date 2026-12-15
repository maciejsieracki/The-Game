import { bindEventViewport } from './eventViewport';
import { popOverlay, pushOverlay } from './escapeOverlayStack';

/**
 * Isolated presentation component for the private Woodworking technology pilot.
 * It owns only its modal DOM and styles; the integrator supplies reviewed copy
 * and opens the existing technology entity card through the normal renderer.
 */
export interface WoodTechImpactSection {
  heading: string;
  paragraphs: readonly string[];
}

export interface MountWoodTechPilotOptions {
  /** Existing private preview host, usually document.body. */
  container?: HTMLElement;
  title: string;
  historyText: string;
  summaryText: string;
  fullImpact: readonly WoodTechImpactSection[];
  gameText: string;
  imageUrl: string;
  /** Catalog event this shared presentation instance serves. */
  eventId?: '17' | '18' | '19' | '20' | '22' | '26' | '27';
  imageAlt?: string;
  onOpenTechnology: (context: { onDismiss: () => void }) => void;
  /** Preserve the existing completion-card tree action when supplied. */
  onOpenTree?: () => void;
  onClose: () => void;
}

export interface MountedWoodTechPilot {
  root: HTMLElement;
  destroy: () => void;
}

const STYLE_ID = 'wood-tech-pilot-v1-style';
const OVERLAY_ID = 'wood-tech-pilot-27';

const STYLE = `
#wood-tech-pilot-27.wood-tech-pilot-backdrop{position:fixed;inset:0;z-index:510;display:flex;align-items:center;justify-content:center;padding:6px;background:rgba(0,0,0,.62);}
.wood-tech-pilot-backdrop[hidden]{display:none!important;}
#wood-tech-pilot-27 [hidden]{display:none!important;}
#wood-tech-pilot-27 .wood-tech-pilot{--wood-panel:#121820;--wood-gold:#e8d88a;--wood-text:#e8e0c8;--wood-muted:#c6bfae;--wood-edge:rgba(232,216,138,.45);position:relative;inset:auto;transform:none;box-sizing:border-box;width:min(540px,calc(100vw - 12px));height:min(80dvh,calc(100dvh - 20px));min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--wood-panel);color:var(--wood-text);border:2px solid var(--wood-edge);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.6);font-family:'Segoe UI',Tahoma,sans-serif;}
.wood-tech-pilot *{box-sizing:border-box;}
#wood-tech-pilot-27 .wood-tech-pilot__art{position:relative;inset:auto;transform:none;flex:0 0 auto;width:calc(100% - 36px);max-width:400px;margin:10px auto 0;overflow:hidden;aspect-ratio:16/9;background:#10161d;}
.wood-tech-pilot__art img{display:block;width:100%;height:auto;aspect-ratio:16/9;}
#wood-tech-pilot-27 .wood-tech-pilot__view{position:relative;inset:auto;transform:none;flex:1 1 0%;min-width:0;min-height:0;display:flex;flex-direction:column;padding:10px 0 0;}
#wood-tech-pilot-27 .wood-tech-pilot__title{position:relative;inset:auto;transform:none;flex:0 0 auto;width:calc(100% - 36px);max-width:504px;margin:0 auto 8px;color:var(--wood-gold);font:400 27px/1.18 Georgia,'Times New Roman',serif;}
#wood-tech-pilot-27 .wood-tech-pilot__scroll{position:relative;inset:auto;transform:none;flex:1 1 0%;min-width:0;min-height:0;width:calc(100% - 36px);max-width:504px;margin:0 auto;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable;touch-action:pan-y;padding:0 4px 14px 0;outline:none;}
.wood-tech-pilot__scroll:focus-visible{outline:2px solid var(--wood-gold);outline-offset:2px;}
.wood-tech-pilot__section{margin:0 0 14px;}
.wood-tech-pilot__section h3{margin:0 0 6px;color:var(--wood-gold);font:400 19px/1.25 Georgia,'Times New Roman',serif;}
.wood-tech-pilot__section p{margin:0 0 9px;font-size:17px;line-height:1.42;}
.wood-tech-pilot__section p:last-child{margin-bottom:0;}
.wood-tech-pilot__history{color:var(--wood-muted);}
.wood-tech-pilot__game{border-top:1px solid var(--wood-edge);padding-top:10px;}
.wood-tech-pilot__game strong{color:var(--wood-gold);}
#wood-tech-pilot-27 .wood-tech-pilot__continue{position:relative;inset:auto;transform:none;flex:0 0 auto;width:calc(100% - 36px);max-width:504px;margin:3px auto 0;color:var(--wood-muted);font-size:13px;line-height:1.3;}
.wood-tech-pilot__continue[hidden]{display:none;}
#wood-tech-pilot-27 .wood-tech-pilot__footer{position:relative;inset:auto;transform:none;z-index:auto;float:none;clear:none;flex:0 0 auto;display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:8px;width:100%;margin:0;padding:9px 18px;border-top:1px solid var(--wood-edge);background:var(--wood-panel);}
.wood-tech-pilot__footer button{min-width:0;max-width:100%;padding:8px 11px;border:1px solid var(--wood-edge);border-radius:6px;background:#19232d;color:var(--wood-gold);font:600 14px/1.2 'Segoe UI',Tahoma,sans-serif;white-space:normal;cursor:pointer;}
.wood-tech-pilot__footer button[data-primary]{background:linear-gradient(180deg,#f0dc88,#b99a28);border-color:#6a5212;border-top-color:#f8eea8;color:#2e2708;font-weight:700;}
.wood-tech-pilot__footer button:hover,.wood-tech-pilot__footer button:focus-visible{outline:2px solid var(--wood-gold);outline-offset:2px;background-color:#24313b;}
.wood-tech-pilot__footer button[data-primary]:hover,.wood-tech-pilot__footer button[data-primary]:focus-visible{background:linear-gradient(180deg,#f5e6a3,#c6a943);}
@media(max-width:480px){
 .wood-tech-pilot-backdrop{padding:6px;}
 #wood-tech-pilot-27 .wood-tech-pilot{width:calc(100vw - 12px);height:min(88dvh,calc(100dvh - 12px));}
#wood-tech-pilot-27 .wood-tech-pilot__art{width:calc(100% - 24px);max-width:400px;margin-top:8px;}
 #wood-tech-pilot-27 .wood-tech-pilot__view{padding-top:8px;}
 #wood-tech-pilot-27 .wood-tech-pilot__title,#wood-tech-pilot-27 .wood-tech-pilot__scroll,#wood-tech-pilot-27 .wood-tech-pilot__continue{width:calc(100% - 24px);}
 #wood-tech-pilot-27 .wood-tech-pilot__title{font-size:23px;}
 .wood-tech-pilot__section h3{font-size:18px;}
 .wood-tech-pilot__section p{font-size:16px;line-height:1.4;}
 #wood-tech-pilot-27 .wood-tech-pilot__footer{gap:6px;padding:7px 10px;}
 .wood-tech-pilot__footer button{font-size:13px;padding:7px 9px;}
}
@media(max-height:600px){
 #wood-tech-pilot-27 .wood-tech-pilot__art{width:min(260px,calc(100% - 24px));max-width:260px;margin-top:7px;}
 #wood-tech-pilot-27 .wood-tech-pilot__view{padding-top:7px;}
}
#wood-tech-pilot-27.wood-tech-pilot-backdrop{box-sizing:border-box;padding:var(--event-top,6px) var(--event-right,6px) var(--event-bottom,6px) var(--event-left,6px);}
#wood-tech-pilot-27 .wood-tech-pilot{width:min(540px,100%);height:min(80dvh,var(--event-h,100%));max-height:100%;}
#wood-tech-pilot-27 .wood-tech-pilot__footer button{overflow-wrap:anywhere;}
#wood-tech-pilot-27[data-event-compact] .wood-tech-pilot__art{max-width:260px;margin:0 auto 8px;}
#wood-tech-pilot-27[data-event-compact] .wood-tech-pilot__scroll > .wood-tech-pilot__title{width:100%;margin:0 0 8px;}
#wood-tech-pilot-27[data-event-compact] .wood-tech-pilot__footer{padding:6px 9px;gap:5px;}
@media(max-width:480px){#wood-tech-pilot-27 .wood-tech-pilot{height:min(88dvh,var(--event-h,100%));}}
/* Illustrated discoveries share the approved dark-and-gold event presentation. */
#wood-tech-pilot-27 .wood-tech-pilot{--wood-panel:#0d1922;--wood-gold:#f1d27a;--wood-text:#f0eadd;--wood-muted:#e6e0d4;--wood-edge:rgba(222,190,103,.72);width:min(1060px,100%);height:min(92dvh,var(--event-h,100%));}
#wood-tech-pilot-27 .wood-tech-pilot__art{width:calc(100% - 20px);max-width:none;margin:10px auto 0;aspect-ratio:auto;background:#0d1922;}
#wood-tech-pilot-27 .wood-tech-pilot__art img{width:100%;height:auto;max-height:none;aspect-ratio:2.4 / 1;object-fit:cover;object-position:center 42%;}
#wood-tech-pilot-27:is([data-event-id="17"],[data-event-id="18"],[data-event-id="19"],[data-event-id="22"],[data-event-id="27"]) .wood-tech-pilot__art img{object-position:center top;}
#wood-tech-pilot-27 .wood-tech-pilot__view{padding-top:24px;}
#wood-tech-pilot-27 .wood-tech-pilot__title:focus{outline:none;}
#wood-tech-pilot-27 .wood-tech-pilot__title{width:calc(100% - 72px);max-width:none;margin:0 auto 20px;text-align:center;font-size:clamp(24px,3.8vw,46px);font-weight:700;}
#wood-tech-pilot-27 .wood-tech-pilot__scroll,#wood-tech-pilot-27 .wood-tech-pilot__continue{width:calc(100% - 72px);max-width:none;}
#wood-tech-pilot-27 .wood-tech-pilot__section{margin-bottom:20px;}
#wood-tech-pilot-27 .wood-tech-pilot__section h3{display:flex;align-items:center;gap:16px;font-size:clamp(20px,2.4vw,29px);font-weight:700;}
#wood-tech-pilot-27 .wood-tech-pilot__section h3::after{content:'';flex:1;min-width:16px;height:1px;background:var(--wood-gold);}
#wood-tech-pilot-27 .wood-tech-pilot__section p{font-size:clamp(16px,1.8vw,22px);line-height:1.42;}
#wood-tech-pilot-27 .wood-tech-pilot__footer{gap:10px;padding:20px 36px 26px;justify-content:center;}
#wood-tech-pilot-27 .wood-tech-pilot__footer button{padding:10px 16px;font-size:clamp(14px,1.6vw,19px);font-weight:400;border-color:var(--wood-gold);}
#wood-tech-pilot-27 .wood-tech-pilot__footer button[data-primary]{font-family:Georgia,'Times New Roman',serif;font-weight:700;}
#wood-tech-pilot-27[data-event-compact] .wood-tech-pilot__art{max-width:none;margin:0 auto 24px;}
#wood-tech-pilot-27[data-event-compact] .wood-tech-pilot__art img{max-height:none;}
#wood-tech-pilot-27[data-event-compact] .wood-tech-pilot__scroll > .wood-tech-pilot__title{margin:0 0 24px;}
@media(min-height:900px) and (min-width:481px){
 #wood-tech-pilot-27 .wood-tech-pilot{height:min(96dvh,var(--event-h,100%));}
}
@media(max-width:480px){
 #wood-tech-pilot-27 .wood-tech-pilot{height:min(92dvh,var(--event-h,100%));}
 #wood-tech-pilot-27 .wood-tech-pilot__title,#wood-tech-pilot-27 .wood-tech-pilot__scroll,#wood-tech-pilot-27 .wood-tech-pilot__continue{width:calc(100% - 24px);}
 #wood-tech-pilot-27 .wood-tech-pilot__footer{padding:9px 10px;gap:6px;}
 #wood-tech-pilot-27 .wood-tech-pilot__footer button{font-size:13px;padding:7px 9px;}
}
`;

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = STYLE;
  document.head.appendChild(style);
}

function appendText(parent: HTMLElement, tag: 'p' | 'h2' | 'h3', text: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.appendChild(element);
  return element;
}

/**
 * Mounts one event modal. Opening the actual technology dialog hides this root;
 * the dialog owner must call `onDismiss` on every native/custom close path.
 */
export function mountWoodTechPilot(options: MountWoodTechPilotOptions): MountedWoodTechPilot {
  ensureStyle();
  const container = options.container ?? document.body;
  const root = document.createElement('div');
  root.id = 'wood-tech-pilot-27';
  root.className = 'wood-tech-pilot-backdrop';
  root.dataset.eventId = options.eventId ?? '27';
  root.setAttribute('role', 'presentation');

  const dialog = document.createElement('section');
  dialog.className = 'wood-tech-pilot';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'wood-tech-pilot-title');
  root.appendChild(dialog);

  const art = document.createElement('div');
  art.className = 'wood-tech-pilot__art';
  const image = document.createElement('img');
  image.src = options.imageUrl;
  image.alt = options.imageAlt ?? 'Ilustracja Obróbki drewna';
  art.appendChild(image);
  dialog.appendChild(art);

  const summary = document.createElement('section');
  summary.className = 'wood-tech-pilot__view';
  summary.dataset.summaryState = '';
  const title = appendText(summary, 'h2', options.title);
  title.className = 'wood-tech-pilot__title';
  title.id = 'wood-tech-pilot-title';
  title.tabIndex = -1;
  const summaryScroll = document.createElement('div');
  summaryScroll.className = 'wood-tech-pilot__scroll';
  summaryScroll.dataset.summaryDescription = '';
  summaryScroll.tabIndex = 0;
  summaryScroll.setAttribute('role', 'region');
  summaryScroll.setAttribute('aria-label', 'Opis wydarzenia i jego wpływu');
  const history = document.createElement('section');
  history.className = 'wood-tech-pilot__section wood-tech-pilot__history';
  appendText(history, 'h3', 'Tło historyczne');
  appendText(history, 'p', options.historyText);
  summaryScroll.appendChild(history);
  const immediate = document.createElement('section');
  immediate.className = 'wood-tech-pilot__section';
  appendText(immediate, 'h3', 'Co zmienia się dla Ciebie');
  appendText(immediate, 'p', options.summaryText);
  summaryScroll.appendChild(immediate);
  summary.appendChild(summaryScroll);
  const summaryCue = document.createElement('p');
  summaryCue.className = 'wood-tech-pilot__continue';
  summaryCue.dataset.summaryScrollCue = '';
  summaryCue.textContent = 'Przewiń, aby zobaczyć dalszą część.';
  summary.appendChild(summaryCue);
  dialog.appendChild(summary);

  const detail = document.createElement('section');
  detail.className = 'wood-tech-pilot__view';
  detail.dataset.fullImpact = '';
  detail.hidden = true;
  const detailTitle = appendText(detail, 'h2', 'Pełny wpływ na Twoją cywilizację');
  detailTitle.className = 'wood-tech-pilot__title';
  detailTitle.tabIndex = -1;
  const detailScroll = document.createElement('div');
  detailScroll.className = 'wood-tech-pilot__scroll';
  detailScroll.dataset.scrollDescription = '';
  detailScroll.tabIndex = 0;
  detailScroll.setAttribute('role', 'region');
  detailScroll.setAttribute('aria-label', 'Pełny opis wpływu na rozgrywkę');
  for (const sectionData of options.fullImpact) {
    const section = document.createElement('section');
    section.className = 'wood-tech-pilot__section';
    appendText(section, 'h3', sectionData.heading);
    for (const paragraph of sectionData.paragraphs) appendText(section, 'p', paragraph);
    detailScroll.appendChild(section);
  }
  if (options.gameText.trim()) {
    const game = document.createElement('section');
    game.className = 'wood-tech-pilot__section wood-tech-pilot__game';
    const label = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = 'W grze: ';
    label.appendChild(strong);
    label.appendChild(document.createTextNode(options.gameText));
    game.appendChild(label);
    detailScroll.appendChild(game);
  }
  detail.appendChild(detailScroll);
  const detailCue = document.createElement('p');
  detailCue.className = 'wood-tech-pilot__continue';
  detailCue.dataset.detailScrollCue = '';
  detailCue.textContent = 'Przewiń, aby zobaczyć dalszą część.';
  detail.appendChild(detailCue);
  dialog.appendChild(detail);

  const footer = document.createElement('footer');
  footer.className = 'wood-tech-pilot__footer';
  footer.dataset.fixedActions = '';
  dialog.appendChild(footer);

  const makeButton = (label: string, action: () => void, primary = false, attr?: string): HTMLButtonElement => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (primary) button.dataset.primary = '';
    if (attr) button.setAttribute(attr, '');
    button.addEventListener('click', action);
    footer.appendChild(button);
    return button;
  };

  let state: 'summary' | 'detail' = 'summary';
  let compact = false;
  let fit: ReturnType<typeof bindEventViewport> | undefined;
  const placeArtwork = (): void => {
    if (compact) {
      if (title.parentElement !== summaryScroll) summaryScroll.prepend(title);
      if (detailTitle.parentElement !== detailScroll) detailScroll.prepend(detailTitle);
      const shownScroll = state === 'summary' ? summaryScroll : detailScroll;
      const shownTitle = state === 'summary' ? title : detailTitle;
      if (art.parentElement !== shownScroll || art.nextElementSibling !== shownTitle) shownTitle.before(art);
    } else {
      if (title.parentElement !== summary) summary.insertBefore(title, summaryScroll);
      if (detailTitle.parentElement !== detail) detail.insertBefore(detailTitle, detailScroll);
      if (art.parentElement !== dialog) dialog.insertBefore(art, summary);
    }
  };
  let originFocus: HTMLElement | null = null;
  let originSummaryTop = 0;
  let originDetailTop = 0;
  let awaitingTechReturn = false;
  let destroyed = false;
  let eventScopeActive = false;
  const actions = new Map<string, HTMLButtonElement>();

  const showSummary = (restore = false): void => {
    state = 'summary';
    detail.hidden = true;
    summary.hidden = false;
    back.hidden = true;
    actions.get('detail')!.hidden = false;
    placeArtwork();
    if (restore) {
      summaryScroll.scrollTop = originSummaryTop;
      requestAnimationFrame(() => (originFocus ?? actions.get('detail'))?.focus({ preventScroll: true }));
    } else {
      actions.get('detail')?.focus({ preventScroll: true });
    }
    updateCues();
  };
  const showDetail = (): void => {
    state = 'detail';
    summary.hidden = true;
    detail.hidden = false;
    back.hidden = false;
    actions.get('detail')!.hidden = true;
    placeArtwork();
    detailTitle.focus({ preventScroll: true });
    updateCues();
  };
  const restoreAfterTechnology = (): void => {
    if (!awaitingTechReturn || destroyed) return;
    awaitingTechReturn = false;
    root.hidden = false;
    summary.hidden = state !== 'summary';
    detail.hidden = state !== 'detail';
    back.hidden = state !== 'detail';
    actions.get('detail')!.hidden = state === 'detail';
    fit?.refresh();
    placeArtwork();
    if (state === 'summary') summaryScroll.scrollTop = originSummaryTop;
    else detailScroll.scrollTop = originDetailTop;
    eventScopeActive = true;
    pushOverlay(OVERLAY_ID, close);
    requestAnimationFrame(() => originFocus?.focus({ preventScroll: true }));
    updateCues();
  };

  const updateCues = (): void => {
    summaryCue.hidden = summary.hidden || summaryScroll.scrollHeight <= summaryScroll.clientHeight + 1
      || summaryScroll.scrollTop + summaryScroll.clientHeight >= summaryScroll.scrollHeight - 2;
    detailCue.hidden = detail.hidden || detailScroll.scrollHeight <= detailScroll.clientHeight + 1
      || detailScroll.scrollTop + detailScroll.clientHeight >= detailScroll.scrollHeight - 2;
  };
  const observers: ResizeObserver[] = [];
  const updateSummary = (): void => updateCues();
  summaryScroll.addEventListener('scroll', updateSummary, { passive: true });
  detailScroll.addEventListener('scroll', updateSummary, { passive: true });
  if (typeof ResizeObserver !== 'undefined') {
    for (const node of [summaryScroll, detailScroll]) {
      const observer = new ResizeObserver(updateCues);
      observer.observe(node);
      observers.push(observer);
    }
  }

  const openTechnology = (): void => {
    if (awaitingTechReturn) return;
    originFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    originSummaryTop = summaryScroll.scrollTop;
    originDetailTop = detailScroll.scrollTop;
    state = summary.hidden ? 'detail' : 'summary';
    awaitingTechReturn = true;
    root.hidden = true;
    if (eventScopeActive) { popOverlay(OVERLAY_ID); eventScopeActive = false; }
    try {
      options.onOpenTechnology({ onDismiss: restoreAfterTechnology });
    } catch (error) {
      awaitingTechReturn = false;
      root.hidden = false;
      eventScopeActive = true;
      pushOverlay(OVERLAY_ID, close);
      throw error;
    }
  };
  const close = (): void => {
    if (destroyed) return;
    destroyed = true;
    fit?.destroy();
    if (eventScopeActive) { popOverlay(OVERLAY_ID); eventScopeActive = false; }
    root.removeEventListener('click', onBackdropClick);
    for (const observer of observers) observer.disconnect();
    root.remove();
    options.onClose();
  };
  const onBackdropClick = (event: MouseEvent): void => {
    if (event.target === root) close();
  };
  root.addEventListener('click', onBackdropClick);
  makeButton('Zobacz wpływ na grę', showDetail, true, 'data-open-full-impact');
  actions.set('detail', footer.lastElementChild as HTMLButtonElement);
  makeButton('Otwórz kartę wynalazku', openTechnology, false, 'data-open-tech-card');
  actions.set('technology', footer.lastElementChild as HTMLButtonElement);
  if (options.onOpenTree) {
    makeButton('Otwórz drzewo', () => { close(); options.onOpenTree?.(); });
  }
  makeButton('Zamknij', close, false, 'data-close');
  const back = document.createElement('button');
  back.type = 'button';
  back.textContent = 'Wróć';
  back.dataset.backToSummary = '';
  back.hidden = true;
  back.addEventListener('click', () => showSummary());
  footer.insertBefore(back, footer.firstChild);

  showSummary();
  container.appendChild(root);
  fit = bindEventViewport(root, value => {
    if (value !== compact) {
      compact = value;
      placeArtwork();
      updateCues();
    }
  });
  title.focus({ preventScroll: true });
  eventScopeActive = true;
  pushOverlay(OVERLAY_ID, close);
  requestAnimationFrame(updateCues);

  return {
    root,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      fit?.destroy();
      if (eventScopeActive) { popOverlay(OVERLAY_ID); eventScopeActive = false; }
      root.removeEventListener('click', onBackdropClick);
      for (const observer of observers) observer.disconnect();
      root.remove();
    },
  };
}
