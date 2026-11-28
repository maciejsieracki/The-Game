'use strict';
/**
 * civpedia-glod-karencja-tekst-guard-test.cjs — strażnik tekstów o głodzie wojska
 * i blokadzie końca tury (R-WEB-WIKI-FOOD-GRACE-TEXT-Q1, tag WIKITXT).
 *
 * Pilnuje, żeby opisy w wiki zgadzały się z zasadami po FALACH 935–941:
 *  1. hasło `pojecia/spichlerz` mówi, że głód wojska działa od 3. kolejnej tury z ujemnym zapasem,
 *  2. hasło `pojecia/spichlerz` mówi, że blokadę końca tury daje wyłącznie skarbiec (żywność nie),
 *  3. hasło `pojecia/spichlerz` NIE wraca do starych sformułowań („Skarbiec i spichlerz państwa”,
 *     „nie mogą zakończyć tury poniżej zera”),
 *  4. poradnik §50.3 (08-ekonomia-imperium) podaje karencję 3 tur,
 *  5. poradnik „Typowe błędy” (08-ekonomia-imperium) nie mówi o głodzie bez karencji.
 *
 * Czyta wyłącznie src/data/wikiBundle.json (bez buildu, bez przeglądarki).
 * Run from gra/: node tools/civpedia-glod-karencja-tekst-guard-test.cjs
 */

const path = require('path');
const fs = require('fs');

const GRA_DIR = path.resolve(__dirname, '..');
const BUNDLE = path.join(GRA_DIR, 'src', 'data', 'wikiBundle.json');
const SPICHLERZ_ID = 'pojecia/spichlerz';
const PORADNIK_ID = '08-ekonomia-imperium';

const WYMAGANE_SPICHLERZ = [
  '3. kolejnej tury',
  'Żywność tego nie dotyczy',
  'Skarbiec nie poniżej zera',
];
const ZAKAZANE_SPICHLERZ = [
  'Skarbiec i spichlerz państwa',
  'nie mogą zakończyć tury poniżej zera',
];

function main() {
  const failures = [];
  const check = (cond, label) => { if (!cond) failures.push(label); };

  const bundle = JSON.parse(fs.readFileSync(BUNDLE, 'utf8'));
  const enc = Array.isArray(bundle.encyklopedia) ? bundle.encyklopedia : [];
  const haslo = enc.find(e => e.id === SPICHLERZ_ID);
  const poradnik = (Array.isArray(bundle.poradnik) ? bundle.poradnik : []).find(p => p.id === PORADNIK_ID);

  check(!!haslo, `hasło ${SPICHLERZ_ID} istnieje w wikiBundle`);
  const hasloText = haslo ? JSON.stringify(haslo) : '';
  for (const frag of WYMAGANE_SPICHLERZ) {
    check(hasloText.includes(frag), `hasło ${SPICHLERZ_ID} zawiera „${frag}”`);
  }
  for (const frag of ZAKAZANE_SPICHLERZ) {
    check(!hasloText.includes(frag), `hasło ${SPICHLERZ_ID} NIE zawiera starego „${frag}”`);
  }

  check(!!poradnik, `rozdział poradnika ${PORADNIK_ID} istnieje w wikiBundle`);
  const content = poradnik ? (poradnik.content || '') : '';
  const i503 = content.indexOf('### 50.3');
  const i504 = content.indexOf('### 50.4');
  const sekcja503 = (i503 >= 0 && i504 > i503) ? content.slice(i503, i504) : '';
  check(sekcja503.includes('Po **3 kolejnych turach**'),
    `poradnik ${PORADNIK_ID} §50.3 podaje karencję „Po **3 kolejnych turach**”`);

  const typoweIdx = content.indexOf('### Typowe błędy');
  const typoweBlok = typoweIdx >= 0 ? content.slice(typoweIdx) : '';
  check(typoweBlok.includes('po 3 turach głodu'),
    `poradnik ${PORADNIK_ID} „Typowe błędy”: głód wojska opisany po 3 turach`);

  if (failures.length > 0) {
    console.error('RED: ' + failures.join(' | '));
    process.exitCode = 1;
  } else {
    console.log('GREEN: civpedia-glod-karencja-tekst-guard-test: ' +
      (WYMAGANE_SPICHLERZ.length + ZAKAZANE_SPICHLERZ.length + 3) + ' PASS, 0 FAIL');
  }
}

main();
