import bronzeIllustration from '../assets/events/era-bronze.webp';
import { bindEventViewport } from './eventViewport';
import wheelIllustration from '../assets/events/tech-wheel.webp';
import ironIllustration from '../assets/events/era-iron.webp';
import potteryIllustration from '../assets/events/tech-pottery.webp';
import woodTechIllustration from '../assets/events/tech-woodworking.webp';
import pismoIllustration from '../assets/events/tech-writing.webp';
import farmingIllustration from '../assets/events/tech-agriculture.webp';
import { openEntityCard } from './entityCards/renderer';
import { technologyIdFromName } from './entityCards/registry';

export const BRONZE_EVENT_ART = {
  imageUrl: bronzeIllustration,
  imageSha256: '37e6446fc1e1ef1330570624553f85081f16ec3798781be6f3194dc25390c528',
  imageAlt: 'Ilustracja wejścia cywilizacji w epokę brązu.',
} as const;

export const FARMING_EVENT_ART = {
  imageUrl: farmingIllustration,
  imageAlt: 'Dwoje ludzi zbiera zboże na polu, za którym widać zabudowania osady.',
} as const;

export const POTTERY_EVENT_ART = {
  imageUrl: potteryIllustration,
  imageAlt: 'Ilustracja dawnego garncarstwa i glinianych naczyń.',
} as const;

export const IRON_EVENT_ART = {
  imageUrl: ironIllustration,
  imageAlt: 'Rzemieślnicy przekuwają rozgrzaną łupę żelazną.',
  imageSha256: '28eb1990607096b1dd2edafa245d516698dce5f2a7adb1b85e1ddacbc251fc09',
} as const;

export const WHEEL_EVENT_ART = {
  imageUrl: wheelIllustration,
  imageAlt: 'Dwa woły ciągną drewniany wóz na pełnych kołach.',
} as const;

export type TechEventRoute = { dismiss(): void; entityCard: HTMLElement; backdrop: HTMLElement };

const STYLE_ID = 'tech-event-card-route-style';
function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.tech-event-route-nav{position:sticky;top:0;z-index:3;display:flex;justify-content:flex-end;
  width:min(660px,calc(100vw - 32px));max-width:100%;box-sizing:border-box;padding:8px 10px;
  margin:0 auto -1px;background:#121820;border-bottom:1px solid rgba(232,216,138,.24);}
.tech-event-route-nav button{font:600 14px Georgia,'Times New Roman',serif;color:#e8d88a;
  background:#19232d;border:1px solid rgba(232,216,138,.45);padding:8px 14px;border-radius:6px;cursor:pointer;}
.tech-event-route-nav button:hover{background:#202d39;border-color:#e8d88a;}
.tech-event-route-nav button:focus-visible{outline:2px solid #e8d88a;outline-offset:2px;}
.tech-event-route-art{width:min(660px,calc(100vw - 32px));max-width:100%;aspect-ratio:16/9;
  box-sizing:border-box;overflow:hidden;margin:0 auto 10px;border:1px solid rgba(232,216,138,.45);
  border-radius:10px;background:#121820;}
.tech-event-route-art img{display:block;width:100%;height:100%;object-fit:contain;}
@media(max-width:480px){
 .tech-event-route-dialog .entity-card{max-width:100%;box-sizing:border-box;}
 .tech-event-route-dialog .entity-card-body,.tech-event-route-dialog .entity-card-section{min-width:0;max-width:100%;}
}
.entity-card-backdrop.tech-event-route-backdrop{box-sizing:border-box;align-items:center;overflow:hidden;padding:var(--event-top,16px) var(--event-right,16px) var(--event-bottom,16px) var(--event-left,16px);}
.tech-event-route-backdrop .tech-event-route-dialog{box-sizing:border-box;width:min(660px,100%);max-width:100%;height:min(80dvh,var(--event-h,100%));max-height:100%;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;}
.tech-event-route-dialog .tech-event-route-nav,.tech-event-route-dialog .tech-event-route-art{width:100%;}
.tech-event-route-backdrop[data-event-compact] .tech-event-route-art{max-height:min(140px,calc(var(--event-h,320px) * .35));}
`;
  document.head.appendChild(style);
}

/** Decorate the original production technology dialog, preserving its renderer and native actions. */
export function openTechEventCard(args: {
  techName: 'Brązownictwo' | 'Obróbka drewna' | 'Pismo' | 'Rolnictwo' | 'Garncarstwo' | 'Koło' | 'Żegluga' | 'Hutnictwo żelaza';
  expectedId: 'brazownictwo' | 'obrobka_drewna' | 'pismo' | 'rolnictwo' | 'garncarstwo' | 'ko_o' | 'zegluga' | 'hutnictwo_zelaza';
  imageUrl: string;
  imageAlt: string;
  imageSha256?: string;
  label: string;
  onDismiss: () => void;
}): TechEventRoute {
  const id = technologyIdFromName(args.techName);
  if (id !== args.expectedId) throw new Error(`Unexpected technology ID for ${args.techName}: ${id}`);
  ensureStyle();
  const dismissOriginal = openEntityCard('technology', id, { mode: 'dialog' });
  const entityCard = document.querySelector<HTMLElement>(
    `.entity-card-backdrop .entity-card[data-entity-kind="technology"][data-entity-id="${args.expectedId}"]`,
  );
  const backdrop = entityCard?.closest<HTMLElement>('.entity-card-backdrop');
  const dialog = entityCard?.closest<HTMLElement>('.entity-card-dialog');
  if (!entityCard || !backdrop || !dialog) {
    dismissOriginal();
    throw new Error(`Original entity-card renderer did not return technology/${args.expectedId}`);
  }
  dialog.classList.add('tech-event-route-dialog');
  backdrop.classList.add('tech-event-route-backdrop');
  const fit = bindEventViewport(backdrop);
  if (!dialog.querySelector('[data-tech-event-route-art]')) {
    const nav = document.createElement('nav');
    nav.className = 'tech-event-route-nav';
    nav.setAttribute('aria-label', `Powrót do komunikatu: ${args.label}`);
    const back = document.createElement('button');
    back.type = 'button';
    back.dataset.techEventReturn = args.expectedId;
    back.textContent = 'Wróć';
    const art = document.createElement('figure');
    art.className = 'tech-event-route-art';
    art.dataset.techEventRouteArt = '';
    const img = document.createElement('img');
    img.src = args.imageUrl;
    img.alt = args.imageAlt;
    if (args.imageSha256) img.dataset.sourceSha256 = args.imageSha256;
    else if (args.expectedId === 'pismo') img.dataset.sourceSha256 = '6fc2c52d1d84c2a1b1ddb1d5970a32ab7c146c9e260b922a1cd2655e9875f52e';
    else if (args.expectedId === 'rolnictwo') img.dataset.sourceSha256 = 'efdac7ae2f121f8ec2f71dfbc19651e25e73b37da619ec746a94dea6eddf408c';
    else if (args.expectedId === 'garncarstwo') img.dataset.sourceSha256 = '57d8a69e9e17b737718738cac8a968da3a1a5ce851bc6bac2c9d52a223a0d867';
    else if (args.expectedId === 'ko_o') img.dataset.sourceSha256 = 'eeda062f93a6b6d2d631499dafe56519e2d904ea7beb3bbefe4a5ceacaaf4571';
    else img.dataset.sourceSha256 = '6a3d559852892a528bdee38e75874d7223638863ef21702a9ca8cdbde4f632ee';
    art.appendChild(img);
    nav.appendChild(back);
    dialog.insertBefore(nav, entityCard);
    dialog.insertBefore(art, entityCard);
    back.addEventListener('click', () => dismissOriginal());
    back.focus({ preventScroll: true });
  }
  let notified = false;
  const notifyDismiss = (): void => {
    if (notified) return;
    notified = true;
    fit.destroy();
    observer.disconnect();
    args.onDismiss();
  };
  const observer = new MutationObserver(() => { if (!backdrop.isConnected) notifyDismiss(); });
  observer.observe(document.body, { childList: true, subtree: true });
  return {
    dismiss: () => { dismissOriginal(); if (!backdrop.isConnected) notifyDismiss(); },
    entityCard,
    backdrop,
  };
}

export function openWoodTechCard(onDismiss: () => void): TechEventRoute {
  return openTechEventCard({
    techName: 'Obróbka drewna', expectedId: 'obrobka_drewna', imageUrl: woodTechIllustration,
    imageAlt: 'Cieśla ociosuje belkę przy skraju lasu.', label: 'Obróbka drewna', onDismiss,
  });
}

export function openPismoTechCard(onDismiss: () => void): TechEventRoute {
  return openTechEventCard({
    techName: 'Pismo', expectedId: 'pismo', imageUrl: pismoIllustration,
    imageAlt: 'Skryba odciska trzciną znaki w wilgotnej glinie', label: 'Pismo', onDismiss,
  });
}

export function openFarmingTechCard(onDismiss: () => void): TechEventRoute {
  return openTechEventCard({
    techName: 'Rolnictwo', expectedId: 'rolnictwo', ...FARMING_EVENT_ART,
    label: 'Rolnictwo', onDismiss,
  });
}

export function openPotteryTechCard(onDismiss: () => void): TechEventRoute {
  return openTechEventCard({
    techName: 'Garncarstwo', expectedId: 'garncarstwo', ...POTTERY_EVENT_ART,
    label: 'Garncarstwo', onDismiss,
  });
}

export function openIronEraTechCard(onDismiss: () => void): TechEventRoute {
  return openTechEventCard({
    techName: 'Hutnictwo żelaza', expectedId: 'hutnictwo_zelaza', ...IRON_EVENT_ART,
    label: 'Hutnictwo żelaza', onDismiss,
  });
}

export function openWheelTechCard(onDismiss: () => void): TechEventRoute {
  return openTechEventCard({
    techName: 'Koło', expectedId: 'ko_o', ...WHEEL_EVENT_ART,
    label: 'Koło', onDismiss,
  });
}

export function openBronzeEraTechCard(onDismiss: () => void): TechEventRoute {
  return openTechEventCard({
    techName: 'Brązownictwo', expectedId: 'brazownictwo', ...BRONZE_EVENT_ART,
    label: 'Brązownictwo', onDismiss,
  });
}
