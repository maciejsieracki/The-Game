use super::diplomacy::{
    normalize_resource_quantity, quantity_resource_pn_with_catalog, CityResourceState, ValueCatalog,
};
use super::diplomacy_multiwar_peace::{PeaceAsset, PeaceAssetKind};
use super::PlayerId;

// Insertion order of WEB `HANDEL_SUROWCE_CENA_ROW` at pin 07d2fbd72.
const RESOURCE_KEYS_IN_WEB_ORDER: [&str; 15] = [
    "drewno",
    "glina",
    "kamien",
    "ruda",
    "ruda_zelaza",
    "ruda_cyny",
    "cegla",
    "sol",
    "kon",
    "ceramika",
    "braz",
    "zelazo",
    "stal",
    "zloto",
    "wegiel",
];

/// Monetary and quantity-resource assets from WEB `aiPeacePaymentAssets`.
/// `treasury` is the resolved balance of this owner, supplied after validating the treasury entry.
/// `cities` is the available typed snapshot with owners and stocks for the whole map.
pub fn liquid_peace_payment_assets(
    owner: PlayerId,
    treasury: f64,
    cities: &[CityResourceState],
    catalog: &ValueCatalog,
) -> Vec<PeaceAsset> {
    let mut assets = Vec::new();
    let gold = treasury.floor();
    if gold > 0.0 {
        assets.push(PeaceAsset {
            kind: PeaceAssetKind::Zloto,
            id: "zloto".to_owned(),
            amount: gold,
            // The pinned monetary scale is 1 PW per unit.
            pn: gold,
            forbidden: false,
        });
    }

    for id in RESOURCE_KEYS_IN_WEB_ORDER {
        if !catalog
            .resource_prices_per_block
            .get(id)
            .is_some_and(|price| price.is_finite() && *price > 0.0)
        {
            continue;
        }
        let stock = cities
            .iter()
            .filter(|city| city.owner_id == owner)
            .filter_map(|city| city.resources.get(id))
            .sum();
        let amount = normalize_resource_quantity(id, stock, None);
        if let Some(pn) =
            quantity_resource_pn_with_catalog(id, amount, catalog).filter(|pn| *pn > 0.0)
        {
            assets.push(PeaceAsset {
                kind: PeaceAssetKind::SurowiecIlosc,
                id: id.to_owned(),
                amount,
                pn,
                forbidden: false,
            });
        }
    }
    assets
}
