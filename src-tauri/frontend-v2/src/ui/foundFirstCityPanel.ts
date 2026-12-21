/**
 * ui/foundFirstCityPanel.ts — fragment DOM „Załóż miasto” (R-CLAUDE-SESJA-AI-B2-A-20261221).
 *
 * Gracz bez miasta dostaje przycisk, który wysyła dokładnie jedną komendę `found_first_city`
 * (przez `FoundFirstCityAction`); gracz z miastem widzi jego nazwę, a przycisku nie ma wcale.
 * Moduł nie zna transportu ani logiki gry: dostępność wynika ze stanu Rust (`foundFirstCityAvailability`).
 */
import { foundFirstCityAvailability, humanCityOf } from '../controller/foundFirstCity.ts';
import type { FirstCityState, FoundFirstCityOutcome } from '../controller/foundFirstCity.ts';
import type { PositionDto } from '../controller/bridgeTypes.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';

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
}

/** Tekst celu założenia: zaznaczony heks albo pole startowe. */
export function foundTargetText(selected: MapCoord | null, start: PositionDto): string {
  return selected ? `Cel: zaznaczony heks (${selected.q}, ${selected.r}).` : `Cel: pole startowe (${start.x}, ${start.y}); kliknij mapę, aby wybrać inny heks.`;
}

/** Odświeża tekst celu w panelu zwróconym przez `renderFoundFirstCityPanel` (po kliknięciu mapy). */
export function setFoundCityTarget(panel: HTMLElement, selected: MapCoord | null, start: PositionDto): void {
  const target = panel.querySelector('[data-role="found-first-city-target"]');
  if (target) target.textContent = ` ${foundTargetText(selected, start)} `;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Zwraca akapit z przyciskiem / informacją o mieście albo `null`, gdy nie ma czego pokazać. */
export function renderFoundFirstCityPanel<S extends FirstCityState>(
  doc: Document,
  options: FoundFirstCityPanelOptions<S>,
): HTMLElement | null {
  const { state, sessionGeneration, action, isCurrent, onFounded, getSelectedHex } = options;
  const availability = foundFirstCityAvailability(state);
  const paragraph = doc.createElement('p');
  if (!availability.available) {
    const own = humanCityOf(state);
    if (!own) return null;
    const where = own.position ? ` (${own.position.x}, ${own.position.y})` : '';
    paragraph.textContent = `Miasto gracza: ${own.name || 'bez nazwy'}${where}.`;
    return paragraph;
  }
  const { position, cityName } = availability;
  paragraph.append(doc.createTextNode(
    `Nie masz jeszcze miasta. Pole startowe: (${position.x}, ${position.y})${cityName ? `, stolica „${cityName}”` : ''}. `,
  ));
  const target = doc.createElement('span');
  target.dataset.role = 'found-first-city-target';
  target.textContent = ` ${foundTargetText(getSelectedHex?.() ?? null, position)} `;
  paragraph.append(target);
  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = 'Załóż miasto';
  button.dataset.action = 'found-first-city';
  const status = doc.createElement('span');
  status.dataset.role = 'found-first-city-status';
  button.addEventListener('click', () => {
    if (action.busy) return;
    button.disabled = true;
    status.textContent = ' Zakładanie miasta…';
    const picked = getSelectedHex?.() ?? null;
    void action.run(state, sessionGeneration, picked ? { x: picked.q, y: picked.r } : undefined).then((outcome) => {
      if (isCurrent()) onFounded(outcome);
    }, (error: unknown) => {
      if (!isCurrent()) return;
      button.disabled = false;
      status.textContent = ` Nie udało się założyć miasta: ${errorText(error)}`;
    });
  });
  paragraph.append(button, status);
  return paragraph;
}
