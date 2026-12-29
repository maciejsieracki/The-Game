# C22/MIG15/TASK05/G42/OP/ARMY-RELOAD-BOUNDARY/01

## Scope and evidence boundary

This is a reusable Playwright wrapper around the frozen public G30 manual save/load path. A caller supplies a measurement callback. The wrapper calls it once before save, creates one generated unique manual-save label through the visible UI, selects that exact newly created label through the visible load UI, waits for the game's exact successful-load toast, and only then calls the measurement callback again.

The wrapper does not implement army counting or any other game-state measurement. The callback must measure public rendered UI only and return JSON-serializable data. The wrapper never reads page globals, test hooks, storage, or IndexedDB. It does not claim saved-byte/hash provenance that is not available in the public UI.

It blocks an overwrite dialog (and dismisses it without accepting), a save-label mismatch, an IndexedDB-unavailable warning, an absent/ambiguous exact label in the public load list, a foreign selected/loaded label, an ordinary reread without the exact `Wczytano: «label»` success toast, or missing completion evidence. A plain closed modal or selected row does not authorize the after-load measurement.

## Pins

- Candidate Git HEAD: `0168941e3d084207402bd8fc4c21457764b3f703`
- Candidate index tree: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`
- Frozen build directory: `scratch/host-task14-cfbe3ae0-02`

| Input | Bytes | SHA-256 |
|---|---:|---|
| `gra/src/ui/saveLoadDialog.ts` | 27,361 | `1526cb061fcb5ec2252adc85163ac6dab38583f65f50be775027f4ebd7049564` |
| `gra/src/ui/gamePauseMenu.ts` | 18,099 | `c8d48115630ae2fe7950b64f2c8f1290ec96c06b697630007a6b35f8ec37f442` |
| `gra/src/main.ts` | 3,118,332 | `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7` |
| `index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

## Offline command

Run from the migration root:

```powershell
node --check scratch\G42-TASK05-OP-ARMY-RELOAD-BOUNDARY-01\reload-boundary.cjs
node scratch\G42-TASK05-OP-ARMY-RELOAD-BOUNDARY-01\reload-boundary.cjs --self-test
```

The self-test verifies the pinned candidate/build inputs and positive/negative protocol cases. It uses synthetic snapshots only; it is not game or save/load evidence.

## Host API

Only on the approved host, provide the existing Playwright `Page` already showing the exact pinned local build and a separate public-DOM measurement callback:

```js
const { runPinnedPublicReloadBoundary } = require('./scratch/G42-TASK05-OP-ARMY-RELOAD-BOUNDARY-01/reload-boundary.cjs');
const result = await runPinnedPublicReloadBoundary({
  page,
  measure: async ({ phase, label, page }) => {
    // Caller-owned public rendered-DOM measurement; return JSON-serializable data.
    // This callback runs only before save and after exact successful same-label load.
    return await page.locator('<public-visible-measurement-selector>').evaluate(el => ({
      label, phase, text: (el.innerText || el.textContent || '').trim(),
    }));
  },
});
```

The function only attaches to the passed page. It uses the public pause-menu Save and Load buttons and the dialogs' visible input, row, and confirmation button. The generated `C22-ARMY-RELOAD-...` label is checked end to end. The wrapper has no retry path and never accepts a browser overwrite confirmation. The caller should preserve the returned result as a new artifact; no output path or existing result is overwritten by this module.

## Known limitation carried forward

Shared SQLite seq 8255 records the prior G34 queue reload work as BLOCK: adjacent queue evidence was public-DOM only and did not perform save/load; R4 save/load work was blocked by dirty/index mismatch; Playwright Core was absent; and no post-production observation or host command was supported. This v113 artifact prepares a narrower UI boundary only. It does not repair or reinterpret seq 8255, does not claim complete TASK05 persistence, and does not provide saved slot bytes/hash or direct IndexedDB evidence.
