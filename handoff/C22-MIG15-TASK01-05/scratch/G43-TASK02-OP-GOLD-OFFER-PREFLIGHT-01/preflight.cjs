'use strict';

// Offline-safe Playwright adapter. It only inspects the caller-owned current page,
// may set the public give-gold quantity, and never invokes the proposal submit control.
const BASKET = '.civ-diplo-basket';
const SELECTORS = Object.freeze({
  givePanel: `${BASKET} .cdb-col:has(.cdb-col-title)`,
  giveGold: `${BASKET} .cdb-chip-typ[data-side="give"][data-value="zloto"]`,
  giveQty: `${BASKET} input.cdb-qty[data-side="give"]`,
  submit: `${BASKET} .cdb-submit`,
  title: `${BASKET} h3`,
  overlay: '.civ-diplo-basket-overlay',
});

function block(reason, detail = {}) { return {status:'BLOCK', reason, ...detail}; }
async function count(loc) { return await loc.count(); }
async function uniqueVisible(page, selector, name) {
  const loc = page.locator(selector);
  if (await count(loc) !== 1 || !(await loc.isVisible())) throw new Error(`${name} missing, hidden, or ambiguous`);
  return loc;
}
async function visibleText(page, selector) {
  const loc = page.locator(selector);
  const n = await count(loc);
  const out=[];
  for (let i=0;i<n;i++) if (await loc.nth(i).isVisible()) out.push((await loc.nth(i).innerText()).trim());
  return out;
}

/**
 * expected: { parties:[seat1Name, seat2Name], minPositive?:number }
 * `parties` must come from an independently established two-human session.
 * This function returns BLOCK for the 9726 diplomacy overlay because no basket exists yet.
 */
async function preflightGoldOffer(page, expected) {
  try {
    if (!page || typeof page.locator !== 'function') return block('PAGE_UNAVAILABLE');
    if (!Array.isArray(expected?.parties) || expected.parties.length !== 2 || expected.parties.some(x => !String(x).trim()) || expected.parties[0] === expected.parties[1]) return block('PARTY_EXPECTATIONS_INVALID');
    const overlay = page.locator(SELECTORS.overlay);
    if (await count(overlay) !== 1 || !(await overlay.isVisible())) return block('TRADE_BASKET_NOT_VISIBLE');
    const dialog = await uniqueVisible(page, BASKET, 'basket');
    const title = await uniqueVisible(page, SELECTORS.title, 'basket title');
    const titleText = (await title.innerText()).trim();
    if (!titleText || !expected.parties.every(p => titleText.includes(p))) return block('BOTH_PARTIES_NOT_VERIFIED', {title:titleText});
    const giveTitle = await visibleText(page, `${BASKET} .cdb-col-title`);
    if (!giveTitle.some(t => /My oddajemy|Dodaj do oferty/i.test(t))) return block('GIVE_DIRECTION_NOT_VERIFIED', {giveTitle});
    // Fail closed on ambiguous party/direction controls; do not infer from seat indexes.
    const gold = await uniqueVisible(page, SELECTORS.giveGold, 'give-gold selector');
    const qty = await uniqueVisible(page, SELECTORS.giveQty, 'give-gold quantity');
    const minAttr = Number(await qty.getAttribute('min'));
    const maxAttr = await qty.getAttribute('max');
    const balanceText = (await dialog.innerText()).match(/(?:Saldo|Skarbiec|Dostępne złoto|Dostępne):?\s*([\d\s.,]+)/i)?.[1];
    const available = balanceText == null ? NaN : Number(balanceText.replace(/[\s.]/g,'').replace(',','.'));
    if (!Number.isFinite(available) || available <= 0) return block('AVAILABLE_BALANCE_UNVERIFIED', {balanceText});
    const minimum = Number(expected.minPositive ?? Math.max(1, Number.isFinite(minAttr) ? minAttr : 1));
    if (!Number.isInteger(minimum) || minimum < 1 || (Number.isFinite(minAttr) && minimum < minAttr) || (maxAttr != null && minimum > Number(maxAttr)) || minimum > available) return block('MINIMUM_AMOUNT_UNAVAILABLE', {minimum, minAttr, maxAttr, available});
    // Public form action only: select the give-side gold type and populate its minimum.
    await gold.click();
    await qty.fill(String(minimum));
    if ((await qty.inputValue()).trim() !== String(minimum)) return block('QUANTITY_READBACK_MISMATCH', {minimum});
    const selected = await page.locator(`${SELECTORS.giveGold}.selected`).count();
    if (selected !== 1) return block('GIVE_GOLD_SELECTION_NOT_CONFIRMED');
    const sendAvailable = await (await uniqueVisible(page, SELECTORS.submit, 'proposal send control')).isEnabled();
    return {status:'PREFLIGHT_READY_STOP_BEFORE_SUBMIT', parties:expected.parties, direction:'seat 1 gives gold to seat 2', availableGold:available, amount:minimum, amountReadback:minimum, sendAvailable, submitInvoked:false};
  } catch (e) { return block('PREFLIGHT_UNCERTAIN', {detail:String(e?.message ?? e)}); }
}
module.exports = { preflightGoldOffer, SELECTORS };
