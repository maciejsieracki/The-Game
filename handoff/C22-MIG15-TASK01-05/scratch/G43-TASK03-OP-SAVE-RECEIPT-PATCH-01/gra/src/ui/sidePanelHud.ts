/**
 * sidePanelHud.ts
 * Panel boczny HUD (D1=C) — wydarzenia z tury (mockup HUD Mapy layout 1E strefa H).
 * Karta jednostki: osobny dock lewy-dół, nad minimapą (Maciej 2026-07-28).
 */

import { createSeaPeoplesDescription, createSeaPeoplesImage, isSeaPeoplesEpochEntry, seaPeoplesTitle } from './seaPeoplesJournal';
import { brandIconSvg } from './icons/brandAssets';
import { administratorIconHtml, ADMINISTRATOR_ICON_CSS } from './icons/administratorIcon';
import { ensureBrandRootTokens, CIV_BRAND_SCOPE_VARS } from './brandTokenVars';
import { UNIT_CONTEXT_PANEL_CSS } from './hexContextTooltip';
import {
  EVENTS_PANEL_ABOVE_TURN_GAP_PX,
  eventsPanelBottomPx,
  eventsPanelTopPx,
  HUD_CONTEXT_PANEL_W_PX,
  HUD_EDGE_PX,
  HUD_ZOOM_EDGE_PX,
} from './hudLayout';
import {
  MINIMAP_EDGE_PX,
  UNIT_CARD_ZOOM_LIFT_PER_SCALE_PX,
  unitCardDockBottomCss,
  unitCardDockExpandedWidthCss,
  unitCardDockWidthCss,
  unitCardSafeTopCss,
} from './minimapLayout';
import { SIDE_PANEL_LEFT, SIDE_PANEL_LEFT_PX } from './sidePanelLayout';
import { isDiploObscuringUnitDock } from './unitCtxDockDiploGate';
import { sidePanelTabModelOf } from './sidePanelEventFilter';
import {
  defaultSidePanelTab,
  SIDE_PANEL_TAB_LABELS,
  SIDE_PANEL_TABS,
  type SidePanelTab,
} from './sidePanelEventTabs';

export type SidePanelEventKind = 'science' | 'culture' | 'city' | 'unit' | 'enemy' | 'info' | 'diplo';

/** R-WEB-UI-FARM-ASSIGN-HINT-CAMERA-IMPORTANT-Q1: ogólna akcja karty wpisu — OGÓLNA, nie
 * specyficzna dla farmy. `centerCamera` = wycentruj kamerę na heksie (q, r); `cityId` to
 * opcjonalny kontekst miasta (dziś nieużywany przez renderer). Każde powiadomienie z polem
 * `action` dostaje skrót „Pokaż" (patrz `getEventLink` w main.ts) i kliknięcie go centruje kamerę.
 * EN: generic card action; `centerCamera` pans the camera to hex (q, r). Not farm-specific. */
export type SidePanelEventAction = {
  kind: 'centerCamera';
  q: number;
  r: number;
  cityId?: string;
};

/** R-WEB-UI-END-TURN-BLOCK-EVENT-Q1: przycisk akcji karty (renderowany w karcie; klik -> onEventButton). */
export interface SidePanelEventButton {
  label: string;
  act: string;
}

export interface SidePanelEvent {
  id: string;
  icon: string;
  /** Własny, konkretny tytuł karty („Dyplomacja”, „Produkcja: Rzym”). PUSTY łańcuch `''`
   * znaczy „to zdarzenie nie ma własnego tytułu” — karta informacyjna renderuje wtedy samo
   * słowo „Wydarzenie” w slocie tytułu, zamiast doklejać generyczny placeholder nad
   * `subtitle` (P-WYDARZENIA-NAGLOWEK-KONIEC-TURY-ZBEDNY-Q1). Karty blokujące
   * (`blocking:true`) ZAWSZE mają własny tytuł — nie przechodzą tą ścieżką.
   * EN: the card's own concrete title. An EMPTY string `''` means "this event has no title of
   * its own" — an info card then renders just the word "Wydarzenie" in the title slot instead
   * of a generic placeholder above `subtitle`. Blocking cards always carry a real title. */
  title: string;
  subtitle?: string;
  kind: SidePanelEventKind;
  blocking?: boolean;
  /** R-WEB-UI-NOTIF-DIPLO-TAB-COUNT-BLOCKING-Q1: kopia blokującej propozycji diplo w liście zakładki
   * (blocking:false). Bez „✕” i bez Escape — zamknięcie zostaje na karcie blokującej nad zakładkami. */
  tabMirror?: boolean;
  /** SPICH-AUTO-Q1: wymusza czerwony styl (jak wydarzenia negatywne). */
  negative?: boolean;
  /** R-WYDARZENIA-FILTR-KATEGORII: wpis „nie-nasz" (dziś wyłącznie handel AI↔AI) —
   * chip 🌍 „Inne cyw." (domyślnie wyłączony) go filtruje. Wszystkie inne źródła
   * SidePanelEvent są już filtrowane w silniku do par z udziałem gracza, więc nie
   * potrzebują tego pola. */
  origin?: 'other-civs';
  /** P-WYDARZENIA-EOT-KONTEKST-DLUG-Q1: opcjonalny kontekst bytu przeniesiony z
   * `DeferredEotHint` (`eot-event-defer.ts`) przez `deferredHintsToSidePanelEvents()` —
   * fundament pod przyszłą nawigację „Szczegóły →" (NIE budowaną w tej rundzie, brak nowej
   * logiki renderowania/klikania). Nieużywane dziś przez żaden inny SidePanelEvent. */
  hex?: { q: number; r: number };
  cityId?: string;
  ownerId?: number;
  /** Player seats allowed to see a durable diplomacy transition card. */
  audienceOwnerIds?: readonly number[];
  /** R-WEB-EVENTS-ONE-TURN-LIFETIME-Q1: tura gracza, w ktorej wpis powstal (`game/event-lifetime.ts`).
   * Wpis informacyjny wygasa na granicy tury; brak pola = przeterminowany. */
  turnCreated?: number;
  /** R-WEB-UI-FARM-ASSIGN-HINT-CAMERA-IMPORTANT-Q1: ogólna akcja karty (skrót „Pokaż" → kamera). */
  action?: SidePanelEventAction;
  /** R-WEB-UI-END-TURN-BLOCK-EVENT-Q1: przyciski akcji karty (np. „Zwiększ podatek do X%”). */
  buttons?: readonly SidePanelEventButton[];
  /** R-WEB-UI-FARM-ASSIGN-HINT-CAMERA-IMPORTANT-Q1: `true` wymusza zakładkę „Ważne" (nadrzędne
   * wobec reguł tekstowych w `sidePanelEventTabs.ts`). Karty blokujące i tak trafiają do „Ważne". */
  important?: true;
}

export type ContextPanelKind = 'hex' | 'unit';

export interface ContextPanelData {
  kind: ContextPanelKind;
  html: string;
  /** Własna jednostka gracza — karta pokazuje strzałki cyklowania ◀▶ zamiast nagłówka
   * (R-KARTA-JEDNOSTKI-STRZALKI-CYKL, Maciej 2026-08-09). */
  ownUnit?: boolean;
  /** Jednostka — przycisk „Więcej szczegółów” w panelu bocznym. */
  expandable?: boolean;
  /** Przycisk rozwijania jest już w html (nad paskiem akcji). */
  expandInHtml?: boolean;
}

export interface SidePanelHudConfig {
  getEvents?: () => SidePanelEvent[];
  /** @deprecated użyj getContextPanel */
  getHexContext?: () => string | null;
  /** Karta kontekstu mapy (heks / jednostka) nad wydarzeniami. */
  getContextPanel?: () => ContextPanelData | null;
  onContextExpand?: () => void;
  isContextExpanded?: () => boolean;
  onContextAction?: (actionId: string) => void;
  onContextSelectUnit?: (unitId: string) => void;
  /** Strzałki ◀▶ karty własnej jednostki — cyklowanie do sąsiedniej armii gracza. */
  onContextCycleUnit?: (delta: -1 | 1) => void;
  /** Czy jest >1 armia gracza do cyklowania (steruje disabled strzałek). */
  canContextCycleUnit?: () => boolean;
  onEventClick?: (id: string) => void;
  /** R-WEB-UI-END-TURN-BLOCK-EVENT-Q1: klik przycisku akcji karty (id karty, kod akcji). */
  onEventButton?: (id: string, act: string) => void;
  /** P-WYDARZENIA-AUDYT-PRZEKIEROWANIA-Q1: skrót karty NIE-blokującej do istniejącego miejsca
   * w grze — `{ label }` rysuje widoczną afordancję („Pokaż na mapie →"), `null` zostawia
   * kartę czysto informacyjną (bez skrótu, bez `cursor:pointer`). Silnik (main.ts) zwraca
   * `null` także wtedy, gdy rodzina zdarzenia MA miejsce docelowe, ale ten konkretny cel już
   * nie istnieje (miasto utracone, brak zapamiętanego heksu) — dzięki temu afordancja i
   * handler `onEventClick` nie mogą się rozjechać. Brak konfiguracji = zero skrótów
   * (zachowanie sprzed tematu, m.in. dla renderu zastępczego i testów).
   * EN: a non-blocking card's shortcut to an existing place in the game; `null` keeps the card
   * purely informational. The engine also returns `null` when the family has a destination but
   * this particular target no longer exists, so affordance and handler cannot drift apart. */
  getEventLink?: (ev: SidePanelEvent) => { label: string } | null;
  onEventDismiss?: (id: string) => void;
  /** R-WYDARZENIA-FILTR-KATEGORII: „Usuń wszystkie" — silnik decyduje co to znaczy
   * (patrz main.ts clearAllSidePanelEvents: iteruje NIEfiltrowaną listę, więc kasuje
   * też wpisy ukryte chipem 🌍 „Inne cyw." — to jest zamierzone). */
  onDismissAll?: () => void;
}

export interface SidePanelHudApi {
  /** Wydarzenia — prawy dolny róg. */
  el: HTMLDivElement;
  /** Karta jednostki — lewy dolny róg, nad minimapą. */
  ctxEl: HTMLDivElement;
  update: () => void;
  destroy: () => void;
}

const STYLE_ID = 'civ-side-panel-hud-css-w10-ctx-passthrough';
const EVENTS_PANEL_TOP = eventsPanelTopPx();
const EVENTS_PANEL_BOTTOM = eventsPanelBottomPx();
const EVENTS_PANEL_BOTTOM_ZOOM = eventsPanelBottomPx(true);
const MINIMAP_EDGE = MINIMAP_EDGE_PX;

function eventIconHtml(kind: SidePanelEventKind, fallback: string): string {
  // R-WEB-UI-ADMINISTRATOR-ICON-EVERYWHERE-Q1: powiadomienia administratora (zakładka Ważne) — ikona pieczęci zamiast litery „A”.
  if (fallback === 'ADM' || fallback === 'ADM-IMP') {
    if (!document.getElementById('civ-adm-ic-css')) {
      const st = document.createElement('style');
      st.id = 'civ-adm-ic-css';
      st.textContent = ADMINISTRATOR_ICON_CSS;
      document.head.appendChild(st);
    }
    return administratorIconHtml({ size: 24, state: 'ok', variant: fallback === 'ADM-IMP' ? 'improvements' : 'city' });
  }
  const map: Partial<Record<SidePanelEventKind, string>> = {
    city: 'cp-labor',
    enemy: 'chip-warning',
    science: 'res-science',
    culture: 'res-culture',
    unit: 'tb-army',
    diplo: 'tb-diplomacy',
  };
  const id = map[kind];
  if (id) {
    const svg = brandIconSvg(id, 24);
    if (svg) {
      return svg.replace('<svg ', '<svg class="sp-ic-svg" ');
    }
  }
  return fallback;
}

function ensureStyles(): void {
  ensureBrandRootTokens();
  document.getElementById('civ-side-panel-hud-css')?.remove();
  document.getElementById('civ-side-panel-hud-css-w2')?.remove();
  document.getElementById('civ-side-panel-hud-css-w2full')?.remove();
  document.getElementById('civ-side-panel-hud-css-w3-zoom-cap')?.remove();
  document.getElementById('civ-side-panel-hud-css-w3-unit-dock2')?.remove();
  document.getElementById('civ-side-panel-hud-css-w3-unit-dock3')?.remove();
  document.getElementById('civ-side-panel-hud-css-w3-unit-dock4')?.remove();
  document.getElementById('civ-side-panel-hud-css-w5-events-pin')?.remove();
  document.getElementById('civ-side-panel-hud-css-w7-unit-lift')?.remove();
  document.getElementById('civ-side-panel-hud-css-w8-unit-safe-rect')?.remove();
  document.getElementById('civ-side-panel-hud-css-w9-unit-expand-h')?.remove();
  if (document.getElementById(STYLE_ID)) return;
  const unitCardMaxRight = `${SIDE_PANEL_LEFT_PX + MINIMAP_EDGE}px`;
  // Keep the journal scrollport above the real turn stack, including its out-of-flow
  // hint/tooltip. The existing static geometry remains a fallback before the HUD mounts.
  const normalJournalBottom = `max(${EVENTS_PANEL_BOTTOM}px, calc(var(--civ-turn-rail-height, 0px) + ${HUD_EDGE_PX + EVENTS_PANEL_ABOVE_TURN_GAP_PX}px))`;
  const zoomJournalBottom = `max(${EVENTS_PANEL_BOTTOM_ZOOM}px, calc(var(--civ-turn-rail-height, 0px) + ${HUD_ZOOM_EDGE_PX + EVENTS_PANEL_ABOVE_TURN_GAP_PX}px))`;
  const css = `
.civ-side-panel{position:fixed;top:${EVENTS_PANEL_TOP}px;bottom:${normalJournalBottom};right:${HUD_EDGE_PX}px;z-index:305;width:${HUD_CONTEXT_PANEL_W_PX}px;pointer-events:none;
  /* P-BITWA-MARSZ-POTEM-ATAK-NIE-KOLEJKUJE Przyczyna A runda 1 (2026-08-15): kontener jest
     wysoki na cały pion mapy (top..bottom), ale karty wydarzeń wypełniają go tylko częściowo —
     reszta to przezroczyste tło pokazujące canvas. pointer-events:auto na CAŁYM prostokącie
     połykało klik gracza w tę pustą przestrzeń, mimo że wizualnie widać było mapę. Kontener
     zostaje pointer-events:none na stałe; scroll (runda 2, patrz .sp-scroll niżej) i realna,
     widoczna treść (karty/pasek narzędzi) dostają auto z powrotem osobno.
     EN: container spans the full panel height but event cards only fill part of it — the rest
     is transparent background showing the canvas through. pointer-events:auto on the WHOLE
     rectangle swallowed clicks landing in that empty space. Container stays pointer-events:none
     permanently; scroll (round 2, see .sp-scroll below) and real, visible content (cards/
     toolbar) get auto back separately. */
  ${CIV_BRAND_SCOPE_VARS}
  font:13px var(--civ-font-ui);}
html.civ-ui-zoom-active .civ-side-panel{top:${EVENTS_PANEL_TOP}px;bottom:${zoomJournalBottom};right:${HUD_ZOOM_EDGE_PX}px;}
.civ-side-panel .sp-scroll{
  /* Przyczyna A runda 2 (Evaluator FAIL na d8c3bc78, 2026-08-15): overflow-y:auto/scrollbar-
     gutter przeniesione z ZEWNĘTRZNEGO kontenera (.civ-side-panel, pointer-events:none) na TEN
     wewnętrzny wrapper (pointer-events:auto). height:max-content dopasowuje wrapper do realnej
     wysokości treści — gdy wydarzeń mało, wrapper jest niski i pusty „ogon" kontenera POD nim
     zostaje bez elementu z pointer-events:auto, więc klik nadal przechodzi do canvasu (fix
     rundy 1 nienaruszony). max-height:100% ogranicza wrapper do wysokości kontenera — gdy
     wydarzeń dużo (>~11, collectTurnEvents() w main.ts bez limitu), wrapper wypełnia cały pion
     i STAJE SIĘ scrollowalny (kółko myszy + pasek przewijania łapalne), bo to on, nie kontener,
     niesie pointer-events:auto.
     EN: overflow-y:auto/scrollbar-gutter moved from the OUTER container (.civ-side-panel,
     pointer-events:none) onto this inner wrapper (pointer-events:auto). height:max-content
     sizes the wrapper to real content height — few events -> short wrapper, the empty "tail"
     below it carries no pointer-events:auto element, so clicks still pass through to the canvas
     (round-1 fix intact). max-height:100% caps the wrapper at the container's height — many
     events (>~11, collectTurnEvents() in main.ts has no cap) -> wrapper fills the full column
     and BECOMES scrollable (wheel + draggable scrollbar work), because it — not the container —
     carries pointer-events:auto. */
  pointer-events:auto;height:max-content;max-height:100%;
  overflow-y:auto;overflow-x:hidden;
  overscroll-behavior:contain;scrollbar-gutter:stable;
  display:flex;flex-direction:column;gap:8px;width:100%;box-sizing:border-box;}
.civ-side-ctx-dock{position:fixed;left:${SIDE_PANEL_LEFT};top:${unitCardSafeTopCss()};bottom:${unitCardDockBottomCss()};
  --civ-unit-card-max-right:${unitCardMaxRight};
  z-index:316;width:${unitCardDockWidthCss()};pointer-events:none;
  display:none;
  transition:width .18s ease;
  ${CIV_BRAND_SCOPE_VARS}
  font:13px var(--civ-font-ui);}
.civ-side-ctx-dock.open{display:block;pointer-events:none;}
.civ-side-ctx-dock.sp-ctx-expanded{width:${unitCardDockExpandedWidthCss()};}
.civ-side-ctx-dock .sp-ctx-scroll{
  /* P-SIDEPANEL-CTX-DOCK-SCROLL-MARTWY (2026-08-16): ten sam wzorzec naprawy co
     .civ-side-panel .sp-scroll (Przyczyna A runda 2, commit e975cbc9) — overflow-y:auto/
     scrollbar-gutter przeniesione z ZEWNĘTRZNEGO kontenera (.civ-side-ctx-dock,
     pointer-events:none, bez zmian) na TEN wewnętrzny wrapper (pointer-events:auto). Recon
     potwierdził realny (nie hipotetyczny) trigger przepełnienia: karta armii
     (buildUnitStackCardsHtml w hexContextTooltip.ts, zasilana przez playerStackAt() w main.ts,
     BEZ limitu liczby jednostek w stosie) renderuje jeden wiersz .sp-unit-stack-card na każdą
     jednostkę na heksie — przy kilkunastu+ jednostkach w jednej armii karta łatwo przekracza
     wysokość doku (top..bottom liczone z unitCardSafeTopCss()/unitCardDockBottomCss(), typowo
     kilkaset px). height:max-content dopasowuje wrapper do realnej wysokości treści (mała karta
     -> krótki wrapper, pusty „ogon" doku pod nim nadal przepuszcza klik do canvasu — fix rundy 1
     Przyczyny A pozostaje nienaruszony wzorcem). max-height:100% ogranicza wrapper do wysokości
     doku -> rozbudowany stos jednostek wypełnia cały pion i STAJE SIĘ scrollowalny (kółko myszy
     + pasek przewijania łapalne), bo to wrapper, nie kontener, niesie pointer-events:auto.
     EN: same fix pattern as .civ-side-panel .sp-scroll (Przyczyna A round 2, commit e975cbc9) —
     overflow-y:auto/scrollbar-gutter moved from the OUTER container (.civ-side-ctx-dock,
     pointer-events:none, unchanged) onto this inner wrapper (pointer-events:auto). Recon
     confirmed a real (not hypothetical) overflow trigger: the army stack card
     (buildUnitStackCardsHtml in hexContextTooltip.ts, fed by playerStackAt() in main.ts, with NO
     cap on unit count) renders one .sp-unit-stack-card row per unit on the hex — a dozen-plus
     stacked units easily exceeds the dock's height (top..bottom from unitCardSafeTopCss()/
     unitCardDockBottomCss(), typically a few hundred px). height:max-content sizes the wrapper to
     real content height (short card -> short wrapper, the empty "tail" below it still passes
     clicks to the canvas — round-1 fix stays intact by the same pattern). max-height:100% caps
     the wrapper at the dock's height -> a large stack fills the full column and BECOMES
     scrollable (wheel + draggable scrollbar work), since the wrapper — not the container —
     carries pointer-events:auto. */
  pointer-events:auto;height:max-content;max-height:100%;
  overflow-y:auto;overflow-x:hidden;
  overscroll-behavior:contain;scrollbar-gutter:stable;
  width:100%;box-sizing:border-box;}
html.civ-ui-zoom-active .civ-side-ctx-dock{left:${SIDE_PANEL_LEFT};
  top:${unitCardSafeTopCss()};
  bottom:calc(${unitCardDockBottomCss(true)} + (var(--civ-ui-zoom, 1) - 1) * ${UNIT_CARD_ZOOM_LIFT_PER_SCALE_PX}px);}
.civ-side-panel .sp-header{font-size:10px;color:var(--civ-text-muted);text-transform:uppercase;
  letter-spacing:.24em;text-align:right;padding-right:4px;margin-bottom:2px;}
.civ-side-panel .sp-toolbar{display:flex;align-items:center;justify-content:flex-end;gap:6px;
  padding:0 4px;margin-bottom:3px;pointer-events:auto;}
.civ-side-panel .sp-tabs{display:flex;gap:4px;margin:0 0 4px;pointer-events:auto;}
.civ-side-panel .sp-tab{flex:1 1 auto;min-width:0;display:flex;align-items:center;justify-content:center;gap:3px;
  overflow:hidden;white-space:nowrap;font:10px var(--civ-font-ui);letter-spacing:.02em;
  color:var(--civ-text-muted);background:rgba(20,26,38,.7);border:1px solid rgba(232,216,138,.22);
  border-radius:8px;padding:2px 3px;cursor:pointer;transition:border-color .15s,color .15s,background .15s;}
.civ-side-panel .sp-tab:hover{border-color:rgba(232,216,138,.4);}
.civ-side-panel .sp-tab.sp-tab-active{color:var(--civ-gold-primary);
  border-color:var(--civ-gold-primary);background:rgba(232,216,138,.14);}
.civ-side-panel .sp-tab-label{min-width:0;overflow:hidden;text-overflow:ellipsis;}
.civ-side-panel .sp-tab-count{flex:0 0 auto;opacity:.75;}
.civ-side-panel .sp-toolbar-dismiss-all{font:10px var(--civ-font-ui);letter-spacing:.06em;
  color:var(--civ-text-muted);background:transparent;border:1px solid rgba(232,216,138,.22);
  border-radius:999px;padding:1px 9px;cursor:pointer;transition:border-color .15s,color .15s;}
.civ-side-panel .sp-toolbar-dismiss-all:hover{border-color:var(--tg-red);color:var(--tg-red);}
/* R-TRZY-KARTY-WDROZENIE-Q1 runda 2, Karta 3 (2026-08-20): blokująca vs informacyjna —
   różnica jest w KSZTAŁCIE i GRUBOŚCI rantu (--tg-border-blocking), nie w kolorystyce.
   Jedyny dopuszczony drugi kolor to lewa krawędź karty informacyjnej: złoto (neutralna/
   korzystna) albo --tg-orange (niekorzystna: wojna, utrata szlaku, eliminacja) — patrz
   isAdverseInfoEvent() niżej. Kanon złota zostaje jedynym akcentem wszędzie indziej. */
.civ-side-panel .sp-event{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;
  cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s;pointer-events:auto;
  background:linear-gradient(180deg,rgba(20,26,34,.96),rgba(10,13,19,.96));
  border:1px solid rgba(232,216,138,.28);border-left:3px solid var(--tg-gold-primary);}
.civ-side-panel .sp-event:hover{border-color:rgba(232,216,138,.45);}
/* R-UI-OBRAMOWKA-PASEK-OSTRZEGAWCZY-Q1 runda 3, podmiana 5 (EventCardInfo): bez outline —
   zaznaczenie = obramówka elementu + poświata na zewnątrz, nigdy drugi kontur obok. */
.civ-side-panel .sp-event:focus-visible{border-color:#e8d88a;
  box-shadow:inset 0 0 0 1px rgba(232,216,138,.35),0 0 16px rgba(232,216,138,.45);}
.civ-side-panel .sp-event.sp-info-adverse{border-left-color:var(--tg-orange);}
.civ-side-panel .sp-kicker{display:block;font-size:8.5px;letter-spacing:.18em;text-transform:uppercase;
  color:var(--civ-text-muted);font-weight:700;}

/* Blokująca — rozwinięta: dokładnie jedna, zawsze pierwsza w kolejce (kolejka, nie stos). */
.civ-side-panel .sp-event.sp-blocking.sp-expanded{cursor:default;flex-direction:column;align-items:stretch;
  padding:0;gap:0;overflow:hidden;
  /* P-DYPLO-KARTA-DECYZJI-DISMISS-UCIETY-Q1 (2026-09-04): stopka akcji (.sp-action-bar) bywała
     UCIĘTA u dołu karty, gdy w .sp-scroll zabrakło miejsca — najwyraźniej po dodaniu drugiego
     elementu do stopki (commit 5cbe910c). Przyczyna: ta karta jest elementem flex w kolumnie
     .sp-scroll (max-height:100%, overflow-y:auto), a overflow:hidden WYŻEJ w tej regule
     (potrzebne, żeby tło paska akcji nie wychodziło poza border-radius:12px) zmienia automatyczne
     minimum flexa z min-height:auto (= wysokość treści) na 0 — przeglądarka woli więc
     ŚCISNĄĆ kartę niż uruchomić przewijanie kontenera, obcinając dolną krawędź stopki.
     Fix przywraca minimum treści (min-height:min-content) i dodatkowo blokuje kurczenie
     (flex-shrink:0), więc nadmiar przewija SIĘ CAŁY .sp-scroll — karta zostaje kompletna.
     Zaokrąglone rogi zachowane bez zmian (overflow:hidden zostaje). Bramka:
     tools/sidepanel-blocking-card-cutoff-real-render-test.cjs (niski viewport wymusza brak miejsca).
     EN: the action bar could be clipped when .sp-scroll ran out of room, because overflow:hidden
     on this flex item drops its automatic min-size from content height to 0, so the browser shrinks
     the card instead of scrolling the container. min-content minimum + no shrink restores it. */
  min-height:min-content;flex-shrink:0;
  border:var(--tg-border-blocking,3px) solid var(--tg-gold-primary);border-radius:12px;
  background:linear-gradient(180deg,rgba(30,24,20,.99),rgba(10,10,14,.99));
  box-shadow:0 12px 32px rgba(0,0,0,.65),var(--tg-glow-gold);}
/* R-UI-OBRAMOWKA-PASEK-OSTRZEGAWCZY-Q1 runda 3: świeża makieta Designera (podmien.zip,
   2026-08-21) zastępuje w całości rundę 2 — usunięto pasek diagonalny sp-blk-stripe
   (runda 1) ORAZ zamiennik sp-blk-alert/-ic/-txt (runda 2, ikona chip-warning + paleta
   civ-emp-alert). Karta blokująca zostaje z samą obramówką 3px solid #e8d88a (patrz
   .sp-event.sp-blocking.sp-expanded wyżej) — bez paska, bez bloku ostrzegawczego. */
.civ-side-panel .sp-blk-body{display:flex;align-items:flex-start;gap:11px;padding:13px 14px 11px;}
.civ-side-panel .sp-blk-kicker-row{display:flex;align-items:center;gap:8px;}
.civ-side-panel .sp-badge-decision{font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:#0c1018;
  background:linear-gradient(180deg,#ffe08a,#e0b24a);border-radius:4px;padding:2px 7px;font-weight:700;
  white-space:nowrap;}
.civ-side-panel .sp-blk-hint{font-size:10.5px;color:#a89a80;}
/* P-DYPLO-KARTA-DECYZJI-DISMISS-UCIETY-Q1: „✕" karty blokującej — dokładnie ten sam element
   .sp-close (i ten sam handler data-dismiss → onEventDismiss) co na kartach
   informacyjnych, tyle że zakotwiczony w NAGŁÓWKU karty (.sp-blk-body), nie w stopce akcji:
   dzięki temu jest widoczny zawsze, niezależnie od miejsca w .sp-scroll, i nie rywalizuje
   o przestrzeń z przyciskami akcji. margin-left:auto z bazowej reguły .sp-close odpycha
   go na prawy kraniec; tu tylko powiększamy cel kliknięcia do rozmiarów reszty rozwiniętej
   karty (bazowe 10px byłoby zbyt drobne przy tytule 16px).
   EN: same .sp-close element/handler as on info cards, anchored in the card header instead of
   the action footer — always visible, never competing for footer space; only the hit target is
   enlarged to match the expanded card's scale. */
.civ-side-panel .sp-event.sp-blocking.sp-expanded .sp-close{font-size:13px;line-height:1;padding:3px 5px;
  flex:none;align-self:flex-start;}
.civ-side-panel .sp-event.sp-expanded .sp-ico{width:42px;height:42px;border-radius:10px;
  border:2px solid var(--tg-gold-primary);background:var(--tg-medallion-bg);}
.civ-side-panel .sp-event.sp-expanded .sp-ico .sp-ic-svg{width:22px;height:22px;}
.civ-side-panel .sp-event.sp-expanded .sp-title{font-family:var(--tg-font-title);font-size:16px;color:#f4e6a8;
  line-height:1.24;}
.civ-side-panel .sp-event.sp-expanded .sp-sub{font-size:12px;color:#e0d4b8;margin-top:5px;}
.civ-side-panel .sp-action-bar{display:flex;flex-direction:column;gap:7px;padding:11px 14px 13px;
  border-top:2px solid rgba(232,216,138,.32);background:rgba(232,216,138,.07);}
.civ-side-panel .sp-action-row{display:flex;gap:8px;flex-wrap:wrap;}
.civ-side-panel .sp-action-btn{flex:1;min-width:110px;padding:9px 12px;font-size:12px;text-align:center;
  font-family:var(--civ-font-ui);}
/* runda 3, podmiana 5 (EventCardAction): bez outline — wypukłość insetami + poświata. */
.civ-side-panel .sp-action-btn:focus-visible{border-color:#fff2c8;
  box-shadow:inset 0 1.5px 0 rgba(255,255,255,.6),inset 0 -1.5px 0 rgba(70,52,8,.35),
    0 0 16px rgba(232,216,138,.5);}
.civ-side-panel .sp-action-ignore{align-self:flex-start;padding:4px 2px;border:0;background:transparent;
  color:var(--civ-text-muted);font-size:11.5px;cursor:pointer;font-family:inherit;text-decoration:underline;
  text-underline-offset:3px;}
.civ-side-panel .sp-action-ignore:hover{color:#c8b898;}
.civ-side-panel .sp-action-ignore:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px;}

/* Blokująca — zwinięta w kolejce (druga i kolejne): „Rozpatrz →", rant 2px. */
.civ-side-panel .sp-event.sp-blocking.sp-collapsed{padding:10px 12px;border:2px solid rgba(232,216,138,.55);
  border-left:2px solid rgba(232,216,138,.55);border-radius:10px;
  background:linear-gradient(180deg,rgba(28,24,22,.9),rgba(12,12,16,.9));}
.civ-side-panel .sp-event.sp-collapsed:hover{border-color:var(--tg-gold-primary);box-shadow:0 0 16px rgba(232,216,138,.28);}
.civ-side-panel .sp-event.sp-collapsed .sp-ico{width:28px;height:28px;border-radius:8px;
  border:1px solid rgba(232,216,138,.4);background:#26201a;}
.civ-side-panel .sp-event.sp-collapsed .sp-ico .sp-ic-svg{width:15px;height:15px;}
.civ-side-panel .sp-event.sp-collapsed .sp-title{font-family:var(--tg-font-title);font-size:14.5px;color:#f4e6a8;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.civ-side-panel .sp-collapsed-cta{flex:none;font-size:11.5px;color:var(--tg-gold-primary);font-weight:700;
  white-space:nowrap;margin-left:auto;}

/* Informacyjna — pozioma i niska, rant 1px + akcent 3px na lewej krawędzi, zero poświaty. */
.civ-side-panel .sp-event:not(.sp-blocking) .sp-ico{width:28px;height:28px;border-radius:8px;
  border:1px solid rgba(232,216,138,.24);background:#1a2230;}
.civ-side-panel .sp-event:not(.sp-blocking) .sp-ico .sp-ic-svg{width:15px;height:15px;opacity:.9;}
.civ-side-panel .sp-event:not(.sp-blocking) .sp-title{font-family:var(--tg-font-title);font-size:13.5px;
  color:#f4e6a8;margin-top:2px;}
/* P-WYDARZENIA-NAGLOWEK-KONIEC-TURY-ZBEDNY-Q1: „Wydarzenie” awansowane do slotu tytułu
   (karta bez własnego tytułu). Ta sama rodzina/rozmiar/kolor co każdy inny .sp-title
   — dominacja wizualna 1:1 z dawnym wierszem „Koniec tury”, który tu stał. Zerowy
   margin-top, bo to teraz PIERWSZY wiersz nagłówka: 2px odstępu miało sens tylko
   pod overline .sp-kicker. UWAGA: ten blok CSS żyje w template literalu TS — bez
   znaków wstecznych (backtick) w komentarzach. */
.civ-side-panel .sp-event:not(.sp-blocking) .sp-title.sp-title-generic{margin-top:0;}
.civ-side-panel .sp-event:not(.sp-blocking) .sp-sub{font-size:11px;color:#c8b898;margin-top:1px;}
/* P-WYDARZENIA-AUDYT-PRZEKIEROWANIA-Q1 — skrót karty informacyjnej („Pokaż na mapie →").
   CELOWO NIE jest to ani złocony badge „Wymaga decyzji", ani przycisk „Otwórz →" karty
   blokującej: zdarzenie informacyjne niczego od gracza nie chce, tylko OFERUJE skrót, więc
   dostaje najlżejszy z trzech wariantów — pigułkę z konturem, bez wypełnienia i poświaty.
   Rant rozjaśnia się dopiero przy hover CAŁEJ karty (klikalna jest cała karta, nie sama
   pigułka). margin-left:auto odpycha skrót na prawo; następujący po nim ✕ (.sp-close, też
   z margin-left:auto) siada tuż za nim, bo auto-margines konsumuje pierwszy element.
   UWAGA: ten blok CSS żyje w template literalu TS — bez znaków wstecznych w komentarzach.
   EN: an info card's shortcut. Deliberately the lightest of the three CTA variants — an
   outlined pill, no fill, no glow — because an info event demands nothing, it only offers a
   shortcut. The border brightens on hovering the WHOLE card, since the whole card is the
   click target, not the pill itself. */
.civ-side-panel .sp-event:not(.sp-blocking) .sp-goto-cta{flex:none;margin-left:auto;
  font-size:10.5px;letter-spacing:.04em;color:var(--tg-gold-primary);white-space:nowrap;
  border:1px solid rgba(232,216,138,.3);border-radius:999px;padding:2px 8px;
  transition:border-color .15s,color .15s;}
.civ-side-panel .sp-event:not(.sp-blocking):hover .sp-goto-cta{border-color:rgba(232,216,138,.65);}
/* R-WEB-UI-END-TURN-BLOCK-EVENT-Q1: przyciski akcji w karcie wydarzenia (np. „Zwiększ podatek do X%”). */
.civ-side-panel .sp-act-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;}
.sp-sea-peoples-image{display:block;width:100%;height:auto;aspect-ratio:2.4 / 1;object-fit:cover;object-position:center 42%;margin:0 0 24px;border-bottom:1px solid #c9ab52;}
.sp-sea-peoples p{font-size:14px;line-height:1.5;margin:12px 0;color:#f0eadd;}
.sp-sea-peoples summary{color:var(--civ-gold-primary,#e8d88a);cursor:pointer;}
.sp-sea-peoples button{margin:4px 4px 0 0;}
.civ-side-panel .sp-act-btn{padding:4px 9px;font-size:11px;border:1px solid rgba(232,216,138,.55);border-radius:4px;background:rgba(232,216,138,.12);color:#f3e7b8;cursor:pointer;}
.civ-side-panel .sp-act-btn:hover{background:rgba(232,216,138,.25);}
.civ-side-panel .sp-act-btn:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px;}
/* Karta bez miejsca docelowego (kategoria „czysto informacyjna" z audytu): kursor przestaje
   kłamać, że coś się stanie po kliknięciu. Klik i tak jest dziś no-opem — zmienia się sam
   sygnał. Karty blokujące i te ze skrótem zachowują cursor:pointer z reguły bazowej.
   EN: a card with no destination stops advertising a click that does nothing. */
.civ-side-panel .sp-event.sp-no-link{cursor:default;}

.civ-side-panel .sp-ico{width:32px;height:32px;flex:none;border-radius:50%;
  background:var(--tg-medallion-bg);border:1.5px solid var(--tg-gold-dim);
  display:flex;align-items:center;justify-content:center;color:var(--civ-gold-primary);}
.civ-side-panel .sp-ico .sp-ic-svg{width:17px;height:17px;display:block;}
.civ-side-panel .sp-ico-emoji{font-size:16px;line-height:1;}
.civ-side-panel .sp-title{font-size:13px;color:var(--civ-text-primary);}
.civ-side-panel .sp-sub{font-size:11px;color:var(--civ-text-muted);margin-top:2px;}
.civ-side-panel .sp-close{font-size:10px;color:var(--civ-text-muted);cursor:pointer;padding:2px 4px;margin-left:auto;
  border-radius:6px;}
.civ-side-panel .sp-close:hover{color:var(--civ-gold-primary);}
.civ-side-panel .sp-close:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px;}
.civ-side-panel .sp-tab:focus-visible,.civ-side-panel .sp-toolbar-dismiss-all:focus-visible{
  outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary));outline-offset:2px;}
.civ-side-panel .sp-placeholder{font-size:10px;color:#7a7055;text-align:right;padding:8px 4px;font-style:italic;line-height:1.4;}
.civ-side-ctx-dock.open .sp-ctx-card{pointer-events:auto;}
.civ-side-ctx-dock .sp-ctx-card,.civ-side-panel .sp-ctx-card{padding:14px 16px 16px;border-radius:10px;margin-bottom:0;
  background:linear-gradient(180deg,rgba(24,30,42,.98),rgba(10,12,18,.96));
  border:1px solid rgba(212,175,90,.38);box-shadow:0 6px 18px rgba(0,0,0,.45);}
.civ-side-panel .sp-ctx-card{margin-bottom:10px;}
.civ-side-ctx-dock .sp-ctx-card.sp-ctx-interactive,.civ-side-panel .sp-ctx-card{pointer-events:auto;}
.civ-side-ctx-dock .sp-ctx-head,.civ-side-panel .sp-ctx-head{font-size:10px;color:var(--civ-text-muted,#a09880);text-transform:uppercase;
  letter-spacing:.22em;margin-bottom:8px;text-align:right;}
.civ-side-ctx-dock .sp-ctx-nav,.civ-side-panel .sp-ctx-nav{display:flex;gap:8px;margin-bottom:10px;}
.civ-side-ctx-dock .sp-ctx-nav-arr,.civ-side-panel .sp-ctx-nav-arr{flex:1 1 0;padding:6px 10px;border-radius:6px;
  border:1px solid rgba(212,175,90,.35);background:rgba(20,26,36,.75);
  color:var(--civ-gold-primary,#e8d88a);font-size:13px;line-height:1;
  cursor:pointer;font-family:inherit;text-align:center;}
.civ-side-ctx-dock .sp-ctx-nav-arr:hover,.civ-side-panel .sp-ctx-nav-arr:hover{border-color:rgba(212,175,90,.55);background:rgba(28,34,46,.9);}
.civ-side-ctx-dock .sp-ctx-nav-arr:disabled,.civ-side-panel .sp-ctx-nav-arr:disabled{opacity:.35;cursor:default;}
.civ-side-ctx-dock .cp-msg,.civ-side-panel .sp-ctx-card .cp-msg{font-size:12px;color:var(--civ-text-primary,#e8e0c8);line-height:1.55;text-align:left;}
.civ-side-ctx-dock .sp-ctx-expand,.civ-side-panel .sp-ctx-expand{display:block;width:100%;margin-top:10px;padding:6px 10px;border-radius:6px;
  border:1px solid rgba(212,175,90,.35);background:rgba(20,26,36,.75);
  color:var(--civ-gold-primary,#e8d88a);font-size:10px;letter-spacing:.12em;text-transform:uppercase;
  cursor:pointer;font-family:inherit;text-align:center;}
.civ-side-ctx-dock .sp-ctx-expand:hover,.civ-side-panel .sp-ctx-expand:hover{border-color:rgba(212,175,90,.55);background:rgba(28,34,46,.9);}
.civ-side-ctx-dock .cp-hero-names,.civ-side-panel .sp-ctx-card .cp-hero-names{font-size:15px;font-weight:700;color:var(--civ-gold-primary,#e8d88a);
  line-height:1.4;margin-bottom:4px;}
.civ-side-ctx-dock .cp-hero-sub,.civ-side-panel .sp-ctx-card .cp-hero-sub{font-size:10px;color:var(--civ-text-muted,#a09880);margin-bottom:8px;}
.civ-side-ctx-dock .cp-sub,.civ-side-panel .sp-ctx-card .cp-sub{margin-top:0.35em;font-size:11px;color:var(--civ-text-muted,#a09880);line-height:1.45;}
.civ-side-ctx-dock .cp-lbl,.civ-side-panel .sp-ctx-card .cp-lbl{color:var(--civ-text-secondary,#c4b890);font-weight:600;}
.civ-side-ctx-dock .cp-total,.civ-side-panel .sp-ctx-card .cp-total{margin-top:0.5em;font-size:12px;color:var(--civ-text-primary,#e8e0c8);}
.civ-side-ctx-dock .cp-yield-head,.civ-side-panel .sp-ctx-card .cp-yield-head{margin-top:0.65em;font-size:10px;text-transform:uppercase;
  letter-spacing:.18em;color:var(--civ-gold-primary,#c4b890);font-weight:600;}
.civ-side-ctx-dock .cp-yield-row,.civ-side-panel .sp-ctx-card .cp-yield-row{margin-top:0.25em;font-size:11px;color:var(--civ-text-primary,#e8e0c8);line-height:1.45;}
.civ-side-ctx-dock .cp-yield-lbl,.civ-side-panel .sp-ctx-card .cp-yield-lbl{color:var(--civ-text-secondary,#c4b890);font-weight:600;}
.civ-side-ctx-dock .cp-yield-detail,.civ-side-panel .sp-ctx-card .cp-yield-detail{color:var(--civ-text-muted,#a09880);font-size:10px;}
.civ-side-ctx-dock .cp-magazyn-line,.civ-side-panel .sp-ctx-card .cp-magazyn-line{color:#9ec8e8;font-size:10px;}
.civ-side-ctx-dock .cp-magazyn-block,.civ-side-panel .sp-ctx-card .cp-magazyn-block{color:#b8d4ec;font-size:11px;line-height:1.5;}
.civ-side-ctx-dock .cp-yield-foot,.civ-side-panel .sp-ctx-card .cp-yield-foot{margin-top:0.35em;font-size:9px;color:var(--civ-text-muted,#8a8070);line-height:1.4;}
.civ-side-ctx-dock .cp-possible,.civ-side-panel .sp-ctx-card .cp-possible{margin-top:0.2em;font-size:10px;line-height:1.4;}
.civ-side-ctx-dock .cp-unit-head,.civ-side-panel .sp-ctx-card .cp-unit-head{margin-top:0.65em;padding-top:0.55em;border-top:1px solid rgba(212,175,90,.22);}
.civ-side-ctx-dock .cp-sep,.civ-side-panel .sp-ctx-card .cp-sep{height:1px;margin:0.55em 0;background:rgba(212,175,90,.22);}
${UNIT_CONTEXT_PANEL_CSS}
`;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = css;
  document.head.appendChild(s);
}

const PLACEHOLDER_EVENTS: SidePanelEvent[] = [
  {
    id: 'ph-prod',
    icon: '',
    title: 'Produkcja: Rzym',
    subtitle: 'Kolejka pusta — wybierz budynek',
    kind: 'city',
  },
];

/** R-TRZY-KARTY-WDROZENIE-Q1 runda 2: jedyny drugi kolor karty informacyjnej — pomarańcz
 * dla niekorzystnych (wojna, utrata szlaku, eliminacja), złoto (domyślne) dla reszty. */
function isAdverseInfoEvent(ev: SidePanelEvent): boolean {
  return ev.negative === true || ev.kind === 'enemy';
}

/** Karta buntu w toku (nie ostrzeżenie przed buntem) — jedyna z przyciskiem „Zignoruj".
 * Dopasowanie po prefiksie id, bo dzisiejszy SidePanelEvent nie niesie osobnego pola —
 * main.ts produkuje 'revolt-' + city.id dla buntu i 'revolt-warn-' + city.id dla
 * ostrzeżenia (poza allowlistą tej rundy, patrz raport). */
function isIgnorableRevoltEvent(ev: SidePanelEvent): boolean {
  return ev.blocking === true && ev.id.startsWith('revolt-') && !ev.id.startsWith('revolt-warn-');
}

/** P-DYPLO-KARTA-DECYZJI-DISMISS-Q1: karta dyplomatyczna blokująca (propozycja przychodząca
 * z `pendingDiplomacyInbox`, id `diplo-pend-*`, LUB kontroferta czekająca na gracza z
 * `negotiationTable`, id `negot-*`) — jedyne dwa źródła `kind:'diplo'` w kolejce blokującej
 * (main.ts, collectTurnEvents). Dopasowanie po `kind`, nie po prefiksie id (w odróżnieniu od
 * `isIgnorableRevoltEvent`) — oba źródła mają różny kształt id, ale ten sam `kind`, i main.ts
 * (handleSidePanelEventDismiss, gałąź domyślna) już dziś obsługuje OBA przez miękki
 * `dismissedSidePanelEventIds`, czyszczony co turę — zero zmian w main.ts potrzebne.
 * Właściciel wprost odróżnił to od formalnego odrzucenia (reputacyjne konsekwencje): to
 * WYŁĄCZNIE ukrycie karty do końca tury, nie interakcja z samą propozycją.
 *
 * P-DYPLO-KARTA-DECYZJI-DISMISS-UCIETY-Q1 (2026-09-04, runda 1 obrona): predykat ZOSTAJE
 * nietknięty, ale nie ma już konsumenta w renderze — jego rolę bramki dla „✕" przejął szerszy
 * `hasSoftOneTurnDismissEvent()` niżej (diplo NIE jest jedyną kartą z miękkim dismissem: buntowe
 * `revolt-*`/`revolt-warn-*` też nim są). Funkcja zostaje jako kanoniczne, przetestowane
 * rozpoznanie „karta dyplomatyczna w kolejce blokującej" — jedyne miejsce w tym pliku, które je
 * definiuje.
 * EN: predicate intentionally retained but no longer called; the header „✕" is gated by the wider
 * `hasSoftOneTurnDismissEvent()` instead, since diplo cards are not the only soft-dismiss ones. */
function isDeferrableDiploEvent(ev: SidePanelEvent): boolean {
  return ev.blocking === true && ev.kind === 'diplo';
}

/** P-DYPLO-KARTA-DECYZJI-DISMISS-UCIETY-Q1 — bramka dla „✕" na karcie BLOKUJĄCEJ.
 *
 * GOAL 3 dispatchu kazał sprawdzić W DANYCH, czy istnieje karta blokująca, dla której
 * zamknięcie byłoby semantycznie błędne. SPRAWDZONE (main.ts, `handleSidePanelEventDismiss`
 * :19886+ i `collectTurnEvents` :13830-13892) — blokujących kształtów id jest pięć i NIE są
 * równoważne:
 *  - `revolt-warn-*`, `revolt-*`, `p.id` (pendingDiplomacyInbox), `n.id` (negotiationTable)
 *    spadają do gałęzi domyślnej `dismissedSidePanelEventIds.add(id)` (:19956) — dismiss
 *    MIĘKKI, JEDNOTUROWY (zbiór czyszczony na końcu każdej tury), karta wraca w następnej.
 *    To dokładnie semantyka dawnego linku „Odłóż na później", więc „✕" jest tu poprawny.
 *  - `prod-empty-*` ma WŁASNĄ gałąź WCZEŚNIEJ (:19946-19954): `prodEmptyDismissFp.set(city.id,
 *    productionOptionsFingerprint(city))` + `return`, a `collectTurnEvents` (:13854-13857)
 *    wznawia kartę dopiero, gdy odcisk opcji produkcji się ZMIENI. To dismiss WIELOTUROWY,
 *    trwałe wyciszenie blokującego alertu pustej kolejki — dodanie mu „✕" byłoby zmianą
 *    ROZGRYWKOWĄ poza GOAL i łamałoby GOAL 4 („zmienia się WYŁĄCZNIE prezentacja").
 * Stąd wyjątek po prefiksie: dopasowanie po `kind` jest niemożliwe — `prod-empty-*` i
 * `revolt-*` mają ten sam `kind:'city'`, a różnią się właśnie gałęzią dismissu.
 * EN: gate for the blocking card's „✕". Every blocking id shape falls through to the soft,
 * one-turn `dismissedSidePanelEventIds` branch EXCEPT `prod-empty-*`, which main.ts dismisses
 * durably via a production-options fingerprint — giving that card an „✕" would be a gameplay
 * change, not a presentation one, so it is excluded. */
function hasSoftOneTurnDismissEvent(ev: SidePanelEvent): boolean {
  return ev.blocking === true && !ev.id.startsWith('prod-empty-');
}

/** Prosta polska pluralizacja dla licznika kolejki („1 wymaga" / „2 wymagają"). */
function pluralPl(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

function resolveContextPanel(config: SidePanelHudConfig): ContextPanelData | null {
  const panel = config.getContextPanel?.() ?? null;
  if (panel !== null && panel.html.trim() !== '') return panel;
  const legacy = config.getHexContext?.() ?? null;
  if (legacy !== null && legacy.trim() !== '') {
    return { kind: 'hex', html: legacy };
  }
  return null;
}

function contextHeadLabel(kind: ContextPanelKind): string {
  return kind === 'hex' ? 'Pole mapy — kliknięty heks' : 'Jednostka';
}

function buildContextCardHtml(ctx: ContextPanelData, expanded: boolean, canCycle = false): string {
  const interactive = ctx.kind === 'unit';
  let headHtml = '';
  if (ctx.kind === 'hex') {
    headHtml = `<div class="sp-ctx-head">${contextHeadLabel(ctx.kind)}</div>`;
  } else if (ctx.ownUnit === true) {
    // R-KARTA-JEDNOSTKI-STRZALKI-CYKL (Maciej 2026-08-09): nagłówek „Jednostka" usunięty
    // dla obu kart jednostki (własna/cudza); w jego miejsce, TYLKO dla własnej jednostki,
    // strzałki cyklowania do sąsiedniej armii gracza — reużywają istniejący cykl HUD ◀▶.
    const disabledAttr = canCycle ? '' : ' disabled';
    headHtml = '<div class="sp-ctx-nav">'
      + `<button type="button" class="sp-ctx-nav-arr" data-sp-cycle="-1"${disabledAttr} aria-label="Poprzednia jednostka">◀</button>`
      + `<button type="button" class="sp-ctx-nav-arr" data-sp-cycle="1"${disabledAttr} aria-label="Następna jednostka">▶</button>`
      + '</div>';
  }
  let html = `<div class="sp-ctx-card${interactive ? ' sp-ctx-interactive' : ''}">`
    + headHtml
    + `<div class="cp-msg">${ctx.html}</div>`;
  if (ctx.kind === 'unit' && ctx.expandable && !ctx.expandInHtml) {
    const label = expanded ? 'Mniej szczegółów' : 'Więcej szczegółów';
    html += `<button type="button" class="sp-ctx-expand" data-sp-expand>${label}</button>`;
  }
  html += '</div>';
  return html;
}

/** Montuje panel wydarzeń (mockup 1E strefa H). */
export function createSidePanelHud(config: SidePanelHudConfig): SidePanelHudApi {
  ensureStyles();

  const el = document.createElement('div');
  el.className = 'civ-side-panel';

  // Przyczyna A runda 2: wrapper scrollowalny/klikalny, dziecko trwałe .civ-side-panel —
  // render() wypełnia TEN element (scrollEl.innerHTML), nie el.innerHTML, żeby el (kontener,
  // pointer-events:none) nigdy nie stracił tego jedynego dziecka. el.querySelector(All) dalej
  // działa bez zmian, bo przeszukuje CAŁE poddrzewo, niezależnie od tej dodatkowej warstwy.
  // EN: persistent scrollable/clickable wrapper child of .civ-side-panel — render() fills THIS
  // element (scrollEl.innerHTML), not el.innerHTML, so el (the pointer-events:none container)
  // never loses its one child. el.querySelector(All) below keeps working unchanged since it
  // searches the whole subtree regardless of this extra layer.
  const scrollEl = document.createElement('div');
  scrollEl.className = 'sp-scroll';
  el.appendChild(scrollEl);

  const ctxEl = document.createElement('div');
  ctxEl.className = 'civ-side-ctx-dock';

  // P-SIDEPANEL-CTX-DOCK-SCROLL-MARTWY (2026-08-16): ten sam wzorzec co scrollEl wyżej —
  // wrapper scrollowalny/klikalny, dziecko trwałe .civ-side-ctx-dock. render() wypełnia TEN
  // element (ctxScrollEl.innerHTML), nie ctxEl.innerHTML, żeby ctxEl (kontener,
  // pointer-events:none) nigdy nie stracił tego jedynego dziecka. ctxEl.querySelector(All) dalej
  // działa bez zmian, bo przeszukuje CAŁE poddrzewo, niezależnie od tej dodatkowej warstwy.
  // EN: same pattern as scrollEl above — persistent scrollable/clickable wrapper child of
  // .civ-side-ctx-dock. render() fills THIS element (ctxScrollEl.innerHTML), not ctxEl.innerHTML,
  // so ctxEl (the pointer-events:none container) never loses its one child.
  // ctxEl.querySelector(All) keeps working unchanged since it searches the whole subtree
  // regardless of this extra layer.
  const ctxScrollEl = document.createElement('div');
  ctxScrollEl.className = 'sp-ctx-scroll';
  ctxEl.appendChild(ctxScrollEl);

  // R-WEB-UI-NOTIFICATIONS-3-TABS-PRUNE-Q1: aktywna zakładka informacyjna (Dyplomacja / Ważne /
  // Inne). Dopóki gracz sam nie kliknie zakładki, domyślna wynika z zawartości (Ważne gdy są
  // wpisy). Zmienne domknięcia — przeżywają update()/tury, jak dawny chip.
  let activeTab: SidePanelTab = 'wazne';
  let activeTabPicked = false;
  let seaEntry: { id: string; description: HTMLElement } | undefined;

  // Wspólne dla trzech kart (DYSPOZYCJA-WDROZENIE.md §5): Esc zamyka karty niezobowiązujące.
  // Tylko informacyjne — delegacja na el, żeby działać niezależnie od tego, który element
  // w danym momencie ma fokus. P-DYPLO-KARTA-DECYZJI-DISMISS-UCIETY-Q1: filtr
  // `:not(.sp-blocking)` ZOSTAJE celowo — karta blokująca nie ma być zamykana przypadkowym
  // Escape'em „w tle"; jej klawiaturowa ścieżka zamknięcia to sfokusowany „✕" (`.sp-close`
  // z `tabindex="0"`/`role="button"`, Enter/Spacja — listener przy końcu render()), czyli
  // świadome trafienie w konkretny element, tak jak dawniej Tab+Enter na „Odłóż na później".
  el.addEventListener("keydown", (e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.key !== "Escape") return;
    const origin = ke.target as HTMLElement | null;
    const card = origin?.closest(".sp-event:not(.sp-blocking):not(.sp-mirror)[data-id]");
    if (!card) return;
    const id = card.getAttribute("data-id");
    if (id !== null) {
      config.onEventDismiss?.(id);
      render();
    }
  });

  function bindContextInteractions(root: HTMLElement, ctx: ContextPanelData): void {
    root.querySelector('[data-sp-expand]')?.addEventListener('click', () => {
      config.onContextExpand?.();
      render();
    });
    root.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        if ((btn as HTMLButtonElement).disabled) return;
        const id = (btn as HTMLElement).getAttribute('data-act');
        if (id) config.onContextAction?.(id);
      });
    });
    root.querySelectorAll('[data-sp-cycle]').forEach(btn => {
      btn.addEventListener('click', () => {
        if ((btn as HTMLButtonElement).disabled) return;
        const raw = (btn as HTMLElement).getAttribute('data-sp-cycle');
        const delta: -1 | 1 = raw === '-1' ? -1 : 1;
        config.onContextCycleUnit?.(delta);
      });
    });
    if (ctx.kind !== 'unit') return;
    // Pole wyboru na karcie stosu (wielokrotne zaznaczanie): zatrzymuje propagację,
    // żeby kliknięcie w checkbox NIE przełączało zaznaczenia jednostki (data-unit na karcie).
    // / EN: stack-card checkbox (multi-select): stops propagation so clicking it does NOT
    // switch the unit selection (the card carries data-unit).
    root.querySelectorAll('[data-pick]').forEach(pick => {
      const togglePick = (ev: Event) => {
        ev.stopPropagation();
        const id = (pick as HTMLElement).getAttribute('data-pick');
        if (id) config.onContextAction?.('pick:' + id);
      };
      pick.addEventListener('click', togglePick);
      pick.addEventListener('keydown', (ev: Event) => {
        const ke = ev as KeyboardEvent;
        if (ke.key === 'Enter' || ke.key === ' ') {
          ke.preventDefault();
          togglePick(ke);
        }
      });
    });
    root.querySelectorAll('[data-unit]').forEach(chip => {
      const go = () => {
        const id = (chip as HTMLElement).getAttribute('data-unit');
        if (id) config.onContextSelectUnit?.(id);
      };
      chip.addEventListener('click', go);
      chip.addEventListener('keydown', (ev: Event) => {
        const ke = ev as KeyboardEvent;
        if (ke.key === 'Enter') { ke.preventDefault(); go(); }
      });
    });
  }

  function render(): void {
    const events = config.getEvents?.() ?? PLACEHOLDER_EVENTS;
    const isPlaceholder = config.getEvents === undefined;
    const ctx = resolveContextPanel(config);
    const expanded = config.isContextExpanded?.() ?? false;

    const unitCtx = ctx?.kind === 'unit' ? ctx : null;
    const hexCtx = ctx?.kind === 'hex' ? ctx : null;
    const hideUnitDock = unitCtx !== null && isDiploObscuringUnitDock();

    if (unitCtx !== null && !hideUnitDock) {
      const canCycle = config.canContextCycleUnit?.() ?? false;
      // P-SIDEPANEL-CTX-DOCK-SCROLL-MARTWY: wypełniamy ctxScrollEl (wrapper pointer-events:auto),
      // NIE ctxEl (kontener pointer-events:none) — patrz komentarz przy deklaracji ctxScrollEl.
      // EN: fill ctxScrollEl (pointer-events:auto wrapper), NOT ctxEl (pointer-events:none
      // container) — see comment at the ctxScrollEl declaration.
      ctxScrollEl.innerHTML = buildContextCardHtml(unitCtx, expanded, canCycle);
      ctxEl.classList.add('open');
      if (expanded && unitCtx.expandable) {
        ctxEl.classList.add('sp-ctx-expanded');
      } else {
        ctxEl.classList.remove('sp-ctx-expanded');
      }
      const card = ctxEl.querySelector('.sp-ctx-card');
      if (card) bindContextInteractions(ctxEl, unitCtx);
    } else {
      ctxScrollEl.innerHTML = '';
      ctxEl.classList.remove('open', 'sp-ctx-expanded');
    }

    let html = '';
    if (hexCtx !== null) {
      html += buildContextCardHtml(hexCtx, expanded);
    }

    // R-TRZY-KARTY-WDROZENIE-Q1 runda 2: kolejka, nie stos — blokujące ZAWSZE przed
    // informacyjnymi, niezależnie od kolejności zgłoszenia (DYSPOZYCJA-WDROZENIE.md
    // §4, założenie 1). Kolejność WEWNĄTRZ każdej z dwóch grup pozostaje bez zmian
    // (kolejność zwrócona przez getEvents() / filterSidePanelEventsByTab).
    // R-WEB-UI-NOTIFICATIONS-3-TABS-PRUNE-Q1: karty blokujące są zawsze widoczne (niezależnie
    // od zakładki); zakładki filtrują WYŁĄCZNIE wpisy informacyjne.
    // R-WEB-UI-NOTIF-DIPLO-TAB-COUNT-BLOCKING-Q1: cały rachunek zakładek w sidePanelTabModelOf
    // (sidePanelEventFilter.ts) — licznik i lista zakładki zasilane wpisami informacyjnymi oraz
    // kopiami blokujących propozycji dyplomacji; blokujące karty nad zakładkami bez zmian.
    const tabModel = sidePanelTabModelOf(events, { activeTab, activeTabPicked });
    const { blockingEvents, tabCounts, infoEvents, relevantInfo, orderedEvents } = tabModel;
    activeTab = tabModel.activeTab;

    if (isPlaceholder) {
      html += '<div class="sp-header">Wydarzenia</div>';
    } else {
      const counterParts: string[] = [];
      if (blockingEvents.length > 0) {
        counterParts.push(blockingEvents.length + ' ' + pluralPl(blockingEvents.length, 'wymaga decyzji', 'wymagają decyzji'));
      }
      if (relevantInfo.length > 0) {
        counterParts.push(relevantInfo.length + ' ' + pluralPl(relevantInfo.length, 'informacyjna', 'informacyjne'));
      }
      html += '<div class="sp-header">' + (counterParts.length > 0 ? counterParts.join(' · ') : 'Wydarzenia') + '</div>';
    }

    if (!isPlaceholder) {
      // Hurtowe zamknięcie dotyczy TYLKO informacyjnych (§4), nad zakładkami; patrz handler
      // [data-sp-dismiss-all] niżej, który celowo NIE woła config.onDismissAll.
      if (config.onEventDismiss !== undefined && relevantInfo.length > 0) {
        html += '<div class="sp-toolbar">'
          + '<button type="button" class="sp-toolbar-dismiss-all" data-sp-dismiss-all>Zamknij wszystkie informacyjne</button>'
          + '</div>';
      }
      html += '<div class="sp-tabs" role="tablist" aria-label="Kategorie wydarzeń">'
        + SIDE_PANEL_TABS.map(tab => {
          const on = tab === activeTab;
          return '<button type="button" role="tab" class="sp-tab' + (on ? ' sp-tab-active' : '')
            + '" aria-selected="' + (on ? 'true' : 'false') + '" data-sp-tab="' + tab + '">'
            + '<span class="sp-tab-label">' + SIDE_PANEL_TAB_LABELS[tab] + '</span>'
            + '<span class="sp-tab-count">' + tabCounts[tab] + '</span></button>';
        }).join('')
        + '</div>';
    }

    if (orderedEvents.length === 0) {
      html += '<div class="sp-placeholder">Brak wydarzeń w tej turze.</div>';
    } else {
      let blockingSeen = 0;
      for (const ev of orderedEvents) {
        const icInner = eventIconHtml(ev.kind, ev.icon);
        const icoContent = icInner.startsWith('<svg') || icInner.startsWith('<span class="civ-adm-ic')
          ? icInner
          : `<span class="sp-ico-emoji">${ev.icon || '•'}</span>`;

        if (ev.blocking === true) {
          blockingSeen += 1;
          if (blockingSeen === 1) {
            // Rozwinięta — zawsze dokładnie jedna, pierwsza blokująca w kolejce.
            const ignorable = isIgnorableRevoltEvent(ev);
            html += '<div class="sp-event sp-blocking sp-expanded" data-id="' + ev.id + '">'
              + '<div class="sp-blk-body">'
              + '<span class="sp-ico">' + icoContent + '</span>'
              + '<div>'
              + '<div class="sp-blk-kicker-row"><span class="sp-badge-decision">Wymaga decyzji</span>'
              + (blockingEvents.length > 1 ? '<span class="sp-blk-hint">1 z ' + blockingEvents.length + '</span>' : '')
              + '</div>'
              + '<div class="sp-title">' + ev.title + '</div>'
              + (ev.subtitle !== undefined ? '<div class="sp-sub">' + ev.subtitle + '</div>' : '')
              + '</div>'
              // P-DYPLO-KARTA-DECYZJI-DISMISS-UCIETY-Q1 (zgłoszenie właściciela: „Lepszy byłby
              // krzyżyk w górnym rogu, żeby można było to po prostu wyłączyć"): „✕" w prawym
              // górnym rogu karty blokującej. DOKŁADNIE ten sam znacznik, ta sama klasa,
              // ten sam `data-dismiss` i ten sam `title`/`aria-label` co na kartach
              // informacyjnych (patrz render karty informacyjnej niżej) — więc łapie go ten
              // sam, już istniejący listener `.sp-close[data-dismiss]` → `config.onEventDismiss`,
              // czyli DOKŁADNIE ta sama miękka, jednoturowa semantyka (main.ts,
              // `dismissedSidePanelEventIds`, czyszczone na końcu każdej tury) co dawny link
              // „Odłóż na później"/„Zignoruj". Zero zmian w main.ts.
              // Ta sama bramka gatingu co na kartach informacyjnych (bez `onEventDismiss`
              // w configu nie ma czego zamykać, więc nie pokazujemy martwego „✕"), PLUS
              // `hasSoftOneTurnDismissEvent` — patrz docblok predykatu: `prod-empty-*` ma w
              // main.ts dismiss WIELOTUROWY (odcisk opcji produkcji), więc „✕" byłby tam
              // zmianą rozgrywkową, nie prezentacyjną.
              // `role="button"` + `tabindex="0"`: usunięty stąd link „Odłóż na później" był
              // natywnym <button>, więc kartę blokującą dało się zamknąć Tabem+Enterem, a
              // handler Escape wyżej celowo pomija `.sp-blocking`. Bez tych atrybutów zmiana
              // byłaby regresem dostępności względem 5cbe910c. Aktywacja Enter/Spacją żyje w
              // listenerze `.sp-close[data-dismiss]` niżej; `:focus-visible` ma już CSS.
              + (config.onEventDismiss !== undefined && hasSoftOneTurnDismissEvent(ev)
                ? '<span class="sp-close" role="button" tabindex="0" data-dismiss="' + ev.id + '" title="Zamknij" aria-label="Zamknij powiadomienie">✕</span>'
                : '')
              + '</div>'
              + '<div class="sp-action-bar"><div class="sp-action-row">'
              + '<button type="button" class="sp-action-btn tg-btn-primary" data-sp-open="' + ev.id + '">Otwórz →</button>'
              + '</div>'
              // Link „Zignoruj — bunt potrwa dalej" ZOSTAJE: jego etykieta niesie własną,
              // nieoczywistą informację o skutku (bunt trwa dalej), więc nie jest duplikatem
              // „✕". Zdublowany link „Odłóż na później" kart dyplomatycznych (dodany w
              // 5cbe910c) został USUNIĘTY — wołał dokładnie ten sam `onEventDismiss` co nowe
              // „✕", a był drugim elementem walczącym o miejsce w tej samej, ciasnej stopce.
              + (ignorable
                ? '<button type="button" class="sp-action-ignore" data-sp-ignore="' + ev.id + '">Zignoruj — bunt potrwa dalej</button>'
                : '')
              + '</div>'
              + '</div>';
          } else {
            // Zwinięta w kolejce — „Rozpatrz →", rant 2px (patrz sp-blocking.sp-collapsed w CSS).
            html += '<div class="sp-event sp-blocking sp-collapsed" data-id="' + ev.id + '">'
              + '<span class="sp-ico">' + icoContent + '</span>'
              + '<div class="sp-title">' + ev.title + '</div>'
              + '<span class="sp-collapsed-cta">Rozpatrz →</span>'
              + '</div>';
          }
          continue;
        }

        const adverseCls = isAdverseInfoEvent(ev) ? ' sp-info-adverse' : '';
        // P-WYDARZENIA-NAGLOWEK-KONIEC-TURY-ZBEDNY-Q1 — nagłówek karty informacyjnej ma
        // DOKŁADNIE JEDEN dominujący wiersz, nigdy dwa.
        //  • zdarzenie z własnym, konkretnym tytułem („Dyplomacja”, „Produkcja: Rzym”,
        //    „Wypowiedzieliśmy wojnę: Egipt”) — BEZ ZMIAN względem dotychczasowego wyglądu:
        //    mały overline „Wydarzenie” + ten tytuł dużą czcionką (`.sp-title`).
        //  • zdarzenie BEZ własnego tytułu (`title === ''` — generyczne zdarzenie końca tury
        //    z `deferredHintsToSidePanelEvents`, dawniej placeholder „Koniec tury”) — słowo
        //    „Wydarzenie” AWANSUJE z overline do slotu tytułu i jedzie tą samą dużą czcionką,
        //    a redundantny wiersz znika. Nic się nie traci informacyjnie: konkretna treść
        //    („Sumerowie · miasto-państwo — ELIMINACJA! …”) w całości siedzi w `subtitle`.
        // Rozróżnienie idzie po PUSTYM `title`, a nie po porównaniu z literałem „Koniec tury” —
        // literał nie istnieje już w kodzie, a warunek na treści łańcucha byłby kruchy
        // (złapałby też przyszły, celowo nazwany tak tytuł).
        // EN: an info card's header has EXACTLY ONE dominant line, never two. An event with its
        // own concrete title renders unchanged (small "Wydarzenie" overline + big title); an
        // event with `title === ''` (generic end-of-turn event, formerly the "Koniec tury"
        // placeholder) promotes the word "Wydarzenie" into the title slot and drops the
        // redundant row — the concrete text lives in `subtitle` anyway. The discriminator is the
        // EMPTY `title`, not a comparison against the "Koniec tury" literal (which no longer
        // exists in the code, and matching on string content would be brittle).
        const seaEpoch = isSeaPeoplesEpochEntry(ev.id);
        const title = seaEpoch ? seaPeoplesTitle : ev.title;
        const hasOwnTitle = title.trim() !== '';
        // P-WYDARZENIA-AUDYT-PRZEKIEROWANIA-Q1: karta informacyjna dostaje widoczny skrót
        // TYLKO wtedy, gdy silnik potwierdzi gotowe miejsce docelowe dla TEGO zdarzenia
        // (patrz `getEventLink` w konfiguracji i `sidePanelEventLinkFor` w main.ts). Cała
        // karta była klikalna już wcześniej — brakowało wyłącznie sygnału, że klik gdzieś
        // prowadzi (i sygnału, że NIE prowadzi: `sp-no-link` + `cursor:default`).
        // `role="button"`/`tabindex` nadajemy również tylko kartom ze skrótem — karta bez
        // celu nie ma po co siedzieć w kolejności Tab.
        // EN: an info card gets the visible shortcut only when the engine confirms a ready
        // destination for THIS event. The whole card was already clickable; what was missing
        // was the signal that clicking leads somewhere (and that it does not).
        // (dotarliśmy tu wyłącznie gałęzią NIE-blokującą — blokujące zrobiły `continue` wyżej)
        const link = config.getEventLink?.(ev) ?? null;
        const linkCls = link === null ? ' sp-no-link' : '';
        const linkAttrs = link === null
          ? ''
          : ' role="button" tabindex="0" aria-label="' + ev.title + ' — ' + link.label + '"';
        const mirrorCls = ev.tabMirror === true ? ' sp-mirror' : '';
        html += '<div class="sp-event' + adverseCls + linkCls + mirrorCls + '" data-id="' + ev.id + '"' + linkAttrs + '>'
          + (seaEpoch && !icInner.startsWith('<svg') ? '' : '<span class="sp-ico">' + icoContent + '</span>')
          + '<div>'
          + (hasOwnTitle
            ? '<span class="sp-kicker">Wydarzenie</span><div class="sp-title">' + title + '</div>'
            : '<div class="sp-title sp-title-generic">Wydarzenie</div>')
          // Przyciski akcji PRZED długim podtytułem: w przewijanej liście panelu zawsze widoczne
          // od razu pod tytułem karty (długi komunikat bramki nie spycha ich poza okno).
          + (ev.buttons !== undefined && ev.buttons.length > 0
            ? '<div class="sp-act-row">' + ev.buttons.map(b => '<button type="button" class="sp-act-btn" data-sp-act="' + ev.id + '" data-sp-act-key="' + b.act + '">' + b.label + '</button>').join('') + '</div>'
            : '')
          + (seaEpoch ? '<div data-sea-epoch></div>' : ev.subtitle !== undefined ? '<div class="sp-sub">' + ev.subtitle + '</div>' : '')
          + '</div>';
        if (link !== null) {
          html += '<span class="sp-goto-cta" data-sp-goto="' + ev.id + '">' + link.label + ' →</span>';
        }
        if (!isPlaceholder && config.onEventDismiss !== undefined && ev.tabMirror !== true) {
          html += '<span class="sp-close" data-dismiss="' + ev.id + '" title="Zamknij" aria-label="Zamknij powiadomienie">✕</span>';
        }
        html += '</div>';
      }
    }

    // Rendering replaces the journal rows. Retain the disclosure's open state and keyboard focus.
    const focused = document.activeElement;
    const journalTop = scrollEl.scrollTop;
    scrollEl.innerHTML = html;
    const slot = scrollEl.querySelector<HTMLElement>('[data-sea-epoch]');
    const seaId = slot?.closest<HTMLElement>('[data-id]')?.dataset.id;
    if (slot && seaId) {
      if (seaEntry?.id !== seaId) {
        seaEntry = { id: seaId, description: createSeaPeoplesDescription(id => {
          const link = scrollEl.querySelector('[data-sea-epoch]');
          link?.querySelector<HTMLElement>(`[data-sea-unit="${id}"]`)?.focus({ preventScroll: true });
        }) };
      }
      slot.appendChild(seaEntry.description);
      const title = slot.parentElement?.querySelector<HTMLElement>('.sp-title');
      if (title) title.before(createSeaPeoplesImage());
      scrollEl.scrollTop = journalTop;
      if (focused instanceof HTMLElement && seaEntry.description.contains(focused)) {
        focused.focus({ preventScroll: true });
      }
    } else if (!events.some(event => isSeaPeoplesEpochEntry(event.id))) {
      seaEntry = undefined;
    }

    if (hexCtx !== null) {
      const card = el.querySelector('.sp-ctx-card');
      if (card) bindContextInteractions(el, hexCtx);
    }

    el.querySelectorAll('[data-sp-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = (btn as HTMLElement).getAttribute('data-sp-tab') as SidePanelTab | null;
        if (tab === null) return;
        activeTab = tab;
        activeTabPicked = true;
        render();
      });
    });

    el.querySelector('[data-sp-dismiss-all]')?.addEventListener('click', () => {
      // R-TRZY-KARTY-WDROZENIE-Q1: hurtowe zamknięcie dotyczy TYLKO informacyjnych — iterujemy
      // per-id przez onEventDismiss (istniejący miękki dismiss), NIE wołamy config.onDismissAll,
      // bo ten dziś czyści też blokujące (main.ts clearAllSidePanelEvents/
      // handleSidePanelEventDismiss iterują collectTurnEvents() bez rozróżnienia blocking).
      // Zakres = relevantInfo (dotychczasowy: bez ukrytych wpisów AI↔AI), nie wszystkie zakładki.
      for (const ev of relevantInfo) config.onEventDismiss?.(ev.id);
      render();
    });

    // R-WEB-UI-END-TURN-BLOCK-EVENT-Q1: przycisk akcji karty nie uruchamia kliku całej karty.
    el.querySelectorAll('.sp-act-btn[data-sp-act]').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).getAttribute('data-sp-act');
        const act = (btn as HTMLElement).getAttribute('data-sp-act-key');
        if (id !== null && act !== null) config.onEventButton?.(id, act);
      });
    });

    // Klikalna cała karta: informacyjne (zawsze) i zwinięte blokujące w kolejce („Rozpatrz →").
    // Rozwinięta karta blokująca (.sp-expanded) NIE jest klikalna jako całość — akcje żyją
    // wyłącznie w pasie akcji (data-sp-open / data-sp-ignore niżej), zgodnie z makietą.
    el.querySelectorAll('.sp-event[data-id]:not(.sp-expanded)').forEach(chip => {
      chip.addEventListener('click', (e: Event) => {
        const target = e.target as HTMLElement;
        if (target.closest('.sp-close')) return;
        const id = (chip as HTMLElement).getAttribute('data-id');
        if (id !== null) config.onEventClick?.(id);
      });
      // P-WYDARZENIA-AUDYT-PRZEKIEROWANIA-Q1: klawiatura tylko dla kart, które FAKTYCZNIE
      // gdzieś prowadzą (tylko one dostały `role="button"`/`tabindex` w renderze wyżej) —
      // Enter/Spacja robią dokładnie to samo co klik. Karta bez skrótu nie jest fokusowalna,
      // więc ten listener nigdy się dla niej nie odpali. Escape (delegacja na `el` przy
      // montażu) zamyka kartę — bez zmian, teraz po prostu osiągalny z klawiatury.
      // EN: keyboard activation only for cards that actually lead somewhere (only those got
      // role/tabindex above); Enter/Space do exactly what a click does.
      if (chip.querySelector('[data-sp-goto]') !== null) {
        chip.addEventListener('keydown', (e: Event) => {
          const ke = e as KeyboardEvent;
          if (ke.key !== 'Enter' && ke.key !== ' ') return;
          ke.preventDefault();
          const id = (chip as HTMLElement).getAttribute('data-id');
          if (id !== null) config.onEventClick?.(id);
        });
      }
    });

    el.querySelectorAll('.sp-close[data-dismiss]').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).getAttribute('data-dismiss');
        if (id !== null) {
          config.onEventDismiss?.(id);
          render();
        }
      });
      // P-DYPLO-KARTA-DECYZJI-DISMISS-UCIETY-Q1: Enter/Spacja robią to samo co klik. Dotyczy
      // WYŁĄCZNIE „✕" karty blokującej — tylko on dostał `tabindex`/`role="button"` w renderze
      // (karty informacyjne zamyka Escape, ich `.sp-close` nie jest fokusowalny, więc dla nich
      // ten listener nigdy się nie odpali: zero regresji, kryterium 4 dispatchu).
      // EN: keyboard activation for the blocking card's „✕" only — info-card closers are not
      // focusable, so this listener can never fire for them.
      btn.addEventListener('keydown', (e: Event) => {
        const ke = e as KeyboardEvent;
        if (ke.key !== 'Enter' && ke.key !== ' ') return;
        ke.preventDefault();
        ke.stopPropagation();
        const id = (btn as HTMLElement).getAttribute('data-dismiss');
        if (id !== null) {
          config.onEventDismiss?.(id);
          render();
        }
      });
    });

    el.querySelectorAll('[data-sp-open]').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).getAttribute('data-sp-open');
        if (id !== null) config.onEventClick?.(id);
      });
    });

    // „Zignoruj — bunt potrwa dalej" (ECHO właściciela 2026-08-20, punkt 2): trzecie, świadome
    // wyjście z karty buntu. Woła DOKŁADNIE ten sam miękki dismiss co ✕ na karcie informacyjnej
    // (config.onEventDismiss) — main.ts (handleSidePanelEventDismiss, gałąź domyślna) już dziś
    // dla id 'revolt-*' robi dismissedSidePanelEventIds.add(id), czyszczone na końcu KAŻDEJ
    // tury — czyli karta wraca w kolejnej turze, jeśli bunt nadal trwa: dokładnie „bunt potrwa
    // dalej", zero zmian w main.ts potrzebnych.
    el.querySelectorAll('[data-sp-ignore]').forEach(btn => {
      btn.addEventListener('click', (e: Event) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).getAttribute('data-sp-ignore');
        if (id !== null) {
          config.onEventDismiss?.(id);
          render();
        }
      });
    });
  }

  render();
  return {
    el,
    ctxEl,
    update: render,
    destroy: () => {
      el.remove();
      ctxEl.remove();
    },
  };
}
