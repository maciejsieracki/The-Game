/**
 * ui/languageSwitch.ts — language selector (start screen) and the settings section that holds it
 * (R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222). No web counterpart at pin 07d2fbd72 (port-only).
 * Texts come from the injected `t()` (`locales/<lang>/*.ftl`); the module knows no transport.
 */
import type { LanguageSaveResult } from '../controller/languageSetting.ts';
import type { MessageArgs } from '../i18n/core.ts';

type Translate = (key: string, args?: MessageArgs) => string;

export interface LanguageSwitchOptions {
  t: Translate;
  /** Active language. */
  current(): string;
  languages: readonly string[];
  choose(language: string): Promise<LanguageSaveResult>;
}

export interface TranslatedView {
  readonly element: HTMLElement;
  /** Re-reads every text; call after a language change. */
  refresh(): void;
}

export function createLanguageSwitch(doc: Document, options: LanguageSwitchOptions): TranslatedView {
  const root = doc.createElement('p');
  root.dataset.role = 'language-switch';
  const label = doc.createElement('label');
  const caption = doc.createElement('span');
  const select = doc.createElement('select');
  select.dataset.testid = 'language-select';
  for (const language of options.languages) {
    const option = doc.createElement('option');
    option.value = language;
    select.append(option);
  }
  const status = doc.createElement('span');
  status.dataset.role = 'language-status';
  status.setAttribute('role', 'status');
  label.append(caption, ' ', select);
  root.append(label, ' ', status);

  let failure: string | null = null;
  let latest = 0;
  const refresh = () => {
    caption.textContent = options.t('language-label');
    for (const option of Array.from(select.options)) option.textContent = options.t(`language-name-${option.value}`);
    select.value = options.current();
    status.textContent = failure === null ? '' : options.t('language-save-error', { message: failure });
  };
  select.addEventListener('change', () => {
    const attempt = ++latest;
    failure = null;
    const result = options.choose(select.value);
    refresh();
    void result.then((outcome) => {
      if (attempt !== latest) return;
      failure = outcome.saved ? null : outcome.message;
      refresh();
    });
  });
  refresh();
  return { element: root, refresh };
}

/** Collapsible "Settings" section; today the language is its only entry. */
export function createSettingsPanel(
  doc: Document,
  t: Translate,
  entry: TranslatedView,
): TranslatedView & { readonly element: HTMLDetailsElement } {
  const root = doc.createElement('details');
  root.dataset.role = 'settings';
  const summary = doc.createElement('summary');
  root.append(summary, entry.element);
  const refresh = () => {
    summary.textContent = t('menu-settings');
    entry.refresh();
  };
  refresh();
  return { element: root, refresh };
}
