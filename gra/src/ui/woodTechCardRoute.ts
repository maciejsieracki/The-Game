import woodTechIllustration from '../assets/events/tech-woodworking.webp';
import { openEntityCard } from './entityCards/renderer';
import { technologyIdFromName } from './entityCards/registry';

const SOURCE_TECH_NAME = 'Obróbka drewna';
const EXPECTED_TECH_ID = 'obrobka_drewna';
const STYLE_ID = 'wood-tech-card-route-style';

type WoodTechRoute = { dismiss(): void; entityCard: HTMLElement; backdrop: HTMLElement };

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
.wood-tech-route-nav{position:sticky;top:0;z-index:3;display:flex;justify-content:flex-end;
  width:min(660px,calc(100vw - 32px));max-width:100%;box-sizing:border-box;padding:8px 10px;
  margin:0 auto -1px;background:#121820;border-bottom:1px solid rgba(232,216,138,.24);}
.wood-tech-route-nav button{font:600 14px Georgia,'Times New Roman',serif;color:#e8d88a;
  background:#19232d;border:1px solid rgba(232,216,138,.45);padding:8px 14px;border-radius:6px;cursor:pointer;}
.wood-tech-route-nav button:hover{background:#202d39;border-color:#e8d88a;}
.wood-tech-route-nav button:focus-visible{outline:2px solid #e8d88a;outline-offset:2px;}
.wood-tech-route-art{width:min(660px,calc(100vw - 32px));max-width:100%;aspect-ratio:16/9;
  box-sizing:border-box;overflow:hidden;margin:0 auto 10px;border:1px solid rgba(232,216,138,.45);
  border-radius:10px;background:#121820;}
.wood-tech-route-art img{display:block;width:100%;height:100%;object-fit:contain;}
@media(max-width:480px){
 .wood-tech-route-dialog .entity-card{max-width:100%;box-sizing:border-box;}
 .wood-tech-route-dialog .entity-card-body,.wood-tech-route-dialog .entity-card-section{min-width:0;max-width:100%;}
}
`;
  document.head.appendChild(style);
}

/** Open the real encyclopedia card for Woodworking through the production dialog API. */
export function openWoodTechCard(onDismiss: () => void): WoodTechRoute {
  const id = technologyIdFromName(SOURCE_TECH_NAME);
  if (id !== EXPECTED_TECH_ID) throw new Error(`Unexpected Woodworking technology ID: ${id}`);
  ensureStyle();

  const dismissOriginal = openEntityCard('technology', id, { mode: 'dialog' });
  const entityCard = document.querySelector<HTMLElement>(
    `.entity-card-backdrop .entity-card[data-entity-kind="technology"][data-entity-id="${EXPECTED_TECH_ID}"]`,
  );
  const backdrop = entityCard?.closest<HTMLElement>('.entity-card-backdrop');
  const dialog = entityCard?.closest<HTMLElement>('.entity-card-dialog');
  if (!entityCard || !backdrop || !dialog) {
    dismissOriginal();
    throw new Error('Original entity-card renderer did not return technology/obrobka_drewna');
  }
  dialog.classList.add('wood-tech-route-dialog');

  // Guard idempotency if this route is requested while the same production dialog exists.
  if (!dialog.querySelector('[data-wood-tech-route-art]')) {
    const nav = document.createElement('nav');
    nav.className = 'wood-tech-route-nav';
    nav.setAttribute('aria-label', 'Powrót do komunikatu o Obróbce drewna');
    const back = document.createElement('button');
    back.type = 'button';
    back.dataset.woodTechReturn = 'true';
    back.textContent = 'Wróć';
    const art = document.createElement('figure');
    art.className = 'wood-tech-route-art';
    art.dataset.woodTechRouteArt = 'true';
    const img = document.createElement('img');
    img.src = woodTechIllustration;
    img.alt = 'Cieśla ociosuje belkę przy skraju lasu.';
    img.dataset.sourceSha256 = '6a3d559852892a528bdee38e75874d7223638863ef21702a9ca8cdbde4f632ee';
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
    observer.disconnect();
    onDismiss();
  };
  const observer = new MutationObserver(() => {
    if (!backdrop.isConnected) notifyDismiss();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return {
    dismiss: () => {
      dismissOriginal();
      if (!backdrop.isConnected) notifyDismiss();
    },
    entityCard,
    backdrop,
  };
}
