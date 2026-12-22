// Pure i18n core: no Vite or DOM specifics, so it can be bundled and tested under Node.
// Resources are Fluent (.ftl) sources shared 1:1 with the Rust crate civ-i18n (locales/<lang>/*.ftl).
import { FluentBundle, FluentResource } from '@fluent/bundle';
import type { FluentVariable } from '@fluent/bundle';
import { negotiateLanguages } from '@fluent/langneg';

export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_CHANGED_EVENT = 'civ:language-changed';

/** lang -> file name -> raw .ftl source. */
export type LocaleSources = Record<string, Record<string, string>>;
export type MessageArgs = Record<string, FluentVariable>;

export interface I18n {
  /** Currently active language (one of `available()`). */
  readonly language: string;
  available(): string[];
  /** Negotiates `requested` against available languages (EN fallback) and activates the result. */
  setLanguage(requested: string | readonly string[]): string;
  /** Translates `key`; missing key returns `[key]` and logs console.warn once per key+language. */
  t(key: string, args?: MessageArgs): string;
  /** Text of `key` in the ACTIVE language only (no EN fallback, no warning); `undefined` when absent. */
  tryT(key: string, args?: MessageArgs): string | undefined;
  /** Subscribes to language changes; returns an unsubscribe function. */
  onLanguageChange(listener: (language: string) => void): () => void;
}

function buildBundle(lang: string, files: Record<string, string>): FluentBundle {
  const bundle = new FluentBundle(lang, { useIsolating: false });
  for (const name of Object.keys(files).sort()) {
    const errors = bundle.addResource(new FluentResource(files[name] ?? ''));
    for (const err of errors) console.warn(`[i18n] ${lang}/${name}: ${err.message}`);
  }
  return bundle;
}

export function createI18n(sources: LocaleSources, initial: string | readonly string[] = DEFAULT_LANGUAGE): I18n {
  const langs = Object.keys(sources).sort();
  const bundles = new Map<string, FluentBundle>();
  for (const lang of langs) bundles.set(lang, buildBundle(lang, sources[lang] ?? {}));
  const listeners = new Set<(language: string) => void>();
  const warned = new Set<string>();
  let current = DEFAULT_LANGUAGE;

  function negotiate(requested: string | readonly string[]): string {
    const list = typeof requested === 'string' ? [requested] : [...requested];
    const result = negotiateLanguages(list, langs, { defaultLocale: DEFAULT_LANGUAGE, strategy: 'lookup' });
    return result[0] ?? DEFAULT_LANGUAGE;
  }

  function lookup(lang: string, key: string, args?: MessageArgs): string | undefined {
    const bundle = bundles.get(lang);
    const message = bundle?.getMessage(key);
    if (!bundle || !message?.value) return undefined;
    const errors: Error[] = [];
    const text = bundle.formatPattern(message.value, args, errors);
    for (const err of errors) console.warn(`[i18n] ${lang}/${key}: ${err.message}`);
    return text;
  }

  current = negotiate(initial);

  const api: I18n = {
    get language() {
      return current;
    },
    available: () => [...langs],
    setLanguage(requested) {
      const next = negotiate(requested);
      if (next !== current) {
        current = next;
        for (const listener of [...listeners]) listener(current);
      }
      return current;
    },
    t(key, args) {
      const text = lookup(current, key, args) ?? (current === DEFAULT_LANGUAGE ? undefined : lookup(DEFAULT_LANGUAGE, key, args));
      if (text !== undefined) return text;
      const id = `${current}:${key}`;
      if (!warned.has(id)) {
        warned.add(id);
        console.warn(`[i18n] missing key "${key}" (language ${current})`);
      }
      return `[${key}]`;
    },
    tryT: (key, args) => lookup(current, key, args),
    onLanguageChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return api;
}

/** Builds LocaleSources from `import.meta.glob`-style maps keyed by `.../<lang>/<file>.ftl`. */
export function sourcesFromGlob(glob: Record<string, string>): LocaleSources {
  const out: LocaleSources = {};
  for (const [path, text] of Object.entries(glob)) {
    const m = /([^/\\]+)[/\\]([^/\\]+\.ftl)$/.exec(path);
    if (!m) continue;
    const lang = m[1] as string;
    (out[lang] ??= {})[m[2] as string] = text;
  }
  return out;
}
