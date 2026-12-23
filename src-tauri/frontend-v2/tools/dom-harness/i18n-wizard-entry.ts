// i18n-wizard-entry.ts — strona Chromium dla `run-i18n-wizard.mjs` (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223, wariant B).
// Ekran startowy montowany jak w src/main.ts: sekcja z przyciskiem „Nowa gra” i przełącznikiem języka w #app; kreator
// nowej gry (showNewGameFlow, prawdziwy moduł) dołączany do <body> PO #app. Blokada z src/viewRefresh.ts zakłada się
// przy otwarciu kreatora i zdejmuje przy anulowaniu/starcie, tak jak w main.ts (wiring w main.ts sprawdza harness
// jsdom: main.viewRefresh.test.mjs). Query `?nolock=1` = strona bez blokady (kontrola: pokazuje dostęp klawiatury).
// OGRANICZENIA DOWODU: (a) wiring blokady jest ODTWORZONY na tej stronie testowej, nie jest uruchamiany z prawdziwego
// startu main.ts — ten wiring sprawdza tylko jsdom (atrybut inert, main.viewRefresh.test.mjs); (b) przeglądarka
// to Chromium (Playwright). Zachowanie inert w silnikach WebKit (Tauri na Linux/macOS) NIE zostało sprawdzone.
import './i18n-panels-catalog.ts';
import { t, setLanguage, getLanguage, availableLanguages } from '../../src/i18n/index.ts';
import { createLanguageSwitch } from '../../src/ui/languageSwitch.ts';
import { showNewGameFlow, hideNewGameFlow } from '../../src/ui/newGameFlow.ts';
import type { NewGameFlowConfig } from '../../src/ui/newGameFlow.ts';
import { createMockNewGameQueries, installNewGameQueries } from '../../src/controller/newGameQueries.ts';
import { createStartScreenLock } from '../../src/viewRefresh.ts';

const useLock = !new URLSearchParams(location.search).has('nolock');
const NEW_GAME_CIVS = [{ id: 'alpha-civ', name: 'Alpha', epokaWejscia: 'alpha-epoch', epokiStartowe: ['alpha-epoch'] }];

installNewGameQueries(createMockNewGameQueries());
const app = document.getElementById('app');
if (!app) throw new Error('harness: brak #app');

const shell = document.createElement('section');
const title = document.createElement('h1');
title.textContent = t('start-title');
const newGame = document.createElement('button');
newGame.type = 'button';
newGame.dataset.testid = 'new-game';
newGame.textContent = t('start-new-game');
const languageSwitch = createLanguageSwitch(document, {
  t,
  current: getLanguage,
  languages: availableLanguages(),
  choose: async (language: string) => { setLanguage(language); return { saved: true } as const; },
});
shell.append(title, newGame, languageSwitch.element);
app.append(shell);

const lock = createStartScreenLock(shell);
const config: NewGameFlowConfig = {
  getCivs: () => NEW_GAME_CIVS as never,
  previewAvailable: false,
  hotSeatSupported: false,
  onStart: () => { hideNewGameFlow(); lock.unlock(); },
  onCancel: () => { hideNewGameFlow(); lock.unlock(); newGame.focus(); },
};
// Wiring odtworzony z main.ts (startButton: blokada przed showNewGameFlow); patrz ograniczenie (a) na górze pliku.
newGame.addEventListener('click', () => {
  if (useLock) lock.lock();
  showNewGameFlow(config);
});
