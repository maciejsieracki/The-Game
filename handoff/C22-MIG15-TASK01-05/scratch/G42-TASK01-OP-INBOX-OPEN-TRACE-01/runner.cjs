'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const INDEX = path.join(ROOT, 'scratch', 'host-task14-cfbe3ae0-02', 'index.html');
const PAIR_RESULT = path.join(ROOT, 'scratch', 'G42-TASK01-OP-PUBLIC-INBOX-PAIR-01', 'RESULT.md');
const INDEX_PIN = { bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' };
const PAIR_RESULT_PIN = { bytes: 2982, sha256: 'abe56174bfe455515eda7edb28b32a0451d25bf4997274d8a2acbd15b183d924' };
const TASK_KEY = 'C22/MIG15/TASK01/G42/OP/INBOX-OPEN-TRACE/01';
const sha256 = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function artifactPin(file, pin) {
  if (!fs.existsSync(file)) throw new Error(`BLOCK: missing exact input ${file}`);
  const got = { path: path.relative(ROOT, file).replaceAll('\\', '/'), bytes: fs.statSync(file).size, sha256: sha256(file) };
  if (pin.bytes && got.bytes !== pin.bytes || pin.sha256 && got.sha256 !== pin.sha256) throw new Error(`BLOCK: input pin mismatch ${JSON.stringify(got)}`);
  return got;
}
function derive(source) {
  const snippets = {
    renderer: source.slice(source.indexOf('function $Tt(n)'), source.indexOf('function evt(n)', source.indexOf('function $Tt(n)'))),
    clickBinding: source.slice(source.indexOf('Wr.querySelectorAll("[data-inbox-open]")'), source.indexOf('Wr.querySelectorAll("[data-negot-act]")', source.indexOf('Wr.querySelectorAll("[data-inbox-open]")'))),
    inboxFilter: source.slice(source.indexOf('pendingInboxOffers:yo.filter'), source.indexOf(',otherRelations:', source.indexOf('pendingInboxOffers:yo.filter'))),
    negotiationBuilder: source.slice(source.indexOf('gQt=function'), source.indexOf(',Ndo=function', source.indexOf('gQt=function'))),
    openHandler: source.slice(source.indexOf('MV=function(d)'), source.indexOf(',Gdo=function', source.indexOf('MV=function(d)'))),
    pairLookup: source.slice(source.indexOf('_Y=function(d)'), source.indexOf(',cE=function', source.indexOf('_Y=function(d)'))),
    idCreation: source.slice(source.indexOf('mqt=function(d,y,D)'), source.indexOf(',zqt=function', source.indexOf('mqt=function(d,y,D)'))),
    trucePairWrite: source.slice(source.indexOf('function iNe(n,e,a,t)'), source.indexOf('const pUn=', source.indexOf('function iNe(n,e,a,t)'))),
    audienceBinding: source.slice(source.lastIndexOf('onOpenPendingInbox:f=>MV(f)'), source.lastIndexOf('onOpenPendingInbox:f=>MV(f)') + 'onOpenPendingInbox:f=>MV(f)'.length),
  };
  const facts = {
    buttonReadsItsRenderedId: snippets.clickBinding.includes('getAttribute("data-inbox-open")'),
    buttonPassesIdToCallback: snippets.clickBinding.includes('sa.onOpenPendingInbox') && snippets.clickBinding.includes('.call(sa,z)'),
    audienceCallbackRoutesToMv: snippets.audienceBinding === 'onOpenPendingInbox:f=>MV(f)',
    mvLooksUpSameIdInInboxQueue: snippets.openHandler.includes('yo.find(S=>S.id===d)'),
    mvValidatesOfferVisibility: snippets.openHandler.includes('!y||!vO(y)'),
    mvChecksTruceMetadataId: snippets.openHandler.includes('S.inboxId!==d'),
    mvOpensDecisionDialog: snippets.openHandler.includes('t8t({id:y.id,civName:y.civName,title:y.civName+": "+WO(y.cmdType),detail:y.reason||WO(y.cmdType)}'),
    mvProvidesSeparateDecisionCallbacks: snippets.openHandler.includes('()=>JDn(y.id,!0,f,x)') && snippets.openHandler.includes('()=>JDn(y.id,!1,f,x)'),
    inboxViewPinsOwnerAndActiveRecipient: snippets.inboxFilter.includes('wn.ownerId===d') && snippets.inboxFilter.includes('gn.fromOwnerId===wn.ownerId') && snippets.inboxFilter.includes('gn.toOwnerId===oe()'),
    inboxViewRequiresTruceOfferAndMatchingMetadata: snippets.inboxFilter.includes('wn.id.startsWith("diplo-truce-end-")') && snippets.inboxFilter.includes('(gn==null?void 0:gn.inboxId)===wn.id'),
    inboxViewEmitsInboxItemId: snippets.inboxFilter.includes('{id:wn.id,civName:wn.civName,detail:wn.reason||WO(wn.cmdType)}'),
    pendingNegotiationsHaveSeparateSource: snippets.negotiationBuilder.includes('XDn(d)') && snippets.negotiationBuilder.includes('{id:x.id,direction:O'),
    negotiationDirectionUsesAwaitingOwner: snippets.negotiationBuilder.includes('ln(x.awaitingOwnerId)?"incoming":"own"'),
    mvStoresIdAndOnlyRegistersResolutionCallbacks: snippets.openHandler.includes('t6=d') && snippets.openHandler.includes('t8t(') && !/(?:^|[,;{}])JDn\(y\.id,!0,f,x\)/.test(snippets.openHandler) && !/(?:^|[,;{}])JDn\(y\.id,!1,f,x\)/.test(snippets.openHandler),
    inboxIdCreatedAsTruceInboxId: snippets.idCreation.includes('const f="diplo-truce-end-"') && snippets.idCreation.includes('yo.push({id:S,ownerId:d') && snippets.idCreation.includes('recipientOwnerId:D'),
    truceMetadataStoresEnqueuedInboxId: snippets.trucePairWrite.includes('M=n.enqueueOffer(s,p,c)') && snippets.trucePairWrite.includes('inboxId:M') && snippets.trucePairWrite.includes('fromOwnerId:s,toOwnerId:c'),
  };
  return { facts, snippets };
}
function contract() {
  const indexPin = artifactPin(INDEX, INDEX_PIN);
  const pairResult = artifactPin(PAIR_RESULT, PAIR_RESULT_PIN);
  const source = fs.readFileSync(INDEX, 'utf8');
  const traced = derive(source);
  const failures = Object.entries(traced.facts).filter(([, value]) => value !== true).map(([name]) => name);
  if (failures.length) throw new Error(`BLOCK: source trace marker(s) absent or changed: ${failures.join(', ')}`);
  const substitutionCases = [
    ['frozen-source-positive', source, true],
    ['broken-click-callback', source.replace('sa.onOpenPendingInbox', 'sa.onDifferentCallback'), false],
    ['broken-active-recipient-filter', source.replace('gn.toOwnerId===oe()', 'gn.toOwnerId===d'), false],
    ['broken-metadata-id-join', source.replace('(gn==null?void 0:gn.inboxId)===wn.id', '(gn==null?void 0:gn.inboxId)!==wn.id'), false],
    ['decision-resolver-in-open-path', source.replace('t8t({id:y.id', 'JDn(y.id,!0,f,x),t8t({id:y.id'), false],
  ].map(([name, candidate, expected]) => {
    const facts = derive(candidate).facts;
    const actual = Object.values(facts).every(Boolean);
    return { name, expected, actual, pass: actual === expected };
  });
  if (substitutionCases.some(c => !c.pass)) throw new Error(`FAIL: source substitution checks ${JSON.stringify(substitutionCases)}`);
  const excerpts = {};
  for (const [name, raw] of Object.entries(traced.snippets)) {
    if (name === 'negotiationBuilder') {
      const start = raw.indexOf('gQt=function');
      const ret = raw.indexOf('{id:x.id,direction:O', start);
      excerpts[name] = [raw.slice(start, start + 470), raw.slice(Math.max(start, ret - 100), ret + 165)];
    } else excerpts[name] = raw.slice(0, 1150);
  }
  return { indexPin, pairResult, facts: traced.facts, excerpts, substitutionCases };
}

if (process.argv[2] !== '--contract-check') {
  process.stderr.write('usage: node runner.cjs --contract-check\n'); process.exitCode = 2;
} else {
  try {
    const result = contract();
    process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: 'OFFLINE_TRACE_OK', runtime: 'NOT_RUN', result, productClaim: false }, null, 2) + '\n');
  } catch (error) {
    process.stderr.write(`${error.message || error}\n`); process.exitCode = 2;
  }
}
