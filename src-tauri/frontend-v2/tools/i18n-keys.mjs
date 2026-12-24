/**
 * i18n-keys.mjs: a translated text must never become an identifier (R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222).
 *
 * `t()` returns another string in another language, so it must not be used as a data field key, a lookup or
 * comparison value, a CSS class, an id or a `data-*` / `for` / `name` attribute. PL looks right and EN silently
 * breaks, which is why this is checked statically: by `i18n-overlay.test.mjs` for all of `src/`, and by
 * `i18n-codemod.mjs`, which leaves such literals alone and refuses to write a file that breaks the rule.
 */
import ts from 'typescript';

/** Functions that read a data field by its name: the second argument is a key of the game data. */
export const DATA_KEY_ACCESSORS = new Set(['extra', 'unitExtraField']);
/** Calls (by name) that return translated text, besides every name imported from the i18n modules. */
const TRANSLATOR_NAMES = ['t', 'tx', 'i18nT', 'tryT', 'valueLabel'];
/** Wrappers that return the same text they are given. */
const SAME_TEXT = /^(String|esc\w*)$/;
const SAME_TEXT_METHODS = new Set(['toLowerCase', 'toUpperCase', 'trim', 'replace', 'replaceAll', 'concat']);
/** Methods whose arguments are looked up, not drawn. */
const LOOKUP_METHODS = new Set(['get', 'has', 'delete', 'includes', 'indexOf', 'lastIndexOf', 'startsWith', 'endsWith',
  'split', 'getAttribute', 'hasAttribute', 'removeAttribute', 'toggleAttribute', 'querySelector', 'querySelectorAll',
  'closest', 'matches', 'getElementById', 'getElementsByClassName', 'getItem', 'setItem', 'removeItem']);
const KEY_PROPERTIES = /^(key|id|kind|className|class|cls|slug|dataKey|sectionKey)$/;
const KEY_TARGETS = /\.(className|id|htmlFor|name)$|\.dataset(\.\w+|\[[^\]]*\])$/;
const KEY_ATTRIBUTE = '(?:class|id|for|name|data-[\\w-]+)';
/** `data-*` attributes whose value is a drawn text (read back and shown in a tooltip), as on the web. */
const TEXT_ATTRIBUTES = new Set(['data-lock-hint']);
/** The text before a value ends inside (or right before) the value of an identifying attribute. */
const OPEN_ATTRIBUTE = new RegExp(`(?:^|[\\s<'"\`;])(${KEY_ATTRIBUTE})\\s*=\\s*(?:"[^"]*|'[^']*)?$`);
/** The value is part of the attribute name: `data-${…}`. */
const OPEN_DATA_NAME = /[\s<]data-[\w-]*$/;

export function inKeyAttribute(textBefore) {
  const open = OPEN_ATTRIBUTE.exec(textBefore);
  return open ? !TEXT_ATTRIBUTES.has(open[1]) : OPEN_DATA_NAME.test(textBefore);
}

const isPlus = (n) => ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken;
const isChoice = (n) => ts.isBinaryExpression(n)
  && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(n.operatorToken.kind);
const isWrapper = (n) => ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n)
  || ts.isSatisfiesExpression(n);

/** The parts of a string expression; anything computed is one placeholder character (`\u0001`). Used by
 * i18n-unused-keys.mjs to read the static prefix of a dynamic key; exported without a change of behaviour. */
export function staticText(e) {
  if (ts.isStringLiteralLike(e)) return e.text;
  if (ts.isTemplateExpression(e)) return e.head.text + e.templateSpans.map((s) => staticText(s.expression) + s.literal.text).join('');
  if (isPlus(e)) return staticText(e.left) + staticText(e.right);
  if (isWrapper(e)) return staticText(e.expression);
  return '\u0001';
}

/** One step up as long as the value of `node` is still (part of) the value of the parent; else `null`. */
function carrier(node) {
  const p = node.parent;
  if (!p) return null;
  if (isWrapper(p) || isChoice(p) || isPlus(p)) return p;
  if (ts.isConditionalExpression(p)) return p.condition === node ? null : p;
  if (ts.isTemplateSpan(p)) return p.parent;
  if (ts.isCallExpression(p) && p.arguments[0] === node && SAME_TEXT.test(p.expression.getText())) return p;
  if (ts.isPropertyAccessExpression(p) && p.expression === node && SAME_TEXT_METHODS.has(p.name.text)
    && ts.isCallExpression(p.parent) && p.parent.expression === p) return p.parent;
  return null;
}

/** Static text that precedes `node` in the string it is concatenated or interpolated into. */
export function textBefore(node) {
  let before = '';
  for (let n = node, up = carrier(n); up; n = up, up = carrier(n)) {
    if (ts.isTemplateSpan(n.parent)) {
      const spans = up.templateSpans;
      const earlier = spans.slice(0, spans.indexOf(n.parent));
      before = up.head.text + earlier.map((s) => staticText(s.expression) + s.literal.text).join('') + before;
    } else if (isPlus(up) && up.right === n) {
      before = staticText(up.left) + before;
    }
  }
  return before;
}

/** The value of the whole expression `node` is part of (concatenation, fallback, wrapper …). */
function carried(node) {
  let value = node;
  for (let up = carrier(value); up; up = carrier(value)) value = up;
  return value;
}

/** `true` when `node` is only the fallback of `a || node` / `a ?? node`. */
function isFallback(node) {
  for (let n = node, up = carrier(n); up; n = up, up = carrier(n)) {
    if (isChoice(up) && up.right === n && up.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) return true;
  }
  return false;
}

/** Why the value of `node` is used as an identifier, or `null` when it is only drawn. */
export function keyUse(node, isTranslated = () => false) {
  return inKeyAttribute(textBefore(node)) ? 'attribute' : valueUse(node, isTranslated);
}

/** Like `keyUse`, for the code around the value only (not the markup it is written into). */
export function valueUse(node, isTranslated = () => false) {
  const value = carried(node);
  const p = value.parent;
  if (!p) return null;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === value) return 'data key';
  if (ts.isComputedPropertyName(p)) return 'data key';
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p)) && p.name === value) return 'data key';
  if (ts.isCaseClause(p)) return 'comparison';
  if (ts.isBinaryExpression(p)) {
    const op = p.operatorToken.getText();
    if (/^(===|!==|==|!=|in)$/.test(op)) {
      // Emptiness checks and a comparison of two translated texts hold in every language.
      const other = p.left === value ? p.right : p.left;
      return (ts.isStringLiteralLike(other) && other.text === '') || isTranslated(other) ? null : 'comparison';
    }
    if (/^\+?=$/.test(op) && p.right === value && KEY_TARGETS.test(p.left.getText())) return 'class, id or data-*';
  }
  if (ts.isPropertyAssignment(p) && p.initializer === value && KEY_PROPERTIES.test(p.name.getText())) return `property ${p.name.getText()}`;
  if (ts.isCallExpression(p) && p.arguments.includes(value)) {
    const callee = p.expression.getText();
    const method = callee.split('.').pop();
    const index = p.arguments.indexOf(value);
    if (DATA_KEY_ACCESSORS.has(method) && index === 1) return 'data key';
    if (/(^|\.)classList\.\w+$/.test(callee)) return 'class';
    if (method === 'setAttribute') {
      const name = p.arguments[0];
      return index === 1 && ts.isStringLiteralLike(name) && new RegExp(`^${KEY_ATTRIBUTE}$`).test(name.text) ? 'attribute' : null;
    }
    // `set(key, value)` draws the value; `replace(searched, drawn)` draws the second argument.
    if ((method === 'set' || method === 'replace' || method === 'replaceAll') && index === 0) return 'lookup';
    if (LOOKUP_METHODS.has(method)) return 'lookup';
  }
  return null;
}

/** Local names under which a file calls the translators. */
export function translatorNames(sf) {
  const names = new Set(TRANSLATOR_NAMES);
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !/(^|\/)(i18n|i18nValues|formatPlI18n)$/.test(s.moduleSpecifier.text)) continue;
    const bindings = s.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const b of bindings.elements) {
      if (TRANSLATOR_NAMES.includes((b.propertyName ?? b.name).text)) names.add(b.name.text);
    }
  }
  return names;
}

/** Every place in `source` where a translated text is used as an identifier, as `line: reason: code`. */
export function keyUses(source, file) {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const names = translatorNames(sf);
  const isTranslatorCall = (node) => {
    if (!ts.isCallExpression(node)) return false;
    const callee = node.expression;
    const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : null;
    return !!name && names.has(name);
  };
  const found = [];
  const report = (node, why) => {
    const line = sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    found.push(`${line}: ${why}: ${node.parent.getText().replace(/\s+/g, ' ').slice(0, 100)}`);
  };
  /** A name that refers to the constant, not a property or a declaration that happens to be spelled the same. */
  const isReference = (n) => {
    const p = n.parent;
    return !((ts.isPropertyAssignment(p) || ts.isPropertyAccessExpression(p) || ts.isVariableDeclaration(p)
      || ts.isPropertySignature(p) || ts.isParameter(p) || ts.isBindingElement(p)) && p.name === n);
  };
  /** A comparison of a whole rendered text is a key use only against a fixed word. */
  const comparedWithWord = (n) => {
    const p = carried(n).parent;
    if (!ts.isBinaryExpression(p)) return true;
    return [p.left, p.right].some((side) => ts.isStringLiteral(side) && side.text !== '');
  };
  /** A `const x = t(…)` is followed to the uses of `x` in the same block (a `|| t(…)` fallback is not). */
  const followConstant = (call) => {
    if (isFallback(call)) return;
    const value = carried(call);
    const d = value.parent;
    if (!d || !ts.isVariableDeclaration(d) || d.initializer !== value || !ts.isIdentifier(d.name)) return;
    if (!(d.parent.flags & ts.NodeFlags.Const)) return;
    let scope = d.parent.parent.parent;
    while (scope && !(ts.isBlock(scope) || ts.isSourceFile(scope) || ts.isModuleBlock(scope) || ts.isCaseClause(scope))) scope = scope.parent;
    const visit = (n) => {
      if (ts.isIdentifier(n) && n.text === d.name.text && isReference(n)) {
        const why = keyUse(n);
        if (why && (why !== 'comparison' || comparedWithWord(n))) report(n, why);
      }
      ts.forEachChild(n, visit);
    };
    if (scope) visit(scope);
  };
  const visit = (node) => {
    if (isTranslatorCall(node)) {
      const why = keyUse(node, isTranslatorCall);
      if (why) report(node, why);
      else followConstant(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}
