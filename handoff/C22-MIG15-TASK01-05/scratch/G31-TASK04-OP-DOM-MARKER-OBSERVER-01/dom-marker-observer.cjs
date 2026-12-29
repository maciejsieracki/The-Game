'use strict';

function normalizeCity(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl-PL');
}

function cityFromMarker(marker) {
  const explicit = marker.closest?.('[data-city-name]')?.getAttribute('data-city-name');
  if (explicit && explicit.trim()) return explicit.trim();

  let node = marker;
  for (let depth = 0; node && depth < 8; depth += 1, node = node.parentElement) {
    const text = String(node.innerText || node.textContent || '').trim();
    const match = text.match(/Produkcja\s*:\s*([^\r\n·|]{1,80})/i);
    if (match) return match[1].trim();
  }
  return null;
}

function inventoryDataSpOpen(document) {
  const markers = [...document.querySelectorAll('[data-sp-open]')].map((element, index) => ({
    index,
    id: element.getAttribute('data-sp-open'),
    city: cityFromMarker(element),
    hidden: !(element.getClientRects?.().length),
    element,
  }));
  return { count: markers.length, markers };
}

function resolveUniqueCity(inventory, cityName) {
  if (!cityName || !String(cityName).trim()) throw new Error('BLOCK: explicit city name required');
  const city = normalizeCity(cityName);
  const matches = inventory.markers.filter(marker => normalizeCity(marker.city) === city);
  if (matches.length !== 1) {
    throw new Error(`BLOCK: city ${String(cityName).trim()} has ${matches.length} data-sp-open matches (DOM total ${inventory.count})`);
  }
  if (!matches[0].id) throw new Error(`BLOCK: city ${String(cityName).trim()} marker has no event ID`);
  return matches[0];
}

function observeBeforeClick(document, cityName, click) {
  const inventory = inventoryDataSpOpen(document);
  const report = inventory.markers.map(({ index, id, city, hidden }) => ({ index, id, city, hidden }));
  const match = resolveUniqueCity(inventory, cityName);
  if (typeof click !== 'function') throw new Error('BLOCK: click callback required');
  click(match.element, match.id);
  return { count: inventory.count, markers: report, selected: { id: match.id, city: match.city } };
}

module.exports = { inventoryDataSpOpen, resolveUniqueCity, observeBeforeClick };
