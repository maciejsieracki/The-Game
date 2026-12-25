/**
 * i18n-ticket-number.test.mjs: no visible text in `locales/pl` and `locales/en` contains an internal ticket
 * number (R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223, criteria K2-K4). Decision of the owner, 2026-12-23: an internal
 * ticket number is not visible to the player.
 *
 * Only message values are scanned: `#` comments of `.ftl` files are for developers and are not shown in the game.
 * Patterns are deliberately narrow so that ordinary game texts (`AUTO-ULEPSZENIA`, `kanon P-A`, `pkt/turę`) do not match;
 * the self-test below pins both the hits and the non-hits. An exception must name the key, the language and a reason,
 * and an exception that matches nothing fails the test, so the list cannot go stale.
 *
 * K4 (explicit web divergence) lives in `i18n-web-divergence.json`: for each listed Polish key the byte-copy gates expand
 * `t()` with the web text (`webValue`), and the locale must still hold the declared `value`. Both are checked here.
 */
import { codeNamesIn } from './i18n-nazwy-z-kodu-lib.mjs';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { FluentResource } from '@fluent/bundle';
import { expandDivergence } from './i18n-overlay.mjs';

export const LOCALES = new URL('../../../locales/', import.meta.url);
export const DIVERGENCE = JSON.parse(readFileSync(new URL('./i18n-web-divergence.json', import.meta.url), 'utf8'));

/** Ticket-number shapes used in this project: `ABC-Q4`, `B2-Q12`, `P-PRACA-…-Q1`, `W4-A`, `C-031`, `T1.2`, `R-…-…`. */
export const TICKET_PATTERNS = [
  { name: 'numer z sufiksem -Qn', re: /\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-Q\d+\b/ },
  { name: 'prefiks P-/R- z co najmniej dwoma segmentami', re: /\b[PR]-[A-Z0-9]+(?:-[A-Z0-9]+)+\b/ },
  { name: 'numer decyzji X9-Y (np. W4-A)', re: /\b[A-Z]\d-[A-Z]\d*\b/ },
  { name: 'numer C-031', re: /\bC-\d{2,3}\b/ },
  { name: 'numer T1.2', re: /\bT\d\.\d+\b/ },
];

/** Explicit exceptions: `{ key, lang, reason }`. Empty on purpose: every hit must be removed from the text. */
export const TICKET_EXCEPTIONS = [];

/** The first pattern that matches `text`, or null. */
export function ticketIn(text) {
  for (const { name, re } of TICKET_PATTERNS) {
    const m = re.exec(text);
    if (m) return { match: m[0], name };
  }
  return null;
}

/** Every message value (not comment) of `root/{pl,en}/*.ftl` for which `find(value)` returns a hit. */
function messageHits(root, find) {
  const hits = [];
  for (const lang of ['pl', 'en']) {
    const dir = new URL(`${lang}/`, root);
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.ftl')).sort()) {
      readFileSync(new URL(file, dir), 'utf8').split('\n').forEach((line, i) => {
        if (/^\s*#/.test(line) || line.trim() === '') return;
        let key = null;
        let value = line;
        if (!/^\s/.test(line)) {
          const eq = line.indexOf(' = ');
          if (eq < 0) return;
          key = line.slice(0, eq);
          value = line.slice(eq + 3);
        }
        const found = find(value);
        if (found) hits.push({ lang, file, line: i + 1, key, ...found });
      });
    }
  }
  return hits;
}

/** Every message value (not comment) of `root/{pl,en}/*.ftl` that contains a ticket number. */
export function ticketHits(root = LOCALES) {
  return messageHits(root, ticketIn);
}

/**
 * Skrót „P-A” (kanon punktów) z dowolnym łącznikiem: `-`, `‐`, `‑` (U+2011, jak w kanonicznym tekście), `–`, `—`, `−`.
 * K3 wariant A (decyzja właściciela 2026-12-23): skrót nie wraca do żadnej wartości locales, także bez numeru zgłoszenia.
 */
export const PA_RE = /(?<![A-Za-z0-9])P[\-\u2010-\u2015\u2212]A(?![A-Za-z0-9])/;

/** The skrót „P-A” in `text`, or null. */
export function paIn(text) {
  const m = PA_RE.exec(text);
  return m ? { match: m[0], name: 'skrót P-A (kanon punktów)' } : null;
}

/** Every message value of `root/{pl,en}/*.ftl` that contains the skrót „P-A”. No exceptions: the list is empty on purpose. */
export function paHits(root = LOCALES) {
  return messageHits(root, paIn);
}

/** What the player must not see in a locale value: an internal ticket number or the skrót „P-A”. */
export function leakIn(text) {
  return ticketIn(text) ?? paIn(text);
}

/** Hits that no exception covers; an exception that matches nothing is reported as stale. */
export function ticketViolations(root = LOCALES, exceptions = TICKET_EXCEPTIONS) {
  const used = new Set();
  const out = [];
  for (const h of ticketHits(root)) {
    const ex = exceptions.find((e) => e.key === h.key && e.lang === h.lang);
    if (ex) { used.add(ex); continue; }
    out.push(`${h.lang}/${h.file}:${h.line} ${h.key ?? '(kontynuacja)'}: „${h.match}” (${h.name})`);
  }
  for (const ex of exceptions) {
    if (typeof ex.reason !== 'string' || ex.reason.trim().length < 40) out.push(`wyjątek ${ex.lang}:${ex.key}: brak uzasadnienia`);
    if (!used.has(ex)) out.push(`wyjątek ${ex.lang}:${ex.key}: nieaktualny (nic już nie pasuje)`);
  }
  return out;
}

/** Message value of `key` in `root/<lang>/`, the text after ` = `, or null. */
export function ftlValue(key, lang, root = LOCALES) {
  const dir = new URL(`${lang}/`, root);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.ftl'))) {
    for (const line of readFileSync(new URL(file, dir), 'utf8').split('\n')) {
      if (line.startsWith(`${key} = `)) return line.slice(key.length + 3);
    }
  }
  return null;
}

const varsOf = (text) => [...text.matchAll(/\{ \$(\w+) \}/g)].map((m) => m[1]).sort().join(',');

/** K4: each declared divergence is pinned on both sides (locale value and web value) and is still in the locale. */
/** Folds Polish diacritics to base letters, for comparing the "diacritics" kind of divergence entries. */
function foldPl(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Ł/g, 'L').replace(/ł/g, 'l'); // i18n-allow: fold table for the Polish letters L-stroke and l-stroke
}

export function divergenceViolations(root = LOCALES, div = DIVERGENCE) {
  const out = [];
  for (const d of div.entries) {
    if (d.kind === 'plural') continue; // odmiana liczebnika: tools/i18n-plural.test.mjs
    const where = `${d.lang}:${d.key}`;
    if (typeof d.reason !== 'string' || d.reason.trim().length < 40) out.push(`K4 ${where}: brak uzasadnienia`);
    if (d.lang !== 'pl') out.push(`K4 ${where}: odstępstwo dotyczy tylko pl (web jest po polsku)`);
    const live = ftlValue(d.key, d.lang, root);
    if (live !== d.value) out.push(`K4 ${where}: wartość w locales (${live}) różni się od zadeklarowanej (${d.value})`);
    if (d.webValue === d.value) out.push(`K4 ${where}: webValue = value, odstępstwa nie ma`);
    if (leakIn(d.value)) out.push(`K4 ${where}: zadeklarowana wartość nadal zawiera numer zgłoszenia lub skrót P-A`);
    if (d.kind === 'nazwa-z-kodu') {
      // R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224: kind "nazwa-z-kodu" — webValue is the web text with the code name that the value removes.
      if (!/decyzja właściciela/.test(d.reason)) out.push(`K4 ${where}: rodzaj nazwa-z-kodu bez odesłania do decyzji właściciela`);
      if (codeNamesIn(d.webValue).length === 0) out.push(`K4 ${where}: webValue nie zawiera nazwy z kodu, którą wartość usuwa`);
    } else if (d.kind === 'diakrytyki') {
      // R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225, T4: the web text may differ from the value only by diacritics.
      if (!/decyzja właściciela/.test(d.reason)) out.push(`K4 ${where}: diacritics kind without a reference to an owner decision`); // i18n-allow: matches the owner-decision phrase in the reason field of the data
      if (foldPl(d.value) !== foldPl(d.webValue)) out.push(`K4 ${where}: webValue differs from value by more than diacritics`);
    } else if (!leakIn(d.webValue)) out.push(`K4 ${where}: webValue nie zawiera numeru zgłoszenia ani skrótu P-A, który ma zniknąć`);
    if (varsOf(d.webValue) !== varsOf(d.value)) out.push(`K4 ${where}: zmienne webValue [${varsOf(d.webValue)}] a value [${varsOf(d.value)}]`);
  }
  return out;
}

test('locales: żadna wartość pl ani en nie zawiera wewnętrznego numeru zgłoszenia (K3)', () => {
  const v = ticketViolations();
  assert.deepEqual(v, [], v.join('\n'));
});

test('locales: żadna wartość pl ani en nie zawiera skrótu P-A z dowolnym łącznikiem (K3, wariant A, 2026-12-23)', () => {
  const v = paHits().map((h) => `${h.lang}/${h.file}:${h.line} ${h.key}: „${h.match}”`);
  assert.deepEqual(v, [], v.join('\n'));
});

test('wzorzec P-A łapie każdy łącznik i nie łapie słów, w których P-A jest fragmentem (K3)', () => {
  for (const s of ['(P-A)', 'kanon P‑A · bez', 'P–A', 'P—A', 'P−A']) assert.ok(paIn(s), `powinno łapać: ${s}`);
  for (const s of ['P-AUTO', 'XP-A', 'AUTO-ULEPSZENIA', 'P-A2', 'kanonP-A']) assert.equal(paIn(s), null, `nie powinno łapać: ${s}`);
});

test('mutacja: skrót P-A dopisany do kopii locales jest wykryty (K3)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pa-'));
  try {
    cpSync(new URL('pl/', LOCALES), join(dir, 'pl'), { recursive: true });
    cpSync(new URL('en/', LOCALES), join(dir, 'en'), { recursive: true });
    const file = join(dir, 'pl', 'newgame.ftl');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nmut-probe-pa = Próba (P‑A)\n`, 'utf8');
    const v = paHits(new URL(`file://${dir}/`)).map((h) => `${h.lang}/${h.file}:${h.line} ${h.key}`);
    assert.ok(v.some((x) => x.startsWith('pl/newgame.ftl') && x.endsWith('mut-probe-pa')), v.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('wzorzec łapie znane numery zgłoszeń i nie łapie zwykłych tekstów gry (K3)', () => {
  for (const s of [
    'Zakres 0–{ $MAX_ULEPSZENIA_P }% (P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: własny,',
    'Odległość heksu startowego fotela 2 (ABC-Q4)',
    'miasto może przejść pod rebeliantów (B2-Q12).',
    'partner może odrzucić (W4-A).',
    'uzasadnienie (C-031)',
    'zgodnie z T1.2',
  ]) assert.ok(ticketIn(s), `powinno łapać: ${s}`);
  for (const s of [
    'Zakres 0–{ $MAX_ULEPSZENIA_P }% (własny, niezależny zakres tego pola',
    'AUTO-ULEPSZENIA (AI)',
    'pkt (kanon P‑A · bez mnożnika epoki)',
    'Siła imperium — punkty obiektywne (P-A) · ranking · Respekt %',
    'Auto-ulepszenia AI (gracz): { $autoUlepszenia } pkt Pracy',
    'Grace → rebelia',
    'Labour ×0.95',
    'PODATEK = wpływ brutto miasta bez dochodu ze szlaków (pkt Pieniądza/turę)',
    'Armia poza własnym terytorium zużywa 1 pkt Żywności/turę zamiast 2 (bonus imperium).',
    'Ruch zablokowany do decyzji · Enter = Oblegaj · 1/2/3 skróty',
  ]) assert.equal(ticketIn(s), null, `nie powinno łapać: ${s}`);
});

test('mutacja: numer zgłoszenia dopisany do kopii locales jest wykryty (K3)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ticket-'));
  try {
    cpSync(new URL('pl/', LOCALES), join(dir, 'pl'), { recursive: true });
    cpSync(new URL('en/', LOCALES), join(dir, 'en'), { recursive: true });
    const file = join(dir, 'pl', 'newgame.ftl');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nmut-probe = Próba (ABC-Q4)\n`, 'utf8');
    const v = ticketViolations(new URL(`file://${dir}/`));
    assert.ok(v.some((x) => x.startsWith('pl/newgame.ftl') && x.includes('ABC-Q4')), v.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('K4: odstępstwo od webu jest jawne, zadeklarowane i zgodne z locales', () => {
  const v = divergenceViolations();
  assert.deepEqual(v, [], v.join('\n'));
});

test('K4 w DOM: value zamieniane na webValue, także dla klucza ze zmienną Fluent (nit Evaluatora, run-repin-ui2e)', () => {
  const pl = DIVERGENCE.entries.filter((e) => e.lang === 'pl');
  const zakres = pl.find((e) => e.key === 'bmhd-zakres-0-max-ulepszenia');
  const praca = pl.find((e) => e.key === 'bmhd-p-praca-ulepszenia-reczny');
  // R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224 (Evaluator r1, pkt 6): the DOM holds the rendered sentence (Fluent variables filled in),
  // embedded in surrounding text, so the test checks a partial match of the fragment, not a whole-value match.
  const fill = (s) => s.replace('{ $MAX_ULEPSZENIA_P }', '7').replace('{ $MAX_PROCENT_PULI }', '40');
  const dom = `<p>Przed: ${fill(zakres.value)} Po.</p><i>${fill(praca.value)}</i>`;
  const got = expandDivergence(dom, [zakres, praca]);
  assert.equal(got.n, 2);
  assert.equal(got.out, `<p>Przed: ${fill(zakres.webValue)} Po.</p><i>${fill(praca.webValue)}</i>`);
  assert.match(got.out, /P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1/);
  assert.match(got.out, /^<p>Przed: Zakres 0–7% \(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1/);
  assert.equal(expandDivergence('<b>Zakres 0–7% (inny tekst)</b>', [zakres]).n, 0);
});
