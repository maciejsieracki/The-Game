#!/usr/bin/env node
/**
 * i18n-visible-text-scan.mjs: lista literałów tekstowych w src/**\/*.ts, które mogą być widoczne w UI
 * (R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223, krok 1 rundy 2).
 *
 * Każdy literał (także fragment szablonu) poza pozycjami technicznymi (`internal` z i18n-visible-text-lib.mjs)
 * jest kandydatem, jeśli spełnia co najmniej jeden powód:
 *   diakryt     – polskie znaki diakrytyczne;
 *   slowo-pl    – słowo z locales/pl, którego nie ma w locales/en (jak w bramce visible-text);
 *   spojnik     – ` z ` / ` i ` między wartościami;
 *   zgodny-z-PL – tekst równy całej wiadomości locales/pl (także bez polskich znaków);
 *   bez-znakow  – tekst wyglądający jak nazwa lub zwrot bez polskich liter („Hunowie”, „utrzymanie zero”).
 * Wynik: TSV (plik, linia, tekst, powody, kontekst użycia, linia źródła), jeden wiersz na wystąpienie.
 *
 * Użycie (z src-tauri/frontend-v2): node tools/i18n-visible-text-scan.mjs <wyjście.tsv>
 * Testy plików `*.test.*` i `*.typetest.ts` pomijane (nie są UI); liczba pominiętych wierszy jest w podsumowaniu.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { loadMessages } from './i18n-overlay.mjs';
import { PL, POLISH_WORDS, JOINER, drawnWords, internal, textOf } from './i18n-visible-text-lib.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
// A capitalised word („Hunowie”) or lower-case words separated by spaces („utrzymanie zero”): no identifiers.
export const PLAIN_TEXT = /^(\p{Lu}\p{Ll}{2,}(\s+\p{L}+)*|\p{Ll}{2,}(\s+\p{Ll}{2,})+)$/u;

/** Whole texts of the Polish messages without variables (the values that a literal may repeat). */
export function plainPlTexts() {
  const texts = new Set();
  for (const value of loadMessages('pl').values()) {
    if (typeof value === 'string') texts.add(value);
    else if (value.every((el) => typeof el === 'string' || el.type === 'str')) {
      texts.add(value.map((el) => (typeof el === 'string' ? el : el.value)).join(''));
    }
  }
  return texts;
}

/** Reasons why a literal text may be visible Polish; empty when it is not a candidate. */
export function reasonsOf(raw, plTexts) {
  const text = raw.trim();
  const reasons = [];
  if (PL.test(text)) reasons.push('diakryt');
  if (JOINER.test(raw)) reasons.push('spojnik');
  if (drawnWords(text).some((w) => POLISH_WORDS.has(w))) reasons.push('slowo-pl');
  if (plTexts.has(text)) reasons.push('zgodny-z-PL');
  if (!reasons.length && PLAIN_TEXT.test(text)) reasons.push('bez-znakow');
  // Style sheets: their Polish is in comments, stripped by textOf; long selector blocks are not text.
  if (/\{\s*[a-z-]+\s*:[^}]*;/.test(text)) return [];
  return reasons;
}

function usageOf(node, sf) {
  const p = node.parent;
  if (ts.isPropertyAssignment(p) && p.initializer === node) return `wlasciwosc ${p.name.getText(sf)}`;
  if (ts.isPropertyAssignment(p)) return `klucz ${p.name.getText(sf)}`;
  if (ts.isCallExpression(p)) return `argument ${p.expression.getText(sf).slice(0, 48)}`;
  if (ts.isBinaryExpression(p)) return `operator ${p.operatorToken.getText(sf)}`;
  if (ts.isVariableDeclaration(p)) return `stala ${p.name.getText(sf)}`;
  if (ts.isReturnStatement(p)) return 'return';
  if (ts.isArrayLiteralExpression(p)) return 'element tablicy';
  if (ts.isTemplateSpan(p) || ts.isTemplateHead(p)) return 'szablon';
  return ts.SyntaxKind[p.kind];
}

const clean = (s) => s.replace(/\s+/g, ' ').trim();

/** Candidate rows of one source file: `{ line, text, reasons, usage, source }`. */
export function scanSource(source, file, plTexts) {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const srcLines = source.split('\n');
  const rows = [];
  const visit = (node) => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) && !internal(node)) {
      const raw = textOf(node);
      const reasons = reasonsOf(raw, plTexts);
      if (reasons.length) {
        const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        rows.push({
          line,
          text: clean(raw).slice(0, 120),
          reasons,
          usage: usageOf(node, sf),
          source: clean(srcLines[line - 1] ?? '').slice(0, 160),
        });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return rows;
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/** All `.ts` files under `src/` except tests and type tests; `skipped` counts the excluded ones. */
export function sourceFiles() {
  const all = walk(join(root, 'src')).filter((f) => f.endsWith('.ts')).sort();
  const isTest = (f) => /\.(test|typetest)\.ts$/.test(f);
  return { files: all.filter((f) => !isTest(f)), skipped: all.filter(isTest).length };
}

export function scanAll() {
  const plTexts = plainPlTexts();
  const { files, skipped } = sourceFiles();
  const rows = [];
  for (const file of files) {
    const rel = relative(root, file).replaceAll('\\', '/');
    for (const row of scanSource(readFileSync(file, 'utf8'), file, plTexts)) rows.push({ file: rel, ...row });
  }
  return { rows, skipped, files: files.length };
}

async function main(outPath) {
  const { rows, skipped, files } = scanAll();
  const header = ['plik', 'linia', 'tekst', 'powody', 'kontekst', 'linia_zrodla'];
  const tsv = [header, ...rows.map((r) => [r.file, r.line, r.text, r.reasons.join('+'), r.usage, r.source])]
    .map((cols) => cols.map((c) => String(c).replaceAll('\t', ' ')).join('\t'))
    .join('\n');
  writeFileSync(outPath, `${tsv}\n`);
  const count = (pred) => rows.filter(pred).length;
  const unique = new Set(rows.map((r) => `${r.file}\t${r.text}`)).size;
  console.log(`plików=${files} pominięte_testy=${skipped} wierszy=${rows.length} unikalnych(plik,tekst)=${unique}`);
  for (const reason of ['diakryt', 'slowo-pl', 'spojnik', 'zgodny-z-PL', 'bez-znakow']) {
    console.log(`  powód ${reason}: ${count((r) => r.reasons.includes(reason))}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (!process.argv[2]) throw new Error('Użycie: node tools/i18n-visible-text-scan.mjs <wyjście.tsv>');
  await main(process.argv[2]);
}
