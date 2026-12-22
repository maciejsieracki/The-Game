import {
  type AllianceConflictChoice,
  type ConflictAlliancePartner,
  type ConflictOffer,
  type ConflictWar,
  iterateForcedWarChoices,
  iterateOfferChoices,
  validateAllianceConflictChoice,
} from '../game/alliance-conflict-core';

export interface AllianceConflictSnapshot {
  ownerId: number;
  activePartners: readonly ConflictAlliancePartner[];
  wars: readonly ConflictWar[];
  offer?: ConflictOffer & { offerId: string };
  /** Required adapter revision catches a peace→war transition with an identical later direction. */
  warRevision: string | number;
}

export interface AllianceConflictChooserOptions {
  root: HTMLElement;
  getSnapshot: () => AllianceConflictSnapshot;
  getActiveHumanOwnerId: () => number;
  describeOwner?: (ownerId: number) => string;
  onCommit: (choice: AllianceConflictChoice, freshSnapshot: AllianceConflictSnapshot) => void | Promise<void>;
  pageSize?: number;
}

export interface AllianceConflictChooserHandle {
  element: HTMLDivElement;
  close: () => void;
}

/** Render and validate an alliance-conflict choice without changing treaties or declaring war. */
export function showAllianceConflictChooser(options: AllianceConflictChooserOptions): AllianceConflictChooserHandle {
  const doc = options.root.ownerDocument;
  const pageSize = Math.max(1, Math.min(20, Math.floor(options.pageSize ?? 6)));
  const labelOwner = options.describeOwner ?? ((ownerId: number) => `Gracz ${ownerId}`);
  const dialog = doc.createElement('div');
  dialog.className = 'civ-alliance-conflict-dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'civ-alliance-conflict-title');
  dialog.tabIndex = -1;
  const panel = doc.createElement('section');
  panel.className = 'civ-alliance-conflict-panel';

  function ensureStyles(): void {
    if (doc.getElementById('civ-alliance-conflict-styles')) return;
    const style = doc.createElement('style');
    style.id = 'civ-alliance-conflict-styles';
    style.textContent = `
.civ-alliance-conflict-dialog{position:fixed;inset:0;z-index:12000;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.62);color:#e8e0c8;font:14px 'Segoe UI',Tahoma,sans-serif}
.civ-alliance-conflict-panel{width:min(760px,96vw);max-height:92vh;overflow:auto;padding:20px 24px;border:2px solid rgba(232,216,138,.42);border-radius:12px;background:linear-gradient(180deg,rgba(18,24,32,.99),rgba(8,10,16,.99));box-shadow:0 12px 48px rgba(0,0,0,.65)}
.civ-alliance-conflict-title{margin:0 0 10px;color:#e8d88a;font:700 1.35em Georgia,serif}
.civ-alliance-conflict-intro,.civ-alliance-conflict-war{color:#d8cfb5;line-height:1.45}
.civ-alliance-conflict-wars{margin:12px 0;padding:10px 12px;border:1px solid rgba(232,216,138,.2);border-radius:8px;background:rgba(232,216,138,.04)}
.civ-alliance-conflict-section-title{margin:0 0 6px;color:#e8d88a;font:700 1em Georgia,serif}
.civ-alliance-conflict-war-list{margin:0;padding-left:1.2em}
.civ-alliance-conflict-choice-list{display:grid;gap:8px;margin:12px 0;padding:10px;border:1px solid rgba(232,216,138,.25);border-radius:8px}
.civ-alliance-conflict-choice{display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid rgba(232,216,138,.16);border-radius:7px;background:rgba(255,255,255,.025);cursor:pointer}
.civ-alliance-conflict-choice:hover{border-color:rgba(232,216,138,.48);background:rgba(232,216,138,.06)}
.civ-alliance-conflict-choice input{margin-top:3px;accent-color:#e8d88a}
.civ-alliance-conflict-choice-details{display:grid;gap:4px;line-height:1.4}
.civ-alliance-conflict-choice-mode{color:#e8d88a}
.civ-alliance-conflict-retained,.civ-alliance-conflict-obligation{color:#d8cfb5}
.civ-alliance-conflict-break-warning{color:#f0a0a0}
.civ-alliance-conflict-forced-break{color:#e8d88a}
.civ-alliance-conflict-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.civ-alliance-conflict-dialog .civ-button{padding:9px 14px;border:1px solid rgba(232,216,138,.55);border-radius:7px;background:linear-gradient(180deg,#40371f,#211d13);color:#e8d88a;font:600 14px 'Segoe UI',Tahoma,sans-serif;cursor:pointer}
.civ-alliance-conflict-dialog .civ-button:disabled{opacity:.48;cursor:not-allowed}
.civ-alliance-conflict-status{min-height:1.3em;color:#e8d88a}
`;
    (doc.head ?? doc.documentElement).appendChild(style);
  }

  let state: AllianceConflictSnapshot;
  let choiceIterator: Iterator<AllianceConflictChoice>;
  let selectedChoice: AllianceConflictChoice | null = null;
  let iteratorDone = false;
  let renderedChoiceCount = 0;
  let choiceList: HTMLFieldSetElement;
  let moreButton: HTMLButtonElement;
  let confirmButton: HTMLButtonElement;
  let status: HTMLParagraphElement;

  function make(tag: string, className: string): HTMLElement {
    const element = doc.createElement(tag);
    element.className = className;
    return element;
  }

  function setStatus(message: string): void {
    status.textContent = message;
  }

  function makeChoiceIterator(snapshot: AllianceConflictSnapshot): Iterator<AllianceConflictChoice> {
    return snapshot.offer
      ? iterateOfferChoices(snapshot.activePartners, snapshot.wars, snapshot.offer)
      : iterateForcedWarChoices(snapshot.activePartners, snapshot.wars);
  }

  function ownerName(id: number): string {
    return labelOwner(id);
  }

  function renderWars(snapshot: AllianceConflictSnapshot): HTMLElement {
    const section = make('section', 'civ-alliance-conflict-wars');
    section.setAttribute('aria-labelledby', 'civ-alliance-conflict-wars-title');
    const heading = make('h3', 'civ-alliance-conflict-section-title');
    heading.id = 'civ-alliance-conflict-wars-title';
    heading.textContent = 'Wojny już trwające';
    section.appendChild(heading);
    const list = make('ul', 'civ-alliance-conflict-war-list');
    if (snapshot.wars.length === 0) {
      const item = make('li', 'civ-alliance-conflict-war-empty');
      item.textContent = 'Obecnie nie ma wojen.';
      list.appendChild(item);
    } else {
      for (const war of snapshot.wars) {
        const item = make('li', 'civ-alliance-conflict-war');
        item.textContent = `${ownerName(war.attackerId)} zaatakował ${ownerName(war.victimId)}.`;
        list.appendChild(item);
      }
    }
    section.appendChild(list);
    return section;
  }

  function modeLabel(choice: AllianceConflictChoice): string {
    if (choice.mode === 'forced-war') return 'Wymuszony wybór sojuszników';
    if (choice.mode === 'decline-offer') return 'Odrzuć nową ofertę';
    return `Przyjmij ofertę od ${ownerName(state.offer!.ownerId)}`;
  }

  function describeObligation(choice: AllianceConflictChoice): string[] {
    return choice.obligations.map((obligation) => {
      const ally = ownerName(obligation.alliedOwnerId);
      const enemy = ownerName(obligation.enemyOwnerId);
      const role = obligation.role === 'defender' ? 'został zaatakowany' : 'zaatakował';
      const alliance = obligation.allianceKind === 'sojusz_pelny' ? 'pełny' : 'obronny';
      const effect = obligation.required ? 'Musisz wypowiedzieć wojnę.' : 'Sojusz nie wymaga ofensywnego dołączenia.';
      return `${ally} (${alliance}) ${role} ${enemy}. ${effect}`;
    });
  }

  function renderChoice(choice: AllianceConflictChoice, index: number): HTMLElement {
    const label = make('label', 'civ-alliance-conflict-choice');
    label.setAttribute('data-choice-index', String(index));
    const radio = doc.createElement('input');
    radio.type = 'radio';
    radio.name = 'civ-alliance-conflict-choice';
    radio.value = String(index);
    radio.required = true;
    radio.setAttribute('data-role', 'conflict-choice');
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      selectedChoice = choice;
      confirmButton.disabled = false;
      setStatus('');
    });
    label.appendChild(radio);

    const details = make('span', 'civ-alliance-conflict-choice-details');
    const mode = make('strong', 'civ-alliance-conflict-choice-mode');
    mode.textContent = modeLabel(choice);
    details.appendChild(mode);
    const retained = make('span', 'civ-alliance-conflict-retained');
    retained.textContent = choice.retainedOwnerIds.length
      ? `Zachowane sojusze: ${choice.retainedOwnerIds.map(ownerName).join(', ')}.`
      : 'Nie pozostaje żaden aktywny sojusz.';
    details.appendChild(retained);

    if (choice.droppedOwnerIds.length > 0) {
      const dropped = make('span', choice.forced ? 'civ-alliance-conflict-forced-break' : 'civ-alliance-conflict-break-warning');
      dropped.textContent = choice.forced
        ? `Wymuszone zerwanie: ${choice.droppedOwnerIds.map(ownerName).join(', ')}. Bez kary za wybór.`
        : `Zerwane umowy: ${choice.droppedOwnerIds.map(ownerName).join(', ')}. Standardowe konsekwencje zerwania.`;
      details.appendChild(dropped);
    } else if (choice.mode === 'decline-offer') {
      const kept = make('span', 'civ-alliance-conflict-offer-kept');
      kept.textContent = 'Odrzucenie oferty pozostawia dotychczasowe umowy zgodnie z tym wyborem.';
      details.appendChild(kept);
    }
    for (const text of describeObligation(choice)) {
      const obligation = make('span', 'civ-alliance-conflict-obligation');
      obligation.textContent = text;
      details.appendChild(obligation);
    }
    label.appendChild(details);
    return label;
  }

  function updateMoreButton(): void {
    moreButton.hidden = iteratorDone;
    moreButton.disabled = iteratorDone;
    moreButton.textContent = 'Pokaż więcej wariantów';
    choiceList.setAttribute('data-choice-count', String(renderedChoiceCount));
    choiceList.setAttribute('data-has-more', String(!iteratorDone));
  }

  function appendPage(): void {
    for (let count = 0; count < pageSize; count++) {
      const next = choiceIterator.next();
      if (next.done) {
        iteratorDone = true;
        break;
      }
      choiceList.appendChild(renderChoice(next.value, renderedChoiceCount));
      renderedChoiceCount++;
    }
    updateMoreButton();
  }

  function buildDialogContents(): void {
    panel.replaceChildren();
    const title = make('h2', 'civ-alliance-conflict-title');
    title.id = 'civ-alliance-conflict-title';
    title.textContent = state.offer ? 'Nowa oferta sojuszu' : 'Wybór sojuszników';
    panel.appendChild(title);
    const intro = make('p', 'civ-alliance-conflict-intro');
    intro.textContent = state.offer
      ? `Wybierz, czy przyjąć ofertę od ${ownerName(state.offer.ownerId)}, czy ją odrzucić. Sprawdź skutki dla aktualnych sojuszy i wojen.`
      : 'Konflikt wymaga wyboru zgodnego zestawu sojuszników. Każdy wariant pokazuje obowiązki wojenne i umowy, które zostaną zerwane.';
    panel.appendChild(intro);
    panel.appendChild(renderWars(state));

    choiceList = doc.createElement('fieldset');
    choiceList.className = 'civ-alliance-conflict-choice-list';
    const legend = doc.createElement('legend');
    legend.textContent = state.offer ? 'Wybierz ofertę lub jej odrzucenie' : 'Wybierz obowiązkowy wariant';
    choiceList.appendChild(legend);
    panel.appendChild(choiceList);

    moreButton = doc.createElement('button');
    moreButton.type = 'button';
    moreButton.className = 'civ-button civ-alliance-conflict-more';
    moreButton.addEventListener('click', appendPage);
    panel.appendChild(moreButton);

    status = doc.createElement('p');
    status.className = 'civ-alliance-conflict-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    panel.appendChild(status);
    const actions = make('div', 'civ-alliance-conflict-actions');
    confirmButton = doc.createElement('button');
    confirmButton.type = 'button';
    confirmButton.className = 'civ-button civ-button-primary civ-alliance-conflict-confirm';
    confirmButton.textContent = state.offer ? 'Potwierdź wybór' : 'Zatwierdź wymuszony wybór';
    confirmButton.disabled = true;
    confirmButton.setAttribute('data-role', 'confirm-choice');
    confirmButton.addEventListener('click', () => { void confirmSelectedChoice(); });
    actions.appendChild(confirmButton);
    panel.appendChild(actions);
  }

  function refreshFromFreshState(message: string): void {
    state = options.getSnapshot();
    choiceIterator = makeChoiceIterator(state);
    selectedChoice = null;
    iteratorDone = false;
    renderedChoiceCount = 0;
    dialog.replaceChildren(panel);
    buildDialogContents();
    appendPage();
    setStatus(message);
    dialog.focus();
  }

  async function confirmSelectedChoice(): Promise<void> {
    if (!selectedChoice) {
      setStatus('Zaznacz wariant przed zatwierdzeniem.');
      return;
    }
    const freshSnapshot = options.getSnapshot();
    if (freshSnapshot.ownerId !== options.getActiveHumanOwnerId()
        || freshSnapshot.ownerId !== state.ownerId
        || freshSnapshot.warRevision !== state.warRevision
        || freshSnapshot.offer?.offerId !== state.offer?.offerId) {
      refreshFromFreshState('Aktywny fotel lub stan wojen się zmienił. Sprawdź ponownie dostępne warianty.');
      return;
    }
    const validation = validateAllianceConflictChoice(
      selectedChoice,
      freshSnapshot.activePartners,
      freshSnapshot.wars,
      freshSnapshot.offer,
    );
    if (!validation.valid) {
      refreshFromFreshState(validation.reason === 'stale'
        ? 'Stan wojen lub sojuszy się zmienił. Sprawdź ponownie dostępne warianty.'
        : 'Ten wariant nie jest już prawidłowy. Wybierz inny.');
      return;
    }
    const choice = selectedChoice;
    confirmButton.disabled = true;
    try {
      await options.onCommit(choice, freshSnapshot);
      close();
    } catch (error) {
      confirmButton.disabled = false;
      setStatus(error instanceof Error ? error.message : 'Nie udało się zastosować wyboru.');
    }
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    setStatus(state.offer
      ? 'Wybierz „Odrzuć nową ofertę”, aby ją odrzucić; zamknięcie nie zmienia umów.'
      : 'Wybór jest obowiązkowy. Zaznacz jeden z wariantów, aby kontynuować.');
    const checked = dialog.querySelector<HTMLInputElement>('input[type="radio"]:checked');
    (checked ?? dialog.querySelector<HTMLInputElement>('input[type="radio"]'))?.focus();
  }

  function close(): void {
    dialog.removeEventListener('keydown', onKeyDown);
    dialog.remove();
  }

  state = options.getSnapshot();
  if (state.ownerId !== options.getActiveHumanOwnerId()) {
    throw new Error('Alliance conflict chooser owner does not match the active human seat.');
  }
  choiceIterator = makeChoiceIterator(state);
  ensureStyles();
  dialog.appendChild(panel);
  buildDialogContents();
  dialog.addEventListener('keydown', onKeyDown);
  options.root.appendChild(dialog);
  appendPage();
  dialog.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
  return { element: dialog, close };
}
