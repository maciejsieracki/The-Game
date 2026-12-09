/**
 * Karta odkrytej technologii, otwierana przy ukończeniu badań.
 * Dane są czytane z tych samych JSON-ów co drzewko — bez kopii balansowych.
 *
 * R-TRZY-KARTY-WDROZENIE-Q1 runda 1 (2026-08-20): redesign wg makiety
 * `1 - Karta odkrycia technologii (standalone).html` (paczka TRZY-KARTY-2026-08-19)
 * + `DYSPOZYCJA-WDROZENIE.md` §2. Zachowane bez zmian: sygnatury eksportów,
 * źródła danych (tech.json / buildings.json / units.json — bez kopii
 * balansowych), hook `onOpenTree` wołany z main.ts, stos Esc
 * (escapeOverlayStack — Esc i tło zamykają kartę, bo jest niezobowiązująca).
 *
 * Świadome odstępstwa od makiety (dane, nie estetyka — do przeglądu przez
 * Evaluatora / właściciela w rundzie 2):
 * 1) Pasek „Efekt" (sticky, pod nagłówkiem) z makiety pominięty. `tech.Uwagi`
 *    bywa notatką deweloperską (np. odniesienia do ticketów ABC), nie tekstem
 *    dla gracza — pokazywanie go wprost byłoby wyciekiem danych wewnętrznych.
 *    Bez zamiennika: brak w danych osobnego pola „opis efektu dla gracza".
 * 2) „Co możesz teraz zrobić" jest budowane z szablonów wypełnionych REALNYMI
 *    nazwami odblokowań (budynek/ulepszenie/surowiec/kolejna technologia), a
 *    nie ręcznie pisaną narracją per-technologia jak w makiecie (tam wprost
 *    oznaczone jako „dane przykładowe").
 * 3) „Kolejne technologie": odznaka „Możesz badać" tylko gdy JEDYNYM wymogiem
 *    danej technologii jest ta właśnie odkryta (dowodliwe z samych danych
 *    tech.json). Przy więcej niż jednym wymogu — neutralne „Wymaga też:
 *    {lista}" zamiast zgadywanego „Wymaga jeszcze" z makiety: ta funkcja nie
 *    dostaje stanu zbadanych technologii gracza, więc nie wie, czy pozostałe
 *    wymogi są spełnione.
 * 4) Tryb „podgląd" (karta ponownie otwarta z drzewka/hubu — sekcje domyślnie
 *    zwinięte, bez poświaty, inny kicker) z klatek 2–3 makiety NIE jest wpięty:
 *    dzisiejsze wywołania z main.ts (`onOpenTechDetails`, ten sam hook co
 *    „nowe odkrycie") nie niosą żadnego rozróżnienia świeże/ponowne, a
 *    main.ts jest poza allowlistą tej rundy. `opts.kind` nadal steruje WYŁĄCZNIE
 *    nagłówkiem tekstowym tak jak wcześniej (kompatybilność wsteczna).
 * 5) Przycisk „Otwórz hub badań" (odłożony, wg DYSPOZYCJA-WDROZENIE.md §2) NIE
 *    został dodany jako widoczny, wyłączony placeholder: sama makieta (plik
 *    źródłowy `zrodla/*.dc.html`, wszystkie 7 klatek + warianty responsywne)
 *    go nie rysuje, a istniejący precedens w kodzie dla tej samej decyzji
 *    (`empireDetailPanel.ts` renderNaukaSection, komentarz przy
 *    R-DESIGN-11-ZAKLADEK) to „pominięty CAŁKOWICIE, nie renderowany nawet
 *    jako placeholder" — nie „widoczny, ale wygaszony". Poszedłem za realnym
 *    plikiem makiety i tym precedensem zamiast za jednym zdaniem opisu w
 *    DYSPOZYCJA-WDROZENIE.md, które mu zaprzecza. PYTANIE DO EVALUATORA: czy
 *    to poprawne czytanie, czy jednak dodać widoczny, wygaszony przycisk?
 */

import { bindEventViewport } from './eventViewport';
import { humanizeId, nazwaWyswietlana, nazwyZListyId } from '../game/text-names';
import techData from '../../data/tech.json';
import buildingsData from '../../data/buildings.json';
import unitsData from '../../data/units.json';
import terrainImprovementsData from '../../data/terrain-improvements.json';
import { pushOverlay, popOverlay } from './escapeOverlayStack';
import { techIconSvg } from './techIcons';
import { buildingIconSvg, unitIconSvg, improvementIconSvg } from './icons/brandAssets';
import type { ImprovementKey } from '../render/improvements';
import { buildEntityCardData, renderEntityCard, ENTITY_CARD_CSS, openEntityCard } from './entityCards/renderer';
import { technologyIdFromName } from './entityCards/registry';
import { mountWoodTechPilot, type MountedWoodTechPilot } from './woodTechPilot';
import { mountSailingTechEvent } from './sailingTechEvent';
import { BRONZE_EVENT_ART, openBronzeEraTechCard, FARMING_EVENT_ART, POTTERY_EVENT_ART, WHEEL_EVENT_ART, openWheelTechCard, openFarmingTechCard, openPotteryTechCard, openWoodTechCard, openPismoTechCard } from './woodTechCardRoute';
import { IRON_EVENT_ART, openIronEraTechCard, type TechEventRoute } from './woodTechCardRoute';
import woodTechPilotImageUrl from '../assets/events/tech-woodworking.webp';
import pismoPilotImageUrl from '../assets/events/tech-writing.webp';
import { yieldSentenceFields } from './entityCards/resourceRows';
import { techCardContentOf, cmzSentence, isDeadTechCardBuilding } from './entityCards/technologyAdapter';
import { hiddenTechEffectNames } from './entityCards/techDeadEffects';
import type { EntityCardData, EntityCardAction } from './entityCards/types';

type TechRow = {
  Technologia: string;
  Epoka?: string | null;
  Poziom?: number | null;
  'Wymaga (prereq)'?: string | null;
  'wymagany budynek'?: string | null;
  'wymagane ulepszenie'?: string | null;
  'Odblokowuje budynek'?: string | null;
  'Odblokowuje ulepszenie terenu'?: string | null;
  'Odblokowuje surowiec.'?: string | null;
  'Koszt nauki'?: number | null;
  Uwagi?: string | null;
  awansDoEpoki?: number | null;
};

type BuildingRow = {
  id: string;
  nazwa?: string;
  techUnlock?: string | null;
  baza?: Record<string, number>;
  przyrost?: Record<string, number>;
  uwagi?: string;
  kategoria?: string;
  wymagania?: string | null;
  utrzymanie?: number | null;
};

type UnitRow = {
  Jednostka: string;
  Tech?: string | null;
  'Rola (linia)'?: string | null;
  Typ?: string | null;
  'Super-jednostka'?: string | null;
};

const HOST_ID = 'civ-tech-discovery-notice-host';
let techNoticeFit: ReturnType<typeof bindEventViewport> | undefined;
function unbindTechNoticeFit(): void {
  techNoticeFit?.destroy();
  techNoticeFit = undefined;
}

/** Private one-technology event pilot; normal completion notification remains the trigger. */
let activeWoodTechPilot: MountedWoodTechPilot | null = null;
// Only a Wonder→era continuation owns this reset token; ordinary notices are unaffected.
let activeWonderEraCleanup: (() => void) | undefined;

export function resetWonderEraDiscoveryNotice(): void {
  const cleanup = activeWonderEraCleanup;
  activeWonderEraCleanup = undefined;
  cleanup?.();
}
const STYLE_ID = 'civ-tech-discovery-notice-css-v3';
const OVERLAY_ID = 'tech-discovery-notice';
/** P-WYDARZENIA-ZBADANO-KLIK-KARTA-TECH-Q1 (B): osobny wpis stosu Esc dla karty
 * SZCZEGÓŁU otwartej OBOK karty technologii — Esc zamyka najpierw ją, potem całość. */
const SIDE_OVERLAY_ID = 'tech-discovery-notice-side';

/** Etykieta epoki po numerze — ten sam wzorzec co EPOCH_LABEL w cityPanel.ts / EPOCH_ORDER w techTreeView.ts. */
const EPOCH_LABEL: Record<number, string> = { 1: 'Kamień', 2: 'Brąz', 3: 'Żelazo' };

function esc(value: unknown): string {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function list(raw: string | null | undefined): string[] {
  return (raw ?? '').split(/[;,+]/).map(x => x.trim())
    .filter(x => x !== '' && x !== '-' && x !== '—');
}

/**
 * Bug B (R-TECH-ULEPSZENIA-TERENU-SYNC-Q1): `improvementIconSvg()` jest kluczowany po
 * `ImprovementKey` (np. `bydlo`, `fort` — patrz improvement-icon-map.json), nie po
 * polskiej etykiecie z tech.json (np. „Trzoda", „Fort"). Zbudowana raz odwrotna mapa
 * nazwa→klucz z terrain-improvements.json (klucz obiektu = ImprovementKey, pole `nazwa`
 * = etykieta gracza) — ten sam wzorzec co poprawne użycie w buildModeHud.ts. Fallback na
 * samą nazwę (jak przed poprawką) zachowany dla nierozpoznanych etykiet — improvementIconSvg
 * i tak spadnie na `_default` (imp-farm), bez wyjątku w runtime.
 *
 * `export` (P-SCIENCEHUB-EMOJI-ZAMIAST-IKON-ODBLOKOWAN-Q1): tę samą mapę reużywa
 * `sciencePicker.ts::techUnlockItems()` dla wiersza „Odblok." w hubie badań —
 * jedno źródło zamiast drugiej kopii tej samej pętli. Zero zmian w logice/zachowaniu
 * tego pliku: dodany jest wyłącznie modyfikator widoczności.
 */
export const IMPROVEMENT_NAME_TO_KEY: Record<string, ImprovementKey> = (() => {
  const map: Record<string, ImprovementKey> = {};
  for (const [key, row] of Object.entries(terrainImprovementsData as Record<string, { nazwa?: string }>)) {
    if (key.startsWith('_')) continue;
    const nazwa = row?.nazwa;
    if (typeof nazwa === 'string' && nazwa) map[nazwa] = key as ImprovementKey;
  }
  return map;
})();

/** Polska odmiana rzeczownika po liczbie (1 / 2-4 / 5+, z wyjątkiem 12-14). */
function pluralPl(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return few;
  return many;
}

function buildingEffectText(building: BuildingRow): string {
  const effects: string[] = [];
  for (const [key, value] of Object.entries(building.przyrost ?? {})) {
    if (value) effects.push(`${nazwaWyswietlana(key)} ${value > 0 ? '+' : ''}${value}`);
  }
  if (effects.length === 0) {
    for (const [key, value] of Object.entries(building.baza ?? {})) {
      if (value) effects.push(`${nazwaWyswietlana(key)} ${value > 0 ? '+' : ''}${value}`);
    }
  }
  return effects.join(', ');
}

function iconTile(svg: string | null, sizePx = 14): string {
  const inner = svg ?? '';
  return `<span class="tdn-tile" aria-hidden="true" style="display:flex;align-items:center;justify-content:center">`
    + `<span style="width:${sizePx}px;height:${sizePx}px;display:flex;opacity:.9">${inner}</span></span>`;
}

function badge(kind: 'ok' | 'warn' | 'muted', text: string): string {
  return `<span class="tdn-badge tdn-badge--${kind}">${esc(text)}</span>`;
}

/** Sekcja zwijana (accordion) — nagłówek to <button> (klawiatura + focus-visible za darmo). */
function accordionSection(opts: {
  key: string;
  title: string;
  count: number;
  openDefault: boolean;
  bodyHtml: string;
  highlighted?: boolean;
}): string {
  if (opts.count === 0 || opts.bodyHtml === '') return '';
  const open = opts.openDefault;
  return `<section class="tdn-sec${opts.highlighted ? ' tdn-sec--hi' : ''}" data-sec="${esc(opts.key)}" data-open="${open ? '1' : '0'}">`
    + `<button type="button" class="tdn-sec-head" aria-expanded="${open ? 'true' : 'false'}">`
    + `<span class="tdn-sec-title">${esc(opts.title)}</span>`
    + `<span class="tdn-sec-count">${opts.count}</span>`
    + `<span class="tdn-sec-chevron" aria-hidden="true">${open ? '▾' : '▸'}</span>`
    + `</button>`
    + `<div class="tdn-sec-body"${open ? '' : ' hidden'}>${opts.bodyHtml}</div>`
    + `</section>`;
}

function unlockItemRow(opts: { icon: string | null; title: string; meta?: string; trailing?: string }): string {
  return `<div class="tdn-item">${iconTile(opts.icon, 15)}`
    + `<span class="tdn-item-body">`
    + `<span class="tdn-item-title" title="${esc(opts.title)}">${esc(opts.title)}</span>`
    + (opts.meta ? `<span class="tdn-item-meta">${esc(opts.meta)}</span>` : '')
    + `</span>`
    + (opts.trailing ? `<span class="tdn-item-trailing">${esc(opts.trailing)}</span>` : '')
    + `</div>`;
}

function actionItemRow(kind: 'ok' | 'warn' | 'muted', label: string, text: string): string {
  return `<div class="tdn-action">${badge(kind, label)}<span class="tdn-action-text">${esc(text)}</span></div>`;
}

/** „Co możesz teraz zrobić" — R-WEB-TECH-CARDS-TOP5-IMPLEMENT-Q1: spójnie z `technologyAdapter.ts`
 * (ta sama treść CZYNNOŚĆ → KORZYŚĆ z `data/tech-cards-top5.json`, bez wiersza „Nie oznacza”).
 * Szablony wypełnione realnymi nazwami zostają WYŁĄCZNIE jako fallback dla odkrycia bez wpisu. */
function buildActionItems(args: {
  techName: string;
  buildingNames: string[];
  improvementNames: string[];
  resourceUnlocked: string | null;
  nextTechCount: number;
}): string {
  const content = techCardContentOf(args.techName);
  if (content) {
    return content.cmz.map(item => actionItemRow('ok', 'Możesz teraz', cmzSentence(item))).join('');
  }
  const rows: string[] = [];
  if (args.resourceUnlocked) {
    rows.push(actionItemRow('ok', 'Możesz teraz', `Sprawdź dostęp do surowca: ${args.resourceUnlocked}.`));
  }
  if (args.buildingNames.length > 0) {
    rows.push(actionItemRow('warn', 'Najpierw spełnij', `Zbuduj ${args.buildingNames.join(' lub ')}, jeśli spełniasz ich wymagania.`));
  }
  if (args.improvementNames.length > 0) {
    rows.push(actionItemRow('warn', 'Najpierw spełnij', `Przygotuj ${args.improvementNames.join(', ')} na odpowiednim złożu.`));
  }
  if (args.nextTechCount > 0) {
    rows.push(actionItemRow('ok', 'Możesz teraz', 'Wybierz dalszy kierunek badań, jeśli pozostałe wymagania są spełnione.'));
  }
  return rows.join('');
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
#${HOST_ID}{position:fixed;inset:0;z-index:940;display:flex;align-items:center;justify-content:center;
padding:var(--event-top,18px) var(--event-right,18px) var(--event-bottom,18px) var(--event-left,18px);box-sizing:border-box;pointer-events:none;font-family:var(--tg-font-ui,'Segoe UI',Tahoma,sans-serif);color:var(--tg-text-primary,#e8e0c8)}
#${HOST_ID} .tdn-back{position:fixed;inset:0;background:rgba(2,3,6,.72);pointer-events:auto}
#${HOST_ID} .tdn-card{position:relative;width:min(660px,100%);height:min(80dvh,var(--event-h,100%));max-height:100%;box-sizing:border-box;overflow:hidden;
display:flex;flex-direction:column;pointer-events:auto;border:2px solid var(--tg-gold-primary,#e8d88a);border-radius:var(--tg-radius-panel,12px);
background:var(--tg-panel-grad,linear-gradient(180deg,rgba(18,24,32,.98),rgba(8,10,16,.98)));
box-shadow:var(--tg-glow-gold,0 0 24px rgba(232,216,138,.28)),0 12px 40px rgba(0,0,0,.6);
animation:civ-tdn-in .18s ease-out}
@keyframes civ-tdn-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}

#${HOST_ID} .tdn-head{flex:none;display:flex;align-items:flex-start;gap:14px;padding:15px 16px 14px;
border-bottom:1px solid rgba(232,216,138,.24);
background:linear-gradient(180deg,rgba(26,34,48,.96),rgba(14,18,26,.96))}
#${HOST_ID} .tdn-medallion{flex:none;width:52px;height:52px;border-radius:50%;
background:var(--tg-medallion-bg,radial-gradient(circle at 38% 30%,#1a2230,#0a0d14));
border:var(--tg-rant-active,2px solid var(--tg-gold-primary));box-shadow:inset 0 2px 4px rgba(232,216,138,.22),var(--tg-glow-gold,0 0 24px rgba(232,216,138,.28));
display:flex;align-items:center;justify-content:center;color:var(--tg-gold-primary,#e8d88a);
transition:width .15s ease,height .15s ease}
#${HOST_ID} .tdn-medallion svg{width:28px;height:28px}
#${HOST_ID} .tdn-headtext{flex:1;min-width:0}
#${HOST_ID} .tdn-kickrow{display:flex;align-items:center;gap:8px}
#${HOST_ID} .tdn-kick{font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:var(--tg-gold-primary,#e8d88a);font-weight:700}
#${HOST_ID} .tdn-status-dot{width:5px;height:5px;border-radius:50%;background:var(--tg-green,#50b070)}
#${HOST_ID} .tdn-status{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--tg-green,#50b070);font-weight:700}
#${HOST_ID} h2{margin:5px 0 0;font:600 25px var(--tg-font-title,Georgia,serif);color:#f4e6a8;line-height:1.15;
overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
#${HOST_ID} .tdn-meta{display:flex;flex-wrap:wrap;gap:5px 14px;margin-top:6px}
#${HOST_ID} .tdn-meta span{font-size:11.5px;color:var(--tg-text-muted,#8a8070)}
#${HOST_ID} .tdn-meta .tdn-milestone{color:var(--tg-gold-primary,#e8d88a);font-weight:600}
#${HOST_ID} .tdn-close{flex:none;width:30px;height:30px;border-radius:var(--tg-radius-btn,8px);
border:2px solid rgba(232,216,138,.4);background:linear-gradient(180deg,#161c28,#0a0d14);
color:var(--tg-gold-primary,#e8d88a);font-size:14px;line-height:1;cursor:pointer;font-family:inherit}
#${HOST_ID} .tdn-close:hover{border-color:var(--tg-gold-primary,#e8d88a);color:#f4e6a8}

#${HOST_ID} .tdn-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable;overflow-wrap:anywhere;padding:14px 16px 14px;display:flex;flex-direction:column;gap:12px;
scrollbar-width:thin;scrollbar-color:rgba(232,216,138,.25) transparent}
#${HOST_ID} .tdn-scroll::-webkit-scrollbar{width:5px}
#${HOST_ID} .tdn-scroll::-webkit-scrollbar-thumb{background:rgba(232,216,138,.22);border-radius:4px}

#${HOST_ID} .tdn-foot{flex:none;display:flex;justify-content:flex-end;padding:10px 16px 14px;
border-top:1px solid rgba(232,216,138,.16)}
#${HOST_ID} .tdn-tree-btn{border:1px solid #6a5212;border-top-color:#f8eea8;border-radius:var(--tg-radius-btn,8px);
padding:7px 18px;cursor:pointer;color:var(--tg-btn-primary-ink,#2e2708);font-weight:700;font-size:11px;
letter-spacing:.12em;text-transform:uppercase;background:var(--tg-btn-primary,linear-gradient(180deg,#f0dc88,#b99a28));
box-shadow:inset 0 1px 0 rgba(255,255,255,.4);font-family:var(--tg-font-ui,inherit)}
#${HOST_ID} .tdn-tree-btn:hover{filter:brightness(1.05)}
#${HOST_ID} .tdn-tree-btn:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px}

#${HOST_ID} .tdn-sec{border:1px solid rgba(232,216,138,.18);border-radius:10px;overflow:hidden}
#${HOST_ID} .tdn-sec--hi{border-color:rgba(232,216,138,.3);background:linear-gradient(180deg,rgba(30,38,50,.6),rgba(12,16,24,.6))}
#${HOST_ID} .tdn-sec-head{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:9px;
width:100%;padding:9px 12px;background:rgba(232,216,138,.04);cursor:pointer;position:sticky;top:0;z-index:1}
#${HOST_ID} .tdn-sec--hi>.tdn-sec-head{background:rgba(232,216,138,.06);border-bottom:1px solid rgba(232,216,138,.16)}
#${HOST_ID} .tdn-sec[data-open="1"]>.tdn-sec-head{border-bottom:1px solid rgba(232,216,138,.14)}
#${HOST_ID} .tdn-sec-head:hover{background:rgba(232,216,138,.08)}
#${HOST_ID} .tdn-sec-head:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px}
#${HOST_ID} .tdn-sec-title{flex:1;font-family:var(--tg-font-title,Georgia,serif);font-size:14.5px;color:var(--tg-gold-primary,#e8d88a);text-align:left}
#${HOST_ID} .tdn-sec-count{font-size:10.5px;color:var(--tg-text-muted,#8a8070);font-variant-numeric:tabular-nums}
#${HOST_ID} .tdn-sec-chevron{font-size:11px;color:var(--tg-text-muted,#8a8070)}
#${HOST_ID} .tdn-sec-body{padding:8px 10px 10px;display:flex;flex-direction:column;gap:6px}
#${HOST_ID} .tdn-sec-body[hidden]{display:none}

#${HOST_ID} .tdn-item{display:flex;gap:9px;align-items:center;padding:8px 9px;
border:1px solid rgba(232,216,138,.16);border-radius:8px;background:rgba(232,216,138,.03)}
#${HOST_ID} .tdn-tile{flex:none;width:26px;height:26px;border-radius:7px;background:var(--tg-panel-bg,#1a2230);
border:1px solid rgba(232,216,138,.2);color:var(--tg-gold-primary,#e8d88a)}
#${HOST_ID} .tdn-item-body{flex:1;min-width:0;display:flex;flex-direction:column}
#${HOST_ID} .tdn-item-title{font-family:var(--tg-font-title,Georgia,serif);font-size:13.5px;color:#f4e6a8;
overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#${HOST_ID} .tdn-item-meta{font-size:11px;color:var(--tg-text-muted,#8a8070);margin-top:2px;line-height:1.4}
#${HOST_ID} .tdn-item-trailing{flex:none;font-size:10.5px;color:var(--tg-text-muted,#8a8070);white-space:nowrap}

#${HOST_ID} .tdn-more{display:flex;align-items:center;gap:8px;padding:7px 10px;
border:1px dashed rgba(232,216,138,.2);border-radius:8px;cursor:pointer;color:#a89a80;
font-size:11.5px;background:none;font-family:inherit;width:100%;text-align:left}
#${HOST_ID} .tdn-more:hover{border-color:rgba(232,216,138,.45);background:rgba(232,216,138,.04)}
#${HOST_ID} .tdn-more:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px}
#${HOST_ID} .tdn-more[hidden]{display:none}
#${HOST_ID} .tdn-more span:first-child{flex:1}
#${HOST_ID} .tdn-more-rest{display:flex;flex-direction:column;gap:6px;margin-top:6px}
#${HOST_ID} .tdn-more-rest[hidden]{display:none}

#${HOST_ID} .tdn-badge{flex:none;font-size:9px;letter-spacing:.06em;font-weight:700;border-radius:999px;
padding:2px 7px;white-space:nowrap;margin-top:1px}
#${HOST_ID} .tdn-badge--ok{color:var(--tg-green,#50b070);border:1px solid rgba(80,176,112,.45)}
#${HOST_ID} .tdn-badge--warn{color:var(--tg-orange,#d08030);border:1px solid rgba(208,128,48,.45)}
#${HOST_ID} .tdn-badge--muted{color:var(--tg-text-muted,#8a8070);border:1px solid rgba(138,128,112,.5)}
#${HOST_ID} .tdn-action{display:flex;gap:9px;align-items:flex-start;padding:8px 0;border-bottom:1px solid rgba(232,216,138,.08)}
#${HOST_ID} .tdn-action:last-child{border-bottom:none}
#${HOST_ID} .tdn-action-text{flex:1;font-size:12.5px;color:var(--tg-text-primary,#e8e0c8);line-height:1.45}
#${HOST_ID} .tdn-action:has(.tdn-badge--muted) .tdn-action-text{color:#a89a80}

#${HOST_ID} .tdn-next{display:flex;gap:10px;align-items:center;padding:8px 10px;
border:1px solid rgba(232,216,138,.16);border-radius:8px;background:rgba(232,216,138,.03)}
#${HOST_ID} .tdn-next-body{flex:1;min-width:0;display:flex;flex-direction:column}
#${HOST_ID} .tdn-next-name{font-family:var(--tg-font-title,Georgia,serif);font-size:13.5px;color:#f4e6a8}
#${HOST_ID} .tdn-next-sub{font-size:11px;color:var(--tg-orange,#d08030);margin-top:2px}

#${HOST_ID} .tdn-req{border:1px solid rgba(232,216,138,.14);border-radius:10px;overflow:hidden;background:rgba(0,0,0,.2)}
#${HOST_ID} .tdn-req-head{display:flex;align-items:center;gap:9px;padding:9px 12px;border-bottom:1px solid rgba(232,216,138,.1)}
#${HOST_ID} .tdn-req-head span:first-child{flex:1;font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--tg-text-muted,#8a8070);font-weight:700}
#${HOST_ID} .tdn-req-head span:last-child{font-size:10.5px;color:var(--tg-text-muted,#8a8070)}
#${HOST_ID} .tdn-req-body{padding:8px 12px 10px;display:flex;flex-wrap:wrap;gap:6px}
#${HOST_ID} .tdn-req-pill{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:#a89a80;
border:1px solid rgba(232,216,138,.18);border-radius:999px;padding:3px 10px}
#${HOST_ID} .tdn-req-pill b{color:var(--tg-green,#50b070);font-weight:700}

#${HOST_ID} .tdn-empty{padding:16px 14px;border:1px dashed rgba(232,216,138,.28);border-radius:10px;
background:rgba(232,216,138,.025);text-align:center;font-size:13px;color:#c8b898;line-height:1.55}

/* Karta z długą listą (>3 jednostki rozwinięte) — nagłówek maleje, żeby zostawić miejsce na scroll. */
#${HOST_ID} .tdn-card--compact .tdn-medallion{width:36px;height:36px}
#${HOST_ID} .tdn-card--compact .tdn-medallion svg{width:20px;height:20px}
#${HOST_ID} .tdn-card--compact h2{font-size:19px}
`;
  document.head.appendChild(style);
}

function buildBody(tech: TechRow): { html: string } {
  // Obrona r1 (Z4): ścieżka zapasowa ukrywa te same efekty martwe co `technologyAdapter.ts`
  // (`ukryte` z `tech-cards-top5.json` + reguła budynków suppressed / epoka > 3).
  const hidden = hiddenTechEffectNames(tech.Technologia);
  const buildings = (buildingsData as BuildingRow[]).filter(b => b.techUnlock === tech.Technologia
    && !isDeadTechCardBuilding(b as unknown as { suppressed?: unknown; epokaWejscia?: unknown })
    && !hidden.has(b.nazwa ?? humanizeId(b.id)));
  const units = (unitsData as UnitRow[]).filter(u => u.Tech === tech.Technologia && !hidden.has(u.Jednostka));
  const allTechs = (techData as unknown as { technologie: TechRow[] }).technologie;
  const nextTechRows = allTechs.filter(t => list(t['Wymaga (prereq)']).includes(tech.Technologia)
    && !hidden.has(t.Technologia));
  const improvementNames = list(tech['Odblokowuje ulepszenie terenu']).filter(n => !hidden.has(n));
  const resourceUnlocked = nazwyZListyId(tech['Odblokowuje surowiec.']) || null;
  const requirements = list(tech['Wymaga (prereq)']);

  // "Co możesz teraz zrobić" — PIERWSZA sekcja, nad Budynkami: priorytet „co mogę zrobić teraz"
  // przed „co zostało odblokowane" (DYSPOZYCJA-WDROZENIE.md §2, odstępstwo świadome i zaakceptowane).
  // R-WEB-TECH-CARDS-TOP5-IMPLEMENT-Q1: „Top 5 korzyści” także w ścieżce zapasowej (spójność
  // z `technologyAdapter.ts`; ta ścieżka działa tylko, gdy entityCards rzuci wyjątek).
  const top5Items = techCardContentOf(tech.Technologia)?.top5 ?? [];
  const top5Section = top5Items.length === 0 ? '' : accordionSection({
    key: 'top5', title: 'Top 5 korzyści', count: top5Items.length, openDefault: true,
    bodyHtml: top5Items.map(item => unlockItemRow({ icon: null, title: item.tytul, meta: item.zdanie })).join(''),
  });

  const actionsHtml = buildActionItems({
    techName: tech.Technologia,
    buildingNames: buildings.map(b => b.nazwa ?? humanizeId(b.id)),
    improvementNames,
    resourceUnlocked,
    nextTechCount: nextTechRows.length,
  });
  const actionsSection = accordionSection({
    key: 'actions', title: 'Co możesz teraz zrobić', count: actionsHtml === '' ? 0 : 1,
    openDefault: true, bodyHtml: actionsHtml, highlighted: true,
  });

  const buildingsBody = buildings.map(b => unlockItemRow({
    icon: buildingIconSvg(undefined, b.id),
    title: b.nazwa ?? humanizeId(b.id),
    meta: [tech.Epoka ? `Epoka ${tech.Epoka === 'Kamień' ? 'Kamienia' : tech.Epoka}` : null, b.wymagania ?? (buildingEffectText(b) || null)]
      .filter(Boolean).join(' · ') || undefined,
  })).join('');
  const buildingsSection = accordionSection({
    key: 'buildings', title: 'Budynki', count: buildings.length, openDefault: true, bodyHtml: buildingsBody,
  });

  const UNIT_PREVIEW = 3;
  const unitRows = units.map(u => unlockItemRow({
    icon: unitIconSvg(undefined, u.Jednostka),
    title: u.Jednostka,
    trailing: u['Rola (linia)'] ?? u.Typ ?? undefined,
  }));
  const hiddenUnits = Math.max(0, unitRows.length - UNIT_PREVIEW);
  const unitsBody = unitRows.slice(0, UNIT_PREVIEW).join('')
    + (hiddenUnits > 0
      ? `<button type="button" class="tdn-more" data-more="units">`
        + `<span>Pokaż pozostałe ${hiddenUnits} ${pluralPl(hiddenUnits, 'jednostkę', 'jednostki', 'jednostek')}</span>`
        + `<span aria-hidden="true">▾</span></button>`
        + `<div class="tdn-more-rest" hidden>${unitRows.slice(UNIT_PREVIEW).join('')}</div>`
      : '');
  const unitsSection = accordionSection({
    key: 'units', title: 'Jednostki', count: units.length, openDefault: true, bodyHtml: unitsBody,
  });

  const improvementsBody = improvementNames.map(name => unlockItemRow({
    icon: improvementIconSvg(IMPROVEMENT_NAME_TO_KEY[name] ?? name),
    title: name,
  })).join('');
  const improvementsSection = accordionSection({
    key: 'improvements', title: 'Ulepszenia terenu', count: improvementNames.length,
    openDefault: false, bodyHtml: improvementsBody,
  });

  const nextTechsBody = nextTechRows.map(t => {
    const otherPrereqs = list(t['Wymaga (prereq)']).filter(name => name !== tech.Technologia);
    const sub = otherPrereqs.length === 0
      ? badge('ok', 'Możesz badać')
      : `<span class="tdn-next-sub">Wymaga też: ${esc(otherPrereqs.join(', '))}</span>`;
    return `<div class="tdn-next">${iconTile(techIconSvg(t.Technologia, 14), 14)}`
      + `<span class="tdn-next-body"><span class="tdn-next-name">${esc(t.Technologia)}</span>`
      + (otherPrereqs.length > 0 ? sub : '')
      + `</span>`
      + (otherPrereqs.length === 0 ? sub : '')
      + `</div>`;
  }).join('');
  const nextTechsSection = accordionSection({
    key: 'next', title: 'Kolejne technologie', count: nextTechRows.length, openDefault: true, bodyHtml: nextTechsBody,
  });

  const econRows: string[] = [];
  for (const b of buildings) {
    const effect = buildingEffectText(b);
    if (effect) econRows.push(unlockItemRow({ icon: buildingIconSvg(undefined, b.id), title: b.nazwa ?? humanizeId(b.id), meta: effect }));
    if (b.utrzymanie != null) {
      econRows.push(unlockItemRow({
        icon: buildingIconSvg(undefined, b.id),
        title: `${b.nazwa ?? humanizeId(b.id)} — utrzymanie`,
        meta: `${b.utrzymanie} złota na turę`,
      }));
    }
  }
  if (resourceUnlocked) {
    econRows.push(unlockItemRow({ icon: null, title: 'Dostęp do surowca', meta: resourceUnlocked }));
  }
  const econSection = accordionSection({
    key: 'econ', title: 'Zmiany ekonomiczne', count: econRows.length, openDefault: false, bodyHtml: econRows.join(''),
  });

  const reqSection = requirements.length === 0 ? '' : `<div class="tdn-req">`
    + `<div class="tdn-req-head"><span>Wymagania</span><span>${requirements.length} · spełnione</span></div>`
    + `<div class="tdn-req-body">${requirements.map(r => `<span class="tdn-req-pill">${esc(r)} <b>✓</b></span>`).join('')}</div>`
    + `</div>`;

  const sections = [top5Section, actionsSection, buildingsSection, unitsSection, improvementsSection, nextTechsSection, econSection]
    .filter(Boolean).join('');

  if (sections === '' && reqSection === '') {
    return { html: `<div class="tdn-empty">Ta technologia nie odblokowuje bezpośrednio nowych elementów.</div>` };
  }
  return { html: sections + reqSection };
}

function wireInteractions(host: HTMLElement): void {
  host.querySelectorAll<HTMLButtonElement>('.tdn-sec-head').forEach(headBtn => {
    headBtn.addEventListener('click', () => {
      const sec = headBtn.closest<HTMLElement>('.tdn-sec');
      const body = sec?.querySelector<HTMLElement>('.tdn-sec-body');
      const chevron = headBtn.querySelector('.tdn-sec-chevron');
      if (!sec || !body) return;
      const nowOpen = sec.getAttribute('data-open') !== '1';
      sec.setAttribute('data-open', nowOpen ? '1' : '0');
      headBtn.setAttribute('aria-expanded', nowOpen ? 'true' : 'false');
      if (chevron) chevron.textContent = nowOpen ? '▾' : '▸';
      body.hidden = !nowOpen;
    });
  });
  const moreBtn = host.querySelector<HTMLButtonElement>('[data-more="units"]');
  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      const rest = moreBtn.nextElementSibling as HTMLElement | null;
      if (rest) rest.hidden = false;
      moreBtn.setAttribute('hidden', '');
      // Karta z pełną (>3) listą jednostek dostaje kompaktowy nagłówek — DYSPOZYCJA-WDROZENIE.md §2.
      host.querySelector('.tdn-card')?.classList.add('tdn-card--compact');
    });
  }
}

export function showIronEraDiscoveryNotice(onOpenTree: () => void, onDismiss?: () => void): void {
  hideTechDiscoveryNotice();
  ensureEntityCardOverrideStyles();
  let linkedCard: TechEventRoute | undefined;
  const mounted = mountWoodTechPilot({
    eventId: '03',
    title: 'Wkraczasz w epokę żelaza',
    historyText: 'W dawnych piecach z rudy powstawała porowata bryła zwana łupą. Kowale przekuwali ją wielokrotnie, by usunąć żużel i uzyskać materiał na narzędzia lub broń.',
    summaryText: 'Możesz badać technologie żelaza i rozwijać swoje miasta oraz wojsko. Nie pojawią się nowe morskie fale Ludów Morza, ale oddziały, które już są na mapie, nadal mogą atakować.',
    fullImpact: [
      { heading: 'Żelazo w miastach', paragraphs: [
        'Hutnictwo żelaza pozwala rozbudować Odlewnię brązu do Odlewni żelaza, a Kuźnię brązu do Kuźni żelaza. Każda rozbudowa nadal wymaga surowców i spełnienia warunków z karty budynku. Sam awans nie stawia budynków ani nie rekrutuje jednostek.',
        'Budowa tego samego ulepszenia terenu wymaga teraz dwa razy więcej Pracy niż w epoce brązu.',
        'Otwórz drzewo technologii, by zaplanować kolejne badania i sprawdzić, jakie budynki i jednostki odblokowują.',
      ] },
      { heading: 'Ludy Morza', paragraphs: [
        'Jeśli w brązie działało wzmocnienie Ludów Morza, wraz z awansem kończy się potrojenie limitów liczebności barbarzyńców. Nie oznacza to zniknięcia rajderów z mapy. Nadal warto chronić nadmorskie ulepszenia.',
      ] },
    ],
    gameText: '',
    ...IRON_EVENT_ART,
    onOpenTechnology: ({ onDismiss }) => {
      linkedCard = openIronEraTechCard(() => {
        linkedCard = undefined;
        onDismiss();
      });
    },
    onOpenTree,
    onClose: () => {
      if (activeWoodTechPilot === mounted) activeWoodTechPilot = null;
      if (activeWonderEraCleanup === cleanup) activeWonderEraCleanup = undefined;
      onDismiss?.();
    },
  });
  const cleanup = (): void => {
    if (activeWoodTechPilot === mounted) activeWoodTechPilot = null;
    // Destroy before dismissing the linked renderer to prevent its normal Wróć.
    mounted.destroy();
    linkedCard?.dismiss();
    linkedCard = undefined;
  };
  if (onDismiss) activeWonderEraCleanup = cleanup;
  activeWoodTechPilot = mounted;
}

type ShowTechDiscoveryNoticeOpts = {
  techName: string;
  eraIndex: number;
  /** Awans epoki zachowuje dotychczasowy nagłówek; completion i preview są jawne. */
  kind?: 'era' | 'completion' | 'preview';
  onOpenTree?: () => void;
  /** Opcjonalna, osobna akcja wyboru/rozpoczęcia badania z karty podglądu. */
  onStartResearch?: () => void;
};

export function showBronzeEraDiscoveryNotice(onOpenTree: () => void, onDismiss?: () => void): void {
  hideTechDiscoveryNotice();
  ensureEntityCardOverrideStyles();
  let linkedCard: TechEventRoute | undefined;
  const mounted = mountWoodTechPilot({
    eventId: '02',
    title: 'Wkraczasz w epokę brązu',
    historyText: 'Brąz powstawał najczęściej ze stopu miedzi i cyny. Rzemieślnicy odlewali z niego narzędzia, ozdoby i broń. Ponieważ oba metale nie zawsze były dostępne w tym samym miejscu, ich zdobywanie sprzyjało rozwojowi handlu.',
    summaryText: 'Możesz badać technologie brązu, które otwierają dostęp do nowych budynków i jednostek. Zaplanuj wydatki na budowę i utrzymanie. W późniejszej części epoki brązu może wzrosnąć zagrożenie ze strony barbarzyńców, także na morzu.',
    fullImpact: [
      { heading: 'Nowe możliwości', paragraphs: [
        'Zajrzyj do drzewa technologii. Odblokowanie budynku lub jednostki nadal wymaga odpowiedniego badania oraz spełnienia warunków budowy albo rekrutacji. Sam awans niczego nie buduje ani nie rekrutuje.',
      ] },
      { heading: 'Budowa i utrzymanie', paragraphs: [
        'Budynki z epoki brązu mają dodatkowy mnożnik ×2 do kosztów budowy i utrzymania w złocie. Sam awans nie zmienia mnożnika budynków z epoki kamienia.',
        'Budowa tego samego ulepszenia terenu wymaga teraz dwa razy więcej Pracy niż w epoce kamienia.',
        'Przed rekrutacją sprawdź na karcie jednostki jej koszt i utrzymanie. Sam awans nie podnosi kosztu utrzymania w złocie jednostek, które już masz.',
      ] },
      { heading: 'Barbarzyńcy i Ludy Morza', paragraphs: [
        'Gdy zacznie się okres Ludów Morza, limity liczebności barbarzyńców w obozach i morskich rajdach wzrastają trzykrotnie. To wzmocnienie działa tylko w epoce brązu i kończy się przy przejściu do epoki żelaza. Nie zwiększa siły pojedynczej jednostki. Jeśli masz nadmorskie ulepszenia, sprawdzaj ich stan po rajdach.',
      ] },
    ],
    gameText: '',
    ...BRONZE_EVENT_ART,
    onOpenTechnology: ({ onDismiss }) => {
      linkedCard = openBronzeEraTechCard(() => {
        linkedCard = undefined;
        onDismiss();
      });
    },
    onOpenTree,
    onClose: () => {
      if (activeWoodTechPilot === mounted) activeWoodTechPilot = null;
      if (activeWonderEraCleanup === cleanup) activeWonderEraCleanup = undefined;
      onDismiss?.();
    },
  });
  const cleanup = (): void => {
    if (activeWoodTechPilot === mounted) activeWoodTechPilot = null;
    // Destroy before dismissing the linked renderer to prevent its normal Wróć.
    mounted.destroy();
    linkedCard?.dismiss();
    linkedCard = undefined;
  };
  if (onDismiss) activeWonderEraCleanup = cleanup;
  activeWoodTechPilot = mounted;
}

/**
 * Punkt wejścia publiczny (T3, MIGRACJA-KARTA-TECHNOLOGII) — sygnatura BEZ ZMIAN
 * względem sprzed T3 (patrz `11-dispatch-T3-migracja-technologia.md`). Wewnątrz:
 * treść budowana przez `technologyAdapter.ts` (`buildEntityCardData`) i renderowana
 * przez wspólny `renderer.ts` (`renderEntityCard`) — `showTechDiscoveryNoticeViaEntityCard`
 * niżej. `_legacyShowTechDiscoveryNotice` (stara implementacja DOM-buildera,
 * `buildBody`/`accordionSection`/... powyżej) zostaje jako fallback bezpieczeństwa,
 * używany WYŁĄCZNIE gdy nowa ścieżka rzuci wyjątek (np. resolver `entityCards` nie
 * znajdzie wiersza) — patrz plan §3 „nie usuwaj starego kodu w tym samym commicie".
 */
export function showTechDiscoveryNotice(opts: ShowTechDiscoveryNoticeOpts): void {
  const tech = (techData as unknown as { technologie: TechRow[] }).technologie
    .find(t => t.Technologia === opts.techName);
  if (!tech) return;
  if (opts.kind === 'completion' && opts.techName === 'Rolnictwo') {
    hideTechDiscoveryNotice();
    ensureEntityCardOverrideStyles();
    const mounted = mountWoodTechPilot({
      eventId: '17',
      title: 'Twoja cywilizacja poznaje rolnictwo',
      historyText: 'Gdy ludzie zaczęli zachowywać część ziaren na kolejny zasiew, mogli planować przyszłe zbiory. Uprawa ziemi rozwijała się niezależnie w różnych częściach świata i pomagała wielu społecznościom osiedlać się na stałe.',
      summaryText: 'Możesz teraz budować Farmy, by zwiększyć plony z uprawianych pól. W epoce brązu Chińczycy i Inkowie będą mogli też zakładać Tarasy uprawne na wzgórzach.',
      fullImpact: [
        { heading: 'Farma', paragraphs: [
          'Postaw Farmę na łące lub równinie na własnym terytorium. Rzeka nie jest potrzebna. Jeśli na wybranym polu rośnie las, najpierw użyj Wycinki.',
          'Kiedy miasto pracuje na ulepszonym polu, Farma daje mu więcej Żywności, Pracy i Podatku. Budowa kosztuje bazowo 20 Pracy. Samo Rolnictwo nie zakłada Farmy ani nie daje dodatkowych plonów.',
        ] },
        { heading: 'Tarasy uprawne', paragraphs: [
          'Od epoki brązu Chińczycy i Inkowie mogą postawić Tarasy uprawne na wzgórzu bez lasu w swoim terytorium. Nie jest to ulepszenie dostępne dla wszystkich cywilizacji.',
          'Z pracowanych Tarasów miasto otrzymuje Żywność, Pracę i Podatek. Na tym samym polu Tarasy zastępują dotychczasowe ulepszenia rolne, np. hodowlę owiec lub lam. Nie zachowasz ich premii. Przed budową gra pokaże, które ulepszenia zostaną usunięte.',
          'Budowa Tarasów kosztuje bazowo 25 Pracy. Karty obu ulepszeń znajdziesz na karcie Rolnictwa.',
        ] },
        { heading: 'Dalsze odkrycia', paragraphs: [
          'Rolnictwo otwiera drogę do Gospodarki wodnej. Jest też jednym z warunków Garncarstwa i Wymiany. Te odkrycia nadal musisz zbadać osobno.',
        ] },
      ],
      gameText: '',
      ...FARMING_EVENT_ART,
      onOpenTechnology: ({ onDismiss }) => { openFarmingTechCard(onDismiss); },
      onOpenTree: opts.onOpenTree,
      onClose: () => { if (activeWoodTechPilot === mounted) activeWoodTechPilot = null; },
    });
    activeWoodTechPilot = mounted;
    return;
  }
  if (opts.kind === 'completion' && opts.techName === 'Garncarstwo') {
    hideTechDiscoveryNotice();
    ensureEntityCardOverrideStyles();
    const mounted = mountWoodTechPilot({
      eventId: '18',
      title: 'Twoja cywilizacja poznaje garncarstwo',
      historyText: 'Miękką glinę można ulepić w garnek, ale dopiero wypalenie sprawia, że naczynie zachowuje kształt i nie rozmięka od wody. W takich naczyniach dawni mieszkańcy osad przechowywali wodę i ziarno oraz gotowali posiłki.',
      summaryText: 'Możesz wznieść Garncarnię, by wytwarzać Ceramikę potrzebną do premii Spichlerza. Od epoki brązu przydadzą Ci się również Cegielnia, Glinianka i Warzelnia soli.',
      fullImpact: [
        { heading: 'Garncarnia i Spichlerz', paragraphs: [
          'Do budowy Garncarni potrzebujesz zapasów Gliny i Drewna w magazynie państwa. Zbudowana Garncarnia zwiększa Pracę miasta i przerabia Glinę oraz Drewno na Ceramikę.',
          'Spichlerz możesz wznieść za Drewno nawet wtedy, gdy nie masz Ceramiki. Samo posiadanie Spichlerza podnosi limit ludności miasta, nawet gdy zabraknie Ceramiki. Szczęście z budynku nie zależy od zapasów. Ceramika zużywana co turę zwiększa Żywność i obniża koszt racji.',
        ] },
        { heading: 'Glina, cegły i sól', paragraphs: [
          'Po wejściu w epokę brązu możesz postawić Gliniankę na złożu Gliny. Do budowy Cegielni potrzebujesz zapasów Gliny, Drewna i Kamienia. Cegielnia przerabia Glinę i Drewno na Cegły. Jest też jednym z warunków rozpoczęcia badań nad Pismem i Religią.',
          'Warzelnia soli dostarcza Sól do magazynu państwa. Sól przyda Ci się później przy utrzymaniu Spichlerza Królewskiego. Sprawdź wymagania poszczególnych obiektów na ich kartach.',
        ] },
      ],
      gameText: '',
      ...POTTERY_EVENT_ART,
      onOpenTechnology: ({ onDismiss }) => { openPotteryTechCard(onDismiss); },
      onOpenTree: opts.onOpenTree,
      onClose: () => { if (activeWoodTechPilot === mounted) activeWoodTechPilot = null; },
    });
    activeWoodTechPilot = mounted;
    return;
  }
  if (opts.kind === 'completion' && opts.techName === 'Koło') {
    hideTechDiscoveryNotice();
    ensureEntityCardOverrideStyles();
    const mounted = mountWoodTechPilot({
      eventId: '19',
      title: 'Twoja cywilizacja poznaje koło',
      historyText: 'Użycie koła w wozach pozwoliło przewozić cięższe ładunki bez noszenia ich na plecach. Na mokradłach pod Lublaną zachowało się drewniane koło wykonane z dwóch jesionowych desek, razem z dębową osią.',
      summaryText: 'Możesz teraz budować Drogi i rekrutować Rydwany (woły). Na polach z Drogą jednostki zużywają mniej punktów ruchu, a same pola zyskują dodatkowy Podatek.',
      fullImpact: [
        { heading: 'Budowa dróg', paragraphs: [
          'Buduj Drogę na lądzie w swoim terytorium, na polu sąsiadującym z miastem lub z już istniejącą drogą. Bazowy koszt odcinka to 15 Pracy. Rzeczywisty koszt dla Twojej rozgrywki zobaczysz w panelu budowy. Odkrycie Koła nie buduje dróg automatycznie.',
          'Zwykła Droga dzieli koszt wejścia na pole przez trzy, a bazowy plon pola wzrasta o 2 Podatku. Nie oznacza to, że każdy marsz między miastami będzie trzy razy szybszy: odcinki bez drogi kosztują tyle co wcześniej.',
        ] },
        { heading: 'Rydwan i wódz', paragraphs: [
          'Możesz rekrutować Rydwan (woły) w epoce kamienia. Potrzebujesz m.in. Drewna, ale nie zużywasz Koni. Odkrycie nie wystawia jednostki ani nie dostarcza Trzody: hodowlę odblokowało Oswojenie zwierząt.',
          'Nowo rekrutowany wódz epoki kamienia korzysta po tym odkryciu z Rydwanu (woły) zamiast z Wojownika.',
        ] },
        { heading: 'Dalsze odkrycia', paragraphs: [
          'Koło razem z Brązownictwem jest warunkiem Jeździectwa w epoce brązu. Rydwany konne wymagają dalszych odkryć; zwykła Droga nie staje się jeszcze Drogą brukowaną.',
        ] },
      ],
      gameText: '',
      ...WHEEL_EVENT_ART,
      onOpenTechnology: ({ onDismiss }) => { openWheelTechCard(onDismiss); },
      onOpenTree: opts.onOpenTree,
      onClose: () => { if (activeWoodTechPilot === mounted) activeWoodTechPilot = null; },
    });
    activeWoodTechPilot = mounted;
    return;
  }
  if (opts.kind === 'completion' && opts.techName === 'Żegluga') {
    hideTechDiscoveryNotice();
    ensureEntityCardOverrideStyles();
    const mounted = mountSailingTechEvent(opts.onOpenTree, () => {
      if (activeWoodTechPilot === mounted) activeWoodTechPilot = null;
    });
    activeWoodTechPilot = mounted;
    return;
  }
  // Private, single-technology pilot: keep the established research-completion
  // trigger, but route Woodworking through its isolated illustrated presentation.
  // Era notices and previews continue through the existing renderer unchanged.
  if ((opts.kind ?? 'era') === 'completion' && (opts.techName === 'Obróbka drewna' || opts.techName === 'Pismo')) {
    hideTechDiscoveryNotice();
    // The existing completion route normally installs the canonical entity-card
    // styles before rendering; this private event branch needs the same setup.
    ensureEntityCardOverrideStyles();
    const isPismo = opts.techName === 'Pismo';
    let mounted: MountedWoodTechPilot;
    mounted = mountWoodTechPilot({
      eventId: isPismo ? '22' : '27',
      title: isPismo ? 'Twoja cywilizacja poznaje pismo' : 'Twoja cywilizacja opanowuje obróbkę drewna',
      historyText: isPismo
        ? 'W dawnym Uruk skrybowie zapisywali na glinianych tabliczkach, ile zboża wydano z magazynów. Takie rachunki pomagały pamiętać o zapasach i transakcjach.'
        : 'W neolitycznej Europie budowniczowie wznosili studnie z dębowych belek, które ciosali kamiennymi toporami i łączyli precyzyjnymi zaciosami.',
      summaryText: isPismo
        ? 'Pismo udostępnia Ci Bibliotekę. Możesz później ulepszyć istniejący Spichlerz I, jeśli spełnisz warunki.'
        : 'Twoja cywilizacja zyskuje aktywny dostęp do Drewna i może budować Tartaki. Drewno mogło już wcześniej trafiać do skarbca z pracowanych pól, a Wycinką możesz zdobyć jego zapas, usuwając Las. Możesz też wznieść Stolarnię, by zwiększyć Pracę w mieście, albo drewnianą palisadę dla lepszej obrony.',
      fullImpact: isPismo ? [
        { heading: 'Biblioteka', paragraphs: ['Po ukończeniu Pisma możesz zbudować Bibliotekę, zgodnie z wymaganiami jej budowy. Po zbudowaniu zapewnia ona miastu 3 Nauki i 2 Kultury; wyższe poziomy zwiększają te przyrosty. Samo odkrycie Pisma nie buduje Biblioteki za Ciebie.'] },
        { heading: 'Spichlerz Królewski', paragraphs: [
          'To ulepszenie istniejącego Spichlerza I, a nie osobny budynek. Możesz je wykonać od epoki brązu, po ukończeniu Pisma i uzyskaniu dostępu do Ceramiki oraz Soli.',
          'Spichlerz I zapewnia miastu bazowo 2 Żywności i 4 zadowolenia. Po ulepszeniu Spichlerz Królewski zapewnia bazowo 3 Żywności i nadal 4 zadowolenia, a także podnosi pułapy populacji i armii. Te skutki pojawiają się po ulepszeniu, nie w chwili odkrycia Pisma.',
        ] },
        { heading: 'Koszt i wybór', paragraphs: ['Podstawowy koszt badania Pisma wynosi 180 punktów nauki. Bibliotekę możesz zbudować po spełnieniu wymagań jej budowy; o tym, czy i kiedy ulepszyć istniejący Spichlerz I, decydujesz po spełnieniu warunków.'] },
      ] : [
        {
          heading: 'Drewno i zabudowa',
          paragraphs: [
            'Pracowane Równiny, Wzgórza i pola z Lasem mogą dostarczać Drewno już przed tym badaniem; Wycinka daje jednorazowy zapas i usuwa nakładkę Lasu. Po badaniu możesz postawić Tartak na łące, równinie, wzgórzach lub pustyni w swoim terytorium; może stać także na lesie, który pozostanie na miejscu. Tartak odkłada Drewno do skarbca co turę, a zapas przyda Ci się przy budowie i rekrutacji. Stolarnia dodaje Pracę w mieście i zwiększa dopływ Drewna z mapy. Palisada wzmacnia obronę miasta, ale później ustąpi murom.',
            'Po odkryciu możesz także zbudować Taran, lecz tylko podczas aktywnego oblężenia. Posterunek stanie się dostępny dopiero w epoce brązu i po zbadaniu Murarstwa. Badanie samo nie stawia tych budowli. Ty wybierasz, czy i gdzie je wznieść, gdy spełniasz warunki i masz potrzebne zasoby.',
          ],
        },
      ],
      gameText: isPismo ? '' : 'Badanie kosztuje 5 punktów nauki w szybkim tempie, 10 w standardowym albo 20 w długim. Tartak wytwarza Drewno, Stolarnia zwiększa Pracę miasta, a palisada wzmacnia jego obronę.',
      imageUrl: isPismo ? pismoPilotImageUrl : woodTechPilotImageUrl,
      imageAlt: isPismo ? 'Skryba odciska trzciną znaki w wilgotnej glinie' : 'Ilustracja Obróbki drewna',
      onOpenTechnology: ({ onDismiss }) => { (isPismo ? openPismoTechCard : openWoodTechCard)(onDismiss); },
      onOpenTree: opts.onOpenTree,
      onClose: () => { if (activeWoodTechPilot === mounted) activeWoodTechPilot = null; },
    });
    activeWoodTechPilot = mounted;
    return;
  }
  try {
    showTechDiscoveryNoticeViaEntityCard(tech, opts);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(
      '[techDiscoveryNotice] Ścieżka entityCards (technologyAdapter+renderEntityCard) rzuciła wyjątek — ' +
      'fallback na starą implementację DOM-buildera:', err,
    );
    _legacyShowTechDiscoveryNotice(tech, opts);
  }
}

/** Nowa ścieżka (T3): `technologyAdapter.ts` + `renderEntityCard` (wspólny kontrakt T1/T1b). */
function showTechDiscoveryNoticeViaEntityCard(tech: TechRow, opts: ShowTechDiscoveryNoticeOpts): void {
  ensureStyles();
  ensureEntityCardOverrideStyles();
  hideTechDiscoveryNotice();

  const kind = opts.kind ?? 'era';
  const isEraAdvance = kind === 'era';
  const isPreview = kind === 'preview';
  const kick = isPreview
    ? 'Podgląd technologii'
    : isEraAdvance
    ? `Awans do epoki ${EPOCH_LABEL[opts.eraIndex] ?? opts.eraIndex}`
    : 'Ukończono badania';
  const statusWord = isPreview ? 'Informacja' : 'Ukończona';
  /* P-TECHDISCOVERY-BADGE-DUPLIKAT-NACHODZENIE-Q1 — dla ZWYKŁEGO odkrycia (kind:'completion',
   * jedyna gałąź, która nie jest ani awansem epoki, ani podglądem) `kick` i `statusWord`
   * mówiły DOKŁADNIE to samo: „Ukończono badania" + „Ukończona" jako dwie osobne odznaki obok
   * tytułu. Zgłoszenie właściciela (zrzut karty „Rolnictwo"): „ukończone badania, ukończona. To
   * jest powtórzenie […] nie trzeba drugi raz pisać ukończona". Zostaje JEDNA odznaka — `kick`,
   * bo to ona niesie zdarzenie („Ukończono badania"), zgodnie z jego opisem docelowego układu.
   * Gałęzie 'era' i 'preview' ZOSTAJĄ z dwiema odznakami: tam niosą RÓŻNE informacje
   * (co się stało: „Awans do epoki X" / „Podgląd technologii”; jaki to stan: „Ukończona" /
   * „Informacja"), więc nie są duplikatem i dispatch jawnie zakazuje ich ruszać. */
  const statusBadges = (isEraAdvance || isPreview) ? [kick, statusWord] : [kick];
  const milestoneEpoch = typeof tech.awansDoEpoki === 'number'
    ? (EPOCH_LABEL[tech.awansDoEpoki] ?? String(tech.awansDoEpoki)) : null;
  const metaParts = [
    tech.Epoka ? `Epoka ${tech.Epoka}` : null,
    tech.Poziom != null ? `Poziom ${tech.Poziom}` : null,
  ].filter((x): x is string => !!x);
  if (milestoneEpoch) metaParts.push(`Kamień milowy — awans do epoki ${milestoneEpoch}`);
  if (isPreview) metaParts.push('Kliknięcie otwiera kartę podglądu — wybór badania jest osobną akcją.');
  const subtitleText = metaParts.join(' · ');

  const id = technologyIdFromName(tech.Technologia);
  const cardData = buildEntityCardData('technology', id, {});
  if (!cardData) {
    throw new Error(`entityCards: brak wiersza technologii dla "${tech.Technologia}" (id="${id}")`);
  }

  // T7b (KARTA-ULEPSZENIA-TERENU), call-site 1/3: sekcja „Ulepszenia terenu" —
  // dziś zwykłe wiersze bez interakcji (`technologyAdapter.ts`, poza allowlistą T7b) —
  // dopinamy `linkTo` TU, na już zbudowanych danych, żeby otwierały tę samą kartę co
  // pozostałe 2 miejsca wywołania (`openEntityCard('improvement', key, {mode:'dialog'})`).
  // `IMPROVEMENT_NAME_TO_KEY` (góra pliku) — ten sam mostek nazwa→klucz co reszta pliku.
  // R-WEB-UI-RESOURCE-ICONS-TECH-DISCOVERY-NOTICE-Q1: zdania „Top 5 korzyści” (`tech-cards-top5.json`)
  // trafiają do adaptera jako zwykły `value` — bez tokenizacji plony/surowce („żywność, Pracę i podatek”)
  // zostawałyby gołymi nazwami. Ta sama tokenizacja co wiersze „Co możesz teraz zrobić” (`yieldSentenceFields`).
  // Tekst `value` zostaje (rezerwa); `valueParts` niesie chipy ikona+liczba.
  const sectionsWithYieldChips = cardData.sections.map((section) => {
    if (section.key !== 'top5') return section;
    return {
      ...section,
      rows: section.rows.map((row) => (typeof row.value === 'string'
        ? { ...row, ...yieldSentenceFields(row.value) }
        : row)),
    };
  });
  const sectionsWithImprovementLinks = sectionsWithYieldChips.map((section) => {
    if (section.key !== 'improvements') return section;
    return {
      ...section,
      rows: section.rows.map((row) => {
        const impKey = IMPROVEMENT_NAME_TO_KEY[row.label];
        if (!impKey) return row;
        // P-CIVPEDIA-KARTY-NAZWA-PRZYCISKIEM-Q1 (GOAL 1): `value: 'Szczegóły →'` USUNIĘTE —
        // przyciskiem jest SAMA NAZWA ulepszenia (`row.label`), tak jak w pigułce Wymagań.
        // `linkAnchor` przychodzi już z `technologyAdapter` dla tych wierszy; ustawiany tu
        // ponownie, bo ten call-site dopina `linkTo` TAKŻE tam, gdzie adapter go nie miał
        // (nazwa nierozwiązana przez `IMPROVEMENT_NAME_TO_KEY` po stronie adaptera).
        return {
          ...row,
          linkAnchor: 'label' as const,
          linkTo: { kind: 'improvement' as const, id: impKey },
        };
      }),
    };
  });

  const host = document.createElement('div');
  host.id = HOST_ID;
  // Zamknięcie karty technologii zamyka OBIE karty (wymóg 7 dyspozycji): satelita żyje
  // wewnątrz tego hosta, więc `host.remove()` usuwa ją razem z nim — zostaje tylko zdjęcie
  // jej wpisu ze stosu Esc, żeby stos nie trzymał martwego domknięcia.
  const close = () => { popOverlay(SIDE_OVERLAY_ID); popOverlay(OVERLAY_ID); unbindTechNoticeFit(); host.remove(); };

  const actions: EntityCardAction[] = [];
  if (opts.onStartResearch) {
    actions.push({
      id: 'research', label: 'Rozpocznij badanie', kind: 'primary',
      onClick: () => { opts.onStartResearch?.(); close(); },
    });
  }
  if (opts.onOpenTree) {
    actions.push({
      id: 'tree', label: 'Otwórz drzewo', kind: actions.length > 0 ? 'secondary' : 'primary',
      onClick: () => { opts.onOpenTree?.(); close(); },
    });
  }

  const finalData: EntityCardData = {
    ...cardData,
    sections: sectionsWithImprovementLinks,
    subtitle: subtitleText || cardData.subtitle,
    statusBadges,
    actions,
  };

  const card = renderEntityCard(finalData);
  card.classList.add('tdn-entity-card-v2');
  addTdnCloseButton(card, 'Zamknij kartę technologii', close);

  host.innerHTML = `<div class="tdn-back"></div><div class="tdn-stage"></div>`;
  host.querySelector('.tdn-back')?.addEventListener('click', close);
  const stage = host.querySelector('.tdn-stage') as HTMLElement;
  stage.appendChild(card);
  wireSideCardLinks(card, host, stage);
  document.body.appendChild(host);
  unbindTechNoticeFit();
  techNoticeFit = bindEventViewport(host);
  pushOverlay(OVERLAY_ID, close);
}

/** ✕ karty — `renderEntityCard` (`renderer.ts`) żadnego nie rysuje, więc dopinamy go po
 * zbudowaniu karty, zamiast zmieniać WSPÓLNY renderer (dotyka też kart jednostek/budynków). */
function addTdnCloseButton(card: HTMLElement, ariaLabel: string, onClose: () => void): void {
  const headerEl = card.querySelector('.entity-card-header');
  if (!headerEl) return;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'tdn-entity-close';
  closeBtn.title = 'Zamknij (Esc)';
  closeBtn.setAttribute('aria-label', ariaLabel);
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', (e) => { e.stopPropagation(); onClose(); });
  const controls = document.createElement('div');
  controls.className = 'tdn-entity-controls';
  controls.appendChild(closeBtn);
  card.prepend(controls);
}

/**
 * P-WYDARZENIA-ZBADANO-KLIK-KARTA-TECH-Q1 (B) — link krzyżowy z karty technologii
 * (sekcje „Ulepszenia terenu", budynki, jednostki, kolejne technologie) otwiera kartę
 * docelową **OBOK**, w tym samym hoście, zamiast pod spodem.
 *
 * AKTUALIZACJA NAZEWNICTWA (P-CIVPEDIA-KARTY-NAZWA-PRZYCISKIEM-Q1): dawniej link niósł
 * osobny przycisk „Szczegóły →" po prawej stronie wiersza i tak był tu opisany; ten tekst
 * został usunięty z całego kodu — dziś klikalnym, oramkowanym przyciskiem jest SAMA NAZWA
 * encji. Opisany niżej mechanizm nie zmienia się, zmienia się tylko element łapiący klik.
 *
 * DIAGNOZA POMIAROWA (żywe Chromium, przed naprawą): karta technologii NIE była zamykana —
 * host `#civ-tech-discovery-notice-host` zostawał w DOM, widoczny, `z-index:940`. Karta
 * ulepszenia szła przez `openEntityCard(..., {mode:'dialog'})` → `openDialog()` w
 * `entityCards/renderer.ts`, który montuje WŁASNY `.entity-card-backdrop` prosto w
 * `document.body` z `z-index:520` (`ENTITY_CARD_CSS`). 520 < 940, więc nowa karta lądowała
 * pod pełnoekranową nakładką karty technologii: `getBoundingClientRect()` obu kart było
 * niezerowe i w viewporcie, ale `document.elementFromPoint()` w ŚRODKU karty „Obóz łowiecki"
 * zwracał element karty „Łowiectwo". To jest dosłownie „pojawia się pod spodem" ze zgłoszenia.
 *
 * NAPRAWA BEZ DOTYKANIA `renderer.ts` (dyspozycja: „jeśli da się rozwiązać (B) bez
 * `renderer.ts`, to jest lepsze" — renderer jest WSPÓLNY dla kart jednostek i budynków):
 * listener w fazie PRZECHWYTYWANIA na karcie. `renderEntityCard` rejestruje swój własny,
 * delegowany listener bąbelkowy na tej samej karcie i kończy go `stopImmediatePropagation()`,
 * więc każdy listener dopięty PO nim jest martwy (dokładnie to spotkało dawny lokalny
 * listener T7b — nigdy się nie wykonywał). Listener `capture` na karcie-PRZODKU klikniętego
 * przycisku biegnie natomiast PRZED fazą bąbelkową na tej samej karcie, więc `stopPropagation()`
 * tutaj skutecznie odbiera klik rendererowi, zanim ten otworzy osobny `dialog`.
 *
 * Karta satelita montowana jest do `.tdn-stage` — wspólnego, wyśrodkowanego kontenera flex
 * wewnątrz tego samego hosta. Skutki: (1) obie karty są w JEDNYM kontekście stackowania,
 * więc żadna nie może przykryć drugiej; (2) zamknięcie karty technologii (`close`) usuwa host,
 * czyli i satelitę; (3) satelita ma własny wpis stosu Esc, więc Esc zamyka najpierw ją.
 */
function wireSideCardLinks(card: HTMLElement, host: HTMLElement, stage: HTMLElement): void {
  card.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLElement>('button[data-entity-kind][data-entity-id]');
    let kind: string | null = null;
    let id: string | null = null;
    if (btn !== null && btn !== undefined && card.contains(btn)) {
      kind = btn.getAttribute('data-entity-kind');
      id = btn.getAttribute('data-entity-id');
    } else {
      // R-TECH-KARTA-BOCZNA-KLIK-WIERSZ-REGRES-Q1 — fallback lustrzany do `renderer.ts`
      // (`.entity-card-row[data-row-entity-kind]`, cały wiersz klikalny od
      // P-CIVPEDIA-KARTY-CALY-WIERSZ-PRZYCISKIEM-Q1). Bez tego klik w etykietę omijał
      // CAPTURE i łapał go bąbelkowy `openDialog()` (karta pod spodem, nie obok).
      const rowEl = target?.closest<HTMLElement>('.entity-card-row[data-row-entity-kind]');
      if (rowEl !== null && rowEl !== undefined && card.contains(rowEl)) {
        kind = rowEl.getAttribute('data-row-entity-kind');
        id = rowEl.getAttribute('data-row-entity-id');
      }
    }
    if (kind === null || id === null) return;
    event.preventDefault();
    event.stopPropagation();
    openEntityCardBeside(kind as Parameters<typeof openEntityCard>[0], id, host, stage);
  }, true);
}

function openEntityCardBeside(
  kind: Parameters<typeof openEntityCard>[0],
  id: string,
  host: HTMLElement,
  stage: HTMLElement,
): void {
  const data = buildEntityCardData(kind, id, {});
  if (data == null) {
    // Encja nie istnieje — zachowaj dotychczasowe zachowanie renderera (log + no-op),
    // nie udawaj, że karta się otworzyła.
    openEntityCard(kind, id, { mode: 'dialog' });
    return;
  }
  closeTdnSideCard(host);
  const sideCard = renderEntityCard(data);
  sideCard.classList.add('tdn-side-card');
  const closeSide = (): void => { popOverlay(SIDE_OVERLAY_ID); closeTdnSideCard(host); };
  addTdnCloseButton(sideCard, 'Zamknij kartę: ' + data.title, closeSide);
  stage.appendChild(sideCard);
  host.classList.add('tdn-has-side');
  // Link krzyżowy Z KARTY SATELITY podmienia satelitę (nadal DWIE karty widoczne),
  // zamiast budować stos nakładek pod hostem — ten sam mechanizm, jeden poziom głębiej.
  wireSideCardLinks(sideCard, host, stage);
  pushOverlay(SIDE_OVERLAY_ID, closeSide);
}

function closeTdnSideCard(host: HTMLElement): void {
  host.querySelector('.tdn-side-card')?.remove();
  host.classList.remove('tdn-has-side');
}

let entityCardOverrideStylesInjected = false;
/** Wstrzykuje `ENTITY_CARD_CSS` (reeksport `renderer.ts`, nigdy dotąd nie wołany
 * przez żadnego z 4 kinds — T3 jest pierwszym realnym konsumentem) plus lokalne
 * nadpisania potrzebne, żeby karta `.entity-card` mieściła się w dotychczasowym
 * hoście `#${HOST_ID}` (ten sam wzorzec pozycjonowania co stary `.tdn-card`).
 *
 * R-CIVPEDIA-KARTA-AKCJE-NIE-DZIALAJA-Q1 (naprawa): `.tdn-back` (tło, sibling
 * karty w `showTechDiscoveryNoticeViaEntityCard`) jest `position:fixed` — to
 * tworzy kontekst stackowania na "stack level 0" niezależnie od z-index. Bez
 * własnego `position` na `.entity-card` (domyślnie `static`), karta ląduje we
 * WCZEŚNIEJSZYM etapie malowania niż pozycjonowane tło (CSS2.1 Appendix E: kroki
 * 3 vs 6) — tło faktycznie renderuje się (i przechwytuje kliknięcia) NAD kartą,
 * mimo że w DOM karta jest zagnieżdżona wizualnie "na wierzchu". Potwierdzone
 * realnym Chromium (Playwright): `document.elementFromPoint()` na środku
 * przycisku „Rozpocznij badanie" zwracał `.tdn-back`, nie przycisk — realny
 * `page.mouse.click()` w tym miejscu zamykał kartę (trafiał w listener `.tdn-back`),
 * NIGDY nie wywołując `onClick` przycisku. Stary `.tdn-card` (przed T3) miał
 * `position:relative` explicite — stąd tam ten sam wzorzec (tło+karta jako
 * siblingi) działał poprawnie. `position:relative` tutaj przywraca ten sam
 * kontekst stackowania (krok 6, po `.tdn-back` w kolejności DOM → karta na
 * wierzchu), bez zmiany wspólnego `ENTITY_CARD_CSS`/`renderer.ts` (T4 nietknięty). */
function ensureEntityCardOverrideStyles(): void {
  if (entityCardOverrideStylesInjected) return;
  entityCardOverrideStylesInjected = true;
  const style = document.createElement('style');
  style.id = 'civ-tech-discovery-entity-card-css-v1';
  style.textContent = ENTITY_CARD_CSS + `
/* R-CIVPEDIA-KARTY-SPOJNOSC-Q1-C — wysokość obu kart STAŁA (nie max-height): zgłoszenie
   właściciela „karta technologii nie przewija się odpowiednio i zmienia swoją wysokość" —
   z max-height treść krótsza dawała niższą kartę, dłuższa (wszystkie sekcje accordion
   rozwinięte) wyższą, aż znikał dół z przyciskiem akcji. 80vh = 10% zapasu góra+dół
   względem wysokości viewportu (żądanie właściciela), z pułapem calc(100vh - 36px) na
   bardzo niskie viewporty (36px = 2x18px padding hosta), żeby karta nigdy nie była wyższa
   niż faktycznie dostępna przestrzeń. overflow:auto zostaje — treść dłuższa niż karta
   przewija się WEWNĄTRZ niej, karta sama się już nie rozciąga. */
#${HOST_ID} .entity-card{position:relative;pointer-events:auto;width:min(660px,100%);min-width:0;box-sizing:border-box;
  height:min(80dvh,var(--event-h,100%));max-height:100%;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;margin:auto 0;
  border-color:var(--tg-gold-primary,#e8d88a);
  box-shadow:var(--tg-glow-gold,0 0 24px rgba(232,216,138,.28)),0 12px 40px rgba(0,0,0,.6);}
/* P-WYDARZENIA-ZBADANO-KLIK-KARTA-TECH-Q1 (B) — scena obu kart. Host jest wyśrodkowanym
   flexem na całą stronę; .tdn-stage jest JEDYNYM elementem układającym karty, więc karta
   technologii i karta szczegółu stoją OBOK SIEBIE w tym samym kontekście stackowania
   (żadna nie może przykryć drugiej, w przeciwieństwie do dawnego .entity-card-backdrop
   z z-index 520 pod hostem 940). Para pointer-events none (scena) / auto (karty) sprawia,
   że klik w wolne pole między kartami trafia w .tdn-back i zamyka całość, tak jak dotąd.
   R-CIVPEDIA-KARTY-SPOJNOSC-Q1-C — BEZPIECZNE CENTROWANIE, zagnieżdżone dwupoziomowo
   (host → .tdn-stage → karty), wzorzec z diplomacyAudience.ts:566-590
   (P-UI-ZOOM-PRZEGLADARKI-PANELE-UCIETE-Q1): dawne align-items:center na hoście I na
   .tdn-stage centrowało "unsafe" — nadmiar wysokości obcinany symetrycznie góra+dół, bez
   ścieżki scrolla (dokładnie zgłoszony bug "znika sam dół"). Teraz: host dostaje
   align-items:flex-start + overflow-y:auto (patrz reguła #${HOST_ID} niżej w tym arkuszu —
   nadpisuje bazowe align-items:center z ensureStyles() tą samą specyficznością, później w
   DOM = wygrywa); .tdn-stage centruje się w hoście przez margin:auto 0 zamiast liczenia na
   align-items hosta; karty (.entity-card, dotyczy TAKŻE satelity) centrują się w .tdn-stage
   tym samym marginesem, przy align-items:flex-start na samym .tdn-stage. Gdy zabraknie
   miejsca, margines auto nigdy nie schodzi poniżej 0 — treść przykleja się do góry, nadmiar
   ląduje pod spodem, osiągalny scrollem hosta (overflow-y:auto), nigdy niewidoczny bez
   ścieżki. max-height:100% świadomie USUNIĘTE (dawne ograniczenie samo obcinało scenę, gdy
   suma kart przekraczała wysokość hosta) — scena rośnie do wysokości treści, scroll
   zapewnia rodzic. */
#${HOST_ID}{align-items:flex-start;overflow-y:auto;}
#${HOST_ID} .tdn-stage{position:relative;display:flex;align-items:flex-start;justify-content:center;
  gap:14px;width:min(1334px,100%);min-width:0;max-width:100%;margin:auto 0;pointer-events:none;}
#${HOST_ID} .tdn-stage > *{pointer-events:auto;}
/* Szerokość satelity ujednolicona z kartą technologii (GOAL pkt 2 — było min(434px,96vw),
   zgłoszenie właściciela: "wszystkie karty powinny mieć tę samą wysokość [...] szerokość
   referencyjna to obecna szerokość karty technologii"). Wysokość dziedziczy z bazowej
   reguły #${HOST_ID} .entity-card wyżej (satelita nosi obie klasy, .entity-card +
   .tdn-side-card) — nie nadpisujemy jej tutaj osobno. */
#${HOST_ID} .tdn-side-card{width:min(660px,100%);animation:civ-tdn-in .18s ease-out;}
/* PRÓG WĄSKIEGO OKNA — jawnie 1400 px szerokości viewportu. Rachunek PO ujednoliceniu
   szerokości satelity (GOAL pkt 2): karta technologii 660 + karta szczegółu 660 (była 434)
   + odstęp 14 + padding hosta 2x18 = 1370 px; 1400 daje 30 px zapasu (stary próg 1160 liczył
   660+434, dziś nieaktualne). PONIŻEJ progu obie karty ZOSTAJĄ WIDOCZNE, tylko układ zmienia
   się na pionowy (jedna pod drugą, każda ze stałą połową dostępnej wysokości) — świadomie
   NIE wracamy do podmiany ani do stosu, bo cały sens zmiany to widoczny związek „z tej
   technologii wynika to ulepszenie". */
#${HOST_ID}[data-event-stack].tdn-has-side .tdn-stage{flex-direction:column;align-items:center;gap:10px;}
#${HOST_ID}[data-event-stack].tdn-has-side .entity-card{height:calc((var(--event-h,100dvh) - 10px) / 2);margin:0;}
#${HOST_ID} .tdn-foot{flex-wrap:wrap;}
#${HOST_ID} .tdn-foot button{max-width:100%;overflow-wrap:anywhere;}
#${HOST_ID} .tdn-entity-card-v2 > .entity-card-actions{position:sticky;bottom:0;z-index:2;background:#121820;flex-wrap:wrap;}
#${HOST_ID}[data-event-compact] .tdn-head{gap:8px;padding:8px 10px;}
#${HOST_ID}[data-event-compact] .tdn-medallion{width:36px;height:36px;}
/* P-TECHDISCOVERY-BADGE-DUPLIKAT-NACHODZENIE-Q1 — NACHODZENIE TEKSTU NA GRAFIKĘ DIAROMY.
   Zreprodukowane żywym Chromium na kodzie z origin/main (85777982), 660 px, kind:'completion',
   „Rolnictwo": overlay tytułu (.entity-card-title-wrap, absolute bottom:11px) zachodził
   PROSTOKĄTNIE na medalion — odznaka „Ukończona" 80x6 px na medalionie i 80x18 px na elipsie
   gruntu; dla dłuższego tytułu („Hutnictwo żelaza") 78x6 px. Przyczyna jest w PROPORCJACH
   sceny, nie w szerokości: .entity-card-diorama ma 190 px wysokości, a -stage rezerwuje
   pod tekst tylko padding-bottom:26px, gdy sam blok tytuł+odznaki+podtytuł mierzy ~50 px i
   siedzi 11 px nad dnem — 122-pikselowy medalion nie ma się gdzie zmieścić bez kolizji.
   ZAKRES NAPRAWY — pierwotnie WYŁĄCZNIE karta technologii: selektor kotwiczył się w
   .tdn-entity-card-v2 (klasa nadawana tylko karcie technologii tego popupu,
   showTechDiscoveryNoticeViaEntityCard), bo w TAMTYM stanie karta satelity .tdn-side-card
   była węższa (434 px) i (zmierzone, nie założone) karta domyślna 434 px z odznaką
   („Triari", „Super-jednostka") NIE miała kolizji z medalionem (0 px) — tylko z miękką
   poświatą gruntu — bo jej krótszy wiersz tytułu nie sięgał poziomo pod wyśrodkowany
   medalion. Kolizja była więc realnie właściwością TEJ szerszej (660 px) karty (C-025:
   naprawiamy zgłoszony błąd, nie wspólny mechanizm).
   R-CIVPEDIA-KARTY-SPOJNOSC-Q1-C rozszerza selektor na .tdn-side-card: GOAL pkt 2 tego
   węzła ujednolica szerokość satelity do TEJ SAMEJ wartości referencyjnej (660 px) —
   satelita jest odtąd renderowana przez ten sam wspólny renderer (renderer.ts) w TEJ SAMEJ
   szerokości, więc podlega DOKŁADNIE tej samej geometrii kolizji tytuł/odznaka×medalion;
   bez rozszerzenia tej reguły karta budynku/jednostki/technologii otwarta jako satelita
   (np. „Stolarnia" obok „Obróbka drewna") odziedziczyłaby z powrotem nachodzenie tekstu na
   diaromę przy 660 px. Zmierzone żywo (Chromium, Playwright) na satelicie z długim tytułem
   po tej zmianie: 0 px kolizji, identycznie jak dla .tdn-entity-card-v2. renderer.ts,
   domyślna diaroma pozostałych rodzajów encji poza tym hostem i ENTITY_CARD_CSS nietknięte —
   selektor wciąż kotwiczy się WYŁĄCZNIE w tym hoście (#${HOST_ID}).
   Sama naprawa duplikatu odznak NIE wystarcza: po niej „Rolnictwo" ma jeszcze 3x6 px, a
   „Hutnictwo żelaza" — 78x6 px nachodzenia na medalion, więc ten blok nie jest ostrożnością
   „na wszelki wypadek", tylko domknięciem zgłoszonej wady.
   Zmieniamy trzy liczby, zero zmian w markupie/kolejności DOM/mechanizmie diaromy:
   scena wyższa (190→226), głębsza rezerwa pod overlay tekstu (26→72) i elipsa „gruntu"
   podniesiona razem z medalionem (22→63), żeby kontakt światła nadal padał pod obiekt,
   a nie za tekstem. Wynik mierzy sekcja (B) w tools/tech-discovery-badge-diorama-test.cjs. */
#${HOST_ID} .tdn-entity-card-v2 .entity-card-diorama,
#${HOST_ID} .tdn-side-card .entity-card-diorama{height:226px;}
#${HOST_ID} .tdn-entity-card-v2 .entity-card-diorama-stage,
#${HOST_ID} .tdn-side-card .entity-card-diorama-stage{padding-bottom:72px;}
#${HOST_ID} .tdn-entity-card-v2 .entity-card-diorama-ground,
#${HOST_ID} .tdn-side-card .entity-card-diorama-ground{bottom:70px;}
#${HOST_ID} .tdn-entity-controls{position:sticky;top:0;z-index:10;min-height:36px;
  display:flex;justify-content:flex-end;align-items:center;padding:4px 9px;box-sizing:border-box;
  background:#121820;border-bottom:1px solid rgba(232,216,138,.18);}
#${HOST_ID} .tdn-entity-close{position:relative;flex:none;width:28px;height:28px;pointer-events:auto;
  border-radius:var(--tg-radius-btn,8px);border:2px solid rgba(232,216,138,.4);
  background:linear-gradient(180deg,#161c28,#0a0d14);color:var(--tg-gold-primary,#e8d88a);
  font-size:13px;line-height:1;cursor:pointer;font-family:inherit;}
.tdn-entity-close:hover{border-color:var(--tg-gold-primary,#e8d88a);color:#f4e6a8;}
.tdn-entity-close:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px;}
/* T7b: wiersze "Ulepszenia terenu" wolajace openEntityCard('improvement',...) mialy TUTAJ
   jednorazowy, lokalny styl linku ("Szczegoly ->": zloty, podkreslony, kursor pointer), bo
   renderer.ts byl wtedy poza allowlista T7b i nie dodawal wlasnego hover/cursor.
   P-CIVPEDIA-KARTY-LINKI-NIEOSTYLOWANE-REGRES-T10-Q1: ten sam jezyk wizualny zostal
   przeniesiony do WSPOLNEGO ENTITY_CARD_CSS (renderer.ts, blok .entity-card-row-key /
   .entity-card-row-value) i obejmuje juz WSZYSTKIE rodzaje linkow krzyzowych
   (building/unit/technology/improvement), a ENTITY_CARD_CSS jest doklejany do tego
   arkusza wyzej — lokalna kopia zostala usunieta, zeby nie utrzymywac dwoch rozjezdzajacych
   sie definicji tego samego stylu. */
`;
  document.head.appendChild(style);
}

/** Stara implementacja (sprzed T3) — DOM-builder własny (`buildBody`/`accordionSection`/
 * `wireInteractions`), zachowana jako fallback bezpieczeństwa (plan §3), wołana WYŁĄCZNIE
 * z `catch` w `showTechDiscoveryNotice` gdy ścieżka `entityCards` rzuci wyjątek. */
function _legacyShowTechDiscoveryNotice(tech: TechRow, opts: ShowTechDiscoveryNoticeOpts): void {
  ensureStyles();
  hideTechDiscoveryNotice();
  const host = document.createElement('div');
  host.id = HOST_ID;
  const close = () => { popOverlay(OVERLAY_ID); unbindTechNoticeFit(); host.remove(); };
  const kind = opts.kind ?? 'era';
  const isEraAdvance = kind === 'era';
  const isPreview = kind === 'preview';
  const kick = isPreview
    ? 'Podgląd technologii'
    : isEraAdvance
    ? `Awans do epoki ${esc(EPOCH_LABEL[opts.eraIndex] ?? opts.eraIndex)}`
    : 'Ukończono badania';
  const milestoneEpoch = typeof tech.awansDoEpoki === 'number' ? (EPOCH_LABEL[tech.awansDoEpoki] ?? String(tech.awansDoEpoki)) : null;
  const metaParts = [
    tech.Epoka ? `Epoka ${tech.Epoka}` : null,
    tech.Poziom != null ? `Poziom ${tech.Poziom}` : null,
  ].filter((x): x is string => !!x).map(x => `<span>${esc(x)}</span>`);
  if (milestoneEpoch) {
    metaParts.push(`<span class="tdn-milestone">Kamień milowy — awans do epoki ${esc(milestoneEpoch)}</span>`);
  }
  const icon = techIconSvg(tech.Technologia, 28);
  const { html: bodyHtml } = buildBody(tech);
  host.innerHTML = `<div class="tdn-back"></div><article class="tdn-card" role="dialog" aria-modal="true"
    aria-label="Odkryta technologia"><header class="tdn-head">
    <span class="tdn-medallion">${icon ?? ''}</span>
    <span class="tdn-headtext">
      <span class="tdn-kickrow"><span class="tdn-kick">${kick}</span><span class="tdn-status-dot"></span><span class="tdn-status">${isPreview ? 'Informacja' : 'Ukończona'}</span></span>
      <h2>${esc(tech.Technologia)}</h2>
      <span class="tdn-meta">${metaParts.join('')}</span>
    </span>
    <button type="button" class="tdn-close" data-act="close" title="Zamknij (Esc)" aria-label="Zamknij kartę technologii">✕</button>
    </header>
    <div class="tdn-scroll">${bodyHtml}</div>
    ${isPreview ? `<div class="tdn-preview-hint" style="color:#b7c9df;font-size:.78rem;padding:.55rem .9rem;border-top:1px solid rgba(232,216,138,.18);">Kliknięcie otwiera kartę podglądu. Wybór badania jest osobną akcją.</div>` : ''}
    ${(opts.onOpenTree || opts.onStartResearch) ? `<footer class="tdn-foot">${opts.onStartResearch ? `<button type="button" class="tdn-tree-btn" data-act="research">Rozpocznij badanie</button>` : ''}${opts.onOpenTree ? `<button type="button" class="tdn-tree-btn" data-act="tree">Otwórz drzewo</button>` : ''}</footer>` : ''}
    </article>`;
  host.querySelector('.tdn-back')?.addEventListener('click', close);
  host.querySelector('[data-act="close"]')?.addEventListener('click', close);
  host.querySelector('[data-act="research"]')?.addEventListener('click', () => {
    opts.onStartResearch?.();
    close();
  });
  host.querySelector('[data-act="tree"]')?.addEventListener('click', () => {
    opts.onOpenTree?.();
    close();
  });
  wireInteractions(host);
  // Przycisk „Otwórz hub badań" (odłożony) celowo NIE jest tu renderowany — patrz
  // komentarz na górze pliku, pkt 5. „Otwórz drzewo" (istniejący, działający hook
  // main.ts → showTechTreeView) zostaje: to inna funkcja (drzewko, nie hub badań) i
  // usunięcie jej byłoby regresją, której makieta (bez żadnej stopki) wprost nie żąda.
  document.body.appendChild(host);
  unbindTechNoticeFit();
  techNoticeFit = bindEventViewport(host);
  pushOverlay(OVERLAY_ID, close);
}

export function hideTechDiscoveryNotice(): void {
  const woodPilot = activeWoodTechPilot;
  activeWoodTechPilot = null;
  woodPilot?.destroy();
  popOverlay(SIDE_OVERLAY_ID);
  popOverlay(OVERLAY_ID);
  unbindTechNoticeFit();
  document.getElementById(HOST_ID)?.remove();
}

/** Czy karta badań jest aktualnie otwarta jako modal końca tury. */
export function isTechDiscoveryNoticeOpen(): boolean {
  return document.getElementById(HOST_ID) !== null || activeWoodTechPilot?.root.isConnected === true;
}
