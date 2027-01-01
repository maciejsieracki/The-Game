/**
 * K08B-2 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08B-Q1, round 2, batch `title`): section title with the 'and details' button
 * (pin `9b019a7d8`, `gra/src/ui/cityPanel.ts`): helper `resolveDetailSideHint` + `appendSectionTitleWithDetails`.
 * Jednostki DOM: 1 (`appendSectionTitleWithDetails`) — DODATEK blokera spoza zbioru 24 jednostek K08B (blok 7 w
 * `dyspozycje/rust-port/p5/P5-8-K08B.md` §3; rozstrzygnięcie K08B-Z6 w §2). Zbiór 24 i liczba pozostałych 18 bez zmian.
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08b-port.mjs --batch title` (bloki = pin + `k08b-subs.mjs`).
 * Manual edit of block `// pin 9b019a7d8 …` … `// pin-end` = FAIL of gate `verify-k08b-copies.mjs --batch title`.
 * Zależności: `attachInteractiveDetail` z `ui/hoverDetailDock` (warstwa UI); `el` z `k01b-dom`.
 */

import { attachInteractiveDetail } from '../hoverDetailDock';
import { el } from './k01b-dom';
import { t } from '../../i18n'; // i18n-overlay

// ─── Jednostki K08B, partia k08b-title.ts (kopie pinu wygenerowane; markery = bramka verify-k08b-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:11848-11852
export function resolveDetailSideHint(mount: HTMLElement): 'left' | 'right' | 'auto' {
  if (mount.closest('.civ-ux-left')) return 'left';
  if (mount.closest('.civ-ux-right')) return 'right';
  return 'auto';
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:11854-11873
export function appendSectionTitleWithDetails(
  mount: HTMLElement,
  titleHtml: string,
  buildDetail: () => HTMLElement,
): void {
  const head = el('div', 'ptitle');
  const left = el('span', '');
  left.innerHTML = titleHtml;
  head.appendChild(left);
  const infoLink = el('button', 'okolica-info-link civ-w4-panel-detail gold');
  infoLink.type = 'button';
  infoLink.textContent = t('k08b-title-i-szczegoly');
  infoLink.setAttribute('aria-label', t('k08b-title-pokaz-szczegoly-sekcji'));
  head.appendChild(infoLink);
  mount.appendChild(head);
  attachInteractiveDetail(infoLink, buildDetail, {
    delayMs: 220,
    sideHint: resolveDetailSideHint(mount),
  });
}
// pin-end
