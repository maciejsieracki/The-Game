/**
 * plural-variants.mjs — wspólny krok harnessów repin (R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223, runda 3).
 *
 * Port pokazuje poprawną odmianę liczebnika (wpis `kind: "plural"` w `i18n-web-divergence.json`, np. „3 pełne jednostki”),
 * a web nadal pokazuje jedną formę (`webValue`, np. „3 pełnych jednostek”). Przed porównaniem HTML/tekstu PORTU ten moduł
 * zamienia każdy wyrenderowany wariant zadeklarowanego wpisu na `webValue` z tymi samymi wartościami zmiennych.
 *
 * Reguły (wzorem `expandDivergence` z i18n-overlay.mjs, ale z wyborem wariantu po liczbie):
 *   - wariant (tekst z `value`, z wybranymi formami wszystkich selektorów) musi pasować do tekstu PORTU w całości;
 *   - liczba z tekstu (zmienna `<nazwa>` przy selektorze `<nazwa>Num`) musi być zwykłą liczbą (`String(n)`);
 *     napis skrótowy („12 tys.”, „OK”) nie jest zamieniany i nie jest liczony jako błąd (forma zostaje dzisiejsza);
 *   - forma wybrana w tekście MUSI odpowiadać kategorii pl tej liczby (`Intl.PluralRules('pl')`, a dla ułamków `other`;
 *     brak zadeklarowanej kategorii = `*[other]`). Tekst z błędną formą NIE jest zamieniany i jest liczony jako
 *     `stale` — harness dolicza to do różnic, więc błędna forma w porcie jest czerwona, a nie cicho przepuszczona;
 *   - zmienne Fluent w `value` dopasowują się do dowolnego tekstu (jak w expandDivergence); liczby w pozycjach
 *     selektorów muszą być liczbami; powtórzona zmienna musi mieć tę samą wartość (backreference); zmienna z innego
 *     wpisu plural rozwija się najpierw sama (np. „Koszt jednej jednostki: 1 rekrut” w „Możesz zwerbować …”);
 *   - formy deklaruje `value` z `i18n-web-divergence.json` (zapis jednowierszowy, zamieniany na wieloliniowy Fluent),
 *     a nie plik locales: zmiana formy w locales wychodzi wtedy jako błędna forma, a nie jako nowa norma;
 *   - strażnik kontekstu (`web`): ta sama fraza bywa w webie w dwóch miejscach z różną formą (pasek HUD odmienia przez
 *     `slowoTuraHud`, panel imperium pisze „tur”). Zamiana idzie tylko wtedy, gdy web zawiera `webValue` i NIE zawiera
 *     oryginalnego fragmentu portu; inaczej fragment zostaje i różni się od weba.
 *
 * Zwraca { out, n, stale, kept, byKey }: tekst po zamianach, liczba zamian, liczba błędnych form (każda liczy się jako
 * różnica), liczba zostawionych przez strażnika i rozkład per klucz.
 */
import { readFileSync } from 'node:fs';
import { FluentResource } from '@fluent/bundle';

const DIVERGENCE_FILE = new URL('../i18n-web-divergence.json', import.meta.url);
const PL_RULES = new Intl.PluralRules('pl');
const NUMBER_TEXT = /^-?\d+(?:\.\d+)?$/;
const NUMBER_GROUP = '(-?\\d+(?:\\.\\d+)?)';
// Wartość zmiennej tekstowej: najwyżej 300 znaków (ograniczenie chroni przed kosztownym dopasowaniem w długich DOM-ach).
const TEXT_GROUP = '(.{0,300}?)';
const EDGE_BEFORE = '(?<![\\p{L}\\p{N}])';
const EDGE_AFTER = '(?![\\p{L}\\p{N}])';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wpisy `kind: "plural"` (pl) z pliku rozbieżności; pusta lista = błąd (nie ma czego sprawdzać). */
export function loadPluralEntries(file = DIVERGENCE_FILE) {
  const entries = JSON.parse(readFileSync(file, 'utf8')).entries.filter((e) => e.lang === 'pl' && e.kind === 'plural');
  if (entries.length === 0) throw new Error('plural-variants: brak wpisów kind:"plural" w i18n-web-divergence.json');
  return entries;
}

/** Wzorzec Fluent (`key = …`) jako tablica elementów: napis, zmienna albo select. */
function patternOf(text) {
  const [entry] = new FluentResource(text).body;
  if (!entry || entry.value === null || entry.value === undefined) throw new Error(`plural-variants: nie jest wzorcem Fluent: ${text.slice(0, 80)}`);
  return typeof entry.value === 'string' ? [entry.value] : entry.value;
}

/**
 * `value` z pliku rozbieżności jest zapisany w jednym wierszu (`{ $n -> [one] … *[other] … }`), a Fluent wymaga, by
 * warianty były w osobnych wierszach. Zamiana na postać wieloliniową (ta sama treść, ta sama kolejność wariantów);
 * zagnieżdżone `{ $x }` w wariantach zostają, bo nawiasy liczone są po głębokości.
 */
export function toMultiline(value) {
  let out = '';
  let i = 0;
  while (i < value.length) {
    const head = /^\{ \$\w+ -> /.exec(value.slice(i));
    if (!head) { out += value[i]; i += 1; continue; }
    let depth = 1;
    let j = i + head[0].length;
    for (; j < value.length && depth > 0; j += 1) {
      if (value[j] === '{') depth += 1;
      else if (value[j] === '}') depth -= 1;
    }
    if (depth !== 0) throw new Error(`plural-variants: niedomknięty select: ${value.slice(i, i + 60)}`);
    const body = value.slice(i + head[0].length, j - 1);
    const chunks = [];
    let d = 0;
    let cur = null;
    for (let k = 0; k < body.length; k += 1) {
      const rest = body.slice(k);
      const marker = d === 0 ? /^\s*(\*?\[\w+\])\s*/.exec(rest) : null;
      if (marker) {
        if (cur) chunks.push(cur);
        cur = { marker: marker[1], text: '' };
        k += marker[0].length - 1;
        continue;
      }
      if (body[k] === '{') d += 1;
      if (body[k] === '}') d -= 1;
      if (cur) cur.text += body[k];
    }
    if (cur) chunks.push(cur);
    out += `${head[0].trimEnd()}${chunks.map((c) => `\n    ${c.marker} ${c.text.trim()}`).join('')}\n}`;
    i = j;
  }
  return out;
}

const keyName = (variant) => variant.key.value;

/** Kategoria, którą Fluent wybrałby dla tej liczby, zawężona do kluczy zadeklarowanych w selekcie (inaczej domyślna). */
function resolvedKey(select, n) {
  const cat = PL_RULES.select(n);
  const keys = select.variants.map(keyName);
  if (keys.includes(cat)) return cat;
  return keyName(select.variants[select.star]);
}

/**
 * Kompiluje `value` dla jednego wyboru wariantów (`choice[i]` = indeks wariantu i-tego selektu) do regexpu
 * z grupami dla zmiennych. Zwraca { re, names } — names[g-1] = nazwa zmiennej grupy g (pierwsze wystąpienie).
 */
function compileChoice(pattern, selects, choice, displayVars) {
  const names = [];
  const seen = new Map();
  let selectNo = 0;
  const emit = (el) => {
    if (typeof el === 'string') return escapeRe(el);
    if (el.type === 'var') {
      if (seen.has(el.name)) return `\\${seen.get(el.name)}`;
      names.push(el.name);
      seen.set(el.name, names.length);
      return displayVars.has(el.name) ? NUMBER_GROUP : TEXT_GROUP;
    }
    throw new Error(`plural-variants: element ${el.type} nie jest obsługiwany`);
  };
  const parts = [];
  // Najdłuższy ciąg stałego tekstu tego wyboru (kotwica): gdy go nie ma w tekście, regexp nie jest uruchamiany.
  const runs = [];
  let run = '';
  const take = (el) => {
    if (typeof el === 'string') { run += el; parts.push(emit(el)); return; }
    runs.push(run);
    run = '';
    parts.push(emit(el));
  };
  for (const el of pattern) {
    if (typeof el === 'string' || el.type !== 'select') {
      take(el);
      continue;
    }
    const variant = el.variants[choice[selectNo]];
    selectNo += 1;
    for (const inner of Array.isArray(variant.value) ? variant.value : [variant.value]) {
      if (typeof inner === 'object' && inner.type === 'select') throw new Error('plural-variants: zagnieżdżony select');
      take(inner);
    }
  }
  runs.push(run);
  const anchor = runs.reduce((a, b) => (b.length > a.length ? b : a), '');
  return { re: new RegExp(`${EDGE_BEFORE}${parts.join('')}${EDGE_AFTER}`, 'gu'), names, anchor };
}

/** Wszystkie kombinacje wyborów wariantów (iloczyn kartezjański po selektach). */
function choices(selects) {
  let out = [[]];
  for (const s of selects) {
    const next = [];
    for (const prefix of out) for (let i = 0; i < s.variants.length; i += 1) next.push([...prefix, i]);
    out = next;
  }
  return out;
}

/** Zmienna `<nazwa>` przy selekcie `<nazwa>Num`: selektor steruje formą, wyświetlana jest zmienna bez „Num”. */
const displayOf = (selectorName) => selectorName.replace(/Num$/, '');

/** Wartość tekstową wzorca `webValue` (bez selektów) z wartościami zmiennych z dopasowania. */
function renderWeb(webPattern, vals, key) {
  return webPattern.map((el) => {
    if (typeof el === 'string') return el;
    if (el.type !== 'var') throw new Error(`plural-variants: ${key}: webValue ma element ${el.type}`);
    if (vals[el.name] === undefined) throw new Error(`plural-variants: ${key}: webValue używa „${el.name}”, którego nie ma w wariancie`);
    return vals[el.name];
  }).join('');
}

/** Przygotowanie wpisu: wzorzec `value` (deklarowana forma portu), wzorzec `webValue`, selekty. */
export function preparePlural(entry) {
  const pattern = patternOf(`${entry.key} = ${toMultiline(entry.value)}`);
  const webPattern = patternOf(`${entry.key} = ${entry.webValue}`);
  if (webPattern.some((el) => typeof el === 'object' && el.type === 'select')) {
    throw new Error(`plural-variants: ${entry.key}: webValue nie może zawierać selektu`);
  }
  const selects = pattern.filter((el) => typeof el === 'object' && el.type === 'select');
  if (selects.length === 0) throw new Error(`plural-variants: ${entry.key}: value bez selektu`);
  const displayVars = new Set(selects.map((s) => displayOf(s.selector.name)));
  const combos = choices(selects).map((choice) => ({ choice, ...compileChoice(pattern, selects, choice, displayVars) }));
  return { key: entry.key, selects, combos, webPattern };
}

/**
 * Dopasowania jednego wpisu w tekście: { start, end, stale, replacement? }. Zmienne dopasowania (np. zmienna z innego
 * wpisu plural, jak „Koszt jednej jednostki: 1 rekrut” w „Możesz zwerbować …”) są same rozwijane, zanim trafią do webValue.
 */
function innerExpand(vals, all, depth) {
  if (depth >= 3) return vals;
  const out = {};
  for (const [name, value] of Object.entries(vals)) out[name] = expandPluralVariants(value, all, null, depth + 1).out;
  return out;
}

function matchesOf(prepared, text, all, depth) {
  const found = [];
  for (const combo of prepared.combos) {
    if (combo.anchor && !text.includes(combo.anchor)) continue;
    for (const m of text.matchAll(combo.re)) {
      const vals = {};
      combo.names.forEach((name, i) => { vals[name] = m[i + 1]; });
      let verdict = 'valid';
      for (let s = 0; s < prepared.selects.length && verdict === 'valid'; s += 1) {
        const select = prepared.selects[s];
        const shown = vals[displayOf(select.selector.name)];
        if (shown === undefined || !NUMBER_TEXT.test(shown)) { verdict = 'skip'; break; }
        const n = Number(shown);
        const want = resolvedKey(select, n);
        if (keyName(select.variants[combo.choice[s]]) !== want) verdict = 'stale';
      }
      if (verdict === 'skip') continue;
      found.push({
        start: m.index,
        end: m.index + m[0].length,
        stale: verdict === 'stale',
        replacement: verdict === 'valid' ? renderWeb(prepared.webPattern, innerExpand(vals, all, depth), prepared.key) : null,
      });
    }
  }
  return found;
}

/**
 * Zamienia wyrenderowane warianty wpisów `prepared` (z `preparePluralEntries`) w `text` na `webValue`. Najpierw zbiera
 * wszystkie dopasowania, potem bierze niepokrywające się (od początku, najdłuższe). Błędna forma liczebnika jest liczona
 * jako `stale` i tekst zostaje bez zmian.
 *
 * Strażnik kontekstu (`web`, tekst weba tego samego kroku; `null` = bez strażnika): ta sama fraza bywa w webie w dwóch
 * miejscach z różną formą (np. „Głód wojska za 2 tury” w pasku HUD — web odmienia przez `slowoTuraHud` — i „… za 2 tur”
 * w panelu imperium — web wpisuje „tur”). Wariant portu zamieniam na `webValue` tylko wtedy, gdy web zawiera tę
 * zamianę i NIE zawiera oryginalnego fragmentu portu. Inaczej fragment zostaje i różni się od weba, więc jest zgłoszony.
 */
export function expandPluralVariants(text, prepared, web = null, depth = 0) {
  const found = [];
  for (const p of prepared) {
    for (const f of matchesOf(p, text, prepared, depth)) found.push({ ...f, key: p.key });
  }
  // Ten sam fragment może pasować do kilku kombinacji wariantów (np. „Podatku” = few/many/other): wygrywa dopasowanie
  // poprawne, błędną formę liczymy tylko wtedy, gdy żaden wariant nie pasuje do tego fragmentu.
  const bySpan = new Map();
  for (const f of found) {
    const k = `${f.start}:${f.end}`;
    const prev = bySpan.get(k);
    if (!prev || (prev.stale && !f.stale)) bySpan.set(k, f);
  }
  const unique = [...bySpan.values()];
  unique.sort((a, b) => a.start - b.start || b.end - a.end);
  let out = '';
  let last = 0;
  let n = 0;
  let stale = 0;
  let kept = 0;
  const byKey = {};
  for (const f of unique) {
    if (f.start < last) continue;
    out += text.slice(last, f.start);
    const original = text.slice(f.start, f.end);
    if (f.stale) {
      stale += 1;
      out += original;
    } else if (web === null || (web.includes(f.replacement) && !web.includes(original))) {
      n += 1;
      byKey[f.key] = (byKey[f.key] ?? 0) + 1;
      out += f.replacement;
    } else {
      kept += 1;
      out += original;
    }
    last = f.end;
  }
  out += text.slice(last);
  return { out, n, stale, kept, byKey };
}

/** Wpisy plural z pliku rozbieżności przygotowane do `expandPluralVariants` (locales/pl + webValue). */
export function preparePluralEntries(entries = loadPluralEntries()) {
  return entries.map((e) => preparePlural(e));
}

/**
 * Krok dla harnessów repin: `apply(tekst, tekstWeba)` zamienia warianty w tekście portu (napisy; inne wartości bez zmian),
 * a `acc` zlicza zamiany (`n`), zostawione przez strażnika kontekstu (`kept`), błędne formy (`stale`, każda liczy się jako
 * różnica) i rozkład per klucz (`byKey`).
 */
export function pluralPortExpander(prepared = preparePluralEntries()) {
  const acc = { n: 0, stale: 0, kept: 0, byKey: {} };
  /** `web` = tekst weba tego samego kroku (strażnik kontekstu). */
  const apply = (value, web) => {
    if (typeof value !== 'string') return value;
    const r = expandPluralVariants(value, prepared, typeof web === 'string' ? web : null);
    acc.n += r.n;
    acc.stale += r.stale;
    acc.kept += r.kept;
    for (const [k, v] of Object.entries(r.byKey)) acc.byKey[k] = (acc.byKey[k] ?? 0) + v;
    return r.out;
  };
  return { apply, acc };
}
