const TOP_HUD = '.civ-hud-banner-left > .civ-hud-banner-shell, .civ-hud .hud-right-cluster, .civ-hud .power-center';
const BOTTOM_HUD = '.civ-bottom-bar';
const HUD_STYLE = 'civ-event-compact-hud-style';

function installCompactHudStyle() {
  if (document.getElementById(HUD_STYLE)) return;
  const style = document.createElement('style');
  style.id = HUD_STYLE;
  style.textContent = `
body:has([data-event-hud-suppressed]:not([hidden])) :is(${TOP_HUD},${BOTTOM_HUD}),
body:has([data-event-hud-suppressed]:not([hidden])) :is(${TOP_HUD},${BOTTOM_HUD}) *,
html:has(body [data-event-hud-suppressed]:not([hidden])) > .civ-perf-chip{
  visibility:hidden!important;pointer-events:none!important;
}`;
  document.head.appendChild(style);
}

/** Measures in viewport coordinates, then converts to the transformed host's CSS pixels. */
export function bindEventViewport(
  host: HTMLElement,
  onCompact?: (compact: boolean) => void,
  opaqueMobileUnderlay?: HTMLElement,
) {
  installCompactHudStyle();
  let frame = 0, stopped = false;
  const viewport = window.visualViewport;
  const observed = new Set<Element>();
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => schedule());
  const observeUnderlay = opaqueMobileUnderlay && typeof MutationObserver !== 'undefined'
    ? new MutationObserver(() => schedule()) : null;
  if (opaqueMobileUnderlay) {
    observer?.observe(opaqueMobileUnderlay);
    observeUnderlay?.observe(opaqueMobileUnderlay, { attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] });
    if (opaqueMobileUnderlay.parentElement) observeUnderlay?.observe(opaqueMobileUnderlay.parentElement, { childList: true });
  }
  function refresh() {
    if (stopped || !host.isConnected || !host.offsetWidth || !host.offsetHeight) return;
    const rect = host.getBoundingClientRect();
    const zx = rect.width / host.offsetWidth, zy = rect.height / host.offsetHeight;
    if (!(zx > 0 && zy > 0)) return;
    const vx = viewport?.offsetLeft ?? 0, vy = viewport?.offsetTop ?? 0;
    const vRight = vx + (viewport?.width ?? document.documentElement.clientWidth);
    const vBottom = vy + (viewport?.height ?? document.documentElement.clientHeight);
    const left = Math.max(rect.left, vx), right = Math.min(rect.right, vRight);
    const top = Math.max(rect.top, vy), bottom = Math.min(rect.bottom, vBottom);
    if (right <= left || bottom <= top) return;
    let hudTop = top, hudBottom = bottom;
    const scan = (selector: string, topEdge: boolean) => {
      for (const el of Array.from(document.querySelectorAll(selector))) {
        if (observer && !observed.has(el)) { observed.add(el); observer.observe(el); }
        const b = el.getBoundingClientRect();
        // A collapsed bar still has geometry: reserve it again as soon as the screen expands.
        if (b.width <= 0 || b.height <= 0 || (!host.hasAttribute('data-event-hud-suppressed') && getComputedStyle(el).visibility === 'hidden')) continue;
        if (b.right <= left || b.left >= right || b.bottom <= top || b.top >= bottom) continue;
        if (topEdge) hudTop = Math.max(hudTop, Math.min(bottom, b.bottom));
        else hudBottom = Math.min(hudBottom, Math.max(top, b.top));
      }
    };
    // Opt in only when the opaque tree still covers the actual host, at unpinched
    // phone width. Otherwise restore ordinary in-game HUD reservation immediately.
    const tree = opaqueMobileUnderlay;
    const t = tree?.getBoundingClientRect();
    const cs = tree && getComputedStyle(tree);
    const covered = Boolean(tree?.isConnected && !tree.hidden && tree.getAttribute('aria-hidden') !== 'true'
      && t && cs?.display !== 'none' && cs?.visibility === 'visible' && Number(cs.opacity) === 1
      && (viewport?.scale ?? 1) === 1 && window.matchMedia('(max-width: 480px)').matches
      && t.left <= left + 1 && t.right >= right - 1 && t.top <= top + 1 && t.bottom >= bottom - 1);
    if (tree) host.toggleAttribute('data-event-opaque-mobile-underlay', covered);
    if (!covered) { scan(TOP_HUD, true); scan(BOTTOM_HUD, false); }
    const xGap = Math.min(7 * zx, (right - left) / 4);
    const footer = host.querySelector<HTMLElement>('.wood-tech-pilot__footer,.cww-foot,.tdn-foot,.tech-event-route-nav,.civ-ccn-foot,.cen-btnrow,.tn-btnrow,.wn-btnrow');
    const minDialogHeight = Math.max(110, (footer?.offsetHeight ?? 0) + 32);
    const hudGap = (hudBottom - hudTop) / zy;
    // At phone landscape / large zoom, the bars can leave less space than the actions alone.
    // Temporarily hide rather than overlap them; DOM geometry stays available for remeasurement.
    const suppressHud = hudGap < minDialogHeight + 4;
    host.toggleAttribute('data-event-hud-suppressed', suppressHud);
    if (suppressHud) { hudTop = top; hudBottom = bottom; }
    const yGap = Math.min((suppressHud || hudGap >= minDialogHeight + 14 ? 7 : 2) * zy, (bottom - top) / 4);
    const x1 = left + xGap, x2 = right - xGap, y1 = hudTop + yGap, y2 = hudBottom - yGap;
    const vals = {
      left: (x1 - rect.left) / zx, right: (rect.right - x2) / zx,
      top: (y1 - rect.top) / zy, bottom: (rect.bottom - y2) / zy,
      w: (x2 - x1) / zx, h: (y2 - y1) / zy,
    };
    for (const [k, n] of Object.entries(vals)) {
      const key = '--event-' + k, value = Math.max(0, n).toFixed(2) + 'px';
      if (host.style.getPropertyValue(key) !== value) host.style.setProperty(key, value);
    }
    host.toggleAttribute('data-event-compact', vals.h < 370);
    host.toggleAttribute('data-event-stack', vals.w < 1340);
    onCompact?.(vals.h < 370);
  }
  function schedule() {
    if (frame || stopped) return;
    frame = requestAnimationFrame(() => { frame = 0; refresh(); });
  }
  window.addEventListener('resize', schedule);
  viewport?.addEventListener('resize', schedule);
  viewport?.addEventListener('scroll', schedule);
  refresh();
  return {
    refresh,
    destroy() {
      if (stopped) return;
      stopped = true;
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      observeUnderlay?.disconnect();
      if (opaqueMobileUnderlay) host.removeAttribute('data-event-opaque-mobile-underlay');
      observed.clear();
      window.removeEventListener('resize', schedule);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
    },
  };
}
