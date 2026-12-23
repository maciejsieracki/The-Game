// Wspólne reguły „widoczny polski tekst” dla bramki i18n-visible-text.test.mjs i skanera i18n-visible-text-scan.mjs
// (R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223). Przeniesione bez zmian z testu; słowa z locales/pl, bez locales/en.
import ts from 'typescript';
import { loadMessages } from './i18n-overlay.mjs';
import { DATA_KEY_ACCESSORS } from './i18n-keys.mjs';

export const PL = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
/** Words (three letters or more) of all message texts of one language. */
export function wordsOf(lang) {
  const words = new Set();
  const collect = (pattern) => {
    for (const el of typeof pattern === 'string' ? [pattern] : pattern) {
      if (typeof el === 'string') (el.toLowerCase().match(/\p{L}{3,}/gu) ?? []).forEach((w) => words.add(w));
      else if (el.type === 'str') collect(el.value);
      else if (el.type === 'select') el.variants.forEach((v) => collect(v.value));
    }
  };
  for (const value of loadMessages(lang).values()) collect(value);
  return words;
}
export const english = wordsOf('en');
// The extra words are Polish texts without diacritics that have no message yet.
export const POLISH_WORDS = new Set([...wordsOf('pl'), 'klamra', 'nastawienie', 'jednorazowo', 'wycofaj', 'zablokowana',
  'korekta', 'sz']
  .filter((w) => !english.has(w)));
// ` z ` / ` i ` between two values (too short for the dictionary).
export const JOINER = /(^|[\s>])[zi]\s/;

/** Drawn part of a literal: without tags, technical attributes and lower-case ids such as CSS classes. */
export function drawnWords(text) {
  const drawn = text
    // The value may be continued by the next literal (`'class="name' + flag`).
    .replace(/\b(class|style|id|type|role|data-[\w-]+)="[^"]*("|$)/g, ' ')
    .replace(/<\/?[a-zA-Z][\w-]*/g, ' ')
    .replace(/(^|[\s".#])[a-z0-9]*(?:[-_][a-z0-9{}]+)+(?=$|[\s"\[])/g, '$1 ');
  return drawn.toLowerCase().match(/\p{L}+/gu) ?? [];
}

export const SKIP_METHODS = new Set(['includes', 'startsWith', 'endsWith', 'indexOf', 'querySelector', 'querySelectorAll',
  'getAttribute', 'get', 'has', 'set', 'split', 'warn', 'error', 'log', 'info', 'debug']);
// Only the first argument (what is searched for) is internal; the replacement is drawn.
export const REPLACE_METHODS = new Set(['replace', 'replaceAll']);
export const TRANSLATORS = new Set(['t', 'tx', 'i18nT', 'valueLabel']);
// `dep('name')` / `valueProxy('name')` look a host function up by name.
export const LOOKUPS = new Set(['dep', 'valueProxy']);

export function internal(node) {
  const p = node.parent;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p)) return true;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p)) && p.name === node) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === node) return true;
  if (ts.isCaseClause(p)) return true;
  if (ts.isBinaryExpression(p) && /^(===|!==|==|!=|in)$/.test(p.operatorToken.getText())) return true;
  if (ts.isCallExpression(p)) {
    const callee = p.expression.getText();
    if (TRANSLATORS.has(callee) || LOOKUPS.has(callee) || callee.startsWith('console.')) return true;
    const method = callee.split('.').pop();
    // `extra(unit, 'Klasa')`: the name of a data field, which must stay literal (i18n-keys.mjs).
    if (DATA_KEY_ACCESSORS.has(method) && p.arguments[1] === node) return true;
    return REPLACE_METHODS.has(method) ? p.arguments[0] === node : SKIP_METHODS.has(method);
  }
  return ts.isNewExpression(p) && /(Error|^Set|^Map)$/.test(p.expression.getText());
}

/** Static text of a literal, without HTML/CSS comments. */
export function textOf(node) {
  const raw = ts.isTemplateExpression(node)
    ? node.head.text + node.templateSpans.map((s) => `{}${s.literal.text}`).join('')
    : node.text;
  return raw.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '');
}

export function visiblePolish(source, file) {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const found = [];
  const visit = (node) => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) && !internal(node)) {
      const raw = textOf(node);
      const text = raw.trim();
      // Style sheets are long literals with selectors; their Polish is in comments, stripped above.
      const polish = PL.test(text) || JOINER.test(raw) || drawnWords(text).some((w) => POLISH_WORDS.has(w));
      if (polish && !/\{\s*[a-z-]+\s*:[^}]*;/.test(text)) found.push(text.slice(0, 120));
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return [...new Set(found)].sort();
}

/**
 * Jawna lista technicznych wyjątków (R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223, zarzut 4 rundy 2): tokeny, które bramka
 * łapie, ale które nie są polskim tekstem interfejsu. Trzymane tu, a nie w allow.json, bo allow.json przyjmuje tylko
 * wyjątki klasy a (identyfikator, wartość wewnętrzna) i b (tłumaczone przy rysowaniu). Każdy wpis: plik → tekst → miejsce.
 */
export const TECHNICAL_EXCEPTIONS = {
  'src/ui/empireDetailPanel.ts': {
    'fill low': 'klasa CSS paska wypełnienia (empireDetailPanel.ts:2704, 2749, 3067, 4066)',
    'fill warn': 'klasa CSS paska wypełnienia (empireDetailPanel.ts:2704, 2749, 3067, 4066)',
  },
  'src/ui/hud.ts': {
    'top left': 'wartość CSS transform-origin (hud.ts:567)',
  },
  'src/ui/mainMenu.ts': {
    Multiplayer: 'angielski termin, ta sama forma w PL i EN (mainMenu.ts:436, argument soonBtn)',
  },
  'src/ui/newGameFlow.ts': {
    'nb back': 'klasa CSS przycisku (newGameFlow.ts:2557, 2638)',
    'nb next': 'klasa CSS przycisku (newGameFlow.ts:2447, 2553, 2650, 2663)',
    Dostepna: 'wartość pola badge w EPOCHS (newGameFlow.ts:697–699); pole nieczytane, kartę rysuje lokalna stała badge (newGameFlow.ts:1716)',
  },
};

/** True when `text` in `file` (repo-relative, `/`) is a listed technical exception. */
export function isTechnicalException(file, text) {
  return Object.hasOwn(TECHNICAL_EXCEPTIONS[file] ?? {}, text);
}
