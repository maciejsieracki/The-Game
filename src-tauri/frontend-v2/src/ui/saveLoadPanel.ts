/**
 * ui/saveLoadPanel.ts — przyciski „Zapisz grę” / „Wczytaj grę” (R-CLAUDE-SESJA-AI-B2-B-20261221).
 * Web: `gamePauseMenu.ts:199-200` (wczytanie wyszarzone, gdy nie ma zapisu: „Brak zapisu”).
 * Moduł nie zna transportu: woła akcje z `controller/saveLoad.ts`.
 * Texts are `save-*`/`load-*` keys of `locales/<lang>/session.ftl` through the injected `t()`.
 */
import type { LoadOutcome, SaveOutcome } from '../controller/saveLoad.ts';
import { errorMessage } from '../controller/localizedError.ts';
import type { Translate } from './hexTileYieldSection.ts';

export interface SaveLoadActionsLike {
  readonly busy: boolean;
  hasSave(): boolean;
  save(): Promise<SaveOutcome>;
  load<S>(): Promise<LoadOutcome<S>>;
}

export interface SaveLoadPanelOptions<S> {
  actions: SaveLoadActionsLike;
  /** Czy wynik nadal dotyczy bieżącej sesji (nowy start/wczytanie unieważnia stary). */
  isCurrent: () => boolean;
  /** Wołane po udanym wczytaniu, tylko gdy `isCurrent()`. */
  onLoaded: (outcome: LoadOutcome<S>) => void;
  t: Translate;
  /** Receives a re-read of the panel texts (language change); state and status are kept. */
  registerRedraw?: (redraw: () => void) => void;
}

export function renderSaveLoadPanel<S>(doc: Document, options: SaveLoadPanelOptions<S>): HTMLElement {
  const { actions, isCurrent, onLoaded, t, registerRedraw } = options;
  const root = doc.createElement('p');
  root.dataset.role = 'save-load';
  const saveButton = doc.createElement('button');
  saveButton.type = 'button';
  saveButton.dataset.action = 'save-game';
  const loadButton = doc.createElement('button');
  loadButton.type = 'button';
  loadButton.dataset.action = 'load-game';
  const status = doc.createElement('span');
  status.dataset.role = 'save-load-status';
  // Status as a function, so a language change re-reads it too.
  let statusText: () => string = () => '';
  const setStatus = (text: () => string) => {
    statusText = text;
    status.textContent = text();
  };
  /** A save or a load of these buttons is running. */
  let busy = false;
  // The enabled state is read again too: the quick save key may have made the first save.
  const draw = () => {
    saveButton.textContent = t('save-game');
    loadButton.textContent = t('load-game');
    saveButton.disabled = busy;
    loadButton.disabled = busy || !actions.hasSave();
    loadButton.title = actions.hasSave() ? '' : t('save-none');
    status.textContent = statusText();
  };
  draw();
  registerRedraw?.(draw);
  const setBusy = (value: boolean) => {
    busy = value;
    draw();
  };
  saveButton.addEventListener('click', () => {
    if (actions.busy) return;
    setBusy(true);
    setStatus(() => ` ${t('save-saving')}`);
    void actions.save().then((outcome) => {
      if (!isCurrent()) return;
      setStatus(() => ` ${t('save-saved', { count: String(outcome.bytes), countNum: outcome.bytes })}`);
      setBusy(false);
    }, (error: unknown) => {
      if (!isCurrent()) return;
      setStatus(() => ` ${t('save-failed', { message: errorMessage(error, t) })}`);
      setBusy(false);
    });
  });
  loadButton.addEventListener('click', () => {
    if (actions.busy) return;
    setBusy(true);
    setStatus(() => ` ${t('load-loading')}`);
    void actions.load<S>().then((outcome) => {
      if (isCurrent()) onLoaded(outcome);
    }, (error: unknown) => {
      if (!isCurrent()) return;
      setStatus(() => ` ${t('load-failed', { message: errorMessage(error, t) })}`);
      setBusy(false);
    });
  });
  root.append(saveButton, ' ', loadButton, status);
  return root;
}
