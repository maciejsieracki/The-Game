// Zachowanie odświeżania widoków przy zmianie języka (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW), na prawdziwym main.ts:
//  - blokada ekranu startowego, gdy kreator jest otwarty; zdjęcie przy anulowaniu i przy starcie sesji (K3, wariant B);
//  - K3: fokus klawiatury na przełączniku, fokus przycisku „Załóż miasto”, przewinięcie i fokus listy armii,
//    zaznaczenie wiersza armii i jego badge;
//  - K4: dziesięć przełączeń = tylko zapis ustawienia języka (zero innych invoke) i stała liczba zmian DOM na przełączenie.
// Ścieżka błędu startu (blokada zdjęta po nieudanym renderze) jest w main.viewRefresh.error.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { bootMain, openWizard, waitStartScreen } from './viewRefresh.fixture.mjs';

const app = await bootMain();
test.after(() => app.cleanup());

const otherLanguage = (current) => (current === 'pl' ? 'en' : 'pl');

test('K3: on the start screen the keyboard focus stays on the language switch after a switch', async () => {
  await waitStartScreen(app);
  const startSelect = app.$('[data-testid="language-select"]');
  startSelect.focus();
  const before = app.calls.length;
  app.chooseLanguage('en');
  await app.until('save', () => app.calls.length > before);
  await app.until('language applied', () => app.W.document.documentElement.lang === 'en');
  await app.tick();
  assert.equal(app.$('[data-testid="language-select"]'), startSelect, 'przełącznik nie został wymieniony');
  assert.equal(app.W.document.activeElement, startSelect, 'fokus zostaje na przełączniku ekranu startowego');
});

// K3 dla kreatora nowej gry (wpisany tekst, otwarte rozwinięcia): nie jest odświeżany w miejscu, bo jest klasy R
// (wariant B, D1 z dispatchu: wywołujący renderuje ponownie przy otwarciu). Przełącznik języka jest zasłonięty przez
// kreator i przy otwartym kreatorze ekran startowy jest inert, więc przy otwartym kreatorze zmiana języka NIE zachodzi
// i stan kreatora nie jest przerysowywany. Ten test dowodzi tylko, że blokada (atrybut inert) jest zakładana i zdejmowana;
// jsdom nie egzekwuje `inert` (nie blokuje fokusu ani kliknięć), więc zachowania zablokowanego przełącznika nie dowodzi.
test('the start screen is inert while the wizard is open; cancelling releases it', async () => {
  const shell = app.$('#app > section');
  assert.equal(shell.hasAttribute('inert'), false, 'bez kreatora ekran startowy jest aktywny');

  await openWizard(app);
  const trigger = app.W.document.activeElement;
  assert.equal(shell.hasAttribute('inert'), true, 'przy otwartym kreatorze ekran startowy jest zablokowany');
  assert.ok(app.$('[data-testid="language-select"]').closest('[inert]'), 'przełącznik języka jest pod blokadą');

  // Fokus poza przyciskiem „Nowa gra” (jsdom nie odbiera fokusu elementom inert; w przeglądarce robi to Chromium,
  // runner run-i18n-wizard.mjs usunięty z diffu r3, dostępny w historii commita 0222a4928): anulowanie ma go przenieść
  // z powrotem na przycisk, który otworzył kreator.
  app.$('[data-testid="language-select"]').focus();
  const config = app.flow();
  config.onCancel();
  assert.equal(shell.hasAttribute('inert'), false, 'anulowanie zdejmuje blokadę');
  assert.equal(app.W.document.querySelectorAll('[inert]').length, 0);
  assert.equal(app.W.document.activeElement, trigger, 'po anulowaniu fokus wraca na przycisk „Nowa gra”');
});

test('the lock is released when the wizard starts a session', async () => {
  const shell = app.$('#app > section');
  await openWizard(app);
  assert.equal(shell.hasAttribute('inert'), true);
  await app.flow().onStart({ civId: 'grecja' });
  await app.until('session view', () => app.$('[data-role="settings"]'));
  assert.equal(app.W.document.querySelectorAll('[inert]').length, 0, 'po starcie sesji nic nie zostaje zablokowane');
});

test('K3: the keyboard focus stays on the language switch after a switch (session view)', async () => {
  app.$('[data-role="settings"]').open = true;
  const select = app.$('[data-testid="language-select"]');
  select.focus();
  assert.equal(app.W.document.activeElement, select, 'przełącznik ma fokus przed zmianą');
  const before = app.calls.length;
  app.chooseLanguage(otherLanguage(select.value));
  await app.until('save', () => app.calls.length > before);
  await app.tick();
  assert.equal(app.W.document.activeElement, select, 'fokus zostaje na przełączniku');
  assert.equal(app.$('[data-role="settings"]').open, true, 'ustawienia zostają otwarte');
});

test('K3: the focused “Found city” button keeps focus after a switch', async () => {
  const found = app.$('[data-action="found-first-city"]');
  assert.ok(found, 'panel „Załóż miasto” jest w widoku');
  found.focus();
  assert.equal(app.W.document.activeElement, found, 'przycisk ma fokus przed zmianą');
  app.chooseLanguage(otherLanguage(app.$('[data-testid="language-select"]').value));
  assert.equal(app.W.document.activeElement, found, 'fokus zostaje na tym samym przycisku');
  assert.ok(app.$('[data-action="found-first-city"]') === found, 'przycisk nie został wymieniony');
});

test('K3: the army list keeps its scroll position and the keyboard focus across a switch', async () => {
  app.$('.civ-map-toolbar [data-act="army"]').click();
  await app.until('army rows', () => app.$$('.civ-army-list-hud.open .sl-item').length > 0);
  const rowsBefore = app.$$('.civ-army-list-hud.open .sl-item');
  const index = rowsBefore.length > 1 ? 1 : 0;
  const titleBefore = rowsBefore[index].title;
  app.$('.civ-army-list-hud.open .sl-scroll').scrollTop = 40;
  rowsBefore[index].focus();

  app.chooseLanguage(otherLanguage(app.$('[data-testid="language-select"]').value));

  const list = app.$('.civ-army-list-hud.open');
  assert.ok(list, 'lista armii zostaje otwarta');
  assert.equal(list.querySelector('.sl-scroll').scrollTop, 40, 'przewinięcie listy armii zachowane');
  const focused = app.W.document.activeElement;
  assert.equal(focused, list.querySelectorAll('.sl-item')[index], 'fokus wraca na ten sam wiersz armii');
  assert.notEqual(focused.title, titleBefore, 'wiersz pokazuje już nowy język');
});

test('K3: the selected army row keeps its highlight and its badge is re-read after a switch', async () => {
  if (!app.$('.civ-army-list-hud.open')) app.$('.civ-map-toolbar [data-act="army"]').click();
  await app.until('army rows', () => app.$$('.civ-army-list-hud.open .sl-item').length > 0);
  const rows = () => app.$$('.civ-army-list-hud.open .sl-item');
  const badges = (row) => [...row.querySelectorAll('.sl-badge')].map((b) => b.textContent);
  // Zaznaczenie żyje w armyListHud (selectedHighlightId, ustawiane przy montażu sesji z state.selectedUnitId); przerysowanie ma je zachować.
  const badgeByLanguage = { pl: 'ZAZNACZONA', en: 'SELECTED' };
  const selectedBefore = app.$$('.civ-army-list-hud.open .sl-item.selected');
  assert.equal(selectedBefore.length, 1, 'przed zmianą dokładnie jeden wiersz armii jest zaznaczony');
  const index = rows().indexOf(selectedBefore[0]);
  const langBefore = app.W.document.documentElement.lang;
  assert.ok(badges(selectedBefore[0]).includes(badgeByLanguage[langBefore]), `przed zmianą badge w ${langBefore}`);

  const target = otherLanguage(langBefore);
  app.chooseLanguage(target);
  await app.until('language applied', () => app.W.document.documentElement.lang === target);
  await app.tick();

  const selectedAfter = app.$$('.civ-army-list-hud.open .sl-item.selected');
  assert.equal(selectedAfter.length, 1, 'po zmianie języka dokładnie jeden wiersz armii jest zaznaczony');
  assert.equal(rows().indexOf(selectedAfter[0]), index, 'zaznaczony jest ten sam wiersz armii');
  assert.ok(badges(selectedAfter[0]).includes(badgeByLanguage[target]), `badge „zaznaczona” w nowym języku (${target})`);
  assert.ok(!badges(selectedAfter[0]).includes(badgeByLanguage[langBefore]), 'stary tekst badge nie zostaje');
});

// OGRANICZENIE K4 (pośrednie): liczba nasłuchów NIE jest mierzona bezpośrednio — i18n nie eksponuje licznika
// subskrybentów. Test mierzy stałą liczbę zmian DOM na przełączenie; narastanie nasłuchów objawia się wtedy jako
// rosnąca liczba zmian (mutacja M26 w mutate-i18n-panels.mjs daje czerwień).
test('K4: ten switches invoke only the language save and change the DOM the same way each time', async () => {
  // Zmiany DOM liczone w callbacku (rekordy są dostarczane przy każdym `await`, więc takeRecords() byłby pusty).
  let records = 0;
  const observer = new app.W.MutationObserver((list) => { records += list.length; });
  observer.observe(app.$('#app'), { subtree: true, childList: true, characterData: true, attributes: true });
  const changesPerSwitch = [];
  let language = app.$('[data-testid="language-select"]').value;
  for (let i = 0; i < 10; i += 1) {
    language = otherLanguage(language);
    const before = app.calls.length;
    const recordsBefore = records;
    app.chooseLanguage(language);
    await app.until(`save ${i}`, () => app.calls.length > before);
    await app.until(`language ${i} applied`, () => app.W.document.documentElement.lang === language);
    await app.tick();
    assert.deepEqual(app.calls.slice(before), ['set_language_setting'], `przełączenie ${i}: tylko zapis języka`);
    changesPerSwitch.push(records - recordsBefore);
  }
  await app.tick();
  observer.disconnect();
  assert.ok(changesPerSwitch.every((n) => n > 0), `każde przełączenie zmienia DOM: ${changesPerSwitch.join(',')}`);
  assert.ok(changesPerSwitch.every((n) => n === changesPerSwitch[0]),
    `liczba zmian DOM na przełączenie stała (brak narastających nasłuchów): ${changesPerSwitch.join(',')}`);
});
