'use strict';

// Contract regression for R-WEB-BADANIA-TOOLTIP-Q1. This is intentionally a
// dependency-free source contract test: it verifies live state wiring, the
// no-selection fallback, title escaping, and preservation of the click handler.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const gra = path.resolve(__dirname, '..');
const toolbar = fs.readFileSync(path.join(gra, 'src/ui/mapToolbarHud.ts'), 'utf8');
const hud = fs.readFileSync(path.join(gra, 'src/ui/hud.ts'), 'utf8');

assert.ok(/getCurrentResearch\??:\s*\(\)\s*=>\s*string\s*\|\s*null\s*\|\s*undefined/.test(toolbar),
  'toolbar API accepts the current research target');
assert.ok(/config\.getCurrentResearch\?\.\(\)\s*\?\?\s*null/.test(toolbar),
  'toolbar reads the current target every time it renders');
assert.ok(/Badania:\s*\$\{escapeTooltipText\(researchTarget\)\}/.test(toolbar),
  'selected research appears in the science tooltip');
assert.ok(/const researchTooltip = researchTarget\s*\?/.test(toolbar),
  'target presence selects the named-research tooltip branch');
assert.ok(/Brak wybranej technologii/.test(toolbar),
  'empty research target is stated explicitly');
assert.ok(/data-act="science" title="\$\{researchTooltip\}"/.test(toolbar),
  'the dynamic tooltip is attached to the existing science button');
assert.ok(/function escapeTooltipText\(/.test(toolbar),
  'tooltip value is escaped before it enters the title attribute');
assert.ok(/getCurrentResearch:\s*\(\)\s*=>\s*hudStateSnapshot\(\)\.badana\s*\?\?\s*null/.test(hud),
  'HUD reads live badana state from its current snapshot');
assert.ok(/science:\s*config\.onOpenScience/.test(toolbar),
  'left-click continues to use the existing science action');

console.log('research-toolbar-tooltip-test: 9 assertions passed');
