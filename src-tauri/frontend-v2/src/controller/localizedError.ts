/**
 * controller/localizedError.ts: errors whose text the player sees in the chosen language
 * (R-CLAUDE-I18N-TEKSTY-UI-B-20261222).
 *
 * `message` is the English log text (tests compare it with the English key text); `textKey`/`textArgs` name the player text in
 * `locales/<lang>/ui-errors.ftl`, so the view translates it when it draws (and again after a language change).
 * Errors of the engine or the bridge have no key and are shown as they arrive.
 */
export type ErrorTranslate = (key: string, args?: Record<string, string | number>) => string;

export class LocalizedError extends Error {
  readonly textKey: string;
  readonly textArgs: Readonly<Record<string, string | number>>;
  constructor(message: string, textKey: string, textArgs: Record<string, string | number> = {}) {
    super(message);
    this.name = 'LocalizedError';
    this.textKey = textKey;
    this.textArgs = textArgs;
  }
}

export function errorMessage(error: unknown, t: ErrorTranslate): string {
  if (error instanceof LocalizedError) return t(error.textKey, { ...error.textArgs });
  return error instanceof Error ? error.message : String(error);
}
