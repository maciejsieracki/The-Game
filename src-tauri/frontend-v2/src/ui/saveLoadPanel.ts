/**
 * ui/saveLoadPanel.ts — przyciski „Zapisz grę” / „Wczytaj grę” (R-CLAUDE-SESJA-AI-B2-B-20261221).
 * Web: `gamePauseMenu.ts:199-200` (wczytanie wyszarzone, gdy nie ma zapisu: „Brak zapisu”).
 * Moduł nie zna transportu: woła akcje z `controller/saveLoad.ts`.
 */
import type { LoadOutcome, SaveOutcome } from '../controller/saveLoad.ts';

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
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function renderSaveLoadPanel<S>(doc: Document, options: SaveLoadPanelOptions<S>): HTMLElement {
  const { actions, isCurrent, onLoaded } = options;
  const root = doc.createElement('p');
  root.dataset.role = 'save-load';
  const saveButton = doc.createElement('button');
  saveButton.type = 'button';
  saveButton.textContent = 'Zapisz grę';
  saveButton.dataset.action = 'save-game';
  const loadButton = doc.createElement('button');
  loadButton.type = 'button';
  loadButton.textContent = 'Wczytaj grę';
  loadButton.dataset.action = 'load-game';
  const status = doc.createElement('span');
  status.dataset.role = 'save-load-status';
  const syncLoad = () => {
    loadButton.disabled = !actions.hasSave();
    loadButton.title = actions.hasSave() ? '' : 'Brak zapisu';
  };
  syncLoad();
  const setBusy = (busy: boolean) => {
    saveButton.disabled = busy;
    loadButton.disabled = busy || !actions.hasSave();
  };
  saveButton.addEventListener('click', () => {
    if (actions.busy) return;
    setBusy(true);
    status.textContent = ' Zapisywanie…';
    void actions.save().then((outcome) => {
      if (!isCurrent()) return;
      status.textContent = ` Gra zapisana (${outcome.bytes} znaków).`;
      setBusy(false);
    }, (error: unknown) => {
      if (!isCurrent()) return;
      status.textContent = ` Nie udało się zapisać: ${errorText(error)}`;
      setBusy(false);
    });
  });
  loadButton.addEventListener('click', () => {
    if (actions.busy) return;
    setBusy(true);
    status.textContent = ' Wczytywanie…';
    void actions.load<S>().then((outcome) => {
      if (isCurrent()) onLoaded(outcome);
    }, (error: unknown) => {
      if (!isCurrent()) return;
      status.textContent = ` Nie udało się wczytać: ${errorText(error)}`;
      setBusy(false);
    });
  });
  root.append(saveButton, ' ', loadButton, status);
  return root;
}
