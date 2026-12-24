// Testy jednostkowe src/viewRefresh.ts (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW): blokada ekranu startowego i zachowanie
// przewinięcia/fokusu przy przerysowaniu, które przebudowuje DOM.
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createStartScreenLock, keepViewState } from './viewRefresh.ts';

const setup = (html) => {
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`);
  return dom.window.document;
};

/** Przebudowa jak armyListHud.render: kontener czyszczony i budowany od nowa (nowe węzły, ta sama struktura). */
function rebuild(root) {
  root.innerHTML = '';
  const scroll = root.ownerDocument.createElement('div');
  scroll.className = 'sl-scroll';
  for (let i = 0; i < 3; i += 1) {
    const row = root.ownerDocument.createElement('div');
    row.className = 'sl-item';
    row.tabIndex = 0;
    row.textContent = `wiersz ${i}`;
    scroll.append(row);
  }
  root.append(scroll);
}

test('the lock sets and removes inert on the start screen and is idempotent', () => {
  const doc = setup('<section id="s"><button>x</button></section>');
  const shell = doc.getElementById('s');
  const lock = createStartScreenLock(shell);
  assert.equal(lock.isLocked(), false);
  lock.lock();
  lock.lock();
  assert.equal(shell.hasAttribute('inert'), true);
  assert.equal(lock.isLocked(), true);
  lock.unlock();
  lock.unlock();
  assert.equal(shell.hasAttribute('inert'), false);
});

test('keepViewState restores the scroll of nested containers and the focused row after a rebuild', () => {
  const doc = setup('<div id="root"></div>');
  const root = doc.getElementById('root');
  rebuild(root);
  root.querySelector('.sl-scroll').scrollTop = 120;
  root.querySelectorAll('.sl-item')[2].focus();

  keepViewState(root, () => rebuild(root));

  assert.equal(root.querySelector('.sl-scroll').scrollTop, 120);
  assert.equal(doc.activeElement, root.querySelectorAll('.sl-item')[2]);
  assert.equal(doc.activeElement.textContent, 'wiersz 2');
});

test('keepViewState keeps focus outside the root and leaves it alone', () => {
  const doc = setup('<button id="out">o</button><div id="root"></div>');
  const root = doc.getElementById('root');
  rebuild(root);
  doc.getElementById('out').focus();

  keepViewState(root, () => rebuild(root));

  assert.equal(doc.activeElement, doc.getElementById('out'));
});

test('keepViewState without a root only redraws', () => {
  let calls = 0;
  keepViewState(null, () => { calls += 1; });
  assert.equal(calls, 1);
});

test('keepViewState does not fail when the focused row disappears', () => {
  const doc = setup('<div id="root"></div>');
  const root = doc.getElementById('root');
  rebuild(root);
  root.querySelectorAll('.sl-item')[2].focus();

  keepViewState(root, () => { root.innerHTML = '<p>brak</p>'; });

  assert.equal(doc.activeElement, doc.body);
});
