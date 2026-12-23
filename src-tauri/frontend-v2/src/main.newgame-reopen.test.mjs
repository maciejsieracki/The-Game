// Zmienna `flow` w main.ts (kreator nowej gry) po błędzie otwarcia i startu (R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223).
// Błąd `showNewGameFlow` po przypisaniu `flow` zostawiał `flow` ustawione, więc `if (flow) return;` blokował każde
// kolejne kliknięcie „Nowa gra”. Test używa prawdziwego src/main.ts (bundle + jsdom); atrapa jest tylko w kreatorze.
import assert from 'node:assert/strict';
import test from 'node:test';
import { bootMain, openWizard, waitStartScreen } from './viewRefresh.fixture.mjs';

const newGameButton = (app) => app.$$('button').find((b) => b.textContent === 'Nowa gra' || b.textContent === 'New game');

for (const showFails of ['before-dom', 'after-dom']) {
  test(`a wizard that fails to open (${showFails} the overlay) leaves the start screen usable and reopens`, async () => {
    const app = await bootMain({ showFails });
    test.after(() => app.cleanup());
    await waitStartScreen(app);
    const shell = app.$('#app > section');

    newGameButton(app).click();
    await app.until('open failure reported', () => app.W.document.body.textContent.includes('harness: showNewGameFlow nieudany'));
    assert.ok(!app.flow(), 'kreator nie został otwarty');
    assert.equal(shell.hasAttribute('inert'), false, 'po błędzie otwarcia ekran startowy nie jest zablokowany');
    assert.equal(newGameButton(app).disabled, false, 'po błędzie otwarcia przycisk „Nowa gra” jest odblokowany');
    const overlay = app.W.document.querySelector('.civ-newgame');
    assert.notEqual(overlay?.style.display, 'flex', 'częściowo zbudowana nakładka nie zasłania ekranu');

    newGameButton(app).click();
    await app.until('wizard reopened', () => app.flow());
    assert.equal(globalThis.__showCalls, 2, 'drugie kliknięcie otwiera kreator (drugie wywołanie showNewGameFlow)');
  });
}

test('two quick clicks on „Nowa gra” open one wizard', async () => {
  const app = await bootMain();
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  const button = newGameButton(app);
  button.click();
  button.dispatchEvent(new app.W.MouseEvent('click', { bubbles: true }));
  await app.until('wizard opened', () => app.flow());
  await app.tick();
  await app.tick();
  assert.equal(globalThis.__showCalls, 1, 'podwójne kliknięcie otwiera jeden kreator');
});

test('cancelling the wizard releases the start screen and the wizard reopens', async () => {
  const app = await bootMain();
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  const shell = app.$('#app > section');
  await openWizard(app);
  app.flow().onCancel();
  assert.equal(app.flow(), null, 'anulowanie zamyka kreator');
  assert.equal(shell.hasAttribute('inert'), false, 'anulowanie zdejmuje blokadę');
  assert.equal(newGameButton(app).disabled, false, 'anulowanie odblokowuje przycisk');

  newGameButton(app).click();
  await app.until('wizard reopened after cancel', () => app.flow());
  assert.equal(globalThis.__showCalls, 2);
});

test('a failed session creation shows the error view and drops the wizard reference', async () => {
  const app = await bootMain({ failCreate: true });
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  await openWizard(app);
  await app.flow().onStart({ civId: 'grecja' });
  await app.until('error view', () => app.$('#app > h1') && !app.$('[data-testid="language-select"]'));
  assert.equal(app.W.document.querySelectorAll('[inert]').length, 0, 'po błędzie tworzenia nic nie zostaje zablokowane');
  assert.equal(app.flow(), null, 'kreator został zamknięty');
});
