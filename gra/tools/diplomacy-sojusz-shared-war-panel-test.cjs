'use strict';
// R-WEB-DIPLO-SOJUSZ-Q1: live shared-war alliance preview uses the same evaluator
// as submission, while keeping the displayed PN amount separate.
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const root = path.resolve(__dirname, '..');
const entrySource = `
export { evaluateProposal } from './game/diplomacy-proposals';
export { setSharedWarWarProvider, importSharedWarEpisodes } from './game/diplomacy-shared-war-proposal';
export { renderPnBalancePanelForTreaty } from './ui/diplomacyAcceptanceBalance';
export { showTradeBasketModal, hideTradeBasketModal } from './ui/diplomacyTradeBasket';
export { proposalActionIdFromPayload } from './ui/diplomacyNegotiationModal';
`;

const stubs = {
  name: 'diplomacy-preview-stubs',
  setup(build) {
    build.onResolve({ filter: /leaderPortraits$/ }, () => ({ path: 'leaders', namespace: 'dpreview' }));
    build.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: 'brand', namespace: 'dpreview' }));
    build.onLoad({ filter: /.*/, namespace: 'dpreview' }, (args) => ({
      loader: 'js',
      contents: args.path === 'leaders'
        ? 'export const leaderPortraitUrl=()=>null; export const leaderName=()=>null; export const leaderNameFromPool=()=>null; export const civDisplayNameFromKey=()=>null; export const civCardDisplayName=(x)=>x; export const civIconIdFromCivLabel=()=>null;'
        : 'export const brandIconSvg=()=>""; export const mapResourceIconSvg=()=>""; export const improvementIconSvg=()=>""; export const terrainIconSvg=()=>""; export const buildingIconSvg=()=>""; export const unitIconSvg=()=>""; export const civIconSvg=()=>""; export const epochIconSvg=()=>""; export const settingIconSvg=()=>""; export const brandMenuComponentsCss=()=>""; export const menuIconSvg=()=>""; export const brandMenuEmblemSvg=()=>""; export const newGameIntroEmblemSvg=()=>""; export const brandMotionCss=()=>""; export const brandMenuBackgroundCss=()=>""; export const svgThumbHtml=()=>"";',
    }));
  },
};

 (async () => {
try {
  const built = await esbuild.build({
    stdin: { contents: entrySource, sourcefile: 'sojusz-shared-war-panel-entry.ts', resolveDir: path.join(root, 'src'), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false,
    absWorkingDir: root, logLevel: 'silent', loader: { '.json': 'json', '.svg': 'text', '.css': 'text' }, plugins: [stubs],
  });
  const moduleObject = { exports: {} };
  new Function('module', 'exports', 'require', built.outputFiles[0].text)(moduleObject, moduleObject.exports, require);
  const R = moduleObject.exports;
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
  global.document = dom.window.document;
  global.window = dom.window;
  global.HTMLElement = dom.window.HTMLElement;
  global.Element = dom.window.Element;
  global.HTMLInputElement = dom.window.HTMLInputElement;
  global.HTMLSelectElement = dom.window.HTMLSelectElement;
  const wars = new Set(['1:3', '2:3']);
  R.setSharedWarWarProvider((a, x) => wars.has(`${a}:${x}`) || wars.has(`${x}:${a}`));
  R.importSharedWarEpisodes(['1-2-x3-t60']);
  const proposal = { actionId: 'sojusz_pelny', proposerOwnerId: 1, responderOwnerId: 2, payload: { allianceKind: 'pelny' } };
  const evalFor = (civ, uiPayload, trust = 90, respect = 25) => R.evaluateProposal({
    ...proposal,
    actionId: R.proposalActionIdFromPayload(uiPayload ?? { actionId: '3', allianceKind: 'pelny' }),
    payload: { allianceKind: uiPayload?.allianceKind ?? 'pelny' },
  }, {
    relation: { status: 'pokoj', zaufanie: trust, respekt: respect }, stanWojny: false, turn: 60,
    proposerRespekt: 50, responderRespekt: 50, militaryRatio: 1, respektWzgledny: 0.5,
    proposerWiarygodnosc: 100, activeDeals: [], responderPlayer: { typCywilizacji: civ },
  });
  const egypt = evalFor('egipt');
  const zulu = evalFor('zulusi');
  const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
  assert(egypt.accepted === true, `Egypt shared-war control should pass: ${JSON.stringify(egypt)}`);
  assert(zulu.accepted === false && /0\.34.*0\.54/.test(zulu.reason), `Zulu willingness control should refuse: ${JSON.stringify(zulu)}`);
  const trustRefusal = evalFor('egipt', undefined, 60, 80);
  assert(trustRefusal.accepted === false && /podczas wspólnej wojny wymaga Zaufania 90/.test(trustRefusal.reason), `shared-war low-trust reason should omit the waived relation requirement: ${JSON.stringify(trustRefusal)}`);
  const dualRefusal = evalFor('egipt', undefined, 60, 55);
  assert(dualRefusal.accepted === false && /wymaga Relacji 130 i Zaufania 90/.test(dualRefusal.reason)
    && /masz Relację 115 i Zaufanie 60/.test(dualRefusal.reason), `shared-war low-trust plus low-relation refusal must expose both active thresholds: ${JSON.stringify(dualRefusal)}`);
  R.importSharedWarEpisodes([]);
  const ordinaryRelationRefusal = evalFor('egipt', undefined, 90, 25);
  assert(ordinaryRelationRefusal.accepted === false && /wymaga Relacji 130 i Zaufania 90/.test(ordinaryRelationRefusal.reason), `ordinary alliance relation refusal remains explicit: ${JSON.stringify(ordinaryRelationRefusal)}`);
  R.importSharedWarEpisodes(['1-2-x3-t60']);

  const render = (preview) => R.renderPnBalancePanelForTreaty(
    200, 20, 0, 115, 'Sojusz wojskowy', 130, 'Traktat', 200, 200, preview,
  );
  // Before-fix control: local renderer contradicted the real shared-war decision.
  const before = render(undefined);
  assert(before.includes('Relacja 115') && before.includes('da-pn-balance-bar no'), 'pre-fix control must show the false relation block');
  // After-fix: same exact evaluator response drives status and explanation; +20 PN remains visible.
  const afterEgypt = render(egypt);
  assert(afterEgypt.includes('da-pn-balance-bar ok'), 'accepted shared-war alliance must render accepted status');
  assert(afterEgypt.includes('Partner zaakceptuje tę propozycję'), 'accepted preview wording must be explicit');
  assert(afterEgypt.includes('+20') && !afterEgypt.includes('Relacja 115'), 'PN amount remains visible without false relation veto');
  const afterZulu = render(zulu);
  assert(afterZulu.includes('da-pn-balance-bar no'), 'Zulu refusal remains a refusal');
  assert(afterZulu.includes('Brak gotowości do sojuszu') && afterZulu.includes('0.34') && afterZulu.includes('0.54'), 'real AI refusal reason must be shown');
  assert(afterZulu.includes('da-pn-bal-num pos') && afterZulu.includes('+20'), 'positive PN must remain visible alongside refusal');
  assert(!afterZulu.includes('Partner zaakceptuje') && !afterZulu.includes('Nadwyżka 20 PW'), 'refusal must not carry a positive verdict');
  // Renderer escapes the live reason before putting it into markup.
  const escaped = render({ accepted: false, reason: '<img src=x onerror=alert(1)>' });
  assert(!escaped.includes('<img src=x') && escaped.includes('&lt;img'), 'preview reason must remain escaped');

  // Full treaty-modal render calls the configured preview with the exact outgoing UI payload.
  function renderModal(civId, civLabel) {
    let seenPayload;
    let seenResult;
    const previewNegotiation = (payload) => {
      seenPayload = payload;
      assert(payload.actionId === '3', 'modal callback must receive UI action 3');
      seenResult = evalFor(civId, payload);
      return seenResult;
    };
    R.showTradeBasketModal('treaty', { id: '3', label: 'Sojusz wojskowy', enabled: true }, {
      civName: civLabel, relacjaTotal: 115, progHandelRelacja: 0, progDarRelacja: 0,
      previewNegotiation,
    }, () => {}, () => {});
    const html = document.querySelector('.civ-diplo-basket')?.innerHTML ?? '';
    R.hideTradeBasketModal();
    return { html, seenPayload, seenResult };
  }
  const modalEgypt = renderModal('egipt', 'Egipt');
  assert(modalEgypt.seenPayload?.actionId === '3' && modalEgypt.seenPayload?.allianceKind === 'pelny', 'modal must pass exact UI alliance payload');
  assert(modalEgypt.html.includes('Partner zaakceptuje tę propozycję') && modalEgypt.html.includes('da-pn-balance-bar ok'), 'modal must show live shared-war acceptance');
  const modalZulu = renderModal('zulusi', 'Zulusi');
  assert(modalZulu.seenPayload?.actionId === '3' && modalZulu.html.includes('Brak gotowości do sojuszu'), `modal must show live AI willingness refusal; payload=${JSON.stringify(modalZulu.seenPayload)} result=${JSON.stringify(modalZulu.seenResult)} panel=${modalZulu.html.match(/<div class="da-pn-balance-bar[\s\S]{0,900}/)?.[0]}`);
  console.log('diplomacy-sojusz-shared-war-panel-test: 16 pass / 0 fail');
} finally {
  // All compilation is `write:false`; this test creates or removes no files.
}
})().catch((err) => { console.error(err); process.exitCode = 1; });
