'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Offline observer/guard for the G30-host-ui-14 city marker boundary.
// A real host adapter may POST the full pre-click [data-sp-open] inventory here.
const BIND = '127.0.0.1';
const PORT = 8072;
const SOURCE = path.join(__dirname, 'G30-host-ui-14.source.cjs');
const SOURCE_SHA256 = crypto.createHash('sha256').update(fs.readFileSync(SOURCE)).digest('hex');
const MAX_BODY = 128 * 1024;

function normalizeCity(s) {
  return String(s ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleUpperCase('pl-PL');
}
function inspectInventory(payload) {
  if (!payload || !Array.isArray(payload.markers) || typeof payload.expectedCity !== 'string') {
    return { verdict: 'BLOCK', reason: 'invalid inventory shape', markerCount: 0, markers: [] };
  }
  const markers = payload.markers.map((m, i) => ({
    index: i,
    marker: typeof m.marker === 'string' ? m.marker : '',
    city: typeof m.city === 'string' ? m.city.trim() : '',
    visible: m.visible === true,
    actionable: m.actionable === true
  }));
  const dataMarkers = markers.filter(m => m.marker.length > 0);
  if (dataMarkers.length === 0) return { verdict: 'BLOCK', reason: 'no data-sp-open markers', markerCount: 0, markers };
  if (dataMarkers.length !== 1) return { verdict: 'BLOCK', reason: 'duplicate data-sp-open markers', markerCount: dataMarkers.length, markers };
  const only = dataMarkers[0];
  if (!only.visible || !only.actionable) return { verdict: 'BLOCK', reason: 'marker is not visible and actionable', markerCount: 1, markers };
  if (!only.city || normalizeCity(only.city) !== normalizeCity(payload.expectedCity)) {
    return { verdict: 'BLOCK', reason: 'wrong city binding', markerCount: 1, expectedCity: payload.expectedCity, observedCity: only.city, markers };
  }
  return { verdict: 'ALLOW', reason: 'single visible actionable marker bound to expected city', markerCount: 1, expectedCity: payload.expectedCity, observedCity: only.city, markers };
}

// This expression is intended to be evaluated against the page before any click.
// It records every marker, including hidden ones, and binds it to a public city label.
const DOM_INVENTORY_EXPRESSION = `() => [...document.querySelectorAll('[data-sp-open]')].map((e, index) => {
  let city = '';
  for (let p = e; p && p !== document.body; p = p.parentElement) {
    const text = (p.innerText || '').trim();
    if (text.includes('Produkcja:') && text.length < 250) { city = text; break; }
  }
  const style = getComputedStyle(e);
  return { index, marker: e.getAttribute('data-sp-open') || '', city,
    visible: !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length) && style.visibility !== 'hidden' && style.display !== 'none',
    actionable: !e.disabled && e.getAttribute('aria-disabled') !== 'true' };
})`;

function makeServer() {
  return http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/inventory') {
      res.writeHead(404, { 'content-type': 'application/json' }).end(JSON.stringify({ verdict: 'BLOCK', reason: 'unknown endpoint' }));
      return;
    }
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > MAX_BODY) { res.writeHead(413).end(); req.destroy(); }
    });
    req.on('end', () => {
      try {
        const result = inspectInventory(JSON.parse(body));
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));
      } catch (e) {
        res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ verdict: 'BLOCK', reason: 'invalid JSON' }));
      }
    });
  });
}

if (require.main === module) {
  const server = makeServer();
  server.listen(PORT, BIND, () => process.stdout.write(JSON.stringify({ listening: `${BIND}:${PORT}`, sourceSha256: SOURCE_SHA256 }) + '\n'));
}
module.exports = { makeServer, inspectInventory, DOM_INVENTORY_EXPRESSION, SOURCE_SHA256, PORT, BIND };
