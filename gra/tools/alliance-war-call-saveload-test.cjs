'use strict';
/** R-WEB-DIPLO-ALLIANCE-JOIN-WAR-CALL-TO-ARMS-Q1: durable call inbox roundtrip + lifecycle guards. */
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const ts = require(path.resolve(__dirname, '..', 'node_modules', 'typescript'));
const GRA = path.resolve(__dirname, '..');
const BUNDLE = path.resolve(__dirname, '.alliance-war-call-save-bundle.cjs');
const ENTRY = path.resolve(GRA, '.alliance-war-call-save-entry.ts');
let pass = 0;
function check(name, fn) { fn(); pass++; console.log('PASS: ' + name); }

async function main() {
  fs.writeFileSync(ENTRY, `export { serializeGame, deserializeGame } from './src/game/save.ts';\nexport { hasTreaty, normalizeTreatyKind } from './src/game/diplomacy-treaties.ts';\nexport { RodzajTraktatu } from './src/types/diplomacy.ts';\n`, 'utf8');
  await esbuild.build({
    entryPoints: [path.join(GRA, '.alliance-war-call-save-entry.ts')], bundle: true, platform: 'node', format: 'cjs',
    outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent',
  });
  const { serializeGame, deserializeGame, hasTreaty, normalizeTreatyKind, RodzajTraktatu } = require(BUNDLE);
  const makeSave = meta => ({ wersja: 3, tura: 18, seed: 9, units: [], cities: [], exploredByHuman: [], gracze: [], humanOwnerIds: [0], activeHumanOwnerId: 0, meta });
  const call = { id: 'alliance-war-18-2-3-call-3-seat-0', ownerId: 2, civName: 'Ateny', cmdType: 'alliance_war_call', reason: 'Wypowiedz wojnę: Sparta', allianceWar: { warId: 'alliance-war-18-2-3', attackerId: 2, victimId: 3, targetId: 3, recipientOwnerId: 0 } };
  const history = [{ id: call.id, warId: call.allianceWar.warId, allyId: 0, targetId: 3, outcome: 'joined' }];
  check('rzeczywisty serializer zachowuje nested call i stable war ID', () => {
    const back = deserializeGame(serializeGame(makeSave({ pendingDiplomacyInbox: [call], allianceWarCallHistory: history })));
    assert.deepEqual(back.meta.pendingDiplomacyInbox[0], call);
    assert.deepEqual(back.meta.allianceWarCallHistory, history);
  });
  check('starszy zapis bez pól alliance call pozostaje prawidłowy', () => {
    const back = deserializeGame(serializeGame(makeSave({ pendingDiplomacyInbox: [] })));
    assert.deepEqual(back.meta.pendingDiplomacyInbox, []);
    assert.equal(back.meta.allianceWarCallHistory, undefined);
  });
  const main = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
  check('produkcja serializuje pełny i defensywny aktywny sojusz oraz przywraca status relacji', () => {
    const ast = ts.createSourceFile('main.ts', main, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const wanted = new Set(['pairOwnerIds', 'dealInvolvesOwners', 'isAllianceDealKind', 'syncRelationFromDeals']);
    const nodes = new Map();
    const visit = n => {
      if (ts.isFunctionDeclaration(n) && n.name && wanted.has(n.name.text)) nodes.set(n.name.text, n.getText(ast));
      ts.forEachChild(n, visit);
    };
    visit(ast);
    assert.equal(nodes.size, wanted.size, 'AST found production deal-to-relation functions');
    const compiled = ts.transpileModule([...nodes.values()].join('\n\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    for (const kind of ['sojusz_pelny', 'sojusz_defensywny']) {
      const activeDeal = { id: 'alliance-' + kind, rodzaj: kind, strony: [0, 1], wygasaTura: null };
      const back = deserializeGame(serializeGame(makeSave({ diplomacyDeals: [activeDeal] })));
      assert.deepEqual(back.meta.diplomacyDeals, [activeDeal], kind + ' survives production serializer roundtrip');
      let relation = { zaufanie: 90, respekt: 45, status: 'neutralni' };
      const activeDeals = back.meta.diplomacyDeals;
      const sync = new Function('activeDeals', 'getDiploRelation', 'setDiploRelation', 'hasTreaty', 'normalizeTreatyKind', 'RodzajTraktatu',
        compiled + '\nreturn syncRelationFromDeals;')(
          activeDeals, () => relation, (_a, _b, next) => { relation = next; }, hasTreaty, normalizeTreatyKind, RodzajTraktatu,
        );
      sync(0, 1);
      assert.equal(relation.status, 'sojusz', kind + ' restore syncs formal deal to relation status');
      assert.ok(hasTreaty(activeDeals, 0, 1, kind), kind + ' remains an active treaty after roundtrip');
    }
    let refusedRelation = { zaufanie: 60, respekt: 40, status: 'neutralni' };
    const noDealSync = new Function('activeDeals', 'getDiploRelation', 'setDiploRelation', 'hasTreaty', 'normalizeTreatyKind', 'RodzajTraktatu',
      compiled + '\nreturn syncRelationFromDeals;')(
        [], () => refusedRelation, (_a, _b, next) => { refusedRelation = next; }, hasTreaty, normalizeTreatyKind, RodzajTraktatu,
      );
    noDealSync(0, 1);
    assert.equal(refusedRelation.status, 'neutralni', 'refusal/no saved deal does not promote relation to alliance');
  });
  check('wołanie deduplikuje pending i rozwiązane stable ID', () => {
    assert.match(main, /const id = `\$\{warId\}-call-\$\{targetId\}-seat-\$\{allyId\}`;\s*if \(pendingDiplomacyInbox\.some\(p => p\.id === id\) \|\| allianceWarCallHistory\.some\(entry => entry\.id === id\)\) return;/);
  });
  check('seat-aware production function dedupes the same seat but preserves distinct seats', () => {
    const ast = ts.createSourceFile('main.ts', main, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    let node;
    const visit = n => {
      if (ts.isFunctionDeclaration(n) && n.name?.text === 'enqueueAllianceWarCall') node = n;
      ts.forEachChild(n, visit);
    };
    visit(ast);
    assert.ok(node, 'AST found production enqueueAllianceWarCall');
    const js = ts.transpileModule(node.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    const pendingDiplomacyInbox = [];
    const allianceWarCallHistory = [];
    let refreshes = 0;
    const enqueue = new Function('isHuman', 'turn', 'pendingDiplomacyInbox', 'allianceWarCallHistory', 'ownerDiploLabel', 'refreshD1bHud',
      js + '\nreturn enqueueAllianceWarCall;')(
        id => id >= 1 && id <= 3, 18, pendingDiplomacyInbox, allianceWarCallHistory, id => 'seat-' + id, () => { refreshes++; },
      );
    enqueue(1, 2, 3, 3);
    enqueue(1, 2, 3, 3);
    assert.equal(pendingDiplomacyInbox.length, 1, 'same recipient pending ID dedupes');
    const seat1Id = pendingDiplomacyInbox[0].id;
    pendingDiplomacyInbox.length = 0;
    allianceWarCallHistory.push({ id: seat1Id, outcome: 'joined' });
    enqueue(1, 2, 3, 3);
    assert.equal(pendingDiplomacyInbox.length, 0, 'same recipient resolved ID dedupes against history');
    enqueue(2, 2, 3, 3);
    assert.equal(pendingDiplomacyInbox.length, 1, 'different human seat gets an independent call');
    assert.notEqual(pendingDiplomacyInbox[0].id, seat1Id, 'seat suffix distinguishes otherwise identical war/target');
    allianceWarCallHistory.push({ id: 'alliance-war-18-2-3-call-3-seat-3', outcome: 'refused' });
    enqueue(3, 2, 3, 3);
    assert.equal(pendingDiplomacyInbox.length, 1, 'third seat history does not affect the other pending seat');
    assert.equal(refreshes, 2, 'refresh only occurs for the two newly queued seat-specific calls');
  });
  check('odpowiedź ponownie waliduje wojnę i formalny obowiązek', () => {
    const start = main.indexOf('function resolveAllianceWarCall(');
    const body = main.slice(start, start + 2600);
    assert.match(body, /getDiploRelation\(call\.attackerId, call\.victimId\)\.status !== 'wojna'/);
    assert.match(body, /allianceObligationsForWarDeclaration\(activeDeals, call\.attackerId, call\.victimId\)/);
    assert.match(body, /allianceFormalKindBetween\(activeDeals, recipientOwnerId, call\.targetId\)/);
    assert.match(body, /if \(!isMe\(recipientOwnerId\)\) return/);
    assert.match(body, /const recipientOwnerId = call\.recipientOwnerId \?\? ME\(\)/);
    assert.doesNotMatch(body, /isMe\(p\.ownerId\)/);
  });
  check('ludzka decyzja pozostaje bez kary do czasu odpowiedzi', () => {
    const start = main.indexOf('function finalizeAllianceObligationRefusals(');
    const body = main.slice(start, start + 900);
    assert.match(body, /if \(joinedWarOwnerIds\.includes\(allyId\)\) continue;[\s\S]*?if \(isHuman\(allyId\)\) continue;/);
  });
  check('save restore validates calls only after saved treaties are hydrated', () => {
    const dealsAt = main.indexOf('const savedDeals = saved.meta?.diplomacyDeals');
    const validateAt = main.indexOf('const savedAllianceCallHistory', dealsAt);
    assert.ok(dealsAt >= 0 && validateAt > dealsAt);
    const segment = main.slice(validateAt, validateAt + 2600);
    assert.match(segment, /allianceObligationsForWarDeclaration\(activeDeals, call\.attackerId, call\.victimId\)/);
    assert.match(segment, /if \(!liveObligation\) \{\s*pendingDiplomacyInbox\.splice\(pi, 1\);\s*recordAllianceWarCallOutcome\(p\.id, call, 'expired'\);/);
  });
  check('stale call ma trwały wynik expired bez kary', () => {
    const start = main.indexOf('function resolveAllianceWarCall(');
    const body = main.slice(start, start + 2600);
    assert.match(body, /status !== 'wojna'[\s\S]*?recordAllianceWarCallOutcome\(id, call, 'expired'\)/);
    assert.match(main, /if \(!liveObligation\) \{\s*pendingDiplomacyInbox\.splice\(pi, 1\);\s*recordAllianceWarCallOutcome\(p\.id, call, 'expired'\);/);
  });
  console.log(`\n${pass} pass / 0 fail`);
  try { fs.unlinkSync(BUNDLE); fs.unlinkSync(ENTRY); } catch (_) {}
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { for (const f of [BUNDLE, ENTRY]) { try { fs.unlinkSync(f); } catch (_) {} } });
