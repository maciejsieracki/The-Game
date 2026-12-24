#!/usr/bin/env node
/**
 * i18n-dto-text-fields.mjs — inventory and class assignment of the text fields of the engine DTOs
 * (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, criterion K1).
 *
 * 1. Inventory (AST via the TypeScript compiler API) of `src/viewmodel/types.ts`. A text field is a property
 *    (optional `?:` and `readonly` included) whose type is `string`, `string | null` (`| undefined` ignored),
 *    `string[]`, `Array<string>`, `Record<K, string>`, `Readonly<Record<K, string>>`, or an index signature
 *    `[k: string]: string`. The owner is the name of the enclosing named type; inline literal types nested in a
 *    field (e.g. the element type of `cards: {...}[]`) inherit the owner. An object-typed field is not a text
 *    field itself; only its own text fields are counted. One TSV row is one occurrence in the file, so the same
 *    owner.field pair can appear more than once.
 * 2. Consumer map (approximate): grep for property accesses `.name` / `['name']` in src/ui, src/controller and
 *    src/rendering (tests, mocks and type files excluded). It reports the number of files and the first three.
 *    It only helps to choose which panels would need a harness scene; it is NOT evidence of rendering.
 * 3. Classes a-e come from the hand-written file `tools/i18n-dto-text-fields.klasy.json`, whose evidence comes from
 *    harness runs. Every occurrence without an entry is class e (not measured). An entry that matches no
 *    occurrence is an error (exit 1), so stale entries cannot disappear silently.
 *
 * Usage (from `src-tauri/frontend-v2/`):
 *   node tools/i18n-dto-text-fields.mjs [--tsv <file>] [--klasy <file.json>] [--ranking]
 *   Without --tsv the table goes to stdout. The class summary goes to stderr.
 * Exit codes: 0 = inventory and classes consistent; 1 = a class entry matches no occurrence; 2 = read or parse error.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const TYPES = join(ROOT, 'src/viewmodel/types.ts');
const args = process.argv.slice(2);
const argOf = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : fallback;
};
const TSV_OUT = argOf('--tsv');
const KLASY_FILE = resolve(argOf('--klasy', fileURLToPath(new URL('./i18n-dto-text-fields.klasy.json', import.meta.url))));
const KLASY = ['a', 'b', 'c', 'd', 'e'];

// ─── 1. inventory ───────────────────────────────────────────────────────────
let src;
try {
  src = readFileSync(TYPES, 'utf8');
} catch (err) {
  process.stderr.write(`cannot read ${TYPES}: ${err.message}\n`);
  process.exit(2);
}
const sf = ts.createSourceFile(TYPES, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

const isNullType = (t) => t.kind === ts.SyntaxKind.NullKeyword
  || (ts.isLiteralTypeNode(t) && t.literal.kind === ts.SyntaxKind.NullKeyword);

/** Text kind of a type node (`string`, `string|null`, `string[]`, `Record<_, string>`), or null if not a text type. */
const stringKind = (node) => {
  if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword) return stringKind(node.type);
  if (node.kind === ts.SyntaxKind.StringKeyword) return 'string';
  if (ts.isUnionTypeNode(node)) {
    const parts = node.types.filter((t) => t.kind !== ts.SyntaxKind.UndefinedKeyword);
    const hasNull = parts.some(isNullType);
    const rest = parts.filter((t) => !isNullType(t));
    if (rest.length !== 1) return null;
    const inner = stringKind(rest[0]);
    if (inner === 'string') return hasNull ? 'string|null' : 'string';
    return inner === 'string[]' || inner === 'Record<_, string>' ? inner : null;
  }
  if (ts.isArrayTypeNode(node)) return stringKind(node.elementType) === 'string' ? 'string[]' : null;
  if (ts.isTypeReferenceNode(node)) {
    const name = node.typeName.getText(sf);
    const targs = node.typeArguments ?? [];
    if (name === 'Array' && targs.length === 1 && stringKind(targs[0]) === 'string') return 'string[]';
    if (name === 'Record' && targs.length === 2 && targs[1].kind === ts.SyntaxKind.StringKeyword) return 'Record<_, string>';
    if (name === 'Readonly' && targs.length === 1) return stringKind(targs[0]);
  }
  return null;
};

const rows = [];
const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
const cleanName = (node) => node.getText(sf).replace(/^['"`]|['"`]$/g, '');

const collectMembers = (members, owner) => {
  for (const member of members) {
    if (ts.isIndexSignatureDeclaration(member)) {
      if (member.type && stringKind(member.type) === 'string') {
        rows.push({ owner, field: '[index]', type: 'Record<_, string>', line: lineOf(member) });
      }
      continue;
    }
    if (!ts.isPropertySignature(member) || !member.type) continue;
    const kind = stringKind(member.type);
    if (kind) rows.push({ owner, field: cleanName(member.name), type: kind, line: lineOf(member) });
    collectNested(member.type, owner);
  }
};
const collectNested = (node, owner) => {
  if (ts.isTypeLiteralNode(node)) collectMembers(node.members, owner);
  else if (ts.isArrayTypeNode(node)) collectNested(node.elementType, owner);
  else if (ts.isUnionTypeNode(node)) for (const t of node.types) collectNested(t, owner);
  else if (ts.isTypeOperatorNode(node)) collectNested(node.type, owner);
};
const visit = (node) => {
  if (ts.isInterfaceDeclaration(node)) collectMembers(node.members, node.name.text);
  else if (ts.isTypeAliasDeclaration(node)) collectNested(node.type, node.name.text);
  ts.forEachChild(node, visit);
};
visit(sf);

// ─── 2. consumer map (approximate grep over property names) ─────────────────
const CONSUMER_ROOTS = ['src/ui', 'src/controller', 'src/rendering'];
const EXCLUDED = (p) => /\.test\.|mockCatalog\.ts$|bridgeTypes\.ts$|\/viewmodel\//.test(p);
const walk = (dir, acc) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (/\.(ts|tsx)$/.test(name) && !EXCLUDED(relative(ROOT, p))) acc.push(p);
  }
  return acc;
};
/** Property name → set of files where it appears as `.name` or `['name']`. */
const propIndex = new Map();
const addProp = (name, rel) => {
  if (!propIndex.has(name)) propIndex.set(name, new Set());
  propIndex.get(name).add(rel);
};
for (const r of CONSUMER_ROOTS) {
  const dir = join(ROOT, r);
  if (!existsSync(dir)) continue;
  for (const file of walk(dir, [])) {
    const text = readFileSync(file, 'utf8');
    const rel = relative(ROOT, file);
    for (const m of text.matchAll(/\.([A-Za-z_$][\w$]*)/g)) addProp(m[1], rel);
    for (const m of text.matchAll(/\[\s*['"]([^'"]+)['"]\s*\]/g)) addProp(m[1], rel);
  }
}
const consumersOf = (field) => {
  const files = [...(propIndex.get(field) ?? [])].sort();
  return { count: files.length, first: files.slice(0, 3).join(' ; ') || '-', all: files };
};

// ─── 3. classes a-e from hand-written entries with harness evidence ─────────
let manual = [];
if (existsSync(KLASY_FILE)) {
  try {
    manual = JSON.parse(readFileSync(KLASY_FILE, 'utf8')).wpisy ?? [];
  } catch (err) {
    process.stderr.write(`cannot parse ${KLASY_FILE}: ${err.message}\n`);
    process.exit(2);
  }
}
const problems = [];
const classOf = new Map();
const evidenceOf = new Map();
for (const w of manual) {
  if (!KLASY.includes(w.klasa)) {
    problems.push(`entry ${w.dto}.${w.pole}: class "${w.klasa}" is outside a-e`);
    continue;
  }
  const matches = rows.filter((r) => r.owner === w.dto && r.field === w.pole);
  if (matches.length === 0) {
    problems.push(`entry ${w.dto}.${w.pole} matches no text field in types.ts (stale entry)`);
    continue;
  }
  for (const r of matches) {
    classOf.set(r.line, w.klasa);
    evidenceOf.set(r.line, w.dowod ?? '');
  }
}
const DEFAULT_E = 'not measured: no harness scene feeds this field (marker run did not cover this occurrence)';

// --ranking: how many text-field occurrences each UI file consumes (order in which panels would need scenes).
if (args.includes('--ranking')) {
  const hits = new Map();
  for (const r of rows) for (const f of consumersOf(r.field).all) if (f.startsWith('src/ui/')) hits.set(f, (hits.get(f) ?? 0) + 1);
  const top = [...hits].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 25);
  process.stderr.write('ranking (UI file -> occurrences, approximate grep):\n');
  for (const [f, n] of top) process.stderr.write(`  ${n}\t${f}\n`);
}

const header = ['DTO', 'pole', 'typ', 'linia_types_ts', 'klasa', 'dowod', 'konsumenci_ui_liczba', 'konsumenci_ui_pierwsze3'];
const lines = [header.join('\t')];
const perClass = Object.fromEntries(KLASY.map((k) => [k, 0]));
for (const r of rows) {
  const klasa = classOf.get(r.line) ?? 'e';
  const dowod = classOf.has(r.line) ? evidenceOf.get(r.line) : DEFAULT_E;
  perClass[klasa]++;
  const c = consumersOf(r.field);
  lines.push([r.owner, r.field, r.type, r.line, klasa, dowod.replace(/\s+/g, ' '), c.count, c.first].join('\t'));
}
const out = `${lines.join('\n')}\n`;
if (TSV_OUT) writeFileSync(TSV_OUT, out);
else process.stdout.write(out);

const distinct = new Set(rows.map((r) => `${r.owner}.${r.field}`)).size;
const total = Object.values(perClass).reduce((a, b) => a + b, 0);
process.stderr.write(`text-field occurrences: ${rows.length} (distinct owner.field: ${distinct})\n`);
process.stderr.write(`classes: ${KLASY.map((k) => `${k}=${perClass[k]}`).join(' ')} (sum ${total})\n`);
if (problems.length) {
  for (const p of problems) process.stderr.write(`ERROR: ${p}\n`);
  process.exit(1);
}
