// Mapowanie składni ES2020 (cel build.target: 'es2020') na minimalne wersje przeglądarek.
// Źródło: @mdn/browser-compat-data@6.1.0 (pakiet poza repo, w katalogu scratchpad).
// Uruchomienie: node 19-es2020-mapowanie.mjs <ścieżka do package.json katalogu z zainstalowanym @mdn/browser-compat-data>
// Wynik: 19-es2020-mapowanie.txt (ten sam katalog runu).
import { createRequire } from 'node:module';

const require = createRequire(process.argv[2]);
const bcd = require('@mdn/browser-compat-data');

// Cechy składni/wbudowane ES2020, które esbuild przepisuje, gdy target jest niższy niż ES2020
// (w kodzie ta grupa to: `??`, `?.`, dynamiczny import, import.meta, export * as ns, literały BigInt).
const features = {
  'nullish coalescing (??)': bcd.javascript.operators.nullish_coalescing,
  'optional chaining (?.)': bcd.javascript.operators.optional_chaining,
  'dynamic import() ': bcd.javascript.operators.import,
  'import.meta': bcd.javascript.operators.import_meta,
  'export * as ns': bcd.javascript.statements.export.namespace,
  'BigInt (literały i builtin)': bcd.javascript.builtins.BigInt,
};

const browsers = ['chrome', 'edge', 'firefox', 'safari', 'safari_ios'];

// Zwraca najniższą wersję, od której przeglądarka obsługuje cechę bez flagi; null = brak wpisu lub brak wsparcia.
function minVersion(compat, browser) {
  const s = compat?.__compat?.support?.[browser];
  if (!s) return null;
  const entries = Array.isArray(s) ? s : [s];
  let best = null;
  for (const e of entries) {
    if (e.flags || e.version_added === false || e.version_added == null) continue;
    if (e.version_added === true) return '0';
    const v = String(e.version_added).replace(/[^0-9.]/g, '');
    if (!v) continue;
    if (best === null || cmp(v, best) < 0) best = v;
  }
  return best;
}

function cmp(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

const lines = [];
lines.push(`@mdn/browser-compat-data 6.1.0; cechy: ${Object.keys(features).length}`);
lines.push('');
lines.push(['cecha', ...browsers].join(' | '));
const maxPerBrowser = Object.fromEntries(browsers.map((b) => [b, '0']));
const unknown = [];
for (const [name, compat] of Object.entries(features)) {
  const row = [name];
  for (const b of browsers) {
    const v = minVersion(compat, b);
    if (v === null) {
      row.push('brak');
      unknown.push(`${name}/${b}`);
    } else {
      row.push(v);
      if (cmp(v, maxPerBrowser[b]) > 0) maxPerBrowser[b] = v;
    }
  }
  lines.push(row.join(' | '));
}
lines.push('');
lines.push('Minimum dla ES2020 (maksimum po cechach): ' + browsers.map((b) => `${b} ${maxPerBrowser[b]}`).join(', '));
lines.push('Braki (brak wpisu lub brak wsparcia w danych): ' + (unknown.length ? unknown.join('; ') : 'brak'));
lines.push('Uwaga: MDN nie opisuje wersji WebKitGTK ani WebView2 osobno; WebView2 = Chromium (kolumna chrome/edge), WKWebView i WebKitGTK = kolumna safari (przybliżenie).');
console.log(lines.join('\n'));
