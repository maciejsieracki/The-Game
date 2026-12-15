/**
 * entityCards/unitAdapter.ts — `UnitDef` (`units.json`) → `EntityCardData` (T4, rozszerzone w T6).
 *
 * Treść wypełniona 1:1 wg dzisiejszego `unitInfoCard.ts::buildUnitInfoCard`
 * (sekcje: Statystyki bojowe, Koszty i utrzymanie, Wymagania i kontry — w tym
 * pole „Kontry" z `counters.json`, `unitInfoCard.ts:190`/`collectCounters()`).
 *
 * T6 MIGRACJA-KARTA-JEDNOSTKI-PANEL-MIASTA (`cityPanel.ts::buildUnitDetailCard`) dodało
 * do tego adaptera pola, które dotąd istniały TYLKO w karcie rekrutacji (`cityPanel.ts`),
 * a nie w karcie mapy (`unitInfoCard.ts`): sekcja `characteristics` („Linia", „Klasa") oraz
 * dodatkowe wiersze `combat` („Obrażenia broni", „Bonus szarży", „Ruch (bitwa)", „Pociski",
 * „Widok pola", „Kara flanki", „Kara od tyłu", „Próg dezercji", „Morale bazowe",
 * „Morale ucieczki"). Decyzja Operatora T6 (bez ABC — patrz tabela porównawcza w raporcie
 * T6): to jest CZYSTO ADDYTYWNE wzbogacenie — żadna dotychczasowa wartość nie znika z
 * żadnej karty, obie karty (mapa i rekrutacja) zaczynają pokazywać TĘ SAMĄ, pełniejszą
 * treść tej samej jednostki, zgodnie z celem tego zadania („gracz w obu miejscach patrzy
 * na tę samą jednostkę"). Ponieważ adapter jest DZIELONY z już wdrożoną kartą mapy (T4),
 * ta zmiana wzbogaca też kartę mapy (dotąd nie pokazywała tych pól) — świadomie, nie
 * przez przeoczenie.
 *
 * Adapter jest samodzielny (jak `buildingAdapter.ts`/`technologyAdapter.ts`) — czyta
 * `counters.json` bezpośrednio (ten sam wzorzec co `technologyAdapter.ts` czytający
 * `buildings.json`/`units.json`/`terrain-improvements.json` obok swojego głównego
 * pliku), nie importuje z `unitInfoCard.ts`.
 *
 * Medalion: adapter zwraca DOMYŚLNY medalion statyczny (`unitInfographicSvg`, ten sam
 * SVG co dawny nagłówek karty przed zamontowaniem 3D) — podgląd 3D
 * (`{kind:'unit3d', mount}`) jest sprawą KONKRETNEGO wywołania (zależy od
 * `ownerColor`/fallbacku przekazywanego przez opcje wołającego, nie od samych danych
 * jednostki), więc `unitInfoCard.ts` nadpisuje `medallion` po zbudowaniu danych —
 * dokładnie ten sam wzorzec co nagłówek karty technologii w T3
 * (`showTechDiscoveryNoticeViaEntityCard`, patrz `technologyAdapter.ts` nagłówek pliku:
 * „Nagłówek karty ... zostaje budowany w techDiscoveryNotice.ts").
 *
 * Sekcja „Statusy" (status bojowy jednostki + `options.statusLines` wołającego) jest
 * z tego samego powodu budowana/dopełniana w `unitInfoCard.ts` — adapter dostarcza
 * tylko część niezależną od danych jednostki (status wymogu technologii).
 */
import type { CounterDef, UnitDef } from '../../data/loader';
import countersData from '../../../data/counters.json';
import { categoryOf } from '../../units/setup';
import { unitInfographicLabel, unitInfographicSvg } from '../unitInfographic';
import { isHybridThrower, unitEngineStats } from '../unitEngineStats';
import { resolveTechnologyRow, resolveUnitRow, technologyIdFromName, unitToSlug } from './registry';
import type { EntityCardAdapter, EntityCardRow, EntityCardSection } from './types';
import { resourcesFromList, yieldValueFields } from './resourceRows';
import { unitFoodCardValue, unitPieniadzUpkeepCardValue, unitResourceUpkeepCardAmount } from '../../game/economy-upkeep';
import { biezacyKosztJednostekPace } from '../../game/unit-cost-tempo';

const COUNTERS = countersData as unknown as CounterDef[];

const PLACEHOLDER_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="10" fill="currentColor" opacity=".15"/>' +
  '<text x="12" y="16" text-anchor="middle" font-size="11" fill="currentColor">J</text></svg>';

function text(value: unknown): string {
  return value == null ? '' : String(value).trim();
}

function hasValue(value: unknown): boolean {
  const t = text(value);
  return t !== '' && t !== '—';
}

/** Wiersz „surowiec × ilość" jako dane (ikona + liczba w rendererze). Surowiec spoza listy
 * ikon (nieznana nazwa) wraca do zwykłego tekstu `nazwa × ilość`. */
function unitResourceRow(label: string, name: unknown, amount: unknown): EntityCardRow {
  if (!hasValue(name)) return { label, value: '' };
  const qty = text(amount);
  const { resources, rest } = resourcesFromList(text(name), qty);
  if (resources.length === 0) return { label, value: `${text(name)} × ${qty}` };
  return { label, value: rest ? `${rest} × ${qty}` : '', resources };
}

/** Wiersz plonu (Pieniądz/Żywność) jako chip „liczba + ikona"; pusta wartość → zwykły pusty `value` (wiersz odfiltrowany). */
function yieldRowIfValue(id: string, v: string): Pick<EntityCardRow, 'value' | 'valueParts'> {
  return hasValue(v) ? yieldValueFields(id, v) : { value: v };
}

/** 1:1 z `cityPanel.ts::unitExtraField` — odczyt pól spoza typowanego `UnitDef`
 * (kolumny arkusza bez dedykowanego typu, np. „Klasa"/„Bonus szarży"/„Morale ..."). */
function extra(unit: UnitDef, key: string): string {
  const v = (unit as unknown as Record<string, unknown>)[key];
  return hasValue(v) ? text(v) : '';
}

/** 1:1 z `unitInfoCard.ts::collectCounters` — kontry per typ atakujący jednostki. */
function collectCounters(unit: UnitDef): string[] {
  const typ = text(unit.Typ).toLowerCase();
  if (!typ) return [];
  return COUNTERS
    .filter((row) => text(row['Typ atakujący']).toLowerCase() === typ)
    .map((row) => {
      const target = text(row['Cel (typ)']);
      const bonus = text(row.Bonus);
      return bonus ? `${target}: ${bonus}` : target;
    })
    .filter(Boolean);
}

/** `Opis`/`Top3` (P-KARTA-PRZEBUDOWA-UKLAD-Q1) — pola NIE istnieją jeszcze w `UnitDef`
 * (batche treści dopiszą je osobno, ten temat jest wyłącznie strukturalny — patrz
 * `00-dispatch.md` GOAL). Czytamy bezpiecznie spoza typowanego kształtu, wzorem `extra()`
 * wyżej. Zwraca `[]` gdy dane brakują — sekcja renderuje się wtedy pusta (renderer pomija
 * puste sekcje), zero wymyślonej treści. */
interface Top3Entry { tytul?: unknown; tekst?: unknown }

/** Tłumaczenie wyłącznie warstwy prezentacji: `Top3` pozostaje niezmienione w units.json,
 * bo jego tytuły i teksty są wolną treścią, nie polami statystyk ani kluczami parsowanymi
 * przez adapter. Nieznane etykiety pozostają bez zmian. */
function unitTop3DisplayText(value: unknown): string {
  let out = text(value);
  out = out
    .replace(/\bPodwójny bonus: Spearman (\+?\d+%) i Mount (\+?\d+%)/gi,
      'Podwójna premia: przeciw włócznikom $1 i jednostkom konnym $2')
    .replace(/\bOffensive \+(\d+%), Distance i Slinger \+(\d+%)/gi,
      'przeciw jednostkom ofensywnym +$1, przeciw jednostkom dystansowym i procarzom +$2')
    .replace(/\bBonus vs Distance\/Slinger\b/gi, 'Premia przeciw jednostkom dystansowym i procarzom')
    .replace(/\bNajwyższe Health\b/gi, 'Najwyższa wartość zdrowia')
    .replace(/\bNajniższe Health\b/gi, 'Najniższa wartość zdrowia')
    .replace(/\bWysokie Health\b/gi, 'Wysoka wytrzymałość')
    .replace(/\bNiskie Health\b/gi, 'Niska wytrzymałość')
    .replace(/\bNiższe Health\b/gi, 'Mniej zdrowia')
    .replace(/\bHealth zaledwie (\d+)\b/gi, 'Zaledwie $1 pkt. zdrowia')
    .replace(/\bHealth tylko (\d+)\b/gi, 'Tylko $1 pkt. zdrowia')
    .replace(/\b(\d+) punkt(y|ów) Health\b/gi, '$1 punkt$2 zdrowia')
    .replace(/\b(\d+(?:[,.]\d+)?) Health\b/gi, '$1 pkt. zdrowia')
    .replace(/\bHealth (\d+)\b/gi, 'Zdrowie: $1')
    .replace(/\bHealth\b/gi, 'zdrowie')
    .replace(/\bfieldPower\b/g, 'Moc')
    .replace(/\bBonus vs Swordsman\b/gi, 'Premia przeciw miecznikom')
    .replace(/\bjednostkami typu Swordsman\b/gi, 'jednostkami miecznymi')
    .replace(/\bBonus vs Offensive\b/gi, 'Premia przeciw jednostkom ofensywnym')
    .replace(/\bBonus vs Distance\b/gi, 'Premia przeciw jednostkom dystansowym')
    .replace(/\bBonus vs Slinger\b/gi, 'Premia przeciw procarzom')
    .replace(/\bBonus vs Spearman\b/gi, (match) =>
      match.charAt(0) === match.charAt(0).toLowerCase() ? 'premia przeciw włócznikom' : 'Premia przeciw włócznikom')
    .replace(/\bAwans na Spearman\b/gi, 'Awans na Włócznika')
    .replace(/\bJedyna jednostka typu Spearman\b/gi, 'Jedyna jednostka włócznicza')
    .replace(/\bnie ma Typu "Spearman"/gi, 'nie należy do typu włóczników')
    .replace(/\bformacji spearmanów\b/gi, 'formacji włóczników')
    .replace(/\bvs Spearman\b/gi, 'przeciw włócznikom')
    .replace(/\bvs Distance\b/gi, 'przeciw jednostkom dystansowym')
    .replace(/\bvs Slinger\b/gi, 'przeciw procarzom')
    .replace(/\bBonus vs Mount\b/gi, (match) =>
      match.charAt(0) === match.charAt(0).toLowerCase() ? 'premia przeciw konnym' : 'Premia przeciw konnym')
    .replace(/\bvs Mount\b/gi, 'przeciw konnym');
  return out;
}

function top3Of(unit: UnitDef): EntityCardRow[] {
  const raw = (unit as unknown as Record<string, unknown>).Top3;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string') return { label: text(item), value: '' };
      const o = (item ?? {}) as Top3Entry;
      return { label: unitTop3DisplayText(o.tytul), value: unitTop3DisplayText(o.tekst) };
    })
    .filter((r) => r.label !== '' || r.value !== '');
}

export const unitAdapter: EntityCardAdapter<UnitDef> = (unit) => {
  const isSuperUnit = unit['Super-jednostka'] === 'TAK';
  const category = categoryOf(
    text(unit.Jednostka),
    text(unit['Rola (linia)']),
    isSuperUnit,
    unit.Typ,
  );

  // ============================================================================================
  // P-KARTA-PRZEBUDOWA-UKLAD-Q1 — układ zaakceptowany przez właściciela 2026-09-08 (patrz
  // `00-dispatch.md`): Nagłówek → Wymagania → Opis → [Rys historyczny, wspólny punkt
  // pozycjonowania w renderer.ts, stały indeks 2] → Top 3 → Charakterystyka → Statystyki
  // podstawowe → Statystyki zaawansowane (collapsible) → Kontry → Koszt rekrutacji →
  // Utrzymanie. Sekcje „Wymagania"/„Opis" MUSZĄ zostać pierwsze dwie w `sections` (indeksy
  // 0/1) — patrz komentarz analogiczny w `buildingAdapter.ts` i w `renderer.ts`.
  // ============================================================================================

  // --- 2. WYMAGANIA — technologia / kultura / budynek rekrutujący (ZNANY BLOKER (b) z
  // dispatchu: `units.json` nie niesie dziś takiego pola dla żadnej jednostki — wiersz
  // powstaje TYLKO gdy dane je dostarczą, zero pustego/wymyślonego wiersza) -------------------
  const techName = text(unit.Tech);
  // T10 LINKOWANIE-KRZYZOWE: `unit.Tech` niesie nazwę technologii, ale bywa placeholderem
  // "-"/"—" (brak wymogu) LUB (potwierdzone reconem na realnych danych, np. wiersz
  // `irygacja` w `terrain-improvements.json`) nazwą, która nie istnieje w `tech.json` —
  // link tylko gdy `resolveTechnologyRow` faktycznie znajdzie wiersz (nigdy nie zgadujemy).
  const techSlug = techName ? technologyIdFromName(techName) : null;
  // Etykieta „Technologia" (NIE „Wymagana technologia") zachowana 1:1 wobec sprzed tego
  // tematu — inne testy (`entity-card-cross-links-nested-overlay-test.cjs`) i realne
  // karty w grze linkują po tej dokładnej etykiecie wiersza; zmiana samego słowa nie
  // była wymagana przez dispatch (konsoliduje TREŚĆ sekcji, nie nazwy wierszy).
  const techRow: EntityCardRow = { label: 'Technologia', value: techName };
  if (techSlug != null && resolveTechnologyRow(techSlug) != null) {
    techRow.linkTo = { kind: 'technology', id: techSlug };
  }
  const reqRows: EntityCardRow[] = [
    techRow,
    { label: 'Kultura', value: text(unit.Kultura) },
    { label: 'Budynek rekrutujący', value: extra(unit, 'Budynek') },
  ].filter((r) => hasValue(r.value));
  if (reqRows.length === 0) reqRows.push({ label: 'Wymagania', value: 'brak — dostępna od startu' });
  const requirementsSection: EntityCardSection = { key: 'requirements', title: 'Wymagania', rows: reqRows };

  // --- 3. OPIS — proza, slot ZAWSZE obecny na indeksie 1 (patrz komentarz nad adapterem) —
  // `Opis` jest renderowany tylko wtedy, gdy pole w danych nie jest puste
  // (renderer pomija pustą sekcję), bez wymyślania treści. -------------------------------------
  const opis = extra(unit, 'Opis');
  const descriptionSection: EntityCardSection = {
    key: 'description', title: 'Opis',
    rows: opis ? [{ label: '', value: opis }] : [],
    layout: 'prose',
  };

  const sections: EntityCardSection[] = [requirementsSection, descriptionSection];

  // --- 5. TOP 3 — jeśli dane istnieją --------------------------------------------------------
  const top3 = top3Of(unit);
  if (top3.length > 0) sections.push({ key: 'top3', title: 'Top 3', rows: top3, layout: 'top3' });

  // --- 6. CHARAKTERYSTYKA — Linia/Klasa/Typ/Zastępuje -----------------------------------------
  const replacesName = text(unit['W zamian za']);
  // "Zastępuje" — nazwa jednostki-poprzednika; link tylko gdy realnie istnieje w
  // `UNIT_MAP` (ten sam wzorzec zabezpieczenia co dla „Wymagana technologia" wyżej).
  const replacesSlug = replacesName ? unitToSlug(replacesName) : null;
  const replacesRow: EntityCardRow = { label: 'Zastępuje', value: replacesName };
  if (replacesSlug != null && resolveUnitRow(replacesSlug) != null) {
    replacesRow.linkTo = { kind: 'unit', id: replacesSlug };
  }
  const characteristicsRows: EntityCardRow[] = [
    { label: 'Linia', value: text(unit['Rola (linia)']) },
    { label: 'Klasa', value: extra(unit, 'Klasa') },
    { label: 'Typ', value: text(unit.Typ) },
    replacesRow,
  ].filter((r) => hasValue(r.value));
  sections.push({ key: 'characteristics', title: 'Charakterystyka', rows: characteristicsRows });

  // --- 7a. STATYSTYKI BOJOWE — PODSTAWOWE, zawsze widoczne ------------------------------------
  // Wartości bojowe = silnik walki (ABC nr 8 = A, 2026-11-14), nie kolumny PL.
  const es = unitEngineStats(unit as unknown as Record<string, unknown>);
  const hybrydaKarta = isHybridThrower(unit as unknown as Record<string, unknown>, es.atakDystansowy);
  const basicRows: EntityCardRow[] = [
    { label: 'Atak', value: text(es.atak) },
    { label: 'Obrona', value: text(es.obrona) },
    { label: 'HP', value: text(es.hp) },
    { label: 'Pancerz', value: text(es.pancerz) },
    { label: 'Przebicie', value: text(es.przebicie) },
    { label: 'Ruch', value: hasValue(unit.Ruch) ? `${text(unit.Ruch)} hex` : '' },
    { label: hybrydaKarta ? 'Zasięg wręcz' : 'Zasięg', value: hasValue(unit['Zasięg ataku (hex)']) ? `${text(unit['Zasięg ataku (hex)'])} hex` : '' },
  ].filter((r) => hasValue(r.value));
  if (hybrydaKarta) basicRows.push({ label: 'Rzut (siła)', value: text(es.atakDystansowy) });
  sections.push({ key: 'combat', title: 'Statystyki bojowe', rows: basicRows });

  // --- 7b. STATYSTYKI ZAAWANSOWANE — sekcja ROZWIJANA, domyślnie ZWINIĘTA ---------------------
  const progDezercji = unit['Próg dezercji (% health)'];
  const advancedRows: EntityCardRow[] = [
    { label: 'Atak dystansowy', value: es.atakDystansowy > 0 ? text(es.atakDystansowy) : '' },
    { label: 'Obrażenia broni', value: text(es.obrazeniaBroni) },
    { label: 'Bonus szarży', value: extra(unit, 'Bonus szarży') },
    { label: 'Ruch (bitwa)', value: hasValue(unit['Ruch w bitwie (heksy)']) ? `${text(unit['Ruch w bitwie (heksy)'])} hex` : '' },
    { label: 'Pociski', value: text(unit['Ilość pocisków']) },
    { label: 'Widok pola', value: hasValue(unit['Widok pola']) ? `${text(unit['Widok pola'])} hex` : '' },
    { label: 'Kara flanki', value: hasValue(unit['Kara obrony z flanki (%)']) ? `${text(unit['Kara obrony z flanki (%)'])}%` : '' },
    { label: 'Kara od tyłu', value: hasValue(unit['Kara obrony z tyłu (%)']) ? `${text(unit['Kara obrony z tyłu (%)'])}%` : '' },
    { label: 'Próg dezercji', value: progDezercji != null ? `${Math.round(Number(progDezercji) * 100)}% HP` : '' },
    { label: 'Morale bazowe', value: extra(unit, 'Morale bazowe') },
    { label: 'Morale ucieczki', value: extra(unit, 'Morale ucieczki') },
  ].filter((r) => hasValue(r.value));
  if (advancedRows.length > 0) {
    sections.push({
      key: 'combat-advanced',
      title: `Statystyki zaawansowane (${advancedRows.length})`,
      rows: advancedRows,
      collapsible: true,
      openDefault: false,
    });
  }

  // --- 8. KONTRY — własny blok (dotąd sklejone z Wymaganiami pod tytułem „Wymagania i
  // kontry" — dwie niepowiązane treści pod jednym tytułem, dispatch każe je rozdzielić).
  // CELOWO bez `linkTo` (T10, bez zmian): `Cel (typ)`/`Typ atakujący` w `counters.json` są
  // kategoriami TYPU jednostki, nie pojedynczą, rozwiązywalną encją. ---------------------------
  const counters = collectCounters(unit);
  if (counters.length > 0) {
    sections.push({
      key: 'counters',
      title: 'Kontry (bonusy przeciw typom)',
      rows: counters.map((c) => ({ label: c, value: '' })),
      layout: 'pills',
    });
  }

  // --- 9. KOSZTY — DWIE osobne pod-sekcje: „Koszt rekrutacji" i „Utrzymanie" (dotąd jedna
  // sekcja „Koszty i utrzymanie" mieszała jednorazowy wydatek z co-turowym) -------------------
  const recruitRows: EntityCardRow[] = [
    { label: unit.Jednostka === 'Procarz (Huaracoc)' ? 'Koszt przed mnożnikami' : 'Koszt Pieniądza', ...yieldRowIfValue('pieniadz', text(unit['Pieniądz (koszt)'])) },
    unitResourceRow('Koszt surowca', unit.Surowiec, unit['Surowiec (ilość)']),
    { label: 'Ludność', value: text(unit.Ludność) },
  ].filter((r) => hasValue(r.value) || (r.resources?.length ?? 0) > 0);
  sections.push({ key: 'cost-recruit', title: 'Koszt rekrutacji', rows: recruitRows });

  const upkeepRows: EntityCardRow[] = [
    { label: 'Utrzymanie Pieniądza/turę', ...yieldRowIfValue('pieniadz', text(unitPieniadzUpkeepCardValue(unit, biezacyKosztJednostekPace()))) },
    unitResourceRow('Utrzymanie surowca/turę', unit['Utrzymanie surowiec'],
      unitResourceUpkeepCardAmount(unit, biezacyKosztJednostekPace()) ?? unit['Utrzymanie surowiec (ilość)']),
    { label: 'Żywność/turę', ...yieldRowIfValue('zywnosc', text(unitFoodCardValue(unit, biezacyKosztJednostekPace()))) },
  ].filter((r) => hasValue(r.value) || (r.resources?.length ?? 0) > 0);
  sections.push({ key: 'cost-upkeep', title: 'Utrzymanie', rows: upkeepRows });

  // --- Statusy — część niezależna od `options.statusLines` (dopełniane w unitInfoCard.ts).
  // Sekcja MUSI zostać (klucz `statuses`) — `unitInfoCard.ts:86` mapuje po tym kluczu i
  // dopina `options.statusLines` do jej `badges`; usunięcie ucięłoby te linie po cichu. -------
  const statusesSection: EntityCardSection = {
    key: 'statuses',
    title: 'Statusy',
    rows: [],
    badges: [hasValue(unit.Tech) ? 'wymaga technologii z danych' : 'brak wymogu'],
  };
  sections.push(statusesSection);

  const iconSvg = unitInfographicSvg(unit, unit.Jednostka, 34) || PLACEHOLDER_ICON_SVG;
  const subtitle = [text(unit.Epoka), text(unit.Typ), unitInfographicLabel(category)]
    .filter(Boolean).join(' · ') || undefined;

  return {
    kind: 'unit',
    id: unitToSlug(unit.Jednostka),
    title: unit.Jednostka,
    subtitle,
    medallion: { kind: 'icon', svg: iconSvg },
    sections,
    // P-ENTITYCARD-CIVPEDIA-KLIK-MARTWY-Q1: do tego tematu było tu `null`, więc stopka
    // z przyciskiem „Więcej informacji (Civpedia)" w ogóle NIE POWSTAWAŁA dla jednostek
    // (`renderer.ts` renderuje ją wyłącznie pod `if (data.civpediaLink)`) — defekt głębszy
    // niż „klik nie działa". Folder = katalog `docs/encyklopedia/jednostki/`; `slug` i tak
    // zostaje znormalizowany do kanonicznego `id` zapytania przez `buildEntityCardData`.
    civpediaLink: { folder: 'jednostki', slug: unitToSlug(unit.Jednostka) },
    statusBadges: isSuperUnit ? ['Super-jednostka'] : undefined,
    // `Historia` (capitalizowane, konwencja `units.json` — zgodna z `Jednostka`/
    // `Surowiec`) — pole NIE jest jeszcze zadeklarowane w `UnitDef` (dodadzą je
    // dopiero batche treści, T-KARTY-HISTORIA-INFRA-Q1 to wyłącznie infrastruktura);
    // `extra()` już bezpiecznie czyta pola spoza typowanego kształtu i zwraca ''
    // (→ undefined tu) gdy brak/puste, patrz definicja `extra()` wyżej. Pozycja na
    // karcie: WSPÓLNY punkt w renderer.ts (indeks 2 tablicy `sections`, patrz komentarz
    // tam), nie stałe miejsce zaraz pod nagłówkiem (P-KARTA-OPIS-PRZED-STATYSTYKAMI-Q1,
    // uchylona w całości przez ABC 2026-09-08).
    historicalNote: extra(unit, 'Historia') || undefined,
  };
};
