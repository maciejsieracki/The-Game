'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const esbuild = require('esbuild');
const { JSDOM } = require('jsdom');

const gra = path.resolve(__dirname, '..');
const source = path.join(gra, 'src/ui/woodTechPilot.ts');
const bundlePath = path.join(os.tmpdir(), `wood-tech-pilot-layout-${process.pid}.cjs`);
const src = fs.readFileSync(source, 'utf8');

assert.match(src, /width:min\(660px,100%\)/, 'dialog uses Civpedia technology-card width');
assert.match(src, /aspect-ratio:16\/9/, 'artwork uses the technology-card 16:9 frame');
assert.match(src, /object-fit:contain/, 'the entire illustration remains visible');
assert.match(src, /overflow-y:auto/, 'event content remains scrollable');
assert.match(src, /data-event-compact\].*?max-height:min\(140px,calc\(var\(--event-h,320px\) \* \.35\)\)/, 'compact artwork follows the technology route 140px cap');
assert.match(src, /font:600 17px\/1\.15 Georgia/, 'title typography follows the Civpedia technology heading');
assert.match(src, /\.wood-tech-pilot__section h3\{[^}]*font:600 13px/, 'section typography follows the Civpedia card scale');
assert.match(src, /__title:focus-visible\{outline:2px solid/, 'programmatic title focus remains visibly indicated');
assert.doesNotMatch(src, /width:min\(1060px,100%\)|aspect-ratio:2\.4 \/ 1/, 'wide static discovery artwork overrides are removed');
assert.match(src, /shownTitle\.before\(art\)/, 'artwork is inserted in the visible state scroll region');
assert.match(src, /summaryScroll\.prepend\(title\)/, 'summary title is inside the summary scroll region');
assert.match(src, /detailScroll\.prepend\(detailTitle\)/, 'full-impact title is inside the full-impact scroll region');

esbuild.buildSync({
  entryPoints: [source],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: bundlePath,
  logLevel: 'silent',
});

const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { pretendToBeVisual: true });
Object.assign(global, {
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window),
  cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
});

const { mountWoodTechPilot } = require(bundlePath);
let dismissTechnology;
const mounted = mountWoodTechPilot({
  title: 'Obróbka drewna',
  historyText: 'Tło wydarzenia.',
  summaryText: 'Krótki opis wydarzenia.',
  fullImpact: [
    { heading: 'Budynki', paragraphs: ['Pierwszy opis.', 'Drugi opis.'] },
    { heading: 'Jednostki', paragraphs: ['Opis jednostek.'] },
  ],
  gameText: 'Opis działania w grze.',
  imageUrl: 'data:image/webp;base64,dGVzdA==',
  eventId: '17',
  onOpenTechnology: context => { dismissTechnology = context.onDismiss; },
  onOpenTree: () => {},
  onClose: () => {},
});

const root = mounted.root;
const dialog = root.querySelector('.wood-tech-pilot');
const summary = root.querySelector('[data-summary-state]');
const summaryScroll = summary.querySelector('[data-summary-description]');
const summaryTitle = summary.querySelector('.wood-tech-pilot__title');
const art = root.querySelector('.wood-tech-pilot__art');
assert.equal(summaryTitle.parentElement, summaryScroll, 'summary title scrolls with the event text');
assert.equal(art.parentElement, summaryScroll, 'summary image scrolls with the event text');
assert.equal(dialog.querySelectorAll('[data-fixed-actions] button').length, 5, 'summary preserves all five action buttons');
assert.equal(document.activeElement, summaryTitle, 'initial event focus lands on the summary title');

summaryScroll.scrollTop = 42;
root.querySelector('[data-open-full-impact]').click();
const detail = root.querySelector('[data-full-impact]');
const detailScroll = detail.querySelector('[data-scroll-description]');
const detailTitle = detail.querySelector('.wood-tech-pilot__title');
assert.equal(detail.hidden, false, 'full-impact state opens');
assert.equal(summary.hidden, true, 'summary state is hidden while full impact is open');
assert.equal(detailTitle.parentElement, detailScroll, 'full-impact title scrolls with the details');
assert.equal(art.parentElement, detailScroll, 'full-impact image scrolls with the details');
assert.equal(document.activeElement, detailTitle, 'opening full impact moves focus to its title');
assert.equal(root.querySelector('[data-back-to-summary]').hidden, false, 'Wróć remains available in full impact');
assert.equal(root.querySelector('[data-fixed-actions]').querySelectorAll('button').length, 5, 'full impact preserves all action buttons');
assert.equal(dialog.querySelector('.wood-tech-pilot__footer').dataset.fixedActions, '', 'actions remain outside the scrolling content');

root.querySelector('[data-back-to-summary]').click();
assert.equal(summary.hidden, false, 'Wróć returns to summary');
assert.equal(detail.hidden, true, 'full-impact state closes on return');
assert.equal(summaryScroll.scrollTop, 42, 'return preserves the summary scroll position');
assert.equal(document.activeElement, root.querySelector('[data-open-full-impact]'), 'Wróć restores focus to the full-impact action');

root.querySelector('[data-open-tech-card]').focus();
root.querySelector('[data-open-tech-card]').click();
assert.equal(root.hidden, true, 'opening the technology card hides the event');
assert.equal(typeof dismissTechnology, 'function', 'technology return callback is supplied');
dismissTechnology();
assert.equal(root.hidden, false, 'technology return restores the event');
assert.equal(document.activeElement, root.querySelector('[data-open-tech-card]'), 'technology return restores originating focus');
mounted.destroy();
fs.rmSync(bundlePath, { force: true });

console.log('PASS: 32 targeted source, DOM, action, focus-flow and scroll assertions');
