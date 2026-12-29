'use strict';

const EXPECTED_EVENT_ID = '8072';

function markerProxy(record) {
  const ancestors = (record.ancestors || []).map(item => ({
    innerText: item.text || '',
    textContent: item.text || '',
    parentElement: null,
    getAttribute: name => name === 'data-city-name' ? item.explicitCity : null,
  }));
  for (let index = 0; index < ancestors.length - 1; index += 1) ancestors[index].parentElement = ancestors[index + 1];
  return {
    index: record.index,
    parentElement: ancestors[0] || null,
    getAttribute: name => name === 'data-sp-open' ? record.id : null,
    closest: selector => selector === '[data-city-name]' ? ancestors.find(parent => parent.getAttribute('data-city-name')) || null : null,
    getClientRects: () => record.hidden ? [] : [{}],
  };
}

async function observeAndClickProductionCard(page, observer, cityName) {
  if (!String(cityName || '').trim()) throw new Error('BLOCK: explicit city name required');
  if (!observer || typeof observer.observeBeforeClick !== 'function') throw new Error('BLOCK: local observer unavailable');
  const records = await page.locator('[data-sp-open]').evaluateAll(elements => elements.map((element, index) => {
    const ancestors = [];
    for (let node = element, depth = 0; node && depth < 8; node = node.parentElement, depth += 1) {
      ancestors.push({ explicitCity: node.getAttribute('data-city-name'), text: String(node.innerText || node.textContent || '') });
    }
    return { index, id: element.getAttribute('data-sp-open'), hidden: !(element.getClientRects?.().length), ancestors };
  }));
  const markers = records.map(markerProxy);
  const documentAdapter = { querySelectorAll: selector => {
    if (selector !== '[data-sp-open]') throw new Error(`BLOCK: unexpected observer selector ${selector}`);
    return markers;
  } };
  let clickPromise;
  const before = observer.observeBeforeClick(documentAdapter, cityName, element => {
    clickPromise = (async () => {
      const marker = page.locator('[data-sp-open]').nth(element.index);
      const currentId = await marker.getAttribute('data-sp-open');
      if (currentId !== element.getAttribute('data-sp-open')) throw new Error('BLOCK: selected marker changed before click');
      await marker.click();
    })();
  });
  if (!clickPromise) throw new Error('BLOCK: observer did not select a production marker');
  await clickPromise;
  return { eventNumber: EXPECTED_EVENT_ID, before };
}

function assertProductionPanelIdentity(cityName, panelText) {
  const normalize = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl-PL');
  const expected = normalize(cityName).toLocaleUpperCase('pl-PL');
  const lines = String(panelText || '').split(/\r?\n/).map(line => normalize(line).toLocaleUpperCase('pl-PL'));
  if (!lines.includes(expected)) throw new Error(`BLOCK: production panel identity mismatch; expected ${String(cityName).trim()}`);
  return { city: String(cityName).trim(), panelIdentityMatched: true };
}

module.exports = { EXPECTED_EVENT_ID, observeAndClickProductionCard, assertProductionPanelIdentity };
