// Ścieżka błędu startu w main.ts (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW, K3, wariant B): gdy render sesji się nie
// powiedzie, kreator zostaje zamknięty, a blokada ekranu startowego zdjęta. Osobny plik: błąd zastępuje cały widok,
// więc nie da się go zmieszać z testami sesji w main.viewRefresh.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { bootMain, openWizard, waitStartScreen } from './viewRefresh.fixture.mjs';

test('a failed session start releases the start-screen lock and closes the wizard', async () => {
  const app = await bootMain({ failRender: true });
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  const shell = app.$('#app > section');
  await openWizard(app);
  assert.equal(shell.hasAttribute('inert'), true, 'przy otwartym kreatorze ekran startowy jest zablokowany');

  await app.flow().onStart({ civId: 'grecja' });
  await app.until('error view', () => app.$('#app > h1') && !app.$('[data-testid="language-select"]'));
  assert.equal(app.W.document.querySelectorAll('[inert]').length, 0, 'po błędzie nic nie zostaje zablokowane');
  assert.equal(app.flow(), null, 'kreator został zamknięty');
});
