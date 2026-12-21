// Input sender of the native 3D map window "map3d" (R-CLAUDE-R3D-KAMERA-C-20261221).
// DOM listeners -> app command `gpu3d_input` (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221;
// was the app event `gpu3d://input`); Rust checks the sender webview is `map3d`.
// The argument `input` is one `WindowInput`
// (src-tauri/src/gpu3d/camera.rs): physical pixels (CSS px * devicePixelRatio),
// DOM button numbering, WheelEvent.deltaY sign, KeyboardEvent.key.
// Resize/scale/focus-gain come from Tauri window events on the Rust side.
(function (root) {
  'use strict';

  var COMMAND = 'gpu3d_input';

  function px(v, dpr) {
    var s = typeof dpr === 'number' && isFinite(dpr) && dpr > 0 ? dpr : 1;
    return v * s;
  }

  /** Maps one DOM event onto a WindowInput object, or null (ignored). */
  function toWindowInput(type, e, dpr) {
    switch (type) {
      case 'pointerdown':
        return { kind: 'mouseDown', button: e.button, x: px(e.clientX, dpr), y: px(e.clientY, dpr) };
      case 'pointermove':
        return { kind: 'mouseMove', x: px(e.clientX, dpr), y: px(e.clientY, dpr) };
      case 'pointerup':
      case 'pointercancel':
        return { kind: 'mouseUp' };
      case 'wheel':
        return { kind: 'wheel', x: px(e.clientX, dpr), y: px(e.clientY, dpr), deltaY: e.deltaY };
      case 'keydown':
        return e.repeat ? null : { kind: 'keyDown', key: String(e.key) };
      case 'keyup':
        return { kind: 'keyUp', key: String(e.key) };
      case 'blur':
        return { kind: 'focus', focused: false };
      case 'pointerleave':
        return { kind: 'cursorLeft' };
      default:
        return null;
    }
  }

  var api = { COMMAND: COMMAND, toWindowInput: toWindowInput };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root === 'undefined' || !root.document) {
    return;
  }
  root.civMap3dInput = api;

  function send(input) {
    var tauri = root.__TAURI__;
    if (!input || !tauri || !tauri.core || !tauri.core.invoke) {
      return;
    }
    tauri.core.invoke(COMMAND, { input: input }).catch(function () {});
  }

  function on(target, type, opts) {
    target.addEventListener(
      type,
      function (e) {
        if (type === 'wheel') {
          e.preventDefault();
        }
        send(toWindowInput(type, e, root.devicePixelRatio));
      },
      opts
    );
  }

  var doc = root.document;
  on(doc, 'pointerdown');
  on(doc, 'pointermove');
  on(doc, 'pointerup');
  on(doc, 'pointercancel');
  on(doc.documentElement, 'pointerleave');
  on(root, 'wheel', { passive: false });
  on(root, 'keydown');
  on(root, 'keyup');
  on(root, 'blur');
  doc.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  if (doc.body && doc.body.focus) {
    doc.body.focus();
  }
})(typeof window !== 'undefined' ? window : undefined);
