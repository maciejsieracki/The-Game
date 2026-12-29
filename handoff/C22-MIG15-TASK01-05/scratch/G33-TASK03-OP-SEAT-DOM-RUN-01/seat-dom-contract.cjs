'use strict';

function exactlyOne(values, label) {
  if (!Array.isArray(values) || values.length !== 1 || typeof values[0] !== 'string' || !values[0].trim()) {
    throw new Error(`${label}: expected exactly one non-empty player identity, got ${Array.isArray(values) ? values.length : 'non-array'}`);
  }
  return values[0].trim();
}

function assertTwoPlayers(players) {
  if (!Array.isArray(players) || players.length !== 2) throw new Error(`expected exactly two players, got ${Array.isArray(players) ? players.length : 'non-array'}`);
  const clean = players.map((x, i) => exactlyOne([x], `player ${i + 1}`));
  if (clean[0].toLocaleLowerCase() === clean[1].toLocaleLowerCase()) throw new Error('player identities must be distinct');
  return clean;
}

function productionCity(text) {
  const hit = String(text || '').match(/Produkcja:\s*([^\r\n]+)/i);
  if (!hit || !hit[1].trim()) throw new Error('production entry missing a city identity');
  return hit[1].trim();
}

module.exports = { exactlyOne, assertTwoPlayers, productionCity };
