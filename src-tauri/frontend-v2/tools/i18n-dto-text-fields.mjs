#!/usr/bin/env node
/**
 * i18n-dto-text-fields.mjs — inventory, reachability and class assignment of the text fields of the engine DTOs
 * (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, criteria K1 (round 1) and L1-L2 (round 2)).
 *
 * 1. Reachability (round 2, L1): value-import graph starting at `src/main.ts` (TypeScript AST; `import type`,
 *    `export type`, and import/export declarations whose named bindings are all type-only are NOT followed;
 *    relative specifiers only; `import()` with a literal specifier is followed). The reachable set is the files
 *    the app loads at start. A panel that main.ts does not import is not reachable (class f).
 * 2. Inventory: a text field is a property (optional `?:` and `readonly` included) whose type is `string`,
 *    `string | null` (`| undefined` ignored), `string[]`, `Array<string>`, `Record<K, string>`,
 *    `Readonly<Record<K, string>>`, or an index signature `[k: string]: string`. The owner is the name of the
 *    enclosing named type; inline literal types nested in a field inherit the owner. Owners are:
 *      - every named type in `src/viewmodel/types.ts` (round 1 scope);
 *      - in other REACHABLE files, the named types whose name ends in `Dto` plus every named type of the
 *        bridge / render / catalog DTO files `src/controller/bridgeTypes.ts`, `src/rendering/renderPayload.ts`,
 *        `src/controller/newGameCatalog.ts` (round 2 scope, DTO fields outside types.ts).
 *    One row is one property declaration. Rows are keyed by `file:line` (file relative to `src/`).
 * 3. Readers (round 2, L1): the TypeScript type checker resolves every property access (`x.name`, `x?.name`,
 *    `x['name']`, object destructuring) in the REACHABLE non-test files. A row counts as read when a reachable
 *    file reads its declaration. Reads through `any`, `keyof`, dynamic keys `x[k]` and untyped `.mjs` files
 *    are not seen (limitation, see the report). Writes (object literals, assignments) are counted as reads too:
 *    the check is conservative (reachable over-counted, never under-counted for typed code).
 * 4. Classes a-e (round 2 scheme):
 *      a/b/c/d — from the hand-written file `tools/i18n-dto-text-fields.klasy.json` (marker evidence);
 *      f — no reachable file reads the field (assigned by this tool, not by hand);
 *      e — read by a reachable file, no marker evidence yet (not measured, must be justified or measured).
 *    An entry that matches no row, or that names a row no reachable file reads, is an error (exit 1).
 *
 * 5. Out of inventory (round 4, Q4): `tools/i18n-dto-text-fields.spoza-inwentarza.json` lists text fields the
 *    inventory cannot see (types local to a panel, `unknown` payloads). Each entry names a file and a line text
 *    (`wzorzec`) that must still be present, gets a class a-e from the file, and is appended to the table marked
 *    `[poza inwentarzem]`. Stale entries are errors (exit 1). Classes are not assigned automatically here.
 *
 * 6. Excluded scope (round 5, objection 1, variant B): the inventory above covers `*Dto` types of other reachable
 *    files, not every named type. Read fields of the other named types (local panel types, controller and
 *    catalog types) are NOT classified here. The tool counts them and prints the count on stderr as
 *    `poza inwentarzem`: a read row whose owner is not in scope and that has no entry in section 5. Entries of
 *    section 5 move a displayed field out of this count into the table. Round 5 measured the count: 96 (of 109
 *    read fields of named non-Dto types; 13 are listed in section 5), at commit e93633b. Round 6 (lista-armii, D5
 *    register item 68) measured 106 on base b2aade075 before its change and 100 after it. Seven fields are listed in
 *    section 5 by the temat (ArmyListEntry.name, metaLine and unitTypeName, FrameUnit.typeId, OwnerLabel.label,
 *    NewGameFlowConfig.startNotice and startBlockedReason; unitTypeName was added in round 1 of the temat, its
 *    Obrona), 22 entries in section 5 in total; the tool printed 100 on the round-2 tree. Reason: the field owners are local types of panels
 *    and controllers; their visibility was NOT measured for every field (no harness scene per field), so the count
 *    is an open list, not a proof that nothing is shown. The army list fields were the known shown ones (raw unit
 *    type ids); they are translated now (class d). The number is printed, not pinned.
 *
 * Usage (from `src-tauri/frontend-v2/`):
 *   node tools/i18n-dto-text-fields.mjs [--root <frontend-v2 copy>] [--tsv <file>] [--klasy <file.json>] [--spoza <file.json>] [--ranking]
 *   Without --tsv the table goes to stdout. The class summary goes to stderr.
 *   `--root` is for mutation checks (copy of the frontend-v2 tree with a changed main.ts).
 * Exit codes: 0 = consistent; 1 = a class entry is stale or inconsistent with reachability; 2 = read or parse error.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const args = process.argv.slice(2);
const argOf = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : fallback;
};
const ROOT = resolve(argOf('--root', fileURLToPath(new URL('../', import.meta.url))));
const SRC = join(ROOT, 'src');
const MAIN = join(SRC, 'main.ts');
const TYPES = join(SRC, 'viewmodel/types.ts');
const TSV_OUT = argOf('--tsv');
const KLASY_FILE = resolve(argOf('--klasy', join(ROOT, 'tools/i18n-dto-text-fields.klasy.json')));
const SPOZA_FILE = resolve(argOf('--spoza', join(ROOT, 'tools/i18n-dto-text-fields.spoza-inwentarza.json')));
const KLASY = ['a', 'b', 'c', 'd', 'e', 'f'];
const DTO_FILES = ['controller/bridgeTypes.ts', 'rendering/renderPayload.ts', 'controller/newGameCatalog.ts'];
const rel = (p) => relative(ROOT, p).split(sep).join('/');
const relSrc = (p) => relative(SRC, p).split(sep).join('/');

const fail2 = (msg) => {
  process.stderr.write(`${msg}\n`);
  process.exit(2);
};

// ─── 1. reachability from src/main.ts (value imports only) ──────────────────
if (!existsSync(MAIN)) fail2(`cannot read ${MAIN}`);
const isTestFile = (p) => /\.test\.(m?ts|mjs)$/.test(p) || /\.fixture\.mjs$/.test(p);
const CANDIDATES = ['', '.ts', '.tsx', '.mjs', '/index.ts', '/index.tsx'];
const resolveSpec = (fromFile, spec) => {
  if (!spec.startsWith('.') || spec.includes('?')) return null;
  const base = resolve(dirname(fromFile), spec);
  for (const c of CANDIDATES) {
    const p = base + c;
    if (existsSync(p) && statSync(p).isFile()) return p;
  }
  return null;
};
const valueSpecs = (sf) => {
  const out = [];
  const allTypeOnly = (els) => els.length > 0 && els.every((e) => e.isTypeOnly);
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const c = node.importClause;
      const typeOnly = c && (c.isTypeOnly || (!c.name && c.namedBindings && ts.isNamedImports(c.namedBindings)
        && allTypeOnly(c.namedBindings.elements)));
      if (!typeOnly) out.push(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const c = node.exportClause;
      const typeOnly = node.isTypeOnly || (c && ts.isNamedExports(c) && allTypeOnly(c.elements));
      if (!typeOnly) out.push(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
      && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
      out.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
};
const parseFile = (file) => ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true,
  file.endsWith('.mjs') ? ts.ScriptKind.JS : ts.ScriptKind.TS);
const reachable = new Set();
const queue = [MAIN];
while (queue.length) {
  const file = queue.pop();
  if (reachable.has(file)) continue;
  reachable.add(file);
  if (!file.endsWith('.ts') && !file.endsWith('.tsx') && !file.endsWith('.mjs')) continue;
  for (const spec of valueSpecs(parseFile(file))) {
    const target = resolveSpec(file, spec);
    if (target && target.startsWith(SRC + sep) && !isTestFile(target)) queue.push(target);
  }
}
const reachableTs = [...reachable].filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.d.ts')).sort();
const reachableMjs = [...reachable].filter((f) => f.endsWith('.mjs')).sort();

// ─── 2. inventory of text fields (AST) ──────────────────────────────────────
const isNullType = (t) => t.kind === ts.SyntaxKind.NullKeyword
  || (ts.isLiteralTypeNode(t) && t.literal.kind === ts.SyntaxKind.NullKeyword);

/** Text kind of a type node (`string`, `string|null`, `string[]`, `Record<_, string>`), or null if not a text type. */
const stringKind = (node, sf) => {
  if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword) return stringKind(node.type, sf);
  if (node.kind === ts.SyntaxKind.StringKeyword) return 'string';
  if (ts.isUnionTypeNode(node)) {
    const parts = node.types.filter((t) => t.kind !== ts.SyntaxKind.UndefinedKeyword);
    const hasNull = parts.some(isNullType);
    const rest = parts.filter((t) => !isNullType(t));
    if (rest.length !== 1) return null;
    const inner = stringKind(rest[0], sf);
    if (inner === 'string') return hasNull ? 'string|null' : 'string';
    return inner === 'string[]' || inner === 'Record<_, string>' ? inner : null;
  }
  if (ts.isArrayTypeNode(node)) return stringKind(node.elementType, sf) === 'string' ? 'string[]' : null;
  if (ts.isTypeReferenceNode(node)) {
    const name = node.typeName.getText(sf);
    const targs = node.typeArguments ?? [];
    if (name === 'Array' && targs.length === 1 && stringKind(targs[0], sf) === 'string') return 'string[]';
    if (name === 'Record' && targs.length === 2 && targs[1].kind === ts.SyntaxKind.StringKeyword) return 'Record<_, string>';
    if (name === 'Readonly' && targs.length === 1) return stringKind(targs[0], sf);
  }
  return null;
};

/** rows: { key, file, owner, field, type, line } — key = `file:line`, file relative to src/. */
const rows = [];
// Round 5 (objection 1): rows of named types outside the inventory scope. Counted in section 6, not classified.
const outOfScopeRows = [];
let sink = rows;
const inventoryFile = (file, ownerFilter) => {
  const sf = parseFile(file);
  const rf = relSrc(file);
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  const cleanName = (node) => node.getText(sf).replace(/^['"`]|['"`]$/g, '');
  const collectMembers = (members, owner) => {
    for (const member of members) {
      if (ts.isIndexSignatureDeclaration(member)) {
        if (member.type && stringKind(member.type, sf) === 'string') {
          sink.push({ key: `${rf}:${lineOf(member)}`, file: rf, owner, field: '[index]', type: 'Record<_, string>', line: lineOf(member) });
        }
        continue;
      }
      if (!ts.isPropertySignature(member) || !member.type) continue;
      const kind = stringKind(member.type, sf);
      if (kind) sink.push({ key: `${rf}:${lineOf(member)}`, file: rf, owner, field: cleanName(member.name), type: kind, line: lineOf(member) });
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
    if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) {
      sink = ownerFilter(node.name.text, rf) ? rows : outOfScopeRows;
      if (ts.isInterfaceDeclaration(node)) collectMembers(node.members, node.name.text);
      else collectNested(node.type, node.name.text);
      sink = rows;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
};
// types.ts is always inventoried (round 1 scope), reachable or not: it is type-only, so it is never in `reachable`.
inventoryFile(TYPES, () => true);
for (const file of reachableTs) {
  if (file === TYPES) continue;
  const rf = relSrc(file);
  if (DTO_FILES.includes(rf)) inventoryFile(file, () => true);
  else inventoryFile(file, (name) => /Dto$/.test(name));
}

// ─── 3. readers: type checker over reachable TS files ───────────────────────
const configPath = join(ROOT, 'tsconfig.json');
const cfg = ts.readConfigFile(configPath, ts.sys.readFile);
if (cfg.error) fail2(`cannot read ${configPath}`);
const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, ROOT, undefined, configPath);
const program = ts.createProgram({ rootNames: [...reachableTs], options: { ...parsed.options, noEmit: true } });
const checker = program.getTypeChecker();
const readers = new Map(); // row key -> Set of reader files (relative to src/)
const addReader = (decls, readerFile) => {
  for (const d of decls ?? []) {
    if (!ts.isPropertySignature(d) && !ts.isPropertyDeclaration(d) && !ts.isIndexSignatureDeclaration(d)) continue;
    const sf = d.getSourceFile();
    const key = `${relSrc(sf.fileName)}:${sf.getLineAndCharacterOfPosition(d.getStart(sf)).line + 1}`;
    if (!readers.has(key)) readers.set(key, new Set());
    readers.get(key).add(readerFile);
  }
};
const propsOf = (type, name) => {
  const t = checker.getNonNullableType(type);
  const members = t.isUnion() ? t.types : [t];
  const out = [];
  for (const m of members) {
    const p = checker.getPropertyOfType(m, name);
    if (p) out.push(p);
  }
  return out;
};
for (const file of reachableTs) {
  if (file.endsWith('.d.ts')) continue;
  const sf = program.getSourceFile(file);
  if (!sf) continue;
  const rf = relSrc(file);
  const visit = (node) => {
    if (ts.isPropertyAccessExpression(node)) {
      const sym = checker.getSymbolAtLocation(node.name);
      if (sym) addReader(sym.declarations, rf);
    } else if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
      const sym = checker.getSymbolAtLocation(node.argumentExpression);
      if (sym) addReader(sym.declarations, rf);
    } else if (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent)) {
      const propName = node.propertyName ?? node.name;
      if (ts.isIdentifier(propName) || ts.isStringLiteralLike(propName)) {
        const holder = node.parent.parent;
        const holderType = checker.getTypeAtLocation(holder);
        for (const p of propsOf(holderType, propName.text)) addReader(p.declarations, rf);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}
const readBy = (key) => [...(readers.get(key) ?? [])].sort();

// ─── 4. classes: hand-written a-e (with evidence) + automatic f / e ─────────
let manual = [];
if (existsSync(KLASY_FILE)) {
  try {
    manual = JSON.parse(readFileSync(KLASY_FILE, 'utf8')).wpisy ?? [];
  } catch (err) {
    fail2(`cannot parse ${KLASY_FILE}: ${err.message}`);
  }
}
const problems = [];
const classOf = new Map();
const evidenceOf = new Map();
for (const w of manual) {
  if (!['a', 'b', 'c', 'd', 'e'].includes(w.klasa)) {
    problems.push(`entry ${w.dto}.${w.pole}: class "${w.klasa}" is not one of a-e (f is assigned by the tool)`);
    continue;
  }
  const matches = rows.filter((r) => r.owner === w.dto && r.field === w.pole);
  if (matches.length === 0) {
    problems.push(`entry ${w.dto}.${w.pole} matches no text field in the reachable inventory (stale entry)`);
    continue;
  }
  for (const r of matches) {
    if (readBy(r.key).length === 0) {
      problems.push(`entry ${w.dto}.${w.pole} (${r.key}) is not read by any reachable file: class must be f`);
      continue;
    }
    classOf.set(r.key, w.klasa);
    evidenceOf.set(r.key, w.dowod ?? '');
  }
}
const CLASS_E = 'not measured: read by a reachable file, no harness marker evidence yet';
const CLASS_F = 'not reached: no reachable file (from src/main.ts) reads this field';
const classified = rows.map((r) => {
  const readersOf = readBy(r.key);
  let klasa = classOf.get(r.key);
  let dowod = evidenceOf.get(r.key);
  if (!klasa) {
    klasa = readersOf.length ? 'e' : 'f';
    dowod = readersOf.length ? CLASS_E : CLASS_F;
  }
  return { ...r, klasa, dowod, readersOf };
});

// --ranking: reachable readers per field (tools for choosing scenes).
if (args.includes('--ranking')) {
  const hits = new Map();
  for (const r of classified) for (const f of r.readersOf) if (f.startsWith('ui/')) hits.set(f, (hits.get(f) ?? 0) + 1);
  const top = [...hits].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 40);
  process.stderr.write('ranking (reachable UI file -> text-field occurrences it reads):\n');
  for (const [f, n] of top) process.stderr.write(`  ${n}\t${f}\n`);
}

// ─── 5. out of inventory: hand-listed fields with a class (round 4, Q4) ──────────────
let spoza = [];
if (existsSync(SPOZA_FILE)) {
  try {
    spoza = JSON.parse(readFileSync(SPOZA_FILE, 'utf8')).wpisy ?? [];
  } catch (err) {
    fail2(`cannot parse ${SPOZA_FILE}: ${err.message}`);
  }
}
const spozaRows = [];
for (const w of spoza) {
  if (!['a', 'b', 'c', 'd', 'e'].includes(w.klasa)) {
    problems.push(`spoza inwentarza ${w.dto}.${w.pole}: class "${w.klasa}" is not one of a-e`);
    continue;
  }
  const file = join(SRC, w.plik_src);
  const fileLines = existsSync(file) ? readFileSync(file, 'utf8').split('\n') : [];
  const idx = fileLines.findIndex((l) => l.includes(w.wzorzec));
  if (idx < 0) {
    problems.push(`spoza inwentarza ${w.dto}.${w.pole}: wzorzec not found in src/${w.plik_src} (stale entry)`);
    continue;
  }
  spozaRows.push({ owner: w.dto, field: w.pole, type: w.typ, file: w.plik_src, line: idx + 1, klasa: w.klasa,
    dowod: `[poza inwentarzem] ${w.dowod}`, readersOf: [] });
}

// Section 6 (round 5, objection 1): read fields of out-of-scope owners that section 5 does not list.
const spozaKeys = new Set(spoza.map((w) => `${w.dto}.${w.pole}`));
const zakresRows = outOfScopeRows.filter((r) => readBy(r.key).length > 0 && !spozaKeys.has(`${r.owner}.${r.field}`));

const header = ['DTO', 'pole', 'typ', 'plik_src', 'linia', 'klasa', 'dowod', 'czytajace_moduly_liczba', 'czytajace_moduly_pierwsze3'];
const lines = [header.join('\t')];
const perClass = Object.fromEntries(KLASY.map((k) => [k, 0]));
for (const r of [...classified, ...spozaRows]) {
  perClass[r.klasa]++;
  lines.push([r.owner, r.field, r.type, r.file, r.line, r.klasa, r.dowod.replace(/\s+/g, ' '),
    r.readersOf.length, r.readersOf.slice(0, 3).join(' ; ') || '-'].join('\t'));
}
const out = `${lines.join('\n')}\n`;
if (TSV_OUT) writeFileSync(TSV_OUT, out);
else process.stdout.write(out);

const distinct = new Set(rows.map((r) => `${r.owner}.${r.field}`)).size;
const total = Object.values(perClass).reduce((a, b) => a + b, 0);
process.stderr.write(`reachable: ${reachableTs.length} ts/tsx files, ${reachableMjs.length} untyped .mjs files (not scanned)\n`);
process.stderr.write(`text-field occurrences: ${rows.length} (distinct owner.field: ${distinct}; readers computed for ${classified.filter((r) => r.readersOf.length).length})\n`);
process.stderr.write(`classes: ${KLASY.map((k) => `${k}=${perClass[k]}`).join(' ')} (sum ${total}, of which out of inventory: ${spozaRows.length})\n`);
process.stderr.write(`poza inwentarzem (zakres wykluczony, nieklasyfikowane, czytane przez osiagalny kod): ${zakresRows.length}\n`);
if (problems.length) {
  for (const p of problems) process.stderr.write(`ERROR: ${p}\n`);
  process.exit(1);
}
