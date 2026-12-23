// Zmienna `flow` w main.ts (kreator nowej gry) po błędzie otwarcia i startu (R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223).
// Błąd `showNewGameFlow` po przypisaniu `flow` zostawiał `flow` ustawione, więc `if (flow) return;` blokował każde
// kolejne kliknięcie „Nowa gra”. Test używa prawdziwego src/main.ts (bundle + jsdom); atrapa jest tylko w kreatorze.
import assert from 'node:assert/strict';
import test from 'node:test';
import { bootMain, openWizard, waitStartScreen } from './viewRefresh.fixture.mjs';

const newGameButton = (app) => app.$$('button').find((b) => b.textContent === 'Nowa gra' || b.textContent === 'New game');

// Ścieżka „otwarcie nieudane”: `hideFails` = także `hideNewGameFlow` rzuca; wtedy catch startButton ukrywa nakładkę bezpośrednio.
async function failedOpenThenReopen({ showFails, hideFails }) {
  const app = await bootMain({ showFails, hideFails });
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  const shell = app.$('#app > section');

  newGameButton(app).click();
  await app.until('open failure reported', () => app.W.document.body.textContent.includes('harness: showNewGameFlow nieudany'));
  assert.ok(!app.flow(), 'kreator nie został otwarty');
  assert.equal(shell.hasAttribute('inert'), false, 'po błędzie otwarcia ekran startowy nie jest zablokowany');
  assert.equal(newGameButton(app).disabled, false, 'po błędzie otwarcia przycisk „Nowa gra” jest odblokowany');
  // K1: po błędzie nakładka nie zostaje w DOM z display:flex, także gdy `hideNewGameFlow` też rzuca (catch startButton
  // ukrywa ją bezpośrednio). Brak nakładki (błąd przed jej dodaniem) też jest poprawny.
  const overlay = app.W.document.querySelector('.civ-newgame');
  assert.ok(overlay === null || overlay.style.display === 'none', `po błędzie nakładka jest ukryta (hideFails=${hideFails})`);

  // Drugi klik: guard nie blokuje, startButton wchodzi ponownie (przycisk zablokowany na czas otwierania, sync).
  newGameButton(app).click();
  assert.equal(newGameButton(app).disabled, true, 'drugi klik wchodzi w otwieranie (guard nie blokuje)');
  await app.until('wizard reopened', () => app.flow());
  assert.equal(globalThis.__showCalls, 2, 'drugie kliknięcie otwiera kreator (drugie wywołanie showNewGameFlow)');
}

for (const showFails of ['before-dom', 'after-dom']) {
  test(`a wizard that fails to open (${showFails} the overlay) leaves the start screen usable and reopens`, async () => {
    await failedOpenThenReopen({ showFails, hideFails: false });
  });
  // Mutacja: usunięcie try/catch wokół `partial?.hideNewGameFlow()` w main.ts zostawia `inert` i `disabled` — test czerwony.
  test(`a wizard that fails to open (${showFails} the overlay) and whose hide also fails still reopens`, async () => {
    await failedOpenThenReopen({ showFails, hideFails: true });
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

// Start porzucony (K2): kreator anulowany, gdy `create_session` jest w locie. Silnik dokańcza sesję, UI jej nie
// prezentuje (onStart: `attempt !== latestStartAttempt` → return). Po anulowaniu start nie jest już blokowany przez
// `startSubmitted` w kreatorze (newGameFlow.ts:2449-2452 blokuje tylko przycisk startu), więc ścieżka jest osiągalna.
test('cancelling while the session is being created drops the start: no error view, the wizard reopens', async () => {
  const app = await bootMain({ deferCreate: true });
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  const shell = app.$('#app > section');
  await openWizard(app);

  const started = app.flow().onStart({ civId: 'grecja' });
  await app.until('create_session in flight', () => app.createPending());
  app.flow().onCancel();
  assert.equal(app.flow(), null, 'anulowanie zamyka kreator w trakcie CreateSession');
  assert.equal(shell.hasAttribute('inert'), false, 'anulowanie zdejmuje blokadę w trakcie CreateSession');
  assert.equal(newGameButton(app).disabled, false, 'anulowanie odblokowuje przycisk w trakcie CreateSession');

  // Odpowiedź silnika wraca po anulowaniu: sesja w silniku już istnieje (generacja 1), UI ją porzuca.
  app.releaseCreate();
  await started;
  await app.tick();
  assert.equal(app.state.generation, 1, 'silnik utworzył sesję mimo anulowania (osierocona w UI)');
  assert.equal(app.$('#app > h1'), null, 'po porzuconym starcie nie ma ekranu błędu');
  assert.equal(app.$('#app > section'), shell, 'ekran startowy zostaje');
  assert.equal(app.calls.filter((c) => c === 'render_session').length, 1, 'render porzuconej sesji wykonany, wynik odrzucony');
  assert.equal(shell.hasAttribute('inert'), false, 'po porzuconym starcie nic nie jest zablokowane');
  assert.equal(newGameButton(app).disabled, false, 'po porzuconym starcie przycisk odblokowany');
  assert.ok(app.W.document.body.textContent.includes('Kreator zamknięty. Brak nowej sesji.'), 'komunikat o zamknięciu zostaje');

  newGameButton(app).click();
  await app.until('wizard reopened after abandoned start', () => app.flow());
  assert.equal(globalThis.__showCalls, 2, 'kolejne otwarcie działa po porzuconym starcie');
});

// Start porzucony z błędem (K2): kreator anulowany w trakcie CreateSession, a potem start kończy się błędem (render_session
// albo samo create_session). Catch w onStart zna już nowszą próbę (`attempt !== latestStartAttempt`), więc nie pokazuje ekranu
// błędu i nie rusza ekranu startowego. Mutacja usunięcia tego sprawdzenia w catch → test czerwony (ekran błędu po anulowaniu).
for (const failure of [{ failRender: true }, { deferCreateFails: true }]) {
  const label = Object.keys(failure)[0];
  test(`cancelling while the session is being created, then ${label} → no error view, the wizard reopens`, async () => {
    const app = await bootMain({ deferCreate: true, ...failure });
    test.after(() => app.cleanup());
    await waitStartScreen(app);
    const shell = app.$('#app > section');
    await openWizard(app);

    const started = app.flow().onStart({ civId: 'grecja' });
    await app.until('create_session in flight', () => app.createPending());
    app.flow().onCancel();
    assert.equal(app.flow(), null, 'anulowanie zamyka kreator w trakcie CreateSession');

    app.releaseCreate();
    await started;
    await app.tick();
    assert.equal(app.$('#app > h1'), null, 'po porzuconym błędzie startu nie ma ekranu błędu');
    assert.equal(app.$('#app > section'), shell, 'ekran startowy zostaje');
    assert.equal(shell.hasAttribute('inert'), false, 'po porzuconym błędzie startu nic nie jest zablokowane');
    assert.equal(newGameButton(app).disabled, false, 'po porzuconym błędzie startu przycisk odblokowany');
    assert.equal(app.flow(), null, 'po porzuconym błędzie kreator nie jest otwarty');

    newGameButton(app).click();
    await app.until('wizard reopened after abandoned failed start', () => app.flow());
    assert.equal(globalThis.__showCalls, 2, 'kolejne otwarcie działa po porzuconym błędzie startu');
  });
}

// Błąd importu modułu kreatora (K2): `await import(...)` odrzuca. Przycisk ma się odblokować, a kolejny klik ponawia
// import (startButton wchodzi ponownie). Moduł rzucający przy ewaluacji daje błąd także przy ponownym imporcie
// (ESM cache błędu), więc drugi klik kończy się tym samym komunikatem — test sprawdza wejście w ścieżkę, nie sukces.
test('a wizard module that fails to load releases the start screen and the next click retries the import', async () => {
  const app = await bootMain({ importFails: true });
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  const shell = app.$('#app > section');
  const button = newGameButton(app);

  button.click();
  assert.equal(button.disabled, true, 'klik wchodzi w otwieranie (przycisk zablokowany na czas importu)');
  await app.until('import failure reported', () => app.W.document.body.textContent.includes('harness: import modułu kreatora nieudany'));
  assert.ok(!app.flow(), 'kreator nie został otwarty');
  assert.equal(shell.hasAttribute('inert'), false, 'po błędzie importu ekran startowy nie jest zablokowany');
  assert.equal(newGameButton(app).disabled, false, 'po błędzie importu przycisk jest odblokowany');

  newGameButton(app).click();
  assert.equal(newGameButton(app).disabled, true, 'kolejny klik ponawia import (nie blokuje go guard)');
  await app.until('second import attempt finished', () => !newGameButton(app).disabled);
  assert.ok(!app.flow(), 'kreator nadal nie otwarty');
  assert.equal(shell.hasAttribute('inert'), false, 'po ponowionym imporcie nic nie jest zablokowane');
});

// Ekran błędu tworzenia sesji. Zamknięcie kreatora (hideNewGameFlow) jest obserwowalne; zerowanie zmiennej `flow`
// w onStart (main.ts, po sukcesie i po błędzie) nie jest: przycisk „Nowa gra” znika z DOM, a `flow` nie ma innego
// czytelnika, więc mutacje tych linii przechodzą. Brak przycisku na ekranie błędu = brak drogi powrotu bez
// przeładowania (decyzja właściciela; treść ekranu nie jest zmieniana).
test('a failed session creation shows the error view, closes the wizard and leaves nothing inert', async () => {
  const app = await bootMain({ failCreate: true });
  test.after(() => app.cleanup());
  await waitStartScreen(app);
  await openWizard(app);
  await app.flow().onStart({ civId: 'grecja' });
  await app.until('error view', () => app.$('#app > h1') && !app.$('[data-testid="language-select"]'));
  assert.equal(app.W.document.querySelectorAll('[inert]').length, 0, 'po błędzie tworzenia nic nie zostaje zablokowane');
  assert.equal(app.flow(), null, 'kreator został zamknięty (hideNewGameFlow wywołany)');
  assert.equal(app.$$('#app button').length, 0, 'ekran błędu nie ma przycisku powrotu (droga powrotu: tylko przeładowanie)');
});
