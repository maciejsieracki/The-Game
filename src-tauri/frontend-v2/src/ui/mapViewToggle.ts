/**
 * ui/mapViewToggle.ts — button switching the map view 2D SVG ↔ 3D window
 * (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221). No web counterpart at pin 07d2fbd72
 * (the web has only 3D), hence a minimal button. Texts come from the caller
 * (`t()` keys `map-view-*`, locales/<lang>/common.ftl) so the module runs under node tests.
 */

import {
  otherMapView,
  type MapView,
  type MapViewClient,
  type MapViewStatus,
} from '../controller/mapView.ts';

export interface MapViewToggleTexts {
  /** Label of the action switching TO `target`. */
  switchTo(target: MapView): string;
  /** Tooltip when the build has no 3D window. */
  unavailable(): string;
}

export interface MapViewToggle {
  readonly element: HTMLButtonElement;
  readonly status: () => MapViewStatus;
  /** Applies a status from outside (e.g. the `map-view://changed` event). */
  update(status: MapViewStatus): void;
}

export function createMapViewToggle(
  doc: Document,
  client: MapViewClient,
  initial: MapViewStatus,
  texts: MapViewToggleTexts,
  onChange: (status: MapViewStatus) => void = () => {},
): MapViewToggle {
  const button = doc.createElement('button');
  button.type = 'button';
  button.dataset.testid = 'map-view-toggle';
  let current = initial;
  let busy = false;

  const render = () => {
    button.dataset.view = current.view;
    button.textContent = texts.switchTo(otherMapView(current.view));
    button.disabled = busy || !current.available;
    button.title = current.available ? '' : texts.unavailable();
  };
  const update = (status: MapViewStatus) => {
    current = status;
    render();
    onChange(status);
  };

  button.addEventListener('click', () => {
    if (busy || !current.available) return;
    busy = true;
    render();
    client
      .set(otherMapView(current.view))
      .then(update, () => {})
      .finally(() => {
        busy = false;
        render();
      });
  });
  render();
  return { element: button, status: () => current, update };
}
