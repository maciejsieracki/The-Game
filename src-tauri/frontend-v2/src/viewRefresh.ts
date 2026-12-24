/**
 * viewRefresh.ts — odświeżanie widoków w miejscu przy zmianie języka (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223).
 * Port-only: nie ma odpowiednika w webie, nie jest kopią pinowaną.
 *
 * - `createStartScreenLock`: ekran startowy jest `inert`, dopóki otwarty jest kreator nowej gry (wariant B).
 *   Kreator jest dołączany do <body> PO #app i nakładką (`.civ-newgame`, z-index 500) zasłania przełącznik języka;
 *   bez blokady Tab/Shift+Tab z kreatora (i zawinięcie fokusu w dokumencie) dosięga przełącznika pod spodem.
 * - `keepViewState`: przerysowanie, które przebudowuje DOM (np. armyListHud.render: `el.innerHTML = ''`), zeruje
 *   przewinięcie i gubi fokus klawiatury. Zapamiętujemy przewinięcie każdego przewijalnego elementu i fokus (ścieżka
 *   indeksów od korzenia), przerysowujemy, a potem przywracamy. Zaznaczenie danych (np. selectedHighlightId) żyje poza
 *   DOM i nie wymaga tego.
 */

/** Blokada ekranu startowego na czas kreatora. `unlock` jest idempotentne. */
export interface StartScreenLock {
  lock(): void;
  unlock(): void;
  isLocked(): boolean;
}

export function createStartScreenLock(target: HTMLElement): StartScreenLock {
  return {
    lock() { target.setAttribute('inert', ''); },
    unlock() { target.removeAttribute('inert'); },
    isLocked: () => target.hasAttribute('inert'),
  };
}

/** Ścieżka indeksów dzieci od `root` do `el` (pusta tablica = sam root); null, gdy `el` nie leży w `root`. */
function pathOf(root: Element, el: Element): number[] | null {
  const path: number[] = [];
  let cur: Element = el;
  while (cur !== root) {
    const parent: Element | null = cur.parentElement;
    if (!parent) return null;
    path.unshift(Array.prototype.indexOf.call(parent.children, cur) as number);
    cur = parent;
  }
  return path;
}

function elementAt(root: Element, path: readonly number[]): Element | null {
  let cur: Element | undefined = root;
  for (const index of path) {
    cur = cur.children[index];
    if (!cur) return null;
  }
  return cur;
}

/**
 * Przerysowuje `root` (lub wszystko, gdy `root` jest null) i przywraca przewinięcie oraz fokus klawiatury
 * na elementach o tej samej pozycji w strukturze. Brak `root` = zwykłe przerysowanie.
 */
export function keepViewState(root: HTMLElement | null, redraw: () => void): void {
  if (!root) {
    redraw();
    return;
  }
  const scrolled: Array<{ path: number[]; top: number }> = [];
  for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
    if (el.scrollTop <= 0) continue;
    const path = pathOf(root, el);
    if (path) scrolled.push({ path, top: el.scrollTop });
  }
  const active = root.ownerDocument.activeElement;
  const focusPath = active && active !== root && root.contains(active) ? pathOf(root, active) : null;

  redraw();

  for (const { path, top } of scrolled) {
    const el = elementAt(root, path);
    if (el) el.scrollTop = top;
  }
  if (focusPath) {
    const el = elementAt(root, focusPath) as HTMLElement | null;
    el?.focus?.({ preventScroll: true });
  }
}
