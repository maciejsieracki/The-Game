// Generator of save_slots_slug_vectors.json: the web `slotSlugFromLabel` evaluated
// from the pinned web source (gra/src/game/save.ts at pin 07d2fbd72), so the expected
// slugs come from the web code itself and not from a hand-written copy.
//
// Usage (web is read only through git, never from a working tree):
//   git show 07d2fbd72:gra/src/game/save.ts > <scratch>/save-pin.ts
//   node src-tauri/src/save_slots_slug_vectors.gen.mjs <scratch>/save-pin.ts > src-tauri/src/save_slots_slug_vectors.json
import { readFileSync } from 'node:fs';

const PIN = '07d2fbd72';
const NOW_MS = 1700000000000;

const labels = [
  'Grecja',
  'Grecja tura 5',
  '  Ala ma kota  ',
  'Zażółć gęślą jaźń', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Łódź', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Ąę Śł', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Straße', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'ÉCOLE Été', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'İstanbul', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'ıi', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Ærø Œuvre Ø', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Ðæ Þ', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Ǆ', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Crème brûlée', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'e\u0301',
  'a\u0308b',
  '日本語', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  '  ',
  '',
  '!!!',
  '---x---',
  'a--b__c',
  'Tura 1: Rzym / Carthage (2026)',
  'x'.repeat(60),
  'ab cd '.repeat(12),
  'a'.repeat(39) + ' b',
  'Kolonia Ł-1', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'KAPITAŁ', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  '\u00a0ok\u3000',
  'Zażółć\u0301', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'ſ long s', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Ⓐbc',
  '1234',
  'Ć', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Ñandú', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  'Hangul 한국', // i18n-allow: test data, non-ASCII slot labels from the web vectors
  '\ufeffAla',
  'Ala\ufeff',
  'emoji 🙂 end',
  'Łeb\tTab\nNewline', // i18n-allow: test data, non-ASCII slot labels from the web vectors
];

const path = process.argv[2];
if (!path) {
  console.error('usage: node save_slots_slug_vectors.gen.mjs <save.ts at pin 07d2fbd72>');
  process.exit(2);
}
const source = readFileSync(path, 'utf8');
const start = source.indexOf('export function slotSlugFromLabel');
if (start < 0) {
  console.error('slotSlugFromLabel not found in the given file');
  process.exit(2);
}
const end = source.indexOf('\n}\n', start) + 3;
const body = source
  .slice(start, end)
  .replace('export function', 'function')
  // The only type annotations in this function are its signature.
  .replace('(label: string): string', '(label)')
  .replace(/Date\.now\(\)/g, String(NOW_MS));
const slotSlugFromLabel = new Function(`${body}\nreturn slotSlugFromLabel;`)();

const vectors = labels.map((label) => ({ label, nowMs: NOW_MS, slug: slotSlugFromLabel(label) }));
const json = JSON.stringify({ pin: PIN, source: 'gra/src/game/save.ts', function: 'slotSlugFromLabel', vectors }, null, 2);
// ASCII-only file: non-ASCII code units are written as \uXXXX escapes (same JSON value).
process.stdout.write(json.replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + '\n');
