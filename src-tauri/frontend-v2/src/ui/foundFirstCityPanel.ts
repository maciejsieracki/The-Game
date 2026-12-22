/**
 * ui/foundFirstCityPanel.ts — fragment DOM „Załóż miasto” (R-CLAUDE-SESJA-AI-B2-A-20261221).
 *
 * Gracz bez miasta dostaje przycisk, który wysyła dokładnie jedną komendę `found_first_city`
 * (przez `FoundFirstCityAction`); gracz z miastem widzi jego nazwę, a przycisku nie ma wcale.
 * Moduł nie zna transportu ani logiki gry: dostępność wynika ze stanu Rust (`foundFirstCityAvailability`).
 * Texts are `found-city-*` keys of `locales/<lang>/session.ftl` through the injected `t()`.
 */
import { foundFirstCityAvailability, humanCityOf } from '../controller/foundFirstCity.ts';
import type { FirstCityState, FoundFirstCityOutcome } from '../controller/foundFirstCity.ts';
import type { PositionDto } from '../controller/bridgeTypes.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';
import type { Translate } from './hexTileYieldSection.ts';

export interface FoundFirstCityActionLike {
  readonly busy: boolean;
  run<S extends FirstCityState>(state: S, sessionGeneration: number, position?: PositionDto): Promise<FoundFirstCityOutcome<S>>;
}

export interface FoundFirstCityPanelOptions<S extends FirstCityState> {
  state: S;
  sessionGeneration: number;
  action: FoundFirstCityActionLike;
  /** Czy wynik nadal dotyczy bieżącej próby/sesji (nowy start gry unieważnia stary wynik). */
  isCurrent: () => boolean;
  /** Wołane po udanym założeniu, tylko gdy `isCurrent()`. */
  onFounded: (outcome: FoundFirstCityOutcome<S>) => void;
  /**
   * Heks zaznaczony kliknięciem w mapę (R-CLAUDE-MAPA-KLIK-B). Web zakłada pierwsze miasto na heksie wskazanym kliknięciem
   * (`main.ts:16445-16460`, `handleFoundCityMapClick`) — jest zaznaczony ⇒ komenda niesie `position` = ten heks (x=q, y=r);
   * brak zaznaczenia ⇒ pole startowe z planu (komenda bez `position`). Legalność pola rozstrzyga silnik.
   */
  getSelectedHex?: () => MapCoord | null;
  t: Translate;
  /** Receives a re-read of the panel texts (language change); state and status are kept. */
  registerRedraw?: (redraw: () => void) => void;
}

/** Tekst celu założenia: zaznaczony heks albo pole startowe. */
export function foundTargetText(selected: MapCoord | null, start: PositionDto, t: Translate): string {
  return selected
    ? t('found-city-target-hex', { q: String(selected.q), r: String(selected.r) })
    : t('found-city-target-start', { x: String(start.x), y: String(start.y) });
}

/** Odświeża tekst celu w panelu zwróconym przez `renderFoundFirstCityPanel` (po kliknięciu mapy). */
export function setFoundCityTarget(panel: HTMLElement, selected: MapCoord | null, start: PositionDto, t: Translate): void {
  const target = panel.querySelector('[data-role="found-first-city-target"]');
  if (target) target.textContent = ` ${foundTargetText(selected, start, t)} `;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Zwraca akapit z przyciskiem / informacją o mieście albo `null`, gdy nie ma czego pokazać. */
export function renderFoundFirstCityPanel<S extends FirstCityState>(
  doc: Document,
  options: FoundFirstCityPanelOptions<S>,
): HTMLElement | null {
  const { state, sessionGeneration, action, isCurrent, onFounded, getSelectedHex, t, registerRedraw } = options;
  const availability = foundFirstCityAvailability(state);
  const paragraph = doc.createElement('p');
  if (!availability.available) {
    const own = humanCityOf(state);
    if (!own) return null;
    const where = own.position ? ` (${own.position.x}, ${own.position.y})` : '';
    const draw = () => {
      paragraph.textContent = t('found-city-own', { name: own.name || t('found-city-unnamed'), where });
    };
    draw();
    registerRedraw?.(draw);
    return paragraph;
  }
  const { position, cityName } = availability;
  const intro = doc.createTextNode('');
  paragraph.append(intro);
  const target = doc.createElement('span');
  target.dataset.role = 'found-first-city-target';
  paragraph.append(target);
  const button = doc.createElement('button');
  button.type = 'button';
  button.dataset.action = 'found-first-city';
  const status = doc.createElement('span');
  status.dataset.role = 'found-first-city-status';
  // Status as a function, so a language change re-reads it too.
  let statusText: () => string = () => '';
  const setStatus = (text: () => string) => {
    statusText = text;
    status.textContent = text();
  };
  const draw = () => {
    const capital = cityName ? t('found-city-capital', { name: cityName }) : '';
    intro.textContent = `${t('found-city-none', { x: String(position.x), y: String(position.y), capital })} `;
    setFoundCityTarget(paragraph, getSelectedHex?.() ?? null, position, t);
    button.textContent = t('found-city-button');
    status.textContent = statusText();
  };
  button.addEventListener('click', () => {
    if (action.busy) return;
    button.disabled = true;
    setStatus(() => ` ${t('found-city-founding')}`);
    const picked = getSelectedHex?.() ?? null;
    void action.run(state, sessionGeneration, picked ? { x: picked.q, y: picked.r } : undefined).then((outcome) => {
      if (isCurrent()) onFounded(outcome);
    }, (error: unknown) => {
      if (!isCurrent()) return;
      button.disabled = false;
      setStatus(() => ` ${t('found-city-failed', { message: errorText(error) })}`);
    });
  });
  paragraph.append(button, status);
  draw();
  registerRedraw?.(draw);
  return paragraph;
}
