/** #31 isolated prototype: one wonder ticket and its viewport; the caller owns actual notice close/FIFO. */
type Kind = 'unit' | 'building' | 'technology' | 'improvement' | 'wonder';
type WikiStatus = 'opened' | 'no-entry' | 'unavailable';
type WikiResult = { status: 'opened'; dismiss(): void } | { status: 'no-entry' | 'unavailable' | 'busy' };
interface LocalNavigation {
  openEntity(kind: Kind, id: string, origin: HTMLElement): void;
  openCivpedia(folder: string, slug: string, origin: HTMLButtonElement): WikiStatus;
}
interface Options {
  owner: HTMLElement;
  /** Existing inner scroll viewport; the positioned body-child owner must stay mounted. */
  flow: HTMLElement;
  summary: HTMLElement;
  ownsSlot(): boolean;
  isTopNotice(): boolean;
  render(kind: Kind, id: string, navigation: LocalNavigation): HTMLElement | null;
  openWiki(folder: string, slug: string, options: { owner: HTMLElement; returnFocus: HTMLElement; onClose(): void }): WikiResult;
}
interface Frame { view: HTMLElement; entity: HTMLElement; opener?: HTMLElement; scroll: number }
export function createWonderEventLocalNavigation(opts: Options) {
  const { owner, flow } = opts;
  const doc = owner.ownerDocument;
  const frames: Frame[] = [{ view: opts.summary, entity: opts.summary, scroll: 0 }];
  let disposed = false;
  let wiki: { frame: Frame; node: HTMLElement; dismiss(): void; observe: MutationObserver; inert: boolean } | undefined;
  const active = () => frames[frames.length - 1]!;
  const live = () => !disposed && opts.ownsSlot() && owner.isConnected && owner.contains(flow);
  const ownsFrame = (frame: Frame) => live() && active() === frame && frame.view.parentElement === flow
    && frame.entity.isConnected && frame.view.contains(frame.entity);
  const ownsOrigin = (frame: Frame, origin: HTMLElement) => ownsFrame(frame)
    && origin.isConnected && frame.entity.contains(origin);
  const allow = (frame: Frame, origin: HTMLElement) => opts.isTopNotice() && !wiki && ownsOrigin(frame, origin);
  const focus = (el: HTMLElement | undefined) => {
    if (el?.isConnected && opts.isTopNotice() && live()) el.focus({ preventScroll: true });
  };
  function pop(expected: Frame): boolean {
    if (!ownsFrame(expected) || !opts.isTopNotice() || wiki || frames.length === 1) return false;
    frames.pop();
    const previous = active();
    flow.replaceChildren(previous.view);
    flow.scrollTop = previous.scroll;
    focus(expected.opener);
    return true;
  }
  function finishWiki(owned: NonNullable<typeof wiki>): void {
    if (wiki !== owned) return;
    wiki = undefined;
    owned.observe.disconnect();
    if (!owned.inert) flow.removeAttribute('inert');
  }
  function civpedia(frame: Frame, folder: string, slug: string, origin: HTMLButtonElement): WikiStatus {
    if (!allow(frame, origin)) return 'unavailable';
    const before = new Set(Array.from(doc.querySelectorAll('.civ-event-wiki-host')));
    let owned: typeof wiki;
    let result: WikiResult;
    try {
      result = opts.openWiki(folder, slug, { owner, returnFocus: origin, onClose: () => {
        if (owned) finishWiki(owned); // restores focusability before Wiki V3's guarded return
      } });
    } catch { return 'unavailable'; }
    if (result.status !== 'opened') return result.status === 'busy' ? 'unavailable' : result.status;
    // Wiki V3 does not signal silent cancel or include its mounted node in its result.
    // Prototype adapter recognizes the fresh peer host; production may expose a typed cancellation handle instead.
    const nodes = Array.from(doc.querySelectorAll<HTMLElement>('.civ-event-wiki-host'))
      .filter(el => !before.has(el) && el.parentElement === doc.body);
    const Observer = doc.defaultView?.MutationObserver;
    if (nodes.length !== 1 || !Observer || !ownsOrigin(frame, origin)) {
      result.dismiss();
      return 'unavailable';
    }
    const node = nodes[0]!;
    const observe = new Observer(() => {
      if (!owned || wiki !== owned) return;
      if (owned.node.parentElement !== doc.body || !ownsOrigin(frame, origin)) {
        const scope = owned;
        finishWiki(scope);
        scope.dismiss(); // Wiki V3 ignores stale scope handles, even across peer replacement.
      }
    });
    owned = { frame, node, dismiss: result.dismiss, observe, inert: flow.hasAttribute('inert') };
    wiki = owned;
    flow.setAttribute('inert', '');
    observe.observe(doc.body, { childList: true });
    // The owner can remain a body child while its distinct flow/view/origin is replaced.
    observe.observe(owner, { childList: true, subtree: true });
    return 'opened';
  }
  function push(kind: Kind, id: string, origin: HTMLElement, from = active()): boolean {
    if (!allow(from, origin)) return false;
    const frame = {} as Frame;
    let entity: HTMLElement | null;
    try {
      entity = opts.render(kind, id, {
        openEntity: (nextKind, nextId, link) => { push(nextKind, nextId, link, frame); },
        openCivpedia: (folder, slug, link) => civpedia(frame, folder, slug, link),
      });
    } catch { return false; }
    if (!entity || !allow(from, origin)) return false;
    const view = doc.createElement('div');
    const back = doc.createElement('button');
    back.type = 'button';
    back.textContent = 'Wróć';
    back.addEventListener('click', () => { if (back.isConnected) pop(frame); });
    view.append(back, entity);
    Object.assign(frame, { view, entity, opener: origin, scroll: 0 });
    from.scroll = flow.scrollTop;
    frames.push(frame);
    flow.replaceChildren(view);
    flow.scrollTop = 0;
    focus(back);
    return true;
  }
  return {
    open(kind: Kind, id: string, origin: HTMLElement): boolean {
      return frames.length === 1 && push(kind, id, origin);
    },
    /** Called by the existing notice's Escape/backdrop before any real notice close. */
    back(): boolean { return pop(active()); },
    depth(): number { return frames.length - 1; },
    /** The notice owner uses this on reset/true close. Never calls close, onClose or FIFO itself. */
    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (wiki) { const owned = wiki; finishWiki(owned); owned.dismiss(); }
      frames.splice(1);
    },
  };
}
