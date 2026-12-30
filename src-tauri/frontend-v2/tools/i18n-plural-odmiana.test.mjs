/**
 * i18n-plural-odmiana.test.mjs: K1, K3 and K4 of R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223.
 *
 * The 55 keys of the list show a number with a Polish (and English) noun whose form depends on the number. The displayed
 * text is `String(n)` as before; the number only selects the form (`<nazwa>Num`, see src/ui/formatPlI18n.ts).
 *
 * The expected texts below are typed by hand from the rules of the task (CLDR categories: pl one = 1, few = 2-4 and 22-24,
 * many = 0, 5-21, 25-31 ..., other = fractions; en one = 1). They are NOT computed by the code under test. A row is
 * `args(n, lang)`: the arguments as the src call sites pass them (display `String(n)`, selector `n`). Real @fluent/bundle and the
 * real files locales/pl and locales/en are used.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FluentBundle, FluentResource } from '@fluent/bundle';

const LOCALES = new URL('../../../locales/', import.meta.url);
const DIVERGENCE = JSON.parse(readFileSync(new URL('./i18n-web-divergence.json', import.meta.url), 'utf8'));

/** Bundle as the app builds it (src/i18n/core.ts: useIsolating false, all .ftl files of one language). */
function bundleFor(lang, sources = null) {
  const bundle = new FluentBundle(lang, { useIsolating: false });
  if (sources) {
    for (const src of sources) bundle.addResource(new FluentResource(src));
    return bundle;
  }
  const dir = new URL(`${lang}/`, LOCALES);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.ftl')).sort()) {
    bundle.addResource(new FluentResource(readFileSync(new URL(f, dir), 'utf8')));
  }
  return bundle;
}

/** Text of `key` with `args`; any error of Fluent (missing argument, unknown message) fails the test. */
export function render(bundle, key, args) {
  const msg = bundle.getMessage(key);
  assert.ok(msg && msg.value, `brak klucza ${key} w ${bundle.locales}`);
  const errors = [];
  const out = bundle.formatPattern(msg.value, args, errors);
  assert.deepEqual(errors.map(String), [], `${key}: błąd Fluent`);
  return out;
}

const PL = bundleFor('pl');
const EN = bundleFor('en');

// Hand-typed rows. `pl` maps each sample number to the full expected text; 1.5 is the fraction (form `other`).
const PL_SAMPLES = [0, 1, 2, 5, 12, 21, 22, 25, 1.5];
const d = (n) => String(n);
const ROWS = [
  { key: 'ng-city-limit-opt', args: (n) => ({ count: d(n), countNum: n }),
    pl: ['0 miast', '1 miasto', '2 miasta', '5 miast', '12 miast', '21 miast', '22 miasta', '25 miast', '1.5 miasta'],
    en: ['1 city', '2 cities'] },
  { key: 'ng-matrix-note', args: (n) => ({ count: d(n), countNum: n, active: '69' }),
    pl: ['0 wskaźników · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69', '1 wskaźnik · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69',
      '2 wskaźniki · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69', '5 wskaźników · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69',
      '12 wskaźników · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69', '21 wskaźników · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69',
      '22 wskaźniki · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69', '25 wskaźników · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69',
      '1.5 wskaźnika · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69'],
    en: ['1 indicator · median of all 15 civilisations · active by default: 69', '2 indicators · median of all 15 civilisations · active by default: 69'] },
  { key: 'hd-duza-liczba-osiedla-miast', args: (n) => ({ osiedla: d(n), osiedlaNum: n }),
    pl: ['Duża liczba: 0 miast', 'Duża liczba: 1 miasto', 'Duża liczba: 2 miasta', 'Duża liczba: 5 miast', 'Duża liczba: 12 miast',
      'Duża liczba: 21 miast', 'Duża liczba: 22 miasta', 'Duża liczba: 25 miast', 'Duża liczba: 1.5 miasta'],
    en: ['Large number: 1 city', 'Large number: 2 cities'] },
  { key: 'hd-podsumowanie-summary-surowcow', args: (n) => ({ summary: d(n), summaryNum: n }),
    pl: ['Podsumowanie: 0 surowców magazynowanych bez alertu (OK / wszystkie)', 'Podsumowanie: 1 surowiec magazynowany bez alertu (OK / wszystkie)',
      'Podsumowanie: 2 surowce magazynowane bez alertu (OK / wszystkie)', 'Podsumowanie: 5 surowców magazynowanych bez alertu (OK / wszystkie)',
      'Podsumowanie: 12 surowców magazynowanych bez alertu (OK / wszystkie)', 'Podsumowanie: 21 surowców magazynowanych bez alertu (OK / wszystkie)',
      'Podsumowanie: 22 surowce magazynowane bez alertu (OK / wszystkie)', 'Podsumowanie: 25 surowców magazynowanych bez alertu (OK / wszystkie)',
      'Podsumowanie: 1.5 surowców magazynowanych bez alertu (OK / wszystkie)'],
    en: ['Summary: 1 stored resource without an alert (OK / all)', 'Summary: 2 stored resources without an alert (OK / all)'] },
  { key: 'hd-mozna-zwerbowac-rekrutekw-peln', args: (n) => ({ rekrutEkw: d(n), rekrutEkwNum: n }),
    pl: ['Można zwerbować: 0 pełnych jednostek z całej puli', 'Można zwerbować: 1 pełna jednostka z całej puli', 'Można zwerbować: 2 pełne jednostki z całej puli',
      'Można zwerbować: 5 pełnych jednostek z całej puli', 'Można zwerbować: 12 pełnych jednostek z całej puli', 'Można zwerbować: 21 pełnych jednostek z całej puli',
      'Można zwerbować: 22 pełne jednostki z całej puli', 'Można zwerbować: 25 pełnych jednostek z całej puli', 'Można zwerbować: 1.5 pełnej jednostki z całej puli'],
    en: ['Can recruit: 1 full unit from the whole pool', 'Can recruit: 2 full units from the whole pool'] },
  { key: 'hd-manpower-rekrfull-mozesz-zwerb', args: (n) => ({ rekrFull: '3/10', recruitCount: d(n), recruitCountNum: n, recruitCostTitle: '' }),
    pl: ['Manpower: 3/10 · Możesz zwerbować 0 pełnych jednostek · Kliknij po szczegóły.', 'Manpower: 3/10 · Możesz zwerbować 1 pełną jednostkę · Kliknij po szczegóły.',
      'Manpower: 3/10 · Możesz zwerbować 2 pełne jednostki · Kliknij po szczegóły.', 'Manpower: 3/10 · Możesz zwerbować 5 pełnych jednostek · Kliknij po szczegóły.',
      'Manpower: 3/10 · Możesz zwerbować 12 pełnych jednostek · Kliknij po szczegóły.', 'Manpower: 3/10 · Możesz zwerbować 21 pełnych jednostek · Kliknij po szczegóły.',
      'Manpower: 3/10 · Możesz zwerbować 22 pełne jednostki · Kliknij po szczegóły.', 'Manpower: 3/10 · Możesz zwerbować 25 pełnych jednostek · Kliknij po szczegóły.',
      'Manpower: 3/10 · Możesz zwerbować 1.5 pełnej jednostki · Kliknij po szczegóły.'],
    en: ['Manpower: 3/10 · You can recruit 1 full unit · Click for details.', 'Manpower: 3/10 · You can recruit 2 full units · Click for details.'] },
  { key: 'hd-koszt-jednej-jednostki-kosztje', args: (n) => ({ kosztJednostki: d(n), kosztJednostkiNum: n }),
    pl: ['Koszt jednej jednostki: 0 rekrutów', 'Koszt jednej jednostki: 1 rekrut', 'Koszt jednej jednostki: 2 rekrutów', 'Koszt jednej jednostki: 5 rekrutów',
      'Koszt jednej jednostki: 12 rekrutów', 'Koszt jednej jednostki: 21 rekrutów', 'Koszt jednej jednostki: 22 rekrutów', 'Koszt jednej jednostki: 25 rekrutów',
      'Koszt jednej jednostki: 1.5 rekruta'],
    en: ['Cost of one unit: 1 recruit', 'Cost of one unit: 2 recruits'] },
  { key: 'urc-buy-many', args: (n) => ({ q: d(n), qNum: n, cost: '100 PN' }),
    pl: ['Rekrutuj 0 jednostek za 100 PN ze skarbca', 'Rekrutuj 1 jednostkę za 100 PN ze skarbca', 'Rekrutuj 2 jednostki za 100 PN ze skarbca',
      'Rekrutuj 5 jednostek za 100 PN ze skarbca', 'Rekrutuj 12 jednostek za 100 PN ze skarbca', 'Rekrutuj 21 jednostek za 100 PN ze skarbca',
      'Rekrutuj 22 jednostki za 100 PN ze skarbca', 'Rekrutuj 25 jednostek za 100 PN ze skarbca', 'Rekrutuj 1.5 jednostki za 100 PN ze skarbca'],
    en: ['Recruit 1 unit for 100 PN from the treasury', 'Recruit 2 units for 100 PN from the treasury'] },
  { key: 'ttvw-rate-tur-przy-rate2', args: (n) => ({ rate: d(n), rateNum: n, rate2: '3' }),
    pl: ['≈ 0 tur przy 3 PN/turę', '≈ 1 tura przy 3 PN/turę', '≈ 2 tury przy 3 PN/turę', '≈ 5 tur przy 3 PN/turę', '≈ 12 tur przy 3 PN/turę',
      '≈ 21 tur przy 3 PN/turę', '≈ 22 tury przy 3 PN/turę', '≈ 25 tur przy 3 PN/turę', '≈ 1.5 tury przy 3 PN/turę'],
    en: ['≈ 1 turn at 3 Science pts/turn', '≈ 2 turns at 3 Science pts/turn'] },
  { key: 'k06b-garnizon-odfortyfikuj-wszystkie-hiddenc', args: (n) => ({ hiddenCount: d(n), hiddenCountNum: n }),
    pl: ['Odfortyfikuj wszystkie 0 jednostek — zostają na heksie miasta', 'Odfortyfikuj wszystkie 1 jednostkę — zostają na heksie miasta',
      'Odfortyfikuj wszystkie 2 jednostki — zostają na heksie miasta', 'Odfortyfikuj wszystkie 5 jednostek — zostają na heksie miasta',
      'Odfortyfikuj wszystkie 12 jednostek — zostają na heksie miasta', 'Odfortyfikuj wszystkie 21 jednostek — zostają na heksie miasta',
      'Odfortyfikuj wszystkie 22 jednostki — zostają na heksie miasta', 'Odfortyfikuj wszystkie 25 jednostek — zostają na heksie miasta',
      'Odfortyfikuj wszystkie 1.5 jednostki — zostają na heksie miasta'],
    en: ['Unfortify all 1 unit — they stay on the city hex', 'Unfortify all 2 units — they stay on the city hex'] },
  { key: 'k07b-p1-grozi-bunt-revoltgraceremai-tu', args: (n) => ({ revoltGraceRemai: d(n), revoltGraceRemaiNum: n }),
    pl: ['Grozi bunt · 0 tur', 'Grozi bunt · 1 tura', 'Grozi bunt · 2 tury', 'Grozi bunt · 5 tur', 'Grozi bunt · 12 tur', 'Grozi bunt · 21 tur',
      'Grozi bunt · 22 tury', 'Grozi bunt · 25 tur', 'Grozi bunt · 1.5 tury'],
    en: ['Revolt threatens · 1 turn', 'Revolt threatens · 2 turns'] },
  { key: 'dddy-wymiana-co-ture-przez', args: (n) => ({ turns: d(n), turnsNum: n }),
    pl: ['Wymiana co turę przez 0 tur', 'Wymiana co turę przez 1 turę', 'Wymiana co turę przez 2 tury', 'Wymiana co turę przez 5 tur',
      'Wymiana co turę przez 12 tur', 'Wymiana co turę przez 21 tur', 'Wymiana co turę przez 22 tury', 'Wymiana co turę przez 25 tur',
      'Wymiana co turę przez 1.5 tury'],
    en: ['Exchange every turn for 1 turn', 'Exchange every turn for 2 turns'] },
  { key: 'dddy-lacznie-turns-przez-turns2', args: (n) => ({ turns: '10', turns2: d(n), turns2Num: n }),
    pl: ['łącznie 10 ¤ przez 0 tur', 'łącznie 10 ¤ przez 1 turę', 'łącznie 10 ¤ przez 2 tury', 'łącznie 10 ¤ przez 5 tur', 'łącznie 10 ¤ przez 12 tur',
      'łącznie 10 ¤ przez 21 tur', 'łącznie 10 ¤ przez 22 tury', 'łącznie 10 ¤ przez 25 tur', 'łącznie 10 ¤ przez 1.5 tury'],
    en: ['10 ¤ in total over 1 turn', '10 ¤ in total over 2 turns'] },
  { key: 'dddy-lacznie-turns-label-przez', args: (n, lang) => ({ turns: '10', label: lang === 'pl' ? 'Pracy' : 'Labour', turns2: d(n), turns2Num: n }),
    pl: ['łącznie 10 Pracy przez 0 tur', 'łącznie 10 Pracy przez 1 turę', 'łącznie 10 Pracy przez 2 tury', 'łącznie 10 Pracy przez 5 tur',
      'łącznie 10 Pracy przez 12 tur', 'łącznie 10 Pracy przez 21 tur', 'łącznie 10 Pracy przez 22 tury', 'łącznie 10 Pracy przez 25 tur',
      'łącznie 10 Pracy przez 1.5 tury'],
    en: ['10 Labour in total over 1 turn', '10 Labour in total over 2 turns'] },
  { key: 'edpl-glod-wojska-za-zywnosckarencja', args: (n) => ({ zywnoscKarencjaZ: d(n), zywnoscKarencjaZNum: n }),
    pl: ['Głód wojska za 0 tur', 'Głód wojska za 1 turę', 'Głód wojska za 2 tury', 'Głód wojska za 5 tur', 'Głód wojska za 12 tur',
      'Głód wojska za 21 tur', 'Głód wojska za 22 tury', 'Głód wojska za 25 tur', 'Głód wojska za 1.5 tury'],
    en: ['Army starvation in 1 turn', 'Army starvation in 2 turns'] },
  { key: 'edpl-z-citizenrescount-surowcow-wym', args: (n, lang) => ({ citizenResCount: d(n), citizenResCountNum: n }),
    pl: ['z 0 surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz', 'z 1 surowca wymaganego w tej epoce osobno, nie ich sumy. Wiersz',
      'z 2 surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz', 'z 5 surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz',
      'z 12 surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz', 'z 21 surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz',
      'z 22 surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz', 'z 25 surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz',
      'z 1.5 surowca wymaganego w tej epoce osobno, nie ich sumy. Wiersz'],
    en: ['of the 1 resource required in this era separately, not their sum. The', 'of the 2 resources required in this era separately, not their sum. The'] },
  { key: 'k04c-kultura-borderradius-pierscieni', args: (n) => ({ borderRadius: d(n), borderRadiusNum: n }),
    pl: ['+0 pierścieni', '+1 pierścień', '+2 pierścienie', '+5 pierścieni', '+12 pierścieni', '+21 pierścieni', '+22 pierścienie', '+25 pierścieni', '+1.5 pierścienia'],
    en: ['+1 ring', '+2 rings'] },
  { key: 'k04d-kultura-borderradius-pierscieni-wokol', args: (n) => ({ borderRadius: d(n), borderRadiusNum: n }),
    pl: ['+0 pierścieni wokół miasta', '+1 pierścień wokół miasta', '+2 pierścienie wokół miasta', '+5 pierścieni wokół miasta', '+12 pierścieni wokół miasta',
      '+21 pierścieni wokół miasta', '+22 pierścienie wokół miasta', '+25 pierścieni wokół miasta', '+1.5 pierścienia wokół miasta'],
    en: ['+1 ring around the city', '+2 rings around the city'] },
  { key: 'k08e-karty-b-borderradius-pierscieni-wokol', args: (n) => ({ borderRadius: d(n), borderRadiusNum: n }),
    pl: ['+0 pierścieni wokół miasta', '+1 pierścień wokół miasta', '+2 pierścienie wokół miasta', '+5 pierścieni wokół miasta', '+12 pierścieni wokół miasta',
      '+21 pierścieni wokół miasta', '+22 pierścienie wokół miasta', '+25 pierścieni wokół miasta', '+1.5 pierścienia wokół miasta'],
    en: ['+1 ring around the city', '+2 rings around the city'] },
  { key: 'k04c-wyzywienie-ludnoscabsolutna-osob', args: (n) => ({ ludnoscAbsolutna: d(n), ludnoscAbsolutnaNum: n }), fraction: false,
    pl: ['≈ 0 osób', '≈ 1 osoba', '≈ 2 osoby', '≈ 5 osób', '≈ 12 osób', '≈ 21 osób', '≈ 22 osoby', '≈ 25 osób'],
    en: ['≈ 1 person', '≈ 2 people'] },
  { key: 'k04d-zycie-osobrazem-osob', args: (n) => ({ osobRazem: d(n), osobRazemNum: n }), fraction: false,
    pl: ['≈ 0 osób', '≈ 1 osoba', '≈ 2 osoby', '≈ 5 osób', '≈ 12 osób', '≈ 21 osób', '≈ 22 osoby', '≈ 25 osób'],
    en: ['≈ 1 person', '≈ 2 people'] },
  { key: 'k08e-karty-a-osobrazem-osob', args: (n) => ({ osobRazem: d(n), osobRazemNum: n }), fraction: false,
    pl: ['≈ 0 osób', '≈ 1 osoba', '≈ 2 osoby', '≈ 5 osób', '≈ 12 osób', '≈ 21 osób', '≈ 22 osoby', '≈ 25 osób'],
    en: ['≈ 1 person', '≈ 2 people'] },
  { key: 'k08e-magazyn-osobrazem-osob', args: (n) => ({ osobRazem: d(n), osobRazemNum: n }), fraction: false,
    pl: ['≈ 0 osób', '≈ 1 osoba', '≈ 2 osoby', '≈ 5 osób', '≈ 12 osób', '≈ 21 osób', '≈ 22 osoby', '≈ 25 osób'],
    en: ['≈ 1 person', '≈ 2 people'] },
  { key: 'k04d-zycie-max-popcapaktualny-mieszkancow', args: (n) => ({ popCapAktualny: d(n), popCapAktualnyNum: n }),
    pl: ['max 0 mieszkańców', 'max 1 mieszkaniec', 'max 2 mieszkańców', 'max 5 mieszkańców', 'max 12 mieszkańców', 'max 21 mieszkańców',
      'max 22 mieszkańców', 'max 25 mieszkańców', 'max 1.5 mieszkańca'],
    en: ['max 1 resident', 'max 2 residents'] },
  { key: 'k08e-karty-a-max-popcapaktualny-mieszkancow', args: (n) => ({ popCapAktualny: d(n), popCapAktualnyNum: n }),
    pl: ['max 0 mieszkańców', 'max 1 mieszkaniec', 'max 2 mieszkańców', 'max 5 mieszkańców', 'max 12 mieszkańców', 'max 21 mieszkańców',
      'max 22 mieszkańców', 'max 25 mieszkańców', 'max 1.5 mieszkańca'],
    en: ['max 1 resident', 'max 2 residents'] },
  { key: 'k07b-p1-pelny-zasieg-borderr-pol', args: (n) => ({ borderR: d(n), borderRNum: n }),
    pl: ['Pełny zasięg (~0 pól) na mapie świata.', 'Pełny zasięg (~1 pole) na mapie świata.', 'Pełny zasięg (~2 pola) na mapie świata.',
      'Pełny zasięg (~5 pól) na mapie świata.', 'Pełny zasięg (~12 pól) na mapie świata.', 'Pełny zasięg (~21 pól) na mapie świata.',
      'Pełny zasięg (~22 pola) na mapie świata.', 'Pełny zasięg (~25 pól) na mapie świata.', 'Pełny zasięg (~1.5 pola) na mapie świata.'],
    en: ['Full range (~1 hex) on the world map.', 'Full range (~2 hexes) on the world map.'] },
  { key: 'k07b-p1-pelny-zasieg-total-pol', args: (n) => ({ total: d(n), totalNum: n }),
    pl: ['Pełny zasięg (~0 pól) i granice kultury widoczne na mapie świata.', 'Pełny zasięg (~1 pole) i granice kultury widoczne na mapie świata.',
      'Pełny zasięg (~2 pola) i granice kultury widoczne na mapie świata.', 'Pełny zasięg (~5 pól) i granice kultury widoczne na mapie świata.',
      'Pełny zasięg (~12 pól) i granice kultury widoczne na mapie świata.', 'Pełny zasięg (~21 pól) i granice kultury widoczne na mapie świata.',
      'Pełny zasięg (~22 pola) i granice kultury widoczne na mapie świata.', 'Pełny zasięg (~25 pól) i granice kultury widoczne na mapie świata.',
      'Pełny zasięg (~1.5 pola) i granice kultury widoczne na mapie świata.'],
    en: ['Full range (~1 hex) and culture borders visible on the world map.', 'Full range (~2 hexes) and culture borders visible on the world map.'] },
  { key: 'k06b-garnizon-total-pol-roboczy-kultura', args: (n) => ({ total: d(n), totalNum: n }),
    pl: ['~0 pól (roboczy + kultura)', '~1 pole (roboczy + kultura)', '~2 pola (roboczy + kultura)', '~5 pól (roboczy + kultura)', '~12 pól (roboczy + kultura)',
      '~21 pól (roboczy + kultura)', '~22 pola (roboczy + kultura)', '~25 pól (roboczy + kultura)', '~1.5 pola (roboczy + kultura)'],
    en: ['~1 hex (working + culture)', '~2 hexes (working + culture)'] },
  { key: 'bmhd-zywnosc-powstaje-tylko-na', args: (n) => ({ waitingHexes: d(n), waitingHexesNum: n }),
    pl: ['żywność powstaje tylko na polach z obywatelami (0 pól czeka na obywatela).', 'żywność powstaje tylko na polach z obywatelami (1 pole czeka na obywatela).',
      'żywność powstaje tylko na polach z obywatelami (2 pola czekają na obywatela).', 'żywność powstaje tylko na polach z obywatelami (5 pól czeka na obywatela).',
      'żywność powstaje tylko na polach z obywatelami (12 pól czeka na obywatela).', 'żywność powstaje tylko na polach z obywatelami (21 pól czeka na obywatela).',
      'żywność powstaje tylko na polach z obywatelami (22 pola czekają na obywatela).', 'żywność powstaje tylko na polach z obywatelami (25 pól czeka na obywatela).',
      'żywność powstaje tylko na polach z obywatelami (1.5 pola czeka na obywatela).'],
    en: ['food is produced only on hexes with citizens (1 hex waiting for a citizen).', 'food is produced only on hexes with citizens (2 hexes waiting for a citizen).'] },
  { key: 'k07b-p2-wgraj-nazwa-budynki-pozycji', args: (n) => ({ nazwa: 'Forum', budynki: d(n), budynkiNum: n }),
    pl: ['Wgraj „Forum” (0 pozycji)', 'Wgraj „Forum” (1 pozycja)', 'Wgraj „Forum” (2 pozycje)', 'Wgraj „Forum” (5 pozycji)', 'Wgraj „Forum” (12 pozycji)',
      'Wgraj „Forum” (21 pozycji)', 'Wgraj „Forum” (22 pozycje)', 'Wgraj „Forum” (25 pozycji)', 'Wgraj „Forum” (1.5 pozycji)'],
    en: ['Load “Forum” (1 item)', 'Load “Forum” (2 items)'] },
  { key: 'kcs-trasy-handlowe-z-budynkiem', args: (n) => ({ premiaTrasHandlo: '2', aktywneTrasyCoun: d(n), aktywneTrasyCounNum: n }),
    pl: ['Trasy handlowe z budynkiem: +2 do handlu brutto (0 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (1 aktywna — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (2 aktywne — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (5 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (12 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (21 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (22 aktywne — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (25 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (1.5 aktywnej — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).'],
    en: ['Trade routes with a building: +2 to gross trade (1 active — details of routes and partners in the Trade panel, resource bar token).',
      'Trade routes with a building: +2 to gross trade (2 active — details of routes and partners in the Trade panel, resource bar token).'] },
  { key: 'k08d-handel-trasy-handlowe-z-budynkiem', args: (n) => ({ premiaTrasHandlo: '2', aktywneTrasyCoun: d(n), aktywneTrasyCounNum: n }),
    pl: ['Trasy handlowe z budynkiem: +2 do handlu brutto (0 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (1 aktywna — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (2 aktywne — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (5 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (12 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (21 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (22 aktywne — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (25 aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).',
      'Trasy handlowe z budynkiem: +2 do handlu brutto (1.5 aktywnej — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).'],
    en: ['Trade routes with a building: +2 to gross trade (1 active — details of routes and partners in the Trade panel, resource bar token).',
      'Trade routes with a building: +2 to gross trade (2 active — details of routes and partners in the Trade panel, resource bar token).'] },
  { key: 'dtbt-wybierz-czas-umowy-od', args: (n) => ({ maxTurns: d(n), maxTurnsNum: n }),
    pl: ['Wybierz czas umowy od 1 do 0 tur', 'Wybierz czas umowy od 1 do 1 tury', 'Wybierz czas umowy od 1 do 2 tur', 'Wybierz czas umowy od 1 do 5 tur',
      'Wybierz czas umowy od 1 do 12 tur', 'Wybierz czas umowy od 1 do 21 tur', 'Wybierz czas umowy od 1 do 22 tur', 'Wybierz czas umowy od 1 do 25 tur',
      'Wybierz czas umowy od 1 do 1.5 tury'],
    en: ['Choose a deal duration from 1 to 1 turn', 'Choose a deal duration from 1 to 2 turns'] },
  { key: 'session-map-summary', args: (n) => ({ width: '10', height: '20', count: d(n), countNum: n }),
    pl: ['Silnik zwrócił mapę 10 × 20 (0 kafli).', 'Silnik zwrócił mapę 10 × 20 (1 kafel).', 'Silnik zwrócił mapę 10 × 20 (2 kafle).', 'Silnik zwrócił mapę 10 × 20 (5 kafli).',
      'Silnik zwrócił mapę 10 × 20 (12 kafli).', 'Silnik zwrócił mapę 10 × 20 (21 kafli).', 'Silnik zwrócił mapę 10 × 20 (22 kafle).', 'Silnik zwrócił mapę 10 × 20 (25 kafli).',
      'Silnik zwrócił mapę 10 × 20 (1.5 kafli).'],
    en: ['The engine returned a 10 × 20 map (1 hex).', 'The engine returned a 10 × 20 map (2 hexes).'] },
  { key: 'save-saved', args: (n) => ({ count: d(n), countNum: n }),
    pl: ['Gra zapisana (0 znaków).', 'Gra zapisana (1 znak).', 'Gra zapisana (2 znaki).', 'Gra zapisana (5 znaków).', 'Gra zapisana (12 znaków).',
      'Gra zapisana (21 znaków).', 'Gra zapisana (22 znaki).', 'Gra zapisana (25 znaków).', 'Gra zapisana (1.5 znaka).'],
    en: ['Game saved (1 character).', 'Game saved (2 characters).'] },
  { key: 'err-field-power-count', args: (n) => ({ asked: d(n), askedNum: n, got: '3' }),
    pl: ['Siła pola: żądano 0 jednostek, silnik zwrócił 3.', 'Siła pola: żądano 1 jednostkę, silnik zwrócił 3.', 'Siła pola: żądano 2 jednostki, silnik zwrócił 3.',
      'Siła pola: żądano 5 jednostek, silnik zwrócił 3.', 'Siła pola: żądano 12 jednostek, silnik zwrócił 3.', 'Siła pola: żądano 21 jednostek, silnik zwrócił 3.',
      'Siła pola: żądano 22 jednostki, silnik zwrócił 3.', 'Siła pola: żądano 25 jednostek, silnik zwrócił 3.', 'Siła pola: żądano 1.5 jednostki, silnik zwrócił 3.'],
    en: ['Field power: asked for 1 unit, the engine returned 3.', 'Field power: asked for 2 units, the engine returned 3.'] },
  { key: 'hd-brutto-income-pkt-pieniadza', args: (n) => ({ income: '12', routes: d(n), routesNum: n, income2: '7' }),
    pl: ['BRUTTO: 12 pkt Pieniądza/turę (dochód z 0 aktywnych tras handlowych) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 1 aktywnej trasy handlowej) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 2 aktywnych tras handlowych) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 5 aktywnych tras handlowych) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 12 aktywnych tras handlowych) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 21 aktywnych tras handlowych) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 22 aktywnych tras handlowych) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 25 aktywnych tras handlowych) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)',
      'BRUTTO: 12 pkt Pieniądza/turę (dochód z 1.5 aktywnej trasy handlowej) → NETTO: 7 (trasy nie mają kosztów; ten dochód jest już wliczony we wpływy Skarbca)'],
    en: ['GROSS: 12 Money pts/turn (income from 1 active trade route) → NET: 7 (routes have no costs; this income is already included in Treasury income)',
      'GROSS: 12 Money pts/turn (income from 2 active trade routes) → NET: 7 (routes have no costs; this income is already included in Treasury income)'] },
  { key: 'k04b-queue-kup-natychmiast-za-goldkoszt', args: (n) => ({ goldKoszt: d(n), goldKosztNum: n }),
    pl: ['Kup natychmiast za 0 złota (×2 kosztu Pracy)', 'Kup natychmiast za 1 złoto (×2 kosztu Pracy)', 'Kup natychmiast za 2 złota (×2 kosztu Pracy)',
      'Kup natychmiast za 5 złota (×2 kosztu Pracy)', 'Kup natychmiast za 12 złota (×2 kosztu Pracy)', 'Kup natychmiast za 21 złota (×2 kosztu Pracy)',
      'Kup natychmiast za 22 złota (×2 kosztu Pracy)', 'Kup natychmiast za 25 złota (×2 kosztu Pracy)', 'Kup natychmiast za 1.5 złota (×2 kosztu Pracy)'],
    en: ['Buy now for 1 gold (×2 Labour cost)', 'Buy now for 2 gold (×2 Labour cost)'] },
  { key: 'k04b-queue-dodaj-do-kolejki-koszt', args: (n) => ({ koszt: d(n), kosztNum: n }),
    pl: ['Dodaj do kolejki · 0 pracy', 'Dodaj do kolejki · 1 praca', 'Dodaj do kolejki · 2 pracy', 'Dodaj do kolejki · 5 pracy', 'Dodaj do kolejki · 12 pracy',
      'Dodaj do kolejki · 21 pracy', 'Dodaj do kolejki · 22 pracy', 'Dodaj do kolejki · 25 pracy', 'Dodaj do kolejki · 1.5 pracy'],
    en: ['Add to queue · 1 labour', 'Add to queue · 2 labour'] },
  { key: 'k05b-karty-koszt-koszt-pracy', args: (n) => ({ koszt: d(n), kosztNum: n }),
    pl: ['Koszt: 0 pracy', 'Koszt: 1 praca', 'Koszt: 2 pracy', 'Koszt: 5 pracy', 'Koszt: 12 pracy', 'Koszt: 21 pracy', 'Koszt: 22 pracy', 'Koszt: 25 pracy', 'Koszt: 1.5 pracy'],
    en: ['Cost: 1 labour', 'Cost: 2 labour'] },
  { key: 'k06b-jednostki-zapas-calej-cywilizacji-pool', args: (n) => ({ pool: d(n), poolNum: n }),
    pl: ['Zapas całej cywilizacji: 0 Pracy.', 'Zapas całej cywilizacji: 1 Praca.', 'Zapas całej cywilizacji: 2 Pracy.', 'Zapas całej cywilizacji: 5 Pracy.',
      'Zapas całej cywilizacji: 12 Pracy.', 'Zapas całej cywilizacji: 21 Pracy.', 'Zapas całej cywilizacji: 22 Pracy.', 'Zapas całej cywilizacji: 25 Pracy.',
      'Zapas całej cywilizacji: 1.5 Pracy.'],
    en: ['Stock of the whole civilisation: 1 Labour.', 'Stock of the whole civilisation: 2 Labour.'] },
  { key: 'k06b-kolejki-szacunek-przy-pracabudynki-pra', args: (n) => ({ pracaBudynki: d(n), pracaBudynkiNum: n }),
    pl: ['Szacunek przy +0 Pracy/turę do budynków', 'Szacunek przy +1 Praca/turę do budynków', 'Szacunek przy +2 Pracy/turę do budynków',
      'Szacunek przy +5 Pracy/turę do budynków', 'Szacunek przy +12 Pracy/turę do budynków', 'Szacunek przy +21 Pracy/turę do budynków',
      'Szacunek przy +22 Pracy/turę do budynków', 'Szacunek przy +25 Pracy/turę do budynków', 'Szacunek przy +1.5 Pracy/turę do budynków'],
    en: ['Estimate at +1 Labour/turn to buildings', 'Estimate at +2 Labour/turn to buildings'] },
  { key: 'k06b-kolejki-sam-budynek-owneta-owneta2', args: (n, lang) => ({ ownEta: '4', ownEta2: lang === 'pl' ? 'tury' : 'turns', pracaBudynki: d(n), pracaBudynkiNum: n }),
    pl: ['Sam budynek: ~4 tury przy +0 Pracy/turę', 'Sam budynek: ~4 tury przy +1 Praca/turę', 'Sam budynek: ~4 tury przy +2 Pracy/turę',
      'Sam budynek: ~4 tury przy +5 Pracy/turę', 'Sam budynek: ~4 tury przy +12 Pracy/turę', 'Sam budynek: ~4 tury przy +21 Pracy/turę',
      'Sam budynek: ~4 tury przy +22 Pracy/turę', 'Sam budynek: ~4 tury przy +25 Pracy/turę', 'Sam budynek: ~4 tury przy +1.5 Pracy/turę'],
    en: ['The building alone: ~4 turns at +1 Labour/turn', 'The building alone: ~4 turns at +2 Labour/turn'] },
  { key: 'edpl-ulepszenia-utrzymanie-upkeep-p', args: (n) => ({ upkeep: d(n), upkeepNum: n }),
    pl: ['Ulepszenia (utrzymanie): −0 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −1 Praca/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −2 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −5 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −12 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −21 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −22 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −25 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.',
      'Ulepszenia (utrzymanie): −1.5 Pracy/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.'],
    en: ['Improvements (upkeep): −1 Labour/turn from the pool — the empire pays resource upkeep for every improvement built.',
      'Improvements (upkeep): −2 Labour/turn from the pool — the empire pays resource upkeep for every improvement built.'] },
  { key: 'edpl-auto-ulepszenia-ai-gracz', args: (n) => ({ autoUlepszeniaKo: d(n), autoUlepszeniaKoNum: n }),
    pl: ['Auto-ulepszenia AI (gracz): −0 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −1 Praca z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −2 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −5 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −12 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −21 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −22 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −25 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).',
      'Auto-ulepszenia AI (gracz): −1.5 Pracy z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).'],
    en: ['AI auto-improvements (player): −1 Labour from the pool this turn — cost of terrain improvements placed automatically (mode: auto).',
      'AI auto-improvements (player): −2 Labour from the pool this turn — cost of terrain improvements placed automatically (mode: auto).'] },
  { key: 'edpl-cuda-na-mapie-cudakoszt', args: (n) => ({ cudaKoszt: d(n), cudaKosztNum: n }),
    pl: ['Cuda na mapie: −0 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −1 Praca z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −2 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −5 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −12 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −21 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −22 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −25 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.',
      'Cuda na mapie: −1.5 Pracy z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.'],
    en: ['Wonders on the map: −1 Labour from the pool this turn — Wonder construction progress from the empire\'s global Labour pool.',
      'Wonders on the map: −2 Labour from the pool this turn — Wonder construction progress from the empire\'s global Labour pool.'] },
  { key: 'edpl-pozostala-pula-n-pracy', args: (n) => ({ n: d(n), nNum: n, taxRate: d(n), taxRateNum: n }),
    pl: ['Pozostała pula: 0 Pracy · 1 Praca → 0 Podatku', 'Pozostała pula: 1 Praca · 1 Praca → 1 Podatek', 'Pozostała pula: 2 Pracy · 1 Praca → 2 Podatku',
      'Pozostała pula: 5 Pracy · 1 Praca → 5 Podatku', 'Pozostała pula: 12 Pracy · 1 Praca → 12 Podatku', 'Pozostała pula: 21 Pracy · 1 Praca → 21 Podatku',
      'Pozostała pula: 22 Pracy · 1 Praca → 22 Podatku', 'Pozostała pula: 25 Pracy · 1 Praca → 25 Podatku', 'Pozostała pula: 1.5 Pracy · 1 Praca → 1.5 Podatku'],
    en: ['Remaining pool: 1 Labour · 1 Labour → 1 Tax', 'Remaining pool: 2 Labour · 1 Labour → 2 Tax'] },
  { key: 'edpl-zamienic-amount-pracy-na', args: (n) => ({ amount: d(n), amountNum: n, tax: d(n), taxNum: n }),
    pl: ['Zamienić 0 Pracy na 0 Podatku?', 'Zamienić 1 Pracę na 1 Podatek?', 'Zamienić 2 Pracy na 2 Podatku?', 'Zamienić 5 Pracy na 5 Podatku?',
      'Zamienić 12 Pracy na 12 Podatku?', 'Zamienić 21 Pracy na 21 Podatku?', 'Zamienić 22 Pracy na 22 Podatku?', 'Zamienić 25 Pracy na 25 Podatku?',
      'Zamienić 1.5 Pracy na 1.5 Podatku?'],
    en: ['Convert 1 Labour into 1 Tax?', 'Convert 2 Labour into 2 Tax?'] },
  { key: 'k06b-garnizon-borderr-pierscien-e-poza', args: (n) => ({ borderR: d(n), borderRNum: n }),
    pl: ['+0 pierścieni poza zasięgiem', '+1 pierścień poza zasięgiem', '+2 pierścienie poza zasięgiem', '+5 pierścieni poza zasięgiem',
      '+12 pierścieni poza zasięgiem', '+21 pierścieni poza zasięgiem', '+22 pierścienie poza zasięgiem', '+25 pierścieni poza zasięgiem',
      '+1.5 pierścienia poza zasięgiem'],
    en: ['+1 ring beyond range', '+2 rings beyond range'] },
  { key: 'hd-duza-liczba-ludnosc-obywateli', args: (n) => ({ ludnosc: d(n), ludnoscNum: n }),
    pl: ['Duża liczba: 0 obywateli (suma populacji wszystkich miast gracza)', 'Duża liczba: 1 obywatel (suma populacji wszystkich miast gracza)',
      'Duża liczba: 2 obywateli (suma populacji wszystkich miast gracza)', 'Duża liczba: 5 obywateli (suma populacji wszystkich miast gracza)',
      'Duża liczba: 12 obywateli (suma populacji wszystkich miast gracza)', 'Duża liczba: 21 obywateli (suma populacji wszystkich miast gracza)',
      'Duża liczba: 22 obywateli (suma populacji wszystkich miast gracza)', 'Duża liczba: 25 obywateli (suma populacji wszystkich miast gracza)',
      'Duża liczba: 1.5 obywatela (suma populacji wszystkich miast gracza)'],
    en: ['Large number: 1 citizen (sum of the population of all the player\'s cities)', 'Large number: 2 citizens (sum of the population of all the player\'s cities)'] },
  { key: 'hd-duza-liczba-stock-wiernych', args: (n) => ({ stock: d(n), stockNum: n }),
    pl: ['Duża liczba: 0 wiernych (łącznie w imperium)', 'Duża liczba: 1 wierny (łącznie w imperium)', 'Duża liczba: 2 wiernych (łącznie w imperium)',
      'Duża liczba: 5 wiernych (łącznie w imperium)', 'Duża liczba: 12 wiernych (łącznie w imperium)', 'Duża liczba: 21 wiernych (łącznie w imperium)',
      'Duża liczba: 22 wiernych (łącznie w imperium)', 'Duża liczba: 25 wiernych (łącznie w imperium)', 'Duża liczba: 1.5 wiernego (łącznie w imperium)'],
    en: ['Large number: 1 follower (total in the empire)', 'Large number: 2 followers (total in the empire)'] },
  { key: 'edpl-prog-i-t-kultury', args: (n) => ({ i: '2', t: d(n), tNum: n }),
    pl: ['Próg 2 · 0 kultury', 'Próg 2 · 1 kultura', 'Próg 2 · 2 kultury', 'Próg 2 · 5 kultury', 'Próg 2 · 12 kultury', 'Próg 2 · 21 kultury',
      'Próg 2 · 22 kultury', 'Próg 2 · 25 kultury', 'Próg 2 · 1.5 kultury'],
    en: ['Threshold 2 · 1 culture', 'Threshold 2 · 2 culture'] },
  { key: 'edpl-pracy-tax-podatku', args: (n) => ({ tax: d(n), taxNum: n }),
    pl: ['Pracy → 0 Podatku', 'Pracy → 1 Podatek', 'Pracy → 2 Podatku', 'Pracy → 5 Podatku', 'Pracy → 12 Podatku', 'Pracy → 21 Podatku',
      'Pracy → 22 Podatku', 'Pracy → 25 Podatku', 'Pracy → 1.5 Podatku'],
    en: ['Labour → 1 Tax', 'Labour → 2 Tax'] },
  { key: 'kcs-premiatrashandlo-handlu-aktywn', args: (n) => ({ premiaTrasHandlo: d(n), premiaTrasHandloNum: n, aktywneTrasyCoun: '2' }), fraction: false,
    pl: ['+0 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+1 Handel (2 z budynkiem) — już w brutto powyżej',
      '+2 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+5 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+12 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+21 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+22 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+25 Handlu (2 z budynkiem) — już w brutto powyżej'],
    en: ['+1 Trade (2 with a building) — already in gross above', '+2 Trade (2 with a building) — already in gross above'] },
  { key: 'k08d-handel-premiatrashandlo-handlu-aktywn', args: (n) => ({ premiaTrasHandlo: d(n), premiaTrasHandloNum: n, aktywneTrasyCoun: '2' }), fraction: false,
    pl: ['+0 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+1 Handel (2 z budynkiem) — już w brutto powyżej',
      '+2 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+5 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+12 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+21 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+22 Handlu (2 z budynkiem) — już w brutto powyżej',
      '+25 Handlu (2 z budynkiem) — już w brutto powyżej'],
    en: ['+1 Trade (2 with a building) — already in gross above', '+2 Trade (2 with a building) — already in gross above'] },
  { key: 'edpl-budynki-licznik', args: (n) => ({ count: d(n), countNum: n }),
    pl: ['0 budynków', '1 budynek', '2 budynki', '5 budynków', '12 budynków', '21 budynków', '22 budynki', '25 budynków', '1.5 budynków'], // i18n-allow: expected Polish output of the building counter (the plural forms are the subject of this test)
    en: ['1 building', '2 buildings'] },
  { key: 'edpl-handel-handel', args: (n) => ({ handel: d(n), handelNum: n }),
    pl: ['+0 handlu', '+1 handel', '+2 handlu', '+5 handlu', '+12 handlu', '+21 handlu', '+22 handlu', '+25 handlu', '+1.5 handlu'],
    en: ['+1 from trade', '+2 from trade'] },
];

test('K1: 57 keys (53 list items + 2 bonus keys + building counter + trade label, EN-PRZEGLAD-2), pl: 0, 1, 2, 5, 12, 21, 22, 25 and fraction 1.5 (where the call allows it) render the expected full text (real @fluent/bundle, locales/pl)', () => {
  assert.equal(ROWS.length, 57, 'list has 53 items (55 minus two gainslot keys restored to base, W2), 2 bonus keys (outside the list), the building counter and the trade label (EN-PRZEGLAD-2)');
  assert.equal(new Set(ROWS.map((r) => r.key)).size, 57, 'keys are distinct');
  for (const row of ROWS) {
    const samples = row.fraction === false ? PL_SAMPLES.slice(0, -1) : PL_SAMPLES;
    assert.equal(row.pl.length, samples.length, `${row.key}: liczba wierszy pl`);
    samples.forEach((n, i) => {
      assert.equal(render(PL, row.key, row.args(n, 'pl')), row.pl[i], `${row.key} dla ${n}`);
    });
  }
});

test('K4: 57 keys, en: 1 and 2 render the expected full text (real @fluent/bundle, locales/en)', () => {
  for (const row of ROWS) {
    assert.equal(row.en.length, 2, `${row.key}: dwa wiersze en`);
    [1, 2].forEach((n, i) => {
      assert.equal(render(EN, row.key, row.args(n, 'en')), row.en[i], `${row.key} en dla ${n}`);
    });
  }
});

// K3: the number as text. A token is a maximal numeric run with an optional sign and decimal separators, so "1000" and
// "1 000" (space) or "1.000,5" and "1000.5" are different tokens and a changed sign ("−2" vs "2") is a change too.
const NUM_TOKEN = /[+\u2212-]?\d+(?:[.,]\d+)*/g;
const numTokens = (text) => text.match(NUM_TOKEN) ?? [];
/** Magnitude of a token: the sign is compared with the whole token, the presence of `String(n)` is checked without it. */
const magnitudes = (text) => numTokens(text).map((t) => t.replace(/^[+\u2212-]/, ''));
const K3_NUMBERS = [1000, 12345, 1.5];

// The three port-only keys (no web plural entry in i18n-web-divergence.json): full expected texts typed by hand.
const PORT_ONLY_K3 = {
  'session-map-summary': {
    1000: 'Silnik zwrócił mapę 10 × 20 (1000 kafli).',
    12345: 'Silnik zwrócił mapę 10 × 20 (12345 kafli).',
    1.5: 'Silnik zwrócił mapę 10 × 20 (1.5 kafli).',
  },
  'save-saved': {
    1000: 'Gra zapisana (1000 znaków).',
    12345: 'Gra zapisana (12345 znaków).',
    1.5: 'Gra zapisana (1.5 znaka).',
  },
  'err-field-power-count': {
    1000: 'Siła pola: żądano 1000 jednostek, silnik zwrócił 3.',
    12345: 'Siła pola: żądano 12345 jednostek, silnik zwrócił 3.',
    1.5: 'Siła pola: żądano 1.5 jednostki, silnik zwrócił 3.',
  },
};

test('K3: zapis liczby bez zmian dla 57 kluczy: 1000, 12345 i 1.5 — napis liczby przed (web) i po (port) jest identyczny', () => {
  for (const row of ROWS) {
    // "przed": the web text of the key (webValue) where the key has a plural entry; otherwise the hand-typed text.
    const web = DIVERGENCE.entries.find((e) => e.key === row.key && e.kind === 'plural');
    const webBundle = web ? bundleFor('pl', [`${row.key} = ${web.webValue}`]) : null;
    assert.ok(webBundle || PORT_ONLY_K3[row.key], `${row.key}: brak wpisu web i brak ręcznego oczekiwania K3`);
    for (const n of K3_NUMBERS) {
      const args = row.args(n, 'pl');
      const after = render(PL, row.key, args);
      assert.ok(magnitudes(after).includes(String(n)), `${row.key} po (port) dla ${n}: brak napisu ${String(n)} w „${after}”`);
      if (!webBundle) {
        assert.equal(after, PORT_ONLY_K3[row.key][String(n)], `${row.key} po (port) dla ${n}`);
        continue;
      }
      const before = render(webBundle, row.key, args);
      assert.ok(magnitudes(before).includes(String(n)), `${row.key} przed (web) dla ${n}: brak napisu ${String(n)} w „${before}”`);
      assert.deepEqual(numTokens(after), numTokens(before), `${row.key} dla ${n}: zapis liczby przed „${before}” i po „${after}” różni się`);
    }
  }
});

test('K3: napis liczby w port i web to ten sam tekst dla każdej liczby wyświetlanej (1000 nie dostaje separatorów)', () => {
  const row = ROWS.find((r) => r.key === 'ng-city-limit-opt');
  assert.equal(render(PL, row.key, row.args(1000, 'pl')), '1000 miast');
  assert.equal(render(PL, row.key, row.args(12345, 'pl')), '12345 miast');
  assert.equal(render(PL, row.key, row.args(1.5, 'pl')), '1.5 miasta');
});

test('mutacja K1: wiersz z innym wynikiem niż oczekiwany czerwieni (kontrola samego porównania)', () => {
  const row = ROWS.find((r) => r.key === 'hd-mozna-zwerbowac-rekrutekw-peln');
  const got = render(PL, row.key, row.args(2, 'pl'));
  assert.notEqual(got, row.pl[0], 'dla 2 nie może być formy dla 0');
  assert.equal(got, 'Można zwerbować: 2 pełne jednostki z całej puli');
});
