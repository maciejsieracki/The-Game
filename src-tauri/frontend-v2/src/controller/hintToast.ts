/**
 * controller/hintToast.ts — short message at the bottom of the window (R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224).
 * Web: `hintToast` and `showHintMessage`, `gra/src/main.ts:2127-2140`, `:17268-17313` @07d2fbd72. The deferral during an
 * end of turn and the raised layers of the web are for its other callers and are not here.
 */
const TOAST_ID = 'civ-hint-toast';
const STYLE = [
  'position:fixed', 'bottom:24px', 'left:50%', 'transform:translateX(-50%)',
  'z-index:320', 'display:none', 'pointer-events:none',
  'max-width:min(560px,calc(100vw - 48px))', 'max-height:min(40vh,240px)', 'overflow-y:auto',
  'padding:8px 14px', 'border-radius:8px', 'white-space:pre-line',
  'background:rgba(8,12,20,0.92)', 'color:#e8e0c8',
  'border:1px solid rgba(232,216,138,0.35)',
  'font:12px/1.45 Segoe UI,Tahoma,sans-serif', 'text-align:center',
  'box-shadow:0 6px 20px rgba(0,0,0,0.45)',
].join(';');

let hideTimer: ReturnType<typeof setTimeout> | undefined;

export function showHintMessage(text: string, durationMs = 3000): void {
  let toast = document.getElementById(TOAST_ID);
  if (!toast) {
    toast = document.createElement('div');
    toast.id = TOAST_ID;
    toast.setAttribute('role', 'status');
    toast.style.cssText = STYLE;
    document.documentElement.append(toast);
  }
  toast.textContent = text;
  toast.style.display = 'block';
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { toast.style.display = 'none'; }, durationMs);
}
