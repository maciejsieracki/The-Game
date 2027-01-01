// Input sender of the native 3D map window "map3d" (R-CLAUDE-R3D-KAMERA-C-20261221).
// DOM listeners -> app command `gpu3d_input` (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221;
// was the app event `gpu3d://input`); Rust checks the sender webview is `map3d`.
// The argument `input` is one `WindowInput`
// (src-tauri/src/gpu3d/camera.rs): physical pixels (CSS px * devicePixelRatio),
// DOM button numbering, WheelEvent.deltaY sign, KeyboardEvent.key and .code.
// Resize/scale/focus-gain come from Tauri window events on the Rust side.
// Counted path (R-CLAUDE-R3D-WEJSCIE-DIAG-20261222): every send is counted in
// `civMap3dInput.stats()` (sent/ok/err). Native trials read this counter, not
// a wrapper of `__TAURI__.core.invoke`: Tauri freezes that object
// (`Object.freeze` in tauri 2.11.5 `scripts/bundle.global.js`), so assigning
// `core.invoke = wrapper` is silently ignored and such a wrapper counts 0.
(function (root) {
  'use strict';

  var COMMAND = 'gpu3d_input';

  function px(v, dpr) {
    var s = typeof dpr === 'number' && isFinite(dpr) && dpr > 0 ? dpr : 1;
    return v * s;
  }

  /**
   * Ctrl or Meta with S or L: quick save and the list of saves (web main.ts:44012-44024 @07d2fbd72). By `key`, like
   * there: AltGr types another letter with them.
   */
  function isSaveKey(e) {
    if (!e.ctrlKey && !e.metaKey) return false;
    var k = String(e.key).toLowerCase();
    return k === 's' || k === 'l';
  }

  /**
   * Keys for which the webview has its own shortcut (save the page, the address bar): kept from it. Also by `code`,
   * because a layout without Latin letters still triggers that shortcut.
   */
  function isWebviewShortcut(e) {
    return isSaveKey(e) || (!!(e.ctrlKey || e.metaKey) && (e.code === 'KeyS' || e.code === 'KeyL'));
  }

  /**
   * Keys that act in the `main` window too (web main.ts:43908-44040 @07d2fbd72): Space, Escape, N, the save keys;
   * and 1, 2, Enter of the "city or unit?" window (web ui/cityUnitPick.ts), which opens in `main` after a click here.
   * They carry the other fields its handlers read; Rust passes them on (gpu3d/window_keys.rs).
   */
  function isGameKey(e) {
    return e.key === 'Escape' || e.key === ' ' || e.code === 'Space'
      || e.code === 'KeyN' || String(e.key).toLowerCase() === 'n'
      || e.key === '1' || e.key === '2' || e.key === 'Enter' || isSaveKey(e);
  }

  /** The DOM fields for the handlers of `main`. */
  function gameKey(e) {
    var copy = { kind: 'keyDown', key: String(e.key), code: String(e.code || ''), repeat: !!e.repeat };
    if (isSaveKey(e)) {
      copy.ctrlKey = !!e.ctrlKey;
      copy.metaKey = !!e.metaKey;
    }
    return copy;
  }

  /**
   * Comma and period go to the previous or the next city while the city panel is open, also by `code` (web
   * ui/cityUxFrame.ts:134-146). The arrows do too, but their copy is for every state of `main`.
   */
  function isPanelKey(e) {
    return e.key === ',' || e.key === '.' || e.code === 'Comma' || e.code === 'Period';
  }

  /**
   * An arrow does two things in the web: it pans the map (render/camera.ts:222) and goes from tile to tile of the
   * "city or unit?" window (ui/cityUnitPick.ts:251). The second one is this copy for `main`; null = no copy.
   * So does a game key which on this keyboard layout is a key of the 3D window too (Halmak: N at `KeyD`).
   * A key of the city panel which is a key of the 3D window too (Dvorak: comma at `KeyW`, W at `Comma`, V at `Period`)
   * has a copy marked `panelOnly`: Rust passes it on only while the panel is open. The other keys of the panel have
   * no other job here, so their one payload is enough.
   */
  function toMainCopy(type, e) {
    if (type !== 'keydown') return null;
    if (/^Arrow(Left|Right|Up|Down)$/.test(e.key) || (isGameKey(e) && isWindowKey(e))) return gameKey(e);
    if (!isPanelKey(e) || !isWindowKey(e)) return null;
    var copy = gameKey(e);
    copy.panelOnly = true;
    return copy;
  }

  /** Pan keys: the map reads `key` (web camera.ts:278-281), a battle `code` (battleScene.ts:10814-10825). */
  function isWindowKey(e) {
    return /^([wasd]|Arrow(Left|Right|Up|Down))$/i.test(e.key) || /^Key[WASD]$/.test(e.code) || isBattleKey(e);
  }

  /**
   * A key for the cameras. Rust gets `code` as well, unless there is none or it says the same as `key` (arrows; the
   * arrows of the numpad have another `code`, which does not pan a battle).
   */
  function cameraKey(down, e) {
    var key = String(e.key);
    var code = String(e.code || '');
    if (!code || code === key) return { kind: down ? 'keyDown' : 'keyUp', key: key };
    return { kind: down ? 'codeDown' : 'codeUp', key: key, code: code };
  }

  /**
   * Keys of a battle: V speed, H bars, P pause (web battleScene.ts:10869-10919 @07d2fbd72). With Ctrl, Meta or
   * Alt they are no battle keys. Outside a battle Rust ignores them (gpu3d/siege_lead.rs).
   */
  function isBattleKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    var k = String(e.key).toLowerCase();
    return k === 'v' || k === 'h' || k === 'p' || e.code === 'KeyV';
  }

  /**
   * M of the battle (`battleScene.ts:10936`): the key alone, without Ctrl, Meta or Alt. Rust passes it to `main`,
   * which owns the battle sounds (`controller/battleAudio.ts`).
   */
  function isMuteKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    return e.key === 'm' || e.key === 'M';
  }

  /**
   * Several buttons at once: the browser gives `pointerdown` for the first and `pointerup` for the last, the others
   * come as `pointermove`, but each has its `mousedown` and `mouseup`. The map of the web listens to the mouse events
   * (render/camera.ts:226-228, main.ts:32213, :32352), a battle to the pointer events (battleScene.ts:3527-3529).
   */
  function otherButtonsHeld(e) {
    return (e.buttons & ~([1, 4, 2, 8, 16][e.button] || 0)) !== 0;
  }

  /** Maps one DOM event onto a WindowInput object, or null (ignored). */
  function toWindowInput(type, e, dpr) {
    switch (type) {
      case 'pointerdown':
        return { kind: 'mouseDown', button: e.button, x: px(e.clientX, dpr), y: px(e.clientY, dpr) };
      case 'pointermove':
        return { kind: 'mouseMove', x: px(e.clientX, dpr), y: px(e.clientY, dpr) };
      case 'pointerup':
        // Web canvas `mouseup` (main.ts:32352 @07d2fbd72): a click needs the button and the point.
        return { kind: 'mouseRelease', button: e.button, x: px(e.clientX, dpr), y: px(e.clientY, dpr) };
      case 'mousedown':
      case 'mouseup':
        // The first press and the last release have gone out as pointer events.
        if (!otherButtonsHeld(e)) return null;
        return { kind: type === 'mousedown' ? 'buttonDown' : 'buttonUp', button: e.button, x: px(e.clientX, dpr), y: px(e.clientY, dpr) };
      case 'pointercancel':
        return { kind: 'mouseUp' };
      case 'wheel':
        return { kind: 'wheel', x: px(e.clientX, dpr), y: px(e.clientY, dpr), deltaY: e.deltaY };
      case 'keydown':
        // Repeats are sent too: the web `_onKeyDown` (camera.ts:222 @07d2fbd72)
        // does not check `e.repeat`, so a key still held after a new game or a
        // battle pans again.
        if (isGameKey(e) && !isWindowKey(e)) {
          return gameKey(e);
        }
        if (isBattleKey(e)) {
          return { kind: 'battleKey', key: String(e.key), code: String(e.code || '') };
        }
        // One toggle per press: a held M is not sent again.
        if (isMuteKey(e) && !e.repeat) {
          return { kind: 'battleKey', key: String(e.key), code: String(e.code || '') };
        }
        return cameraKey(true, e);
      case 'keyup':
        return cameraKey(false, e);
      case 'blur':
        return { kind: 'focus', focused: false };
      case 'pointerleave':
        return { kind: 'cursorLeft' };
      default:
        return null;
    }
  }

  var counts = { sent: 0, ok: 0, err: 0, lastError: null };

  /** Copy of the send counters (sent = invoke called; ok/err = settled). */
  function stats() {
    return { sent: counts.sent, ok: counts.ok, err: counts.err, lastError: counts.lastError };
  }

  /**
   * Unit cursors of the map (web ui/mapUnitCursor.ts, the same SVG and hot spot): the names are the ones
   * `MapCursor::name` gives in src/gpu3d/map_click.rs. The test src/map3d/map3dCursor.test.mjs (in frontend-v2)
   * compares them with the web constants.
   */
  var SVG_HEAD = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">';
  var CURSOR_PARTS = {
    sword: [
      '<path fill="#e8d88a" d="M11 2h2v14h-2z"/>',
      '<path fill="#c84040" d="M9 16h6v2H9z"/>',
    ],
    enterCity: [
      '<path fill="#e8d88a" d="M12 3 4 10h2v9h12v-9h2z"/>',
      '<rect fill="#8b6914" x="10" y="14" width="4" height="5" rx="0.5"/>',
    ],
    merge: [
      '<path fill="none" stroke="#6bc4e8" stroke-width="2" stroke-linecap="round"'
        + ' d="M8 11V7a4 4 0 0 1 8 0v6a3 3 0 0 1-6 0V8"/>',
    ],
    move: [
      '<circle cx="8" cy="5.5" r="2.8" fill="#e8d88a"/>',
      '<path fill="#e8d88a" d="M6 8.5h4.2l0.8 8H5.2z"/>',
      '<path fill="#b89850" d="M5 16.5l-1.2 5.5 2.2 0.6 1-4.5 1.2 4.5 2.2-0.6-1.2-5.5z"/>',
      '<path fill="#70c878" d="M15 11.5h6v2h-6z"/>',
      '<path fill="#70c878" d="M19 8.5l4 3.5-4 3.5z"/>',
    ],
  };
  var CURSOR_HOT = {
    sword: ['12 4', 'crosshair'],
    enterCity: ['12 20', 'pointer'],
    merge: ['6 20', 'pointer'],
    move: ['8 12', 'crosshair'],
  };

  /** CSS cursor of each name, built like the web constants (`url(<svg>) <hot spot>, <fallback>`). */
  var MAP_CURSORS = { default: 'default' };
  Object.keys(CURSOR_PARTS).forEach(function (name) {
    var svg = SVG_HEAD + CURSOR_PARTS[name].join('') + '</svg>';
    MAP_CURSORS[name] = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") '
      + CURSOR_HOT[name][0] + ', ' + CURSOR_HOT[name][1];
  });

  /** `applyMapCanvasCursor` of the page: the cursor of the map, by its name; an unknown name changes nothing. */
  function setCursor(name) {
    var css = Object.prototype.hasOwnProperty.call(MAP_CURSORS, name) ? MAP_CURSORS[name] : null;
    if (typeof css !== 'string' || !root.document || !root.document.body) {
      return;
    }
    root.document.body.style.cursor = css;
  }

  var api = {
    COMMAND: COMMAND,
    toWindowInput: toWindowInput,
    toMainCopy: toMainCopy,
    stats: stats,
    MAP_CURSORS: MAP_CURSORS,
    setCursor: setCursor,
  };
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
    counts.sent += 1;
    tauri.core.invoke(COMMAND, { input: input }).then(
      function () {
        counts.ok += 1;
      },
      function (e) {
        counts.err += 1;
        counts.lastError = String((e && e.message) || e);
      }
    );
  }

  function on(target, type, opts) {
    target.addEventListener(
      type,
      function (e) {
        if (type === 'wheel' || (type === 'keydown' && isWebviewShortcut(e))) {
          e.preventDefault();
        }
        send(toWindowInput(type, e, root.devicePixelRatio));
        send(toMainCopy(type, e));
      },
      opts
    );
  }

  var doc = root.document;
  on(doc, 'pointerdown');
  on(doc, 'pointermove');
  on(doc, 'pointerup');
  on(doc, 'mousedown');
  on(doc, 'mouseup');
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
