import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getPreBattle } from './bridgeTypes.ts';
import { decodePreBattleResponse, KNOWN_PRE_BATTLE_GAPS, PreBattleDecodeError, toPreBattleInfo } from './preBattleInfo.ts';

const root = new URL('../../../../', import.meta.url);
const read = rel => readFileSync(new URL(rel, root), 'utf8');
/** Wynik kodu weba (generator `pre_battle_gen_web_vectors.mjs`) i odpowiedzi silnika na te same scenariusze. */
const web = JSON.parse(read('rust-port/engine/tests/pre_battle_vectors.json'));
const engine = JSON.parse(read('rust-port/engine/tests/pre_battle_dto.json'));

const answer = name => structuredClone(engine.find(a => a.name === name));

test('teksty okna z odpowiedzi silnika są równe PreBattleInfo weba w każdym scenariuszu', () => {
  assert.equal(web.scenarios.length, 23);
  assert.deepEqual(engine.map(a => a.name), web.scenarios.map(s => s.input.name));
  for (const { input, expected } of web.scenarios) {
    const info = toPreBattleInfo(decodePreBattleResponse(answer(input.name)));
    // Pola z luk: silnik ich nie zna, więc okno ich nie dostaje.
    const { defenderCanRetreat: _d, retreatExhaustedThisTurn: _r, ...known } = expected;
    const side = ({ isBarbarian, chips, ...rest }) => {
      assert.equal(isBarbarian, false, 'scenariusze nie mają barbarzyńców');
      return { ...rest, bonusChips: chips };
    };
    assert.deepEqual(info, { ...known, atakujacy: side(known.atakujacy), obronca: side(known.obronca) }, input.name);
  }
});

test('lista luk jest tą samą listą co w pliku Rust', () => {
  const rust = read('rust-port/view-model/src/pre_battle.rs');
  const values = new Map(
    [...(rust + read('rust-port/view-model/src/diplo_list.rs')).matchAll(/pub const (GAP_\w+): &str =\s*"([^"]+)";/g)].map(m => [m[1], m[2]]),
  );
  const names = rust.match(/KNOWN_PRE_BATTLE_GAPS: \[&str; \d+\] = \[([^\]]*)\]/)[1].match(/GAP_\w+/g);
  assert.deepEqual([...KNOWN_PRE_BATTLE_GAPS], names.map(n => values.get(n)));
});

test('dekoder odrzuca odpowiedź łamiącą kontrakt', () => {
  const cases = {
    'brak pola preBattle': a => { delete a.preBattle; },
    'brak luki': a => { a.preBattle.gaps.pop(); },
    'zamieniona kolejność luk': a => { a.preBattle.gaps.reverse(); },
    'nieznane pole': a => { a.preBattle.attackerPower = 81; },
    'szansa ponad 100': a => { a.preBattle.attackerWinPct = 101; },
    'nieznana droga': a => { a.preBattle.route = 'auto'; },
    'pusty skład': a => { a.preBattle.defender.units = []; },
    'hp ponad maksimum': a => { a.preBattle.defender.units[0].hp = 999; },
    'gwiazdki bez premii': a => { delete a.preBattle.attacker.units[0].veteranBonusPct; },
    'zero gwiazdek zamiast pominięcia': a => { a.preBattle.attacker.units[0].veteranStars = 0; },
    'false zamiast pominięcia': a => { a.preBattle.defender.isCityState = false; },
    'nieznany modyfikator': a => { a.preBattle.defenseModifiers[0].kind = 'toString'; },
    'więcej jednostek z premią niż w składzie': a => { a.preBattle.defenseModifiers[0].affected = 9; },
    'miasto bez nazwy': a => { delete a.preBattle.place.cityName; },
  };
  for (const [name, breakIt] of Object.entries(cases)) {
    const a = answer('szturm-mur-wzgorza-machiny');
    decodePreBattleResponse(a);
    breakIt(a);
    assert.throws(() => decodePreBattleResponse(a), PreBattleDecodeError, name);
  }
});

test('getPreBattle buduje komendę dla jednostki i miasta, odrzuca złe id', () => {
  assert.deepEqual(getPreBattle(7, { kind: 'unit', unit_id: 9 }), { kind: 'get_pre_battle', unit_id: 7, target: { kind: 'unit', unit_id: 9 } });
  assert.deepEqual(getPreBattle(7, { kind: 'city', city_id: 900 }), { kind: 'get_pre_battle', unit_id: 7, target: { kind: 'city', city_id: 900 } });
  assert.throws(() => getPreBattle(1.5, { kind: 'unit', unit_id: 9 }), RangeError);
  assert.throws(() => getPreBattle(7, { kind: 'city', city_id: -1 }), RangeError);
});
