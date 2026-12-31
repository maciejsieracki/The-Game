/**
 * controller/languageSetting.ts — language choice kept in the Tauri settings file
 * (R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222).
 *
 * The web (pin 07d2fbd72) has no language choice; this is a port-only owner decision (ECHO E4/F3).
 * A stored choice wins; without one the system language stays active (already negotiated by
 * `src/i18n`, EN fallback) and nothing is written. The choice is not part of the save game and not
 * kept in `localStorage` (Rust: `src-tauri/src/settings.rs`).
 */
import type { TAURI_GET_LANGUAGE_SETTING, TAURI_SET_LANGUAGE_SETTING, TAURI_SET_SYSTEM_LANGUAGE } from './commands.ts';
import type { Transport } from './transport.ts';

// Typed against `commands.ts`; a type-only import keeps this module loadable by `node --test`.
const GET_COMMAND: typeof TAURI_GET_LANGUAGE_SETTING = 'get_language_setting';
const SET_COMMAND: typeof TAURI_SET_LANGUAGE_SETTING = 'set_language_setting';
const SYSTEM_COMMAND: typeof TAURI_SET_SYSTEM_LANGUAGE = 'set_system_language';

/** The part of `src/i18n` used here (injected: the real module needs Vite `import.meta.glob`). */
export interface LanguagePort {
  availableLanguages(): string[];
  getLanguage(): string;
  setLanguage(requested: string): string;
}

export type LanguageSaveResult = { saved: true } | { saved: false; message: string };

export interface LanguageSetting {
  /** Applies the stored choice; no/unknown value or a failed read keeps the system language. */
  load(): Promise<string>;
  /** Switches at once, then stores. Never rejects. Writes are serialized, so the last choice wins. */
  choose(language: string): Promise<LanguageSaveResult>;
}

/** Tauri rejects with the serialized `SettingsError` object, not with an `Error`. */
function messageOf(error: unknown): string {
  if (error && typeof error === 'object') {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return String(error);
}

/**
 * Reports the language of the system once, at start, so the native 3D window title can follow it
 * while there is no stored choice. Writes nothing to the settings file. Never rejects.
 */
export async function reportSystemLanguage(
  transport: Pick<Transport, 'invoke'>,
  systemLanguage: string,
): Promise<void> {
  try {
    await transport.invoke<unknown>(SYSTEM_COMMAND, { language: systemLanguage });
  } catch (error) {
    console.warn(`[i18n] cannot report the system language: ${messageOf(error)}`);
  }
}

export function createLanguageSetting(
  transport: Pick<Transport, 'invoke'>,
  i18n: LanguagePort,
): LanguageSetting {
  let writes: Promise<unknown> = Promise.resolve();
  return {
    async load() {
      try {
        const stored = await transport.invoke<unknown>(GET_COMMAND, {});
        if (typeof stored === 'string' && i18n.availableLanguages().includes(stored)) {
          i18n.setLanguage(stored);
        }
      } catch (error) {
        console.warn(`[i18n] cannot read the stored language: ${messageOf(error)}`);
      }
      return i18n.getLanguage();
    },
    choose(language) {
      if (!i18n.availableLanguages().includes(language)) {
        return Promise.resolve({ saved: false, message: `unsupported language "${language}"` });
      }
      i18n.setLanguage(language);
      const result = writes.then(() => transport.invoke<unknown>(SET_COMMAND, { language })).then(
        (): LanguageSaveResult => ({ saved: true }),
        (error: unknown): LanguageSaveResult => ({ saved: false, message: messageOf(error) }),
      );
      writes = result;
      return result;
    },
  };
}
