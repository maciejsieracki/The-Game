'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const localModules = path.resolve(__dirname, '..', 'node_modules');
const nodeModules = fs.existsSync(localModules)
  ? localModules
  : path.resolve(__dirname, '../../../../work/growth-F1015/gra/node_modules');
const esbuild = require(path.join(nodeModules, 'esbuild'));
const { JSDOM } = require(path.join(nodeModules, 'jsdom'));

const bundle = path.join(__dirname, '.alliance-conflict-ui-bundle.cjs');
esbuild.buildSync({
  entryPoints: [path.join(__dirname, '../src/ui/allianceConflictChooser.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: bundle,
  logLevel: 'silent',
});
const ui = require(bundle);
let assertions = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  assertions++;
}
function makeSnapshot({ ownerId = 1, activePartners, wars, offer, warRevision = 1 }) {
  return { ownerId, activePartners, wars, ...(offer ? { offer } : {}), warRevision };
}
function makeRoot() {
  const dom = new JSDOM('<!doctype html><main id="root"></main>');
  return { dom, root: dom.window.document.getElementById('root') };
}
function choose(dialog, index = 0) {
  const radio = dialog.querySelectorAll('input[type="radio"]')[index];
  assert.ok(radio, `radio choice ${index} exists`);
  radio.click();
  return radio;
}
async function flush() {
  await new Promise(resolve => setImmediate(resolve));
}

(async () => {
  const partners = [
    { ownerId: 10, kind: 'sojusz_pelny' },
    { ownerId: 20, kind: 'sojusz_defensywny' },
  ];
  const wars = [{ attackerId: 10, victimId: 20 }];
  const names = new Map([[10, 'Ateny'], [20, 'Rzym'], [30, 'Kartagina']]);

  // Mandatory conflict: accessible, explicit, no accidental dismissal or early commit.
  {
    const { dom, root } = makeRoot();
    const snapshot = makeSnapshot({ activePartners: partners, wars });
    const commits = [];
    const chooser = ui.showAllianceConflictChooser({
      root,
      getSnapshot: () => snapshot,
      getActiveHumanOwnerId: () => snapshot.ownerId,
      describeOwner: id => names.get(id) ?? `Gracz ${id}`,
      pageSize: 1,
      onCommit: choice => commits.push(choice),
    });
    ok(chooser.element.getAttribute('role') === 'dialog', 'dialog role is exposed');
    ok(chooser.element.getAttribute('aria-modal') === 'true', 'dialog is announced modal');
    ok(dom.window.document.getElementById('civ-alliance-conflict-styles') !== null, 'game palette and modal layout are installed');
    ok(chooser.element.textContent.includes('Wybierz obowiązkowy wariant'), 'mandatory choice is identified');
    ok(chooser.element.textContent.includes('Ateny zaatakował Rzym'), 'actual war direction is shown');
    const confirm = chooser.element.querySelector('[data-role="confirm-choice"]');
    ok(confirm.disabled, 'confirm remains disabled before selection');
    chooser.element.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    ok(root.contains(chooser.element), 'Escape does not close a mandatory choice');
    ok(commits.length === 0, 'Escape does not invoke commit');
    ok(chooser.element.textContent.includes('Wybór jest obowiązkowy'), 'Escape explains required selection');
    ok(chooser.element.querySelector('[data-choice-count]').getAttribute('data-choice-count') === '1', 'first lazy page contains one option');
    ok(chooser.element.querySelector('[data-has-more]').getAttribute('data-has-more') === 'true', 'unread variants stay lazy');
    chooser.element.querySelector('.civ-alliance-conflict-more').click();
    ok(chooser.element.querySelector('[data-choice-count]').getAttribute('data-choice-count') === '2', 'more button yields one next option');
    ok(chooser.element.textContent.includes('Rzym (obronny) został zaatakowany Ateny. Musisz wypowiedzieć wojnę.'), 'retained defender shows its required war obligation');
    const selected = choose(chooser.element, 0);
    ok(!confirm.disabled, 'native radio selection enables confirmation');
    ok(selected.parentElement.textContent.includes('Bez kary za wybór'), 'forced break warns that no choice penalty applies');
    chooser.close();
    ok(!root.contains(chooser.element), 'external close removes the chooser');
    dom.window.close();
  }

  // Revalidation uses a fresh snapshot and seat identity before calling the mutation callback.
  {
    const { dom, root } = makeRoot();
    let activeOwnerId = 1;
    let revision = 1;
    const commits = [];
    const chooser = ui.showAllianceConflictChooser({
      root,
      getSnapshot: () => makeSnapshot({ activePartners: partners, wars, warRevision: revision }),
      getActiveHumanOwnerId: () => activeOwnerId,
      onCommit: choice => commits.push(choice),
    });
    choose(chooser.element);
    revision = 2;
    chooser.element.querySelector('[data-role="confirm-choice"]').click();
    await flush();
    ok(commits.length === 0, 'changed war revision blocks stale commit');
    ok(chooser.element.textContent.includes('stan wojen się zmienił'), 'stale choice explains why it was rejected');
    ok(chooser.element.querySelector('[data-role="confirm-choice"]').disabled, 'stale refresh requires a new selection');
    activeOwnerId = 2;
    choose(chooser.element);
    chooser.element.querySelector('[data-role="confirm-choice"]').click();
    await flush();
    ok(commits.length === 0, 'active seat mismatch blocks commit');
    ok(chooser.element.textContent.includes('Aktywny fotel'), 'seat mismatch refresh is announced');
    chooser.close();
    dom.window.close();
  }

  // Offers include explicit accept and decline paths, and standard break consequences are visible.
  {
    const { dom, root } = makeRoot();
    const offerSnapshot = makeSnapshot({
      activePartners: partners,
      wars: [],
      offer: { ownerId: 30, kind: 'sojusz_pelny', offerId: 'offer-keep' },
    });
    const commits = [];
    const chooser = ui.showAllianceConflictChooser({
      root,
      getSnapshot: () => offerSnapshot,
      getActiveHumanOwnerId: () => offerSnapshot.ownerId,
      onCommit: choice => commits.push(choice),
    });
    const declineRadio = [...chooser.element.querySelectorAll('input[type="radio"]')]
      .find(radio => radio.parentElement.textContent.includes('Odrzuć nową ofertę'));
    assert.ok(declineRadio, 'decline offer path is explicitly available');
    assertions++;
    declineRadio.click();
    chooser.element.querySelector('[data-role="confirm-choice"]').click();
    await flush();
    ok(commits.length === 1 && commits[0].mode === 'decline-offer', 'validated decline-offer reaches callback');
    ok(commits[0].droppedOwnerIds.length === 0, 'rejecting a compatible offer leaves old alliances active');
    dom.window.close();
  }

  // Offers include explicit accept and decline paths, and standard break consequences are visible.
  {
    const { dom, root } = makeRoot();
    let offerSnapshot = makeSnapshot({
      activePartners: partners,
      wars,
      offer: { ownerId: 30, kind: 'sojusz_pelny', offerId: 'offer-conflict' },
    });
    const commits = [];
    const chooser = ui.showAllianceConflictChooser({
      root,
      getSnapshot: () => offerSnapshot,
      getActiveHumanOwnerId: () => offerSnapshot.ownerId,
      describeOwner: id => names.get(id) ?? `Gracz ${id}`,
      pageSize: 20,
      onCommit: choice => commits.push(choice),
    });
    const text = chooser.element.textContent;
    ok(text.includes('Nowa oferta sojuszu'), 'offer is distinguished from mandatory conflict');
    ok(text.includes('Wybierz ofertę lub jej odrzucenie'), 'offer can be explicitly accepted or declined');
    const radios = [...chooser.element.querySelectorAll('input[type="radio"]')];
    ok(radios.length >= 4, 'both offer outcomes and conflict alternatives are presented');
    ok(chooser.element.textContent.includes('Standardowe konsekwencje zerwania'), 'voluntary break consequences are shown');
    const acceptRadio = radios.find(radio => radio.parentElement.textContent.includes('Przyjmij ofertę od Kartagina'));
    assert.ok(acceptRadio, 'an accept offer choice is available');
    assertions++;
    acceptRadio.click();
    offerSnapshot = makeSnapshot({
      activePartners: partners,
      wars,
      offer: { ownerId: 30, kind: 'sojusz_pelny', offerId: 'offer-reissued' },
    });
    chooser.element.querySelector('[data-role="confirm-choice"]').click();
    await flush();
    ok(commits.length === 0, 'a reissued offer with same partner and kind blocks the stale choice');
    ok(chooser.element.textContent.includes('stan wojen się zmienił'), 'reissued offer asks for fresh review');
    const refreshedAccept = [...chooser.element.querySelectorAll('input[type="radio"]')]
      .find(radio => radio.parentElement.textContent.includes('Przyjmij ofertę od Kartagina'));
    assert.ok(refreshedAccept, 'fresh offer choice is available after revalidation');
    assertions++;
    refreshedAccept.click();
    chooser.element.querySelector('[data-role="confirm-choice"]').click();
    await flush();
    ok(commits.length === 1 && commits[0].mode === 'accept-offer', 'validated accept-offer reaches callback');
    ok(commits[0].breakConsequence === 'standard', 'callback receives standard break consequence');
    ok(!root.contains(chooser.element), 'successful callback closes the chooser');
    dom.window.close();
  }

  console.log(`PASS alliance-conflict-ui: ${assertions} assertions; required choice, offers, laziness, seat/revision revalidation, keyboard`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  try { require('node:fs').unlinkSync(bundle); } catch {}
});
