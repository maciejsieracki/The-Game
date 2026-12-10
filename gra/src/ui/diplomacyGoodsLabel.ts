/**
 * diplomacyGoodsLabel.ts — prezentacja etykiet dóbr dyplomacji w kategoriach („Dobra handlowe")
 * i w liście ofert (dropdown wyboru surowca w negocjacjach).
 * Czysto prezentacyjne: NIE zmienia `ilosc`, filtrów ofert ani kupna (game/diplomacy-goods.ts).
 * Q122=B (SALTFIX): Sól, Koń i Żelazo liczone i pokazywane jak towary sztukowe — „×N" z
 * rzeczywistą ilością, także „×0". Jedna reguła dla wszystkich surowców z liczonym zapasem.
 */
import { formatTradeGoodDisplayLabel, type TradeGoodEntry } from '../game/diplomacy-goods';

/**
 * Etykieta pozycji ofert (dropdown surowca) — ta sama prezentacja co w kategoriach
 * „Dobra handlowe": formatTradeGoodDisplayLabel (nazwa + „×N", także „×0").
 */
export function priceableGoodOptionLabel(g: TradeGoodEntry): string {
  return formatTradeGoodDisplayLabel(g);
}
