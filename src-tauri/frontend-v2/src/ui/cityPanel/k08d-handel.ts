/**
 * K08D-1 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08D-Q1, runda 1, partia `handel`): karta szczegółów „Podział Daniny"
 * (pin `edb8fb56`, `gra/src/ui/cityPanel.ts`) — `buildHandelDetailCard` (:10845-11005) oraz helpery pinu
 * `ownerHasMennica` (:1322-1330) i `activeTradeRouteCountForCity` (:11045-11054).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08d-port.mjs --batch handel` (bloki = pin, `k08d-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08d-copies.mjs`.
 * Reguły gry (parametry korupcji, mnożnik Waluty+Mennicy, premia tras, biblioteka) = delegaty `k08d-deps.ts`
 * (P5.13: UI ich nie liczy; wartości z hosta przez `controller/k08dWiring.ts`).
 */

import { el, appendDetailSection, appendDetailAlgo, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailFormula, appendDetailGrid } from './k03-detail';
import { estimateHandelChips } from './k01b-f';
import type { CityView } from './k01b-t';
import { HANDEL_KORUPCJA_PCT_PLACEHOLDER, HANDEL_ZAMOZNOSC_LABEL } from './k01a-fundament';
import { cfg, daninaLabelForCity, daninaLabelGenitive, readPodzialHandlu, type City, type GameData } from './k05b-host';
import {
  buildEconParams, cityHasBibliotekaLine, computeTradeRouteBuildingBonusByCity, daninaLabelAccusative,
  mennicaGate, mnoznikHandelPieniadzForCivByDifficulty,
} from './k08d-deps';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

// ─── Jednostki K08D, partia k08d-handel.ts (kopie pinu wygenerowane; markery = bramka verify-k08d-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:1401-1409
export function ownerHasMennica(ownerId: number): boolean {
  const cities = cfg.getCities?.() ?? [];
  for (const c of cities) {
    if (c.ownerId !== ownerId) continue;
    const ids = cfg.getBuiltBuildingIds?.(c.id) ?? [];
    if (ids.includes('mennica')) return true;
  }
  return false;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:11381-11390
export function activeTradeRouteCountForCity(city: City): number {
  const all = cfg.getTradeRoutes?.() ?? [];
  let n = 0;
  for (const route of all) {
    if (route.status !== 'polaczony') continue;
    if (!route.budynekOdblokowany) continue;
    if (route.fromCityId === city.id || route.toCityId === city.id) n++;
  }
  return n;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:11187-11341
export function buildHandelDetailCard(
  city: City,
  view: CityView | null,
  data: GameData | null,
): HTMLDivElement {
  const split = readPodzialHandlu(city, data);
  const params = data ? buildEconParams(data, cfg.difficulty ?? 'normal') : null;
  const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  const maTargowisko = built.includes('targowisko');
  // Pytanie 71/C (Maciej 2026-07-25): Mennica stoi wyłącznie w stolicy (pytanie
  // 70/B) -> bramka Efektu 1 patrzy na CAŁE imperium, nie tylko to miasto.
  // maMennicaBudynek = budynek fizycznie istnieje (nie burzymy go po utracie
  // złota -- "budynek stoi, efekt śpi", ten sam wzorzec co
  // maMennicaBuiltEmpireWide w turn-economy.ts). Rozdzielone od maDostepDoZlota
  // (PYTANIE 83=B), zeby ponizej dalo sie rozroznic w tekscie DLACZEGO mnoznik
  // nie dziala: brak Mennicy vs brak Waluty vs Mennica usnieta bez zlota.
  const gateMennica = mennicaGate(city.ownerId);
  const maMennicaBudynek = gateMennica.maMennicaBudynek;
  const maBiblioteka = cityHasBibliotekaLine(built);
  // K08D-Z11 (P5.13): Waluta odkryta i dostęp do złota czyta delegat mennicaGate (bez koniunkcji w UI).
  // (walutaOdkryta: wewnątrz delegatu mennicaGate, K08D-Z11)
  // Zadanie 1 (E1) + PYTANIE 83=B: Mennica dziala TYLKO gdy zbudowana
  // (gdziekolwiek w imperium) ORAZ Waluta odkryta ORAZ cywilizacja MA TERAZ
  // dostep do zlota (turn-economy.ts maMennicaEmpireWide && walutaOdkryta) --
  // identyczna bramka jak silnik, zeby panel nigdy nie pokazywal aktywnego
  // mnoznika, ktorego silnik juz nie liczy.
  // (maMennica: koniunkcja wyłącznie w delegacie mennicaGate, K08D-Z11)
  const mennicaAktywna = gateMennica.mennicaAktywna;
  // Mennica fizycznie stoi + Waluta odkryta, ale mnoznik SPI bo brak zlota TERAZ.
  const mennicaSpiZBrakuZlota = gateMennica.mennicaSpiZBrakuZlota;
  const mennicaMnoznikTxt = params ? `×${params.mennicaMnoznikPoWalucie}` : '×?';
  const est = estimateHandelChips(view, split);
  // Decyzje 65B/66B: etykieta widoczna dla gracza (Danina domyslnie, Podatek gdy
  // Waluta+Mennica W STOLICY -- scislejsze niz `mennicaAktywna` powyzej, ktore
  // opisuje REALNY mnoznik ekonomiczny (gdziekolwiek w imperium, patrz komentarz
  // przy `maMennica`) i NIE jest tu zmieniane.
  const daninaLbl = valueLabel(daninaLabelForCity(city));
  const daninaLblGen = valueLabel(daninaLabelGenitive(daninaLbl));
  const daninaLblAcc = valueLabel(daninaLabelAccusative(daninaLbl));
  // DYSPOZYCJA 85 (Maciej 2026-07-26) + T4 (runda 2, naprawa napisu po przebudowie
  // mnoznika): premia za trasy handlowe realnie DOLICZA SIE (addytywnie) do
  // handelBrutto w silniku (economy.ts, ctx.premiaHandluTrasHandlowych -- NIE
  // ruszane tutaj), TYLKO dla tras Z BUDYNKIEM (budynekOdblokowany===true). W UI
  // zostaje WYŁĄCZNIE ta jedna zbiorcza linia (bez listy szlaków, bez nazw
  // partnerów, bez dochodu ze szlaków — to przeniesione do panelu Handel,
  // empireDetailPanel.ts, zgodnie z zasadą rozdziału z dyspozycji).
  const aktywneTrasyCount = activeTradeRouteCountForCity(city);
  const premiaTrasHandlowych = computeTradeRouteBuildingBonusByCity(cfg.getTradeRoutes?.() ?? []).get(city.id) ?? 0;

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = `<span>${t('k08d-handel-podzial-daninalblgen-szczegoly', { daninaLblGen: String(daninaLblGen) })}</span>`;
  card.appendChild(head);

  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    `${daninaLbl} ${t('k08d-handel-z-pol-okolicy-to', { toLowerCase: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL).toLowerCase()) })}`,
  );
  card.appendChild(intro);

  const todo = el('div', 'dc-note');
  todo.style.cssText = 'font-style:normal;border-left:2px solid var(--gold);padding-left:0.45em;margin-top:0.35em;';
  todo.innerHTML =
    `<b class="gold">${t('k08d-handel-korupcja')}</b> ${t('k08d-handel-dzis-to-staly-procent')} <b>${HANDEL_KORUPCJA_PCT_PLACEHOLDER}%</b> ${daninaLblGen} ${t('k08d-handel-brutto')} ` +
    t('k08d-handel-w-przyszlej-aktualizacji-ma');
  card.appendChild(todo);

  // PYTANIE 83=B: Mennica fizycznie stoi (nie burzymy jej), ale mnoznik SPI bez
  // aktualnego dostepu do zlota -- gracz musi wiedziec DLACZEGO i CO zrobic.
  if (mennicaSpiZBrakuZlota) {
    const mennicaWarn = el('div', 'dc-note');
    mennicaWarn.style.cssText = 'font-style:normal;border-left:2px solid #e08a8a;padding-left:0.45em;margin-top:0.35em;color:#f0c8c8;';
    mennicaWarn.textContent =
      /*q'*/`${t('k08d-handel-mennica-nieaktywna-brak-zlota')} ` +
      t('k08d-handel-uzupelnij-magazyn-zlotem-zeby');
    card.appendChild(mennicaWarn);
  }

  appendDetailSection(card, t('k08d-handel-korupcja-2'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, `${daninaLbl} ${t('k08d-handel-brutto-szac')}`, est.brutto ? `~${est.brutto}` : '—');
  gridDetailRow(g0, t('k08d-handel-strata-korupcji'), `${t('k08d-handel-korupcja-handel-korupcja-brutt', { korupcja: String(est.korupcja), HANDEL_KORUPCJA_: String(HANDEL_KORUPCJA_PCT_PLACEHOLDER) })}`);
  gridDetailRow(g0, `${daninaLbl} ${t('k08d-handel-netto')}`, est.netto ? `${t('k08d-handel-netto-split-suwakow', { netto: String(est.netto) })}` : '—');
  if (params) {
    gridDetailRow(g0, t('k08d-handel-planowane-zmiany'), `${t('k08d-handel-dystans-korupcjawspolczy-miast', { korupcjaWspolczy: String(params.korupcjaWspolczynnikDystansu), korupcjaWspolczy2: String(params.korupcjaWspolczynnikMiast), korupcjaCap: String(Math.round(params.korupcjaCap * 100)) })}`);
  }
  gridDetailRow(
    g0,
    t('k08d-handel-premia-za-trasy-handlowe'),
    aktywneTrasyCount > 0
      ? `${t('k08d-handel-premiatrashandlo-handlu-aktywn', { premiaTrasHandlo: String(Math.round(premiaTrasHandlowych)), premiaTrasHandloNum: Math.round(premiaTrasHandlowych), aktywneTrasyCoun: String(aktywneTrasyCount) })}`
      : t('k08d-handel-brak-tras-z-budynkiem'),
  );

  appendDetailSection(card, t('k08d-handel-aktualny-podzial'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k08d-handel-skarb'), `${split.procentPieniadz}%${est.skarb ? ` · ~+${est.skarb} ${t('k08d-handel-word-z')} ${daninaLblGen}` : ''}`);
  gridDetailRow(g1, t('k08d-handel-nauka'), `${split.procentNauka}%${est.nauka ? ` · ~+${est.nauka} ${t('k08d-handel-word-z')} ${daninaLblGen}` : ''}`);
  gridDetailRow(g1, valueLabel(HANDEL_ZAMOZNOSC_LABEL), `${split.procentLuksus}%${est.zam ? ` · ${t('k08d-handel-zam-pula', { zam: String(est.zam) })}` : /*q'*/` → ${t('k08d-handel-pula')}`}`);
  if (view) {
    gridDetailRow(g1, t('k08d-handel-uwaga'), `${t('k08d-handel-pieniadz-i-nauka-zawieraja', { daninaLblGen: String(daninaLblGen) })}`);
  }

  appendDetailFormula(card, `${t('k08d-handel-handelbrutto-daninalblgen-pol', { daninaLblGen: String(daninaLblGen) })}`
    + (aktywneTrasyCount > 0 ? /*q'*/` ${t('k08d-handel-premia-tras-handlowych-z')}` : ''));
  if (maTargowisko) appendDetailFormula(card, t('k08d-handel-targowisko-premia-procentowa-z'));
  appendDetailFormula(card, `${t('k08d-handel-stratakorupcji-handelbrutto-ha', { HANDEL_KORUPCJA_: String(HANDEL_KORUPCJA_PCT_PLACEHOLDER) })}`);
  appendDetailFormula(card, t('k08d-handel-handelnetto-handelbrutto-strat') + (
    mennicaAktywna
      ? ` ${t('k08d-handel-waluta-mennica-mennicamnoznikt', { mennicaMnoznikTx: String(mennicaMnoznikTxt) })}`
      : mennicaSpiZBrakuZlota
        ? /*q'*/` ${t('k08d-handel-1-mennica-spi-brak')}`
        : /*q'*/` ${t('k08d-handel-1-brak-waluty-lub')}`
  ));
  appendDetailFormula(card, t('k08d-handel-nauka-floor-handelnetto-nauka'));
  appendDetailFormula(card, t('k08d-handel-skarb-z-handlu-floor'));
  appendDetailFormula(card, `${valueLabel(HANDEL_ZAMOZNOSC_LABEL)} ${t('k08d-handel-floor-handelnetto-handel-zamoz', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`);

  appendDetailAlgo(card, `${t('k08d-handel-algorytm-podzialu-daninalblgen', { daninaLblGen: String(daninaLblGen) })}`, [
    `${t('k08d-handel-zbierz-daninalblacc-ze-wszystk', { daninaLblAcc: String(daninaLblAcc) })}`,
    maTargowisko ? t('k08d-handel-targowisko-zwieksza-dochod-ze') : t('k08d-handel-bez-targowiska-szlaki-nie'),
    aktywneTrasyCount > 0
      ? `${t('k08d-handel-trasy-handlowe-z-budynkiem', { premiaTrasHandlo: String(Math.round(premiaTrasHandlowych)), aktywneTrasyCoun: String(aktywneTrasyCount), aktywneTrasyCounNum: aktywneTrasyCount })}`
      : t('k08d-handel-bez-aktywnych-tras-handlowych'),
    `${t('k08d-handel-odejmij-korupcje-dzis-staly', { HANDEL_KORUPCJA_: String(HANDEL_KORUPCJA_PCT_PLACEHOLDER) })}; ${t('k08d-handel-docelowo-dystans-miasta-cap')}`,
    `${t('k08d-handel-jesli-bramka-mennica-waluta', { mennicaMnoznikTx: String(mennicaMnoznikTxt) })}`,
    `${t('k08d-handel-podziel-handelnetto-suwakami-s', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    mennicaAktywna
      ? `${t('k08d-handel-mennica-waluta-mnoza-lokalny', { daninaLbl: String(daninaLbl), mennicaMnoznikTx: String(mennicaMnoznikTxt) })}`
      : mennicaSpiZBrakuZlota
        ? `${t('k08d-handel-mennica-zbudowana-i-waluta')}`
        : maMennicaBudynek
          ? t('k08d-handel-mennica-zbudowana-ale-bez')
          : `${t('k08d-handel-bez-mennicy-daninalbl-netto', { daninaLbl: String(daninaLbl) })}`,
    maBiblioteka ? `${t('k08d-handel-biblioteka-dodaje-bonusu-do', { daninaLblGen: String(daninaLblGen) })}` : `${t('k08d-handel-nauka-wylacznie-udzial-z', { daninaLblGen: String(daninaLblGen) })}`,
    `${valueLabel(HANDEL_ZAMOZNOSC_LABEL)} ${t('k08d-handel-nie-trafia-do-skarbca')}`,
    t('k08d-handel-wealth-mnozy-pieniadz-z'),
  ]);

  appendDetailAlgo(card, t('k08d-handel-suwak-ui-adjusthandelsplit'), [
    t('k08d-handel-zmieniasz-jeden-suwak-pozostal'),
    t('k08d-handel-kroki-co-10-handel'),
    `${t('k08d-handel-przesuniecie-na-handel-zamozno', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    `${t('k08d-handel-przesuniecie-na-skarb-wiecej', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
  ]);

  appendDetailSection(card, t('k08d-handel-kontekst-kolumny'));
  const note = el('div', 'dc-note');
  note.style.fontStyle = 'normal';
  note.textContent =
    `${daninaLbl}${t('k08d-handel-zamoznosc-racje-wzrost-i')} ` +
    `${t('k08d-handel-podzial-daninalblgen-jest-per', { daninaLblGen: String(daninaLblGen) })}`;
  card.appendChild(note);
  return card;
}
// pin-end
