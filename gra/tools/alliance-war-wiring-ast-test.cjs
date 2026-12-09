'use strict';
/**
 * alliance-war-wiring-ast-test.cjs -- ALLY1B r3 (zarzuty FC nr 1 i 4: wiring main.ts).
 *
 * main.ts jest zbyt duży i zależny od DOM, by wykonać go w node, więc wiring jest sprawdzany
 * STATYCZNIE, ale przez AST (typescript), nie przez regexy. Logikę pętli i planu pokrywa
 * wykonawczo tools/alliance-war-join-loop-test.cjs (moduły wyciągnięte z main.ts).
 *
 * Sprawdzenia (W1–W10) na gra/src/main.ts:
 *  W1 import runAllianceWarJoinLoop i planDeclarationCredibility;
 *  W2 applyAllianceObligationsOnWar wywołuje runAllianceWarJoinLoop z 8 domknięciami (isPlayer,
 *     isAtWar, blockedByWarRules, warLimitRefuses, honors, onRefused, onPlayerPending, onJoin);
 *  W3 honors przekazuje sojuszPelny z ob.sojuszPelny;
 *  W4 onJoin wywołuje joinAllyToWar z 4. argumentem ob.sojuszPelny;
 *  W5 blockedByWarRules -> interCivWarBlockedForAi, warLimitRefuses -> warLimitAllowsDeclaration;
 *  W6 joinAllyToWar przekazuje bezKary = sojuszPelny && isAutoAllianceJoinEnabled();
 *  W7 chargeWarDeclarationCredibility używa planDeclarationCredibility i n1Zastosowany z planu;
 *  W8 isAutoAllianceJoinEnabled czyta diplomacy-alliance-war-params.json (flaga sojuszPelnyWejscieAutomatyczne);
 *  W9 gałąź AI: `cmd.type === 'zaproponuj_sojusz'` wywołuje applyAiAiAllianceProposalCmd(ownerId, targetId, cmd.allianceKind);
 *  W10 applyAiAiAllianceProposalCmd jest zdefiniowana.
 * Mutanty (w pamięci, każdy musi zostać wykryty przez co najmniej jedno sprawdzenie).
 *
 * Run from gra/:  node tools/alliance-war-wiring-ast-test.cjs
 */
const fs = require('fs');
const path = require('path');
const ts = require(path.resolve(__dirname, '..', 'node_modules', 'typescript'));

const MAIN = path.resolve(__dirname, '..', 'src', 'main.ts');
const MAIN_SRC = fs.readFileSync(MAIN, 'utf8');

function parse(src) {
  return ts.createSourceFile('main.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}

function findFunctionBody(sf, name) {
  let found = null;
  (function visit(node) {
    if (found) return;
    if (ts.isFunctionDeclaration(node) && node.name && node.name.text === name && node.body) {
      found = node; return;
    }
    ts.forEachChild(node, visit);
  })(sf);
  return found;
}

function textOf(sf, node) { return node.getText(sf); }

function allNodes(sf, pred) {
  const out = [];
  (function visit(node) {
    if (pred(node)) out.push(node);
    ts.forEachChild(node, visit);
  })(sf);
  return out;
}

function isCallTo(node, name) {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === name;
}

/** Zwraca obiekt {key: initializerNode} z pierwszego literału obiektu będącego argumentem wywołania `callee`. */
function deps5ObjectArg(sf, callNode) {
  const arg = callNode.arguments.find(a => ts.isObjectLiteralExpression(a));
  if (!arg) return null;
  const map = {};
  for (const p of arg.properties) {
    if (ts.isPropertyAssignment(p) && p.name) map[p.name.getText(sf)] = p.initializer;
    else if (ts.isShorthandPropertyAssignment(p)) map[p.name.text] = p.name;
    else if (ts.isMethodDeclaration(p) && p.name) map[p.name.getText(sf)] = p;
  }
  return map;
}

const CHECKS = {
  W1(sf) {
    const imps = sf.statements.filter(ts.isImportDeclaration).map(s => s.getText(sf)).join('\n');
    return /runAllianceWarJoinLoop[\s\S]*from '\.\/game\/alliance-war-join-loop'/.test(imps)
      && /planDeclarationCredibility[\s\S]*from '\.\/game\/war-declaration-credibility-plan'/.test(imps);
  },
  W2(sf) {
    const fn = findFunctionBody(sf, 'applyAllianceObligationsOnWar');
    if (!fn) return false;
    const calls = allNodes(fn, n => isCallTo(n, 'runAllianceWarJoinLoop'));
    if (calls.length !== 1) return false;
    const deps = deps5ObjectArg(sf, calls[0]);
    if (!deps) return false;
    return ['isPlayer', 'isAtWar', 'blockedByWarRules', 'warLimitRefuses', 'honors', 'onRefused', 'onPlayerPending', 'onJoin']
      .every(k => deps[k]);
  },
  W3(sf) {
    const fn = findFunctionBody(sf, 'applyAllianceObligationsOnWar');
    if (!fn) return false;
    const calls = allNodes(fn, n => isCallTo(n, 'runAllianceWarJoinLoop'));
    const deps = calls[0] && deps5ObjectArg(sf, calls[0]);
    if (!deps || !deps.honors) return false;
    const honorsText = textOf(sf, deps.honors);
    return /sojuszPelny:\s*ob\.sojuszPelny\s*===\s*true/.test(honorsText) && /aiHonorsAllianceWarObligation\(/.test(honorsText);
  },
  W4(sf) {
    const fn = findFunctionBody(sf, 'applyAllianceObligationsOnWar');
    if (!fn) return false;
    const calls = allNodes(fn, n => isCallTo(n, 'runAllianceWarJoinLoop'));
    const deps = calls[0] && deps5ObjectArg(sf, calls[0]);
    if (!deps || !deps.onJoin) return false;
    const joins = allNodes(deps.onJoin, n => isCallTo(n, 'joinAllyToWar'));
    return joins.length === 1 && joins[0].arguments.length === 4
      && /ob\.sojuszPelny\s*===\s*true/.test(textOf(sf, joins[0].arguments[3]));
  },
  W5(sf) {
    const fn = findFunctionBody(sf, 'applyAllianceObligationsOnWar');
    const calls = fn ? allNodes(fn, n => isCallTo(n, 'runAllianceWarJoinLoop')) : [];
    const deps = calls[0] && deps5ObjectArg(sf, calls[0]);
    if (!deps) return false;
    const blockedOk = deps.blockedByWarRules && allNodes(deps.blockedByWarRules, n => isCallTo(n, 'interCivWarBlockedForAi')).length === 1;
    const limitOk = deps.warLimitRefuses && allNodes(deps.warLimitRefuses, n => isCallTo(n, 'warLimitAllowsDeclaration')).length === 1;
    return Boolean(blockedOk && limitOk);
  },
  W6(sf) {
    const fn = findFunctionBody(sf, 'joinAllyToWar');
    if (!fn) return false;
    const calls = allNodes(fn, n => isCallTo(n, 'chargeWarDeclarationCredibility'));
    if (calls.length !== 1) return false;
    const opts = calls[0].arguments[2];
    if (!opts || !ts.isObjectLiteralExpression(opts)) return false;
    const bez = opts.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText(sf) === 'bezKary');
    return Boolean(bez) && /sojuszPelny\s*&&\s*isAutoAllianceJoinEnabled\(\)/.test(textOf(sf, bez.initializer));
  },
  W7(sf) {
    const fn = findFunctionBody(sf, 'chargeWarDeclarationCredibility');
    if (!fn) return false;
    const plans = allNodes(fn, n => isCallTo(n, 'planDeclarationCredibility'));
    const props = allNodes(fn, n => ts.isPropertyAssignment(n) && n.name.getText(sf) === 'n1Zastosowany');
    return plans.length === 1 && props.some(p => textOf(sf, p.initializer) === 'plan.n1Zastosowany');
  },
  W8(sf) {
    const fn = findFunctionBody(sf, 'isAutoAllianceJoinEnabled');
    if (!fn) return false;
    const t = textOf(sf, fn);
    return /allianceWarParamsRaw/.test(t) && /sojuszPelnyWejscieAutomatyczne/.test(t);
  },
  W9(sf) {
    const branches = allNodes(sf, n => ts.isIfStatement(n)
      && ts.isBinaryExpression(n.expression) && n.expression.getText(sf) === "cmd.type === 'zaproponuj_sojusz'");
    return branches.some(b => allNodes(b.thenStatement, n => isCallTo(n, 'applyAiAiAllianceProposalCmd')).some(c =>
      c.arguments.length === 3 && c.arguments[0].getText(sf) === 'ownerId'
      && c.arguments[1].getText(sf) === 'targetId' && c.arguments[2].getText(sf) === 'cmd.allianceKind'));
  },
  W10(sf) {
    return Boolean(findFunctionBody(sf, 'applyAiAiAllianceProposalCmd'));
  },
};

function runAll(src) {
  const sf = parse(src);
  const res = {};
  for (const [k, fn] of Object.entries(CHECKS)) {
    try { res[k] = fn(sf) === true; } catch (e) { res[k] = false; }
  }
  return res;
}

let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  OK:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}

console.log('\n--- wiring main.ts (AST) ---');
const real = runAll(MAIN_SRC);
for (const k of Object.keys(CHECKS)) assert(real[k], `wiring ${k} obecny w main.ts`);

// Mutanty: każda zmiana musi wyłączyć co najmniej jedno sprawdzenie.
console.log('\n--- mutanty wiringu (każdy musi zostać wykryty) ---');
const MUTANTS = [
  ['MU1 brak domknięcia isAtWar', "        isAtWar: (a, b) => getDiploRelation(a, b).status === 'wojna',\n", ''],
  ['MU2 brak bramki R1/R2', '        blockedByWarRules: (allyId, targetId) => !isMe(allyId) && interCivWarBlockedForAi(allyId, targetId),\n', ''],
  ['MU3 brak limitu wojen', '        warLimitRefuses: (allyId, targetId) => !isMe(allyId) && !warLimitAllowsDeclaration(allyId, targetId, typWojny, pendingPrincipal),\n', ''],
  ['MU4 honors bez sojuszPelny', '          sojuszPelny: ob.sojuszPelny === true,\n        }),\n        onRefused', '        }),\n        onRefused'],
  ['MU5 onJoin bez 4. argumentu', 'joinAllyToWar(allyId, targetId, attackerId, ob.sojuszPelny === true);', 'joinAllyToWar(allyId, targetId, attackerId);'],
  ['MU6 bezKary wyłączone', 'bezKary: sojuszPelny && isAutoAllianceJoinEnabled(),', 'bezKary: false,'],
  ['MU7 n1 nie z planu', 'n1Zastosowany: plan.n1Zastosowany,', 'n1Zastosowany: false,'],
  ['MU8 flaga nieczytana', 'return (allianceWarParamsRaw as { sojuszPelnyWejscieAutomatyczne?: boolean }).sojuszPelnyWejscieAutomatyczne !== false;', 'return true;'],
  ['MU9 brak kolejki gracza', '        onPlayerPending: (allyId, ob) => {\n          pendingPlayer.push({ ob, attackerId, victimId });\n        },\n', ''],
  ['MU10 AI→AI bez wykonania', 'applyAiAiAllianceProposalCmd(ownerId, targetId, cmd.allianceKind);', '/* usunięte */;'],
  ['MU11 brak importu pętli', "import { runAllianceWarJoinLoop } from './game/alliance-war-join-loop';", ''],
  ['MU12 pętla nazwana inaczej (brak wywołania)', 'const joinedWarOwnerIds: number[] = runAllianceWarJoinLoop<AllianceObligation>(', 'const joinedWarOwnerIds: number[] = runAllianceWarJoinLoopRenamed<AllianceObligation>('],
  ['MU13 brak definicji applyAiAiAllianceProposalCmd', 'function applyAiAiAllianceProposalCmd(proponent: number', 'function applyAiAiAllianceProposalCmdRenamed(proponent: number'],
];
for (const [name, from, to] of MUTANTS) {
  if (!MAIN_SRC.includes(from)) { assert(false, `mutant ${name}: fragment nie znaleziony w main.ts`); continue; }
  const res = runAll(MAIN_SRC.replace(from, to));
  const broken = Object.keys(CHECKS).filter(k => !res[k]);
  assert(broken.length > 0, `mutant ${name} wykryty (zepsute sprawdzenia: ${broken.join(',') || 'brak'})`);
}

console.log(`\n========================================\nalliance-war-wiring-ast-test: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
