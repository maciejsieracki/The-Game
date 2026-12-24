/**
 * diplomacyAcceptanceBalance.ts — panel punktów wymiany (PW) na stole negocjacji.
 * Używa AcceptanceSideBalance z diplomacy-acceptance-points (bez drugiego silnika).
 *
 * P5.2 (P5.13: UI nie liczy reguł gry): wszystkie liczby i decyzje akceptacji przychodzą z Rust
 * w DTO (`viewmodel/types.ts`: `PnBalancePanelDto`, `DiplomacyBasketPreviewDto`,
 * `DiplomacyTreatyBasketPreviewDto`, `RelationDealDto`, `AcceptanceSideBalanceDto`). Moduł tylko składa HTML.
 * Usunięte (reguły → Rust, tabela w `dyspozycje/rust-port/p5/P5-2-PORT-LEVEL0.md`):
 * `pickPrimaryNegotiationRow`, `balancePanelDataFromRow`, `filterActionableNegotiationRows`,
 * `balancePanelDataFromRows`, typ `NegotiationBalanceSource`.
 */
import type {
  AcceptanceSideBalanceDto as AcceptanceSideBalance,
  DiplomacyBasketPreviewDto,
  PnBalancePanelDto,
  DiplomacyTreatyBasketPreviewDto,
  RelationDealDto,
} from '../viewmodel/types';
import { formatLiczbaPl } from './formatPl';
import { t as tx } from '../i18n'; // i18n-overlay

/** P5.2: = `PnBalancePanelDto` (Rust); dawny interfejs web `PnBalancePanelData` (pin `:36-55`). */
export type PnBalancePanelData = PnBalancePanelDto;

/**
 * Tooltip nagłówka PW — D-DYPLO-PW-NAZWA (Maciej 2026-07-29).
 * NOT DRAWN: the visible tooltip is rendered through the translation key dabe-exchange-tooltip (PL and EN in locales/).
 * This Polish literal is only the comparison anchor for the DOM harness (tools/dom-harness/run.mjs) and the
 * i18n overlay; it is a documented exception to the no-Polish-literal rule (R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224 r2, item 4).
 */
export const PW_EXCHANGE_TOOLTIP =
  'Punkty wymiany (PW) mierzą bilans oferty na stole negocjacji. '
  + '„My oddajemy” vs „Oni oddają” — dodatni bilans oznacza, że możesz coś wyciągnąć lub przyjąć ofertę; '
  + 'ujemny bilans — trzeba dopłacić (surowce, ¤, ustępstwa). '
  + 'To nie jest waluta ¤ ani złoto-surowiec w magazynie.';

/**
 * Tooltip wiersza wpływu Relacji na deal (Maciej 2026-08-04).
 * NOT DRAWN: the visible tooltip is rendered through the translation key dabe-relation-tooltip (PL and EN in locales/).
 * This Polish literal is only the comparison anchor for the DOM harness (tools/dom-harness/run.mjs) and the
 * i18n overlay; it is a documented exception to the no-Polish-literal rule (R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224 r2, item 4).
 */
export const RELATION_DEAL_TOOLTIP =
  'Relacja = Zaufanie + Respekt. Modyfikuje siłę PW tylko po Twojej stronie (max ±90%). '
  + 'Niska Relacja = niższe PW Twojej strony — trzeba dopłacić do bilansu. '
  + 'Partner zawsze na bazie traktatu.';

type RelationDealContext = 'treaty' | 'trade';

function formatModPctSigned(modPct: number): string {
  if (modPct === 0) return '0%';
  const pct = formatLiczbaPl(Math.abs(modPct));
  return modPct > 0 ? '+' + pct + '%' : '−' + pct + '%';
}

function relationModTone(modPct: number): 'better' | 'worse' | 'neutral' {
  if (modPct > 0) return 'better';
  if (modPct < 0) return 'worse';
  return 'neutral';
}

function relationDealText(relation: RelationDealDto, context: RelationDealContext): string {
  const modPct = relation.modPct;
  if (context === 'trade') {
    if (relation.tradeParity) return tx('dabe-parytet-1-1-przy');
    const mult = formatLiczbaPl(relation.tradeFairMult);
    return `${tx('dabe-musisz-dac-wiecej-mult', { mult: String(mult) })}`;
  }
  if (modPct === 0) return tx('dabe-balans-0-ty-i');
  if (modPct > 0) return `${tx('dabe-twoja-strona-silniejsza-modpct', { modPct: String(formatModPctSigned(modPct)) })}; ${tx('dabe-oni-baza')}`;
  return `${tx('dabe-twoja-strona-slabsza-modpct', { modPct: String(formatModPctSigned(modPct)) })}; ${tx('dabe-oni-baza')}`;
}

function resolveRelationPanelContext(side: AcceptanceSideBalance): RelationDealContext {
  const hasTreaty = (side.treatyBasePn ?? 0) > 0 || (side.treatyEffectivePn ?? 0) > 0;
  if (hasTreaty || side.mode === 'treaty') return 'treaty';
  return 'trade';
}

/** Widoczny wiersz „Wpływ Relacji na deal” — wszystkie warianty panelu PW. */
export function renderRelationDealModRowHtml(
  relation: RelationDealDto,
  context: RelationDealContext = 'treaty',
): string {
  const relTotal = relation.total;
  const modPct = relation.modPct;
  const tone = context === 'trade'
    ? (relation.tradeParity ? 'neutral' : 'worse')
    : relationModTone(modPct);
  const dealText = relationDealText(relation, context);
  const relDisplay = context === 'trade' && relation.tradeParity
    ? tx('dabe-relacja-100')
    : `${tx('dabe-relacja')} ${formatLiczbaPl(relTotal)}`;
  const pctBadge = modPct !== 0
    ? '<span class="da-pn-rel-mod-pct">' + esc(formatModPctSigned(modPct)) + '</span>'
    : '';
  const balanceNote = context === 'treaty' && modPct !== 0
    ? /*q'*/` <span class="da-pn-rel-mod-balance">${tx('dabe-punkt-balansu-100')}</span>`
    : '';
  const tip = ' title="' + esc(/*=RELATION_DEAL_TOOLTIP*/tx('dabe-relation-tooltip') + ' ' + relation.modLabel) + '"';

  return (
    '<div class="da-pn-rel-mod ' + tone + '"' + tip + '>'
    + /*q'*/`<span class="da-pn-rel-mod-label">${tx('dabe-wplyw-relacji-na-deal')}</span>`
    + pctBadge
    + '<span class="da-pn-rel-mod-text">'
    + '<strong>' + esc(relDisplay) + '</strong>'
    + ' · <span class="da-pn-rel-mod-deal">' + esc(dealText) + '</span>'
    + balanceNote
    + '</span>'
    + '</div>'
  );
}

function relationRowFromBalance(
  side: AcceptanceSideBalance,
  relation: RelationDealDto,
): string {
  return renderRelationDealModRowHtml(relation, resolveRelationPanelContext(side));
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function pwTipAttr(): string {
  return ' title="' + esc(/*=PW_EXCHANGE_TOOLTIP*/tx('dabe-exchange-tooltip')) + '"';
}

function pwTitleHeadHtml(): string {
  const t = pwTipAttr();
  return (
    '<span class="da-pn-bal-head-titles">'
    + '<span class="da-pn-bal-title"' + t + /*q'*/`>${tx('dabe-punkty-wymiany')}</span>`
    + '<abbr class="da-pn-bal-abbr"' + t + /*q'*/`>${tx('dabe-pw')}</abbr>`
    + '</span>'
  );
}

function pwAmountHtml(n: number, extraCls = ''): string {
  const cls = 'da-pn-bal-num' + (extraCls ? ' ' + extraCls : '');
  return '<span class="' + cls + '"' + pwTipAttr() + '>' + n + /*q'*/` ${tx('dabe-pw')}</span>`;
}

function pwAmountWithBaseHtml(pw: number, basePw?: number, modPct?: number, extraCls = ''): string {
  const cls = 'da-pn-bal-num' + (extraCls ? ' ' + extraCls : '');
  const pwLine = '<span class="da-pn-bal-pw"' + pwTipAttr() + '>' + pw + /*q'*/` ${tx('dabe-pw')}</span>`;
  if (basePw != null && basePw > 0 && basePw !== pw) {
    const modHint = modPct != null && modPct !== 0
      ? `${tx('dabe-relacja-modpct-sila', { modPct: String(formatModPctSigned(modPct)) })}`
      : '';
    return '<span class="' + cls + '">'
      + pwLine
      + /*q'*/`<span class="da-pn-bal-base" title="${tx('dabe-baza-traktatu')}">${tx('dabe-baza', { basePw: String(basePw), modHint })}</span>`
      + '</span>';
  }
  return '<span class="' + cls + '"' + pwTipAttr() + '>' + pw + /*q'*/` ${tx('dabe-pw')}</span>`;
}

function formatBalanceDelta(balancePn: number, accepted: boolean): string {
  if (accepted && balancePn > 0) return `+${balancePn}`;
  if (accepted && balancePn === 0) return '0';
  if (balancePn < 0) return `${balancePn}`;
  return String(balancePn);
}

function balanceHint(balance: AcceptanceSideBalance): string {
  if (balance.accepted && balance.balancePn > 0) {
    return `${tx('dabe-nadwyzka-balancepn-pw', { balancePn: String(balance.balancePn) })}`;
  }
  if (balance.accepted && balance.balancePn === 0) {
    return tx('dabe-rowno-spelnia');
  }
  if (balance.balancePn < 0) {
    return `${tx('dabe-brakuje-balancepn-pw', { balancePn: String(Math.abs(balance.balancePn)) })}`;
  }
  return balance.statusLabel;
}

/** Przychodząca wymiana PN — panel netto (nie fair-min AI). */
export function isIncomingBasketTradePanel(data: PnBalancePanelData): boolean {
  if (data.direction !== 'incoming') return false;
  const mode = data.myBalance?.mode ?? data.theirBalance.mode;
  return mode === 'basket' || mode === 'mixed';
}

/**
 * Netto PW: dodatnie = gracz oddaje więcej (przewaga partnera).
 *
 * R-DYPLOMACJA-BILANS-UNIFIKACJA-Q1 (GOAL a): czyta `data.theirBalance.balancePn` — TĘ SAMĄ
 * liczbę, którą `balancePanelDataFromRows` już zapisuje jako `unifiedPwBalance` (min po
 * `responderPreview.pwBalance` z evaluateProposal, gdy dostępny; surowe myOfferPn−theirOfferPn
 * TYLKO gdy żadna aktywna pozycja nie niesie numerycznego pwBalance) — zamiast osobno liczonej
 * różnicy myOfferPn−theirOfferPn, która dla pakietu wielopozycyjnego mogła się rozjechać z
 * bramką akceptacji (ta sama wartość, ten sam WZÓR co `canAccept` — patrz komentarz w
 * `balancePanelDataFromRows`). Dla pojedynczej pozycji liczby są bit-identyczne (fallback
 * `myOfferPn−theirOfferPn` uruchamia się w obu miejscach tym samym warunkiem), więc to nie
 * zmienia dziś wyświetlanej liczby w prostym przypadku — hartuje przeciw rozjazdowi w
 * pakiecie/koszyku wielopozycyjnym (kryterium 1 dispatchu).
 */
export function incomingTradeNetBalancePw(data: PnBalancePanelData): number {
  return data.theirBalance.balancePn;
}

function incomingTradeBalanceHint(netPw: number): string {
  if (netPw > 0) return `${tx('dabe-przewaga-u-nich-netpw', { netPw: String(netPw) })}`;
  if (netPw < 0) return `${tx('dabe-przewaga-u-ciebie-netpw', { netPw: String(Math.abs(netPw)) })}`;
  return tx('dabe-rowno-symetryczna-wymiana');
}

function verdictHtml(data: PnBalancePanelData): { html: string; tone: 'ok' | 'no' | 'wait' } {
  const their = data.theirBalance;
  if (data.direction === 'incoming') {
    if (isIncomingBasketTradePanel(data) && data.canAccept === false) {
      const net = incomingTradeNetBalancePw(data);
      return {
        tone: 'no',
        html: net < 0
          ? `${tx('dabe-przewaga-u-ciebie-oferta', { net: String(Math.abs(net)) })}`
          : tx('dabe-nie-mozna-przyjac-warunki'),
      };
    }
    if (data.canAccept !== false) {
      if (isIncomingBasketTradePanel(data)) {
        const net = incomingTradeNetBalancePw(data);
        const html = net > 0
          ? `${tx('dabe-mozesz-przyjac-oddajesz-wiecej', { net: String(net) })}`
          : net < 0
            ? `${tx('dabe-mozesz-przyjac-przewaga-u', { net: String(Math.abs(net)) })}`
            : tx('dabe-mozesz-przyjac-wymiana-symetry');
        return { tone: 'ok', html };
      }
      return {
        tone: 'ok',
        html: tx('dabe-spelnia-warunki-mozesz-przyjac'),
      };
    }
    if (data.myBalance && !data.myBalance.accepted) {
      return { tone: 'no', html: /*q'*/`${tx('dabe-twoje-warunki')} ` + data.myBalance.statusLabel };
    }
    return { tone: 'wait', html: tx('dabe-ocen-oferte-lub-kontruj') };
  }
  if (data.awaitingAiResponse) {
    const prev = data.responderPreview;
    if (prev?.accepted) {
      return {
        tone: 'ok',
        html: tx('dabe-spelnia-warunki-uzyj-przyjmij'),
      };
    }
    if (prev && !prev.accepted) {
      return { tone: 'no', html: /*q'*/`${tx('dabe-nie-spelnia-warunkow')} ` + (prev.reason ?? tx('dabe-warunki-niespelnione')) };
    }
    return { tone: 'wait', html: tx('dabe-propozycja-na-stole-uzyj') };
  }
  if (their.accepted) {
    return {
      tone: 'ok',
      html: data.theirBalance.balancePn > 0
        ? /*q'*/`${tx('dabe-druga-strone-mozna-przyjac')} ` + data.theirBalance.balancePn + /*q'*/` ${tx('dabe-pw')}`
        : tx('dabe-rowno-druga-strona-spelnia'),
    };
  }
  return { tone: 'no', html: /*q'*/`${tx('dabe-brakuje-u-nich')} ` + their.statusLabel };
}

function treatyMetaHtml(
  playerTreatyPw: number,
  partnerTreatyPw: number,
  relTotal: number,
  treatyMetaLabel: string,
  treatyBasePw?: number,
  basketNet?: number,
): string {
  const base = treatyBasePw ?? partnerTreatyPw;
  const playerPart = base > 0 && playerTreatyPw !== base
    ? /*q'*/`${tx('dabe-ty-baza')} ` + base + ' → ' + playerTreatyPw + /*q'*/` ${tx('dabe-pw')}`
    : /*q'*/`${tx('dabe-ty')} ` + playerTreatyPw + /*q'*/` ${tx('dabe-pw')}`;
  const partnerPart = /*q'*/` · ${tx('dabe-oni')} ` + partnerTreatyPw + /*q'*/` ${tx('dabe-pw-baza')}`;
  const basketPart = basketNet != null && (basketNet > 0 || (basketNet === 0 && base > 0))
    ? /*q'*/` · ${tx('dabe-koszyk-netto')} ` + (basketNet > 0 ? '+' + basketNet : '0') + /*q'*/` ${tx('dabe-pw')}`
    : '';
  return '<div class="da-pn-bal-meta">' + esc(treatyMetaLabel) + ': ' + playerPart + partnerPart
    + ' @ Rel ' + formatLiczbaPl(relTotal) + basketPart + '</div>';
}

/** Główny panel PW — widoczny między kolumnami My / Oni na stole. */
export function renderPnBalancePanelHtml(data: PnBalancePanelData | null): string {
  if (!data) {
    return (
      '<div class="da-pn-balance-bar idle">'
      + '<div class="da-pn-bal-head">' + pwTitleHeadHtml() + '</div>'
      + /*q'*/`<div class="da-pn-bal-empty">${tx('dabe-brak-aktywnej-propozycji-na')}</div>`
      + '</div>'
    );
  }

  const their = data.theirBalance;
  const myBal = data.myBalance;
  const incomingTrade = isIncomingBasketTradePanel(data);
  const isTreatyMode = (myBal?.mode === 'treaty' || myBal?.mode === 'mixed'
    || their.mode === 'treaty' || their.mode === 'mixed')
    && !incomingTrade;
  // P-DYPLO-BILANS-GATE-NIESPOJNY runda 2 (N2, Evaluator FAIL c94de5c8): tryb traktatu
  // dawniej liczył netPw jako SUROWĄ różnicę myOfferPn−theirOfferPn zamiast czytać
  // `their.balancePn` — pole, do którego balancePanelDataFromRows zapisuje JEDNĄ,
  // spójną z bramką liczbę (unifiedPwBalance z evaluateProposal, gdy dostępna).
  // Renderer dla traktatów nigdy tego pola nie odczytywał, więc naprawa rundy 1
  // (dopisanie pwBalance do ProposalEvalResult) nie miała jak dotrzeć do ekranu
  // „Traktat handlowy". Teraz oba tryby (traktat / handel) czytają to samo źródło.
  // EN: treaty mode used to recompute a raw myOfferPn−theirOfferPn difference instead
  // of reading `their.balancePn` — the field balancePanelDataFromRows writes the one
  // gate-consistent number into. This renderer never read it, so round 1's fix
  // (adding pwBalance to ProposalEvalResult) never reached the "Traktat handlowy"
  // screen. Both modes now read the same source.
  const netPw = incomingTrade
    ? incomingTradeNetBalancePw(data)
    : their.balancePn;
  const treatyAccepted = myBal?.accepted ?? their.accepted;
  // P-DYPLO-PANEL-WIZUALNA-NIESPOJNOSC-VS-CANACCEPT: w trybie traktatu kolor i hint muszą iść
  // za data.canAccept (ten sam responderPreview per-pozycja, który bramkuje przycisk Przyjmij
  // w balancePanelDataFromRows), NIE za surowym znakiem netPw — inaczej panel pokazuje "no"
  // (czerwony) + hint "Brakuje...dopłać" mimo aktywnego przycisku (net ujemny, ale
  // canAccept=true, bo per-pozycja przechodzi), albo odwrotnie "ok" mimo zablokowanego
  // przycisku (net dodatni, ale canAccept=false — oryginalny
  // BUG-PAKIET-INCOMING-CZESCIOWA-AKCEPTACJA). Gdy canAccept jest undefined (jedyny fallback:
  // pojedynczy wiersz 'own' nie-awaitingAiResponse, poza pakietem — patrz
  // balancePanelDataFromRow), zostaje stare zachowanie oparte na myBal/their.accepted. netPw
  // (liczba w `delta` niżej) zostaje niezmieniony — wyłącznie wyświetlany bilans informacyjny.
  const treatyModeAccepted = data.canAccept != null ? data.canAccept : treatyAccepted;
  const balCls = incomingTrade
    ? (data.canAccept !== false ? 'ok' : 'no')
    : isTreatyMode
      ? (treatyModeAccepted ? 'ok' : 'no')
      : (treatyAccepted ? 'ok' : 'no');
  const delta = incomingTrade || isTreatyMode
    ? (netPw > 0 ? `+${netPw}` : String(netPw))
    : formatBalanceDelta(their.balancePn, their.accepted);
  const deltaCls = netPw >= 0 ? 'pos' : 'neg';
  const centerLabel = incomingTrade || isTreatyMode ? tx('dabe-bilans-netto') : tx('dabe-bilans-oni');
  const hint = incomingTrade
    ? incomingTradeBalanceHint(netPw)
    : isTreatyMode
      ? (!treatyModeAccepted
        ? (data.responderPreview?.reason ?? their.statusLabel ?? tx('dabe-nie-spelnia-warunkow-2'))
        : netPw < 0
          ? `${tx('dabe-spelnia-warunki-bilans-netpw', { netPw: String(netPw) })}`
          : netPw > 0
            ? `${tx('dabe-nadwyzka-netpw-pw', { netPw: String(netPw) })}`
            : tx('dabe-rowno-spelnia'))
      : balanceHint(their);
  const verdict = verdictHtml(data);
  const extraNote = (data.extraOnTable ?? 0) > 0
    ? '<span class="da-pn-bal-more">+' + data.extraOnTable + /*q'*/` ${tx('dabe-inna-na-stole')}</span>`
    : '';

  const playerTreatyPw = myBal?.treatyEffectivePn ?? 0;
  const partnerTreatyPw = their.treatyEffectivePn ?? their.treatyBasePn ?? 0;
  const treatyBase = myBal?.treatyBasePn ?? their.treatyBasePn ?? 0;
  const relTotal = data.relation.total;
  const modPct = myBal?.relationModPct;
  const treatyNote = playerTreatyPw > 0 || partnerTreatyPw > 0
    ? treatyMetaHtml(playerTreatyPw, partnerTreatyPw, relTotal, tx('dabe-traktat'), treatyBase)
    : '';

  const relModRow = relationRowFromBalance(their, data.relation);

  const relNote = their.relRequired != null && their.relBalance != null && their.relBalance < 0
    ? /*q'*/`<div class="da-pn-bal-meta warn">${tx('dabe-relacja')} ` + formatLiczbaPl(their.relCurrent ?? 0)
      + /*q'*/` — ${tx('dabe-wym')} ` + formatLiczbaPl(their.relRequired) + '</div>'
    : '';

  return (
    '<div class="da-pn-balance-bar ' + balCls + '"'
    + (data.negotiationId ? ' data-negot-id="' + esc(data.negotiationId) + '"' : '')
    + '>'
    + '<div class="da-pn-bal-head">'
    + pwTitleHeadHtml()
    + '<span class="da-pn-bal-deal">' + esc(data.actionLabel) + extraNote + '</span>'
    + '</div>'
    + '<div class="da-pn-bal-cols">'
    + '<div class="da-pn-bal-cell my">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-my-oddajemy')}</span>`
    + (playerTreatyPw > 0
      ? pwAmountWithBaseHtml(data.myOfferPn, treatyBase, modPct)
      : pwAmountHtml(data.myOfferPn))
    + '</div>'
    + '<div class="da-pn-bal-cell center ' + balCls + '">'
    + '<span class="da-pn-bal-lbl">' + esc(centerLabel) + '</span>'
    + '<span class="da-pn-bal-num ' + deltaCls + '"' + pwTipAttr() + '>' + esc(delta) + '</span>'
    + '<span class="da-pn-bal-hint">' + esc(hint) + '</span>'
    + '</div>'
    + '<div class="da-pn-bal-cell they">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-oni-oddaja')}</span>`
    + pwAmountHtml(data.theirOfferPn)
    + '</div>'
    + '</div>'
    + relModRow
    + treatyNote + relNote
    + '<div class="da-pn-bal-verdict ' + verdict.tone + '">' + esc(verdict.html) + '</div>'
    + '</div>'
  );
}

/** Koszyk handlu — ten sam układ 3 kolumn, live podgląd podczas budowania oferty. */
export function renderPnBalancePanelFromBasket(
  preview: Pick<DiplomacyBasketPreviewDto, 'givePn' | 'receivePn' | 'fairMinPn' | 'balancePn' | 'accepted' | 'relation'>,
  actionLabel = tx('dabe-wymiana'),
): string {
  const givePn = preview.givePn;
  const receivePn = preview.receivePn;
  const relTotal = preview.relation.total;
  if (givePn == null || receivePn == null) {
    return (
      '<div class="da-pn-balance-bar idle da-pn-balance-bar--basket">'
      + '<div class="da-pn-bal-head">' + pwTitleHeadHtml() + '</div>'
      + /*q'*/`<div class="da-pn-bal-empty">${tx('dabe-uzupelnij-koszyk-wartosci-pw')}</div>`
      + '</div>'
    );
  }
  // P5.2: bilans, próg „fair min” i akceptacja z `DiplomacyBasketPreviewDto` — liczone w Rust TĄ SAMĄ
  // bramką co przyjęcie propozycji (P5-0 §6.6); web liczył tu `diplomacyFairGivePn`/`pnDealAcceptedByAi`.
  const balancePn = preview.balancePn;
  const previewFairMin = preview.fairMinPn;
  const accepted = preview.accepted;
  const balCls = accepted ? 'ok' : 'no';
  const delta = formatBalanceDelta(balancePn, accepted);
  const deltaCls = balancePn >= 0 ? 'pos' : 'neg';
  const hint = accepted
    ? (balancePn > 0 ? `${tx('dabe-nadwyzka-balancepn-pw', { balancePn: String(balancePn) })}` : tx('dabe-rowno-spelnia'))
    : `${tx('dabe-brakuje-balancepn-pw', { balancePn: String(Math.abs(balancePn)) })}`;
  const verdict = accepted
    ? (balancePn > 0
      ? /*q'*/`${tx('dabe-partner-prawdopodobnie-przyjmi')} ` + balancePn + /*q'*/` ${tx('dabe-pw')}`
      : tx('dabe-rowno-partner-spelnia-oczekiwa'))
    : tx('dabe-ponizej-progu-fair-min', { fairMin: String(previewFairMin) });

  return (
    '<div class="da-pn-balance-bar ' + balCls + ' da-pn-balance-bar--basket">'
    + '<div class="da-pn-bal-head">'
    + pwTitleHeadHtml()
    + '<span class="da-pn-bal-deal">' + esc(actionLabel) + '</span>'
    + '</div>'
    + '<div class="da-pn-bal-cols">'
    + '<div class="da-pn-bal-cell my">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-my-oddajemy')}</span>`
    + pwAmountHtml(givePn)
    + '</div>'
    + '<div class="da-pn-bal-cell center ' + balCls + '">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-bilans-oni')}</span>`
    + '<span class="da-pn-bal-num ' + deltaCls + '"' + pwTipAttr() + '>' + esc(delta) + '</span>'
    + '<span class="da-pn-bal-hint">' + esc(hint) + '</span>'
    + '</div>'
    + '<div class="da-pn-bal-cell they">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-oni-oddaja')}</span>`
    + pwAmountHtml(receivePn)
    + '</div>'
    + '</div>'
    + renderRelationDealModRowHtml(preview.relation, 'trade')
    // P-DYPLO-BILANS-GATE-NIESPOJNY (Maciej 2026-08-14): usunięta osobna linia "PW surowe
    // (bez Relacji) ... bilans +N" — pokazywała DRUGĄ, sprzeczną liczbę "bilans" tuż obok
    // powyższego, prawdziwego Bilansu (Oni) @ Relacji, dokładnie ten wzorzec zamieszania,
    // który zgłosił Maciej. Jedna liczba "Bilans" na panelu — ta @ Relacji, poniżej.
    + /*q'*/`<div class="da-pn-bal-meta">${tx('dabe-pw-rel')} ` + formatLiczbaPl(relTotal) + /*q'*/`${tx('dabe-fair-min')} ` + previewFairMin + /*q'*/` · ${tx('dabe-bilans')} `
    + (balancePn >= 0 ? '+' : '') + balancePn + '</div>'
    + '<div class="da-pn-bal-verdict ' + (accepted ? 'ok' : 'no') + '">' + esc(verdict) + '</div>'
    + '</div>'
  );
}

/**
 * Koszyk traktatu — asymetryczny PW (gracz @ Relacji, partner = baza) + koszyk.
 */
export function renderPnBalancePanelForTreaty(
  preview: DiplomacyTreatyBasketPreviewDto,
  actionLabel: string,
  treatyMetaLabel = tx('dabe-traktat'),
): string {
  // P5.2: PW gracza/partnera @ Relacji, koszyk netto, bilans asymetryczny, bramka koszyka
  // (`treatyPnGate`) i akceptacja — wszystko z `DiplomacyBasketPreviewDto` dla `mode: 'treaty'`
  // (P5-0 §6.6: `treatyPw`, `givePn`/`receivePn`, `balancePn`, `accepted`; + `treatyGate`, Z9) liczone
  // w Rust; web liczył to tu (`treatyPwForRole`, `relationPnModPct`, `diplomacyFairGivePn`, `pnDealAcceptedByAi`).
  const gate = preview.treatyGate;
  const base = preview.treatyPw.base;
  const partnerPw = preview.treatyPw.their;
  const playerPw = preview.treatyPw.my;
  const relTotal = preview.relation.total;
  const modPct = preview.relation.modPct;
  const basketGivePn = preview.givePn ?? 0;
  const basketReceivePn = preview.receivePn ?? 0;
  const basketNet = gate.basketNet;
  const myDisplay = gate.myDisplayPw;
  const theirDisplay = gate.theirDisplayPw;
  const relRequired = gate.relRequired ?? undefined;
  const relOk = gate.relOk;
  const basketFair = gate.basketFair;
  const accepted = preview.accepted;
  const balancePn = preview.balancePn;
  const balCls = accepted ? 'ok' : 'no';
  const delta = formatBalanceDelta(balancePn, accepted);
  const deltaCls = balancePn >= 0 ? 'pos' : 'neg';
  // KOREKTA 2026-08-10 (P-DYPLO-DOPLAC-PW-ZLA-SCIEZKA, poprzedni komentarz z dziś rano
  // 5a93f5aa był nieaktualny — patrz PYTANIA-OTWARTE.md): ta funkcja to WSPÓLNY
  // renderer dla wszystkich typów traktatu z koszykiem (sojusz/pakt/wasal/pokój/
  // wchłonięcie — wołana z treatySummaryHtml w diplomacyTradeBasket.ts z
  // basketGivePn/basketReceivePn policzonymi z REALNYCH giveItems/receiveItems, które
  // gracz właśnie edytuje w TYM SAMYM formularzu, w kolumnach „My oddajemy/Oni oddają
  // (opcjonalnie)"). Formularz koszyk MA — to nie jest „traktat bez koszyka". Warunek
  // `balancePn < 0` niżej po prostu znaczy: przy aktualnej treści koszyka (może być
  // pusta, jeśli gracz jeszcze nic nie dołożył) bilans jest ujemny, więc komunikat
  // kieruje do zawarcia osobnej umowy zamiast sugerować dopłatę „na już" w pustym
  // koszyku. Część C R-DYP-STOL-A (koszyk dla WSZYSTKICH traktatów) jest dziś w
  // praktyce niemal domknięta (4 z 5 typów z pierwotnego zgłoszenia); jedyna realna
  // luka to wojna (aid '11') — kategorialnie inny temat, jednostronna akcja gracza bez
  // negocjacji/akceptacji AI, poza tym systemem propozycji w ogóle.
  // EN: shared renderer for every basket-enabled treaty type (alliance/pact/vassal/
  // peace/absorption), called with the LIVE basket contents the player is editing in
  // this exact form — the form already has a basket. `balancePn < 0` just means the
  // current (possibly still-empty) basket doesn't close the gap, so the message
  // points to a separate deal rather than "top up" an empty basket. R-DYP-STOL-A part
  // C is effectively done for these types; the only real gap is war, outside this
  // proposal system entirely.
  const hint = !relOk
    ? `${tx('dabe-relacja-reltotal-wym', { relTotal: String(formatLiczbaPl(relTotal)) })} ${formatLiczbaPl(relRequired!)}`
    : !basketFair
      ? `${tx('dabe-brakuje-balancepn-pw-w', { balancePn: String(Math.abs(balancePn)) })}`
      : (balancePn < 0
        ? `${tx('dabe-brakuje-balancepn-pw-zawrzyj', { balancePn: String(Math.abs(balancePn)) })}`
        : balancePn > 0
          ? `${tx('dabe-nadwyzka-balancepn-pw', { balancePn: String(balancePn) })}`
          : tx('dabe-rowno-spelnia'));
  const verdict = !relOk
    ? `${tx('dabe-relacja-reltotal-wymagane', { relTotal: String(formatLiczbaPl(relTotal)) })} ${formatLiczbaPl(relRequired!)}`
    : !basketFair
      ? `${tx('dabe-oferta-nieuczciwa-dla-partnera', { basketGivePn: String(basketGivePn), basketReceivePn: String(basketReceivePn) })}`
      : (balancePn < 0
        ? `${tx('dabe-zawrzyj-osobna-umowe-na', { balancePn: String(Math.abs(balancePn)) })}`
        : balancePn > 0
          ? /*q'*/`${tx('dabe-partner-prawdopodobnie-przyjmi')} ` + balancePn + /*q'*/` ${tx('dabe-pw')}`
          : treatyMetaLabel + /*q'*/`${tx('dabe-ty-2')} ` + playerPw + /*q'*/` ${tx('dabe-pw-oni')} ` + partnerPw + /*q'*/` ${tx('dabe-pw-spelnione')}`);

  const relNote = !relOk
    ? /*q'*/`<div class="da-pn-bal-meta warn">${tx('dabe-relacja')} ` + formatLiczbaPl(relTotal)
      + /*q'*/` — ${tx('dabe-wym')} ` + formatLiczbaPl(relRequired!) + '</div>'
    : '';

  return (
    '<div class="da-pn-balance-bar ' + balCls + ' da-pn-balance-bar--basket da-pn-balance-bar--treaty">'
    + '<div class="da-pn-bal-head">'
    + pwTitleHeadHtml()
    + '<span class="da-pn-bal-deal">' + esc(actionLabel) + '</span>'
    + '</div>'
    + '<div class="da-pn-bal-cols">'
    + '<div class="da-pn-bal-cell my">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-my-oddajemy')}</span>`
    + pwAmountWithBaseHtml(myDisplay, base, modPct)
    + '</div>'
    + '<div class="da-pn-bal-cell center ' + balCls + '">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-bilans-netto')}</span>`
    + '<span class="da-pn-bal-num ' + deltaCls + '"' + pwTipAttr() + '>' + esc(delta) + '</span>'
    + '<span class="da-pn-bal-hint">' + esc(hint) + '</span>'
    + '</div>'
    + '<div class="da-pn-bal-cell they">'
    + /*q'*/`<span class="da-pn-bal-lbl">${tx('dabe-oni-oddaja')}</span>`
    + pwAmountHtml(theirDisplay)
    + '</div>'
    + '</div>'
    + renderRelationDealModRowHtml(preview.relation, 'treaty')
    + treatyMetaHtml(playerPw, partnerPw, relTotal, treatyMetaLabel, base, basketNet)
    + relNote
    + '<div class="da-pn-bal-verdict ' + balCls + '">' + esc(verdict) + '</div>'
    + '</div>'
  );
}

/** @deprecated alias — użyj renderPnBalancePanelForTreaty */
export function renderPnBalancePanelForPeace(
  preview: DiplomacyTreatyBasketPreviewDto,
  actionLabel = tx('dabe-propozycja-pokoju'),
): string {
  // P5.2: web przekazywał `partnerTreatyPw = treatyBasePw` — teraz ta wartość jest w `preview.treatyPw.their` (Rust).
  return renderPnBalancePanelForTreaty(preview, actionLabel, tx('dabe-traktat-pokoju'));
}

/** Jednolinijkowy podgląd na karcie (gdy jest wiele propozycji na stole). */
export function renderAcceptanceCompactHtml(
  side: AcceptanceSideBalance | undefined,
  prefix: string,
  displayOfferPw: number,
): string {
  if (!side) return '';
  const cls = side.accepted ? 'ok' : 'no';
  // P5.2: suma PW karty (web: `sideDisplayOfferPw(side, bilateralPw)`) policzona w Rust.
  const displayPw = displayOfferPw;
  return (
    '<div class="da-accept-compact ' + cls + '">'
    + esc(prefix) + ': ' + displayPw + /*q'*/` ${tx('dabe-pw-saldo')} `
    + (side.balancePn >= 0 ? '+' + side.balancePn : String(side.balancePn))
    + ' · ' + esc(side.statusLabel)
    + '</div>'
  );
}
