// British spelling guard for the EN locale (R-CLAUDE-D5-I18N-EN-GB).
// A US form from the list below, as a whole word in a message value, fails the test.
// Keys, comments, variables and references ({ ... }) are not checked. Words such as
// "laboratory", "size" or "raise" are not in the list, so they never match.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const PAIRS = {
  armor: 'armour', defense: 'defence', defenses: 'defences', labor: 'labour',
  civilization: 'civilisation', civilizations: 'civilisations', catalog: 'catalogue', color: 'colour',
  colors: 'colours', colored: 'coloured', favor: 'favour', favors: 'favours', favored: 'favoured',
  favorable: 'favourable', favorite: 'favourite', honor: 'honour', honors: 'honours', honored: 'honoured',
  honorable: 'honourable', center: 'centre', centers: 'centres', centered: 'centred', neighbor: 'neighbour',
  neighbors: 'neighbours', neighborhood: 'neighbourhood', gray: 'grey', grays: 'greys', traveled: 'travelled',
  traveler: 'traveller', travelers: 'travellers', traveling: 'travelling', behavior: 'behaviour',
  harbor: 'harbour', humor: 'humour', rumor: 'rumour', vigor: 'vigour', flavor: 'flavour', endeavor: 'endeavour',
  odor: 'odour', vapor: 'vapour', realize: 'realise', realized: 'realised', realizes: 'realises',
  realizing: 'realising', recognize: 'recognise', recognized: 'recognised', recognizes: 'recognises',
  organize: 'organise', organized: 'organised', organizes: 'organises', organizing: 'organising',
  organization: 'organisation', organizations: 'organisations', mobilize: 'mobilise', mobilized: 'mobilised',
  authorize: 'authorise', customize: 'customise', utilize: 'utilise', minimize: 'minimise', maximize: 'maximise',
  optimize: 'optimise', analyze: 'analyse', analyzed: 'analysed', offense: 'offence', canceled: 'cancelled',
  labeled: 'labelled', modeled: 'modelled', fueled: 'fuelled', dialog: 'dialogue',
};
const WORD = new RegExp(`\\b(${Object.keys(PAIRS).sort((a, b) => b.length - a.length).join('|')})\\b`, 'gi');
const enDir = new URL('../../../../locales/en/', import.meta.url);

/** The British form of a matched word, with the case of the US word. */
function british(word) {
  const uk = PAIRS[word.toLowerCase()];
  if (word === word.toUpperCase()) return uk.toUpperCase();
  return word[0] === word[0].toUpperCase() ? uk[0].toUpperCase() + uk.slice(1) : uk;
}

test('EN message values use the British spelling of the listed words', () => {
  const hits = [];
  for (const file of readdirSync(enDir).filter((n) => n.endsWith('.ftl')).sort()) {
    let key = '';
    readFileSync(new URL(file, enDir), 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*#/.test(line) || line.trim() === '') return;
      const head = line.match(/^(-?[\w-]+|\s*\.[\w-]+)\s*=\s?(.*)$/);
      let text = line;
      if (head) { if (!/^\s/.test(line)) key = head[1]; text = head[2]; }
      for (const m of text.replace(/\{[^{}]*\}/g, ' ').matchAll(WORD)) {
        hits.push(`${file}:${i + 1} key "${key.trim()}" word "${m[0]}" -> use "${british(m[0])}"`);
      }
    });
  }
  assert.equal(hits.length, 0, `US spelling in EN values:\n${hits.join('\n')}`);
});

test('the word list matches whole words only, in any case', () => {
  const found = (s) => [...s.matchAll(WORD)].map((m) => british(m[0]));
  assert.deepEqual(found('laboratory size raise defensive'), []);
  assert.deepEqual(found('Labor LABOR civilizations Defense'), ['Labour', 'LABOUR', 'civilisations', 'Defence']);
});
