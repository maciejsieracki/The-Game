/**
 * ui/newGameError.ts: the screen shown when a new game did not start (D2-62). Port-only: the web generates the world in
 * place and has no such case. Colours, font and button follow the wizard (`newGameFlow.ts`).
 */
import type { MessageArgs } from '../i18n/core.ts';
import { errorMessage } from '../controller/localizedError.ts';
import { CIV_BRAND_SCOPE_VARS, ensureBrandRootTokens } from './brandTokenVars';
import type { TranslatedView } from './languageSwitch.ts';

export interface NewGameErrorOptions {
  t(key: string, args?: MessageArgs): string;
  error: unknown;
  languageSwitch: TranslatedView;
  /** Called once: button, Enter or Escape. */
  onReturn(): void;
}

const CSS = `
.civ-newgame-error{${CIV_BRAND_SCOPE_VARS}
  box-sizing:border-box;width:100%;max-width:560px;max-height:100vh;overflow-y:auto;margin:auto;padding:2rem;text-align:center;
  background:var(--bg-deep);color:var(--tx);border:1px solid var(--bd-mid);border-radius:var(--radius);
  font-family:Arial,sans-serif;font-size:14px;line-height:1.55;}
.civ-newgame-error h1{font-family:var(--civ-font-title);font-size:24px;font-weight:400;letter-spacing:.1em;line-height:1.3;
  color:var(--gold-light);margin-bottom:1rem;}
.civ-newgame-error button{margin:1.6rem 0;padding:10px 26px;border-radius:var(--radius);font:12px Arial,sans-serif;
  letter-spacing:.2em;text-transform:uppercase;cursor:pointer;
  background:rgba(201,168,76,.1);border:1.5px solid var(--bd-strong);color:var(--gold-light);}
.civ-newgame-error button:hover{background:rgba(201,168,76,.2);}
.civ-newgame-error button:focus-visible{outline:2px solid var(--gold-light);outline-offset:3px;}
.civ-newgame-error details{margin-bottom:1rem;font-size:12px;color:var(--tx2);}
.civ-newgame-error summary{cursor:pointer;}
.civ-newgame-error pre{margin-top:.5rem;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;}
.civ-newgame-error [data-role="language-switch"]{font-size:12px;color:var(--tx2);}
`;

function codeOf(error: unknown): string | null {
  const code = (error as { code?: unknown } | null | undefined)?.code;
  return typeof code === 'string' ? code : null;
}

/** Text of the closed details section. The bridge rejects with a plain `{code, message}` object, not an `Error`. */
function technicalText(error: unknown, t: NewGameErrorOptions['t']): string {
  const message = (error as { message?: unknown } | null | undefined)?.message;
  const text = error instanceof Error || typeof message !== 'string' ? errorMessage(error, t) : message;
  const code = codeOf(error);
  return code === null ? text : `${code}: ${text}`;
}

export function createNewGameErrorScreen(
  doc: Document,
  { t, error, languageSwitch, onReturn }: NewGameErrorOptions,
): TranslatedView & { focus(): void } {
  ensureBrandRootTokens();
  const root = doc.createElement('section');
  root.className = 'civ-newgame-error';
  const style = doc.createElement('style');
  style.textContent = CSS;
  const alert = doc.createElement('div');
  alert.setAttribute('role', 'alert');
  const title = doc.createElement('h1');
  const text = doc.createElement('p');
  alert.append(title, text);
  const button = doc.createElement('button');
  button.type = 'button';
  const details = doc.createElement('details');
  const summary = doc.createElement('summary');
  const technical = doc.createElement('pre');
  details.append(summary, technical);
  root.append(style, alert, button, details, languageSwitch.element);

  const finish = () => {
    if (!root.isConnected) return;
    onReturn();
  };
  const onKey = (event: KeyboardEvent) => {
    if (!root.isConnected) {
      doc.removeEventListener('keydown', onKey, true);
      return;
    }
    if (event.key !== 'Enter' && event.key !== 'Escape' && event.key !== ' ') return;
    // A key held since the wizard must not close this screen before it is read.
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    // Space and Enter on the button, the language list and the details keep their own meaning.
    const onControl = (event.target as Element | null)?.closest?.('button, select, summary');
    if (event.key === ' ' || (event.key === 'Enter' && onControl)) return;
    event.preventDefault();
    finish();
  };
  button.addEventListener('click', finish);
  doc.addEventListener('keydown', onKey, true);

  const refresh = () => {
    title.textContent = t('new-game-failed-title');
    text.textContent = t(codeOf(error) === 'CREATE_SESSION_BUSY' ? 'new-game-failed-busy' : 'new-game-failed-text');
    button.textContent = t('new-game-failed-return');
    summary.textContent = t('new-game-failed-details');
    technical.textContent = technicalText(error, t);
    languageSwitch.refresh();
  };
  refresh();
  return { element: root, refresh, focus: () => button.focus() };
}
