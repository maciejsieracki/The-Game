// Guard: files converted to Fluent must not keep visible Polish literals (EN would show a mix).
// A literal is Polish when it has Polish diacritics or one of the Polish words below. Comparison values,
// keys, console/Error messages and `t()` arguments are not visible text. Intentional leftovers (internal
// values translated when drawn, data names) are listed in `i18n-visible-text.allow.json`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { OVERLAY_MARK } from './i18n-overlay.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const allowUrl = new URL('./i18n-visible-text.allow.json', import.meta.url);
const PL = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
// Polish words that have no diacritics, so the letter test above misses them.
const WORDS = /(^|[\s(·:=])(brak|teren|surowiec|budynek|ulepszenie|klamra|nastawienie|bilans|baza|miasto|jednorazowo|wycofaj|zablokowana|tura|tury|koszt|poziom|armia|jednostka|jednostki|skarb|nauka|wojna|gracz)($|[\s):,.!?·=])/i;
const SKIP_METHODS = new Set(['includes', 'startsWith', 'endsWith', 'indexOf', 'querySelector', 'querySelectorAll',
  'getAttribute', 'get', 'has', 'set', 'split', 'replace', 'replaceAll', 'warn', 'error', 'log', 'info', 'debug']);
const TRANSLATORS = new Set(['t', 'tx', 'i18nT', 'valueLabel']);

function internal(node) {
  const p = node.parent;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p)) return true;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p)) && p.name === node) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === node) return true;
  if (ts.isCaseClause(p)) return true;
  if (ts.isBinaryExpression(p) && /^(===|!==|==|!=|in)$/.test(p.operatorToken.getText())) return true;
  if (ts.isCallExpression(p)) {
    const callee = p.expression.getText();
    if (TRANSLATORS.has(callee) || callee.startsWith('console.')) return true;
    return SKIP_METHODS.has(callee.split('.').pop());
  }
  return ts.isNewExpression(p) && /(Error|^Set|^Map)$/.test(p.expression.getText());
}

/** Static text of a literal, without HTML/CSS comments. */
function textOf(node) {
  const raw = ts.isTemplateExpression(node)
    ? node.head.text + node.templateSpans.map((s) => `{}${s.literal.text}`).join('')
    : node.text;
  return raw.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').trim();
}

export function visiblePolish(source, file) {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const found = [];
  const visit = (node) => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) && !internal(node)) {
      const text = textOf(node);
      // Style sheets are long literals with selectors; their Polish is in comments, stripped above.
      if ((PL.test(text) || WORDS.test(text)) && !/\{\s*[a-z-]+\s*:[^}]*;/.test(text)) found.push(text.slice(0, 120));
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return [...new Set(found)].sort();
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

function current() {
  const out = {};
  for (const file of walk(join(root, 'src')).sort()) {
    if (!file.endsWith('.ts') || file.endsWith('i18nValues.ts')) continue;
    const source = readFileSync(file, 'utf8');
    if (!source.includes(OVERLAY_MARK)) continue;
    const found = visiblePolish(source, file);
    if (found.length) out[relative(root, file).replaceAll('\\', '/')] = found;
  }
  return out;
}

test('the scanner sees visible Polish with and without diacritics, not compared values', () => {
  const found = visiblePolish("a.title = 'teren: '; b = '= Wycofaj'; if (x === 'Kamień') c = `· klamra: ${y}`; t('brak-klucza');", 'x.ts');
  assert.deepEqual(found, ['= Wycofaj', 'teren:', '· klamra: {}']);
});

test('converted files keep no visible Polish literal outside the allow list', () => {
  const now = current();
  if (process.env.I18N_VISIBLE_WRITE) writeFileSync(allowUrl, `${JSON.stringify(now, null, 1)}\n`);
  const allow = JSON.parse(readFileSync(allowUrl, 'utf8'));
  const extra = Object.entries(now)
    .flatMap(([file, texts]) => texts.filter((x) => !(allow[file] ?? []).includes(x)).map((x) => `${file}: ${x}`));
  assert.deepEqual(extra, []);
});
