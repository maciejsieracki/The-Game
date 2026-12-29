'use strict';

const normalize = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl-PL');

function assertTwoPlayers(players) {
  if (!Array.isArray(players) || players.length !== 2) throw new Error(`expected exactly two players, got ${Array.isArray(players) ? players.length : 'non-array'}`);
  const clean = players.map((player, index) => {
    if (typeof player !== 'string' || !player.trim()) throw new Error(`player ${index + 1} identity missing`);
    return player.trim();
  });
  if (normalize(clean[0]) === normalize(clean[1])) throw new Error('player identities must be distinct');
  return clean;
}

function selectProductionMarker(markers, cityName) {
  if (!String(cityName || '').trim()) throw new Error('BLOCK: explicit city name required');
  const matches = (Array.isArray(markers) ? markers : []).filter(marker => normalize(marker.city) === normalize(cityName));
  if (matches.length !== 1) throw new Error(`BLOCK: city ${cityName} has ${matches.length} data-sp-open matches`);
  if (!String(matches[0].id || '').trim()) throw new Error(`BLOCK: city ${cityName} marker has no data-sp-open id`);
  return matches[0];
}

function assertPostProductionTurn({ players, beforeActive, afterActive, turn, productionCity }) {
  const seats = assertTwoPlayers(players);
  if (!String(productionCity || '').trim()) throw new Error('BLOCK: post-production city identity missing');
  if (!Number.isInteger(turn) || turn < 1) throw new Error('BLOCK: post-production turn number missing');
  if (!seats.some(name => normalize(name) === normalize(beforeActive))) throw new Error('BLOCK: pre-production active player is not one of the seats');
  if (!seats.some(name => normalize(name) === normalize(afterActive))) throw new Error('BLOCK: post-production active player is not one of the seats');
  if (normalize(beforeActive) === normalize(afterActive)) throw new Error('BLOCK: active player did not change after production');
  return { players: seats, beforeActive: String(beforeActive).trim(), afterActive: String(afterActive).trim(), turn, productionCity: String(productionCity).trim() };
}

module.exports = { assertTwoPlayers, selectProductionMarker, assertPostProductionTurn };
