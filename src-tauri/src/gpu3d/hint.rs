//! Short messages over the map of the 3D window
//! (R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230; web `showHintMessage`,
//! `main.ts:17268-17326` @07d2fbd72).
//!
//! A click which the web answers with a message alone gives a [`Hint`] here
//! ([`super::map_click`]). It goes to the window over the 3D window which
//! already shows the panels of a battle ([`super::panel_window`]): [`Overlay`]
//! joins the two into one state, the page
//! (`frontend-v2/src/battlePanels/mapHint.ts`) draws the message like
//! `#civ-hint-toast`, gives it no mouse and hides it after [`Hint::ms`]. The
//! texts are in `locales/*/map-hint.ftl`.

use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, PoisonError};

use civ_engine::data::derived::ruch_jednostek_params;
use civ_engine::domain::pathfinding::ruch_jednostek::OWN_UNIT_IN_REACH_DETAIL;
use civ_engine::domain::playable_movement::{
    stack_limit_block_message, MARCH_FOREIGN_CITY_HINT, MARCH_NO_ROUTE_HINT,
};
use civ_engine::domain::save_migrations::ARMY_STACK_LIMIT;
use civ_engine::domain::unit_health::VETERAN_BONUS_FRAC;
use serde::Serialize;
use serde_json::{Map, Value};

/// How the engine starts its status of a march which does not move.
const STOPPED_PREFIX: &str = "Marsz przerwany: "; // i18n-allow: text of the engine status

/// One message of the map: the key of the text, its values and how long it
/// stays, as in the call of the web.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Hint {
    pub key: &'static str,
    pub args: Map<String, Value>,
    pub ms: u64,
}

impl Hint {
    fn new(key: &'static str, ms: u64) -> Self {
        Self {
            key,
            args: Map::new(),
            ms,
        }
    }

    fn with(mut self, name: &str, value: impl Into<Value>) -> Self {
        self.args.insert(name.to_owned(), value.into());
        self
    }

    /// A click off the map while the first city is placed (`main.ts:32387`).
    #[must_use]
    pub fn found_off_map() -> Self {
        Self::new("mh-found-off-map", 2500)
    }

    /// `handleFoundCityMapClick` refused (`main.ts:16447`), with the reason of
    /// `canFoundPlayerCityAt`.
    #[must_use]
    pub fn found_refused(reason: FoundRefusal) -> Self {
        let key = match reason {
            FoundRefusal::OutOfMap => "mh-found-out-of-map",
            FoundRefusal::Sea => "mh-found-sea",
            FoundRefusal::Mountains => "mh-found-mountains",
            FoundRefusal::TooClose => "mh-found-too-close",
            FoundRefusal::OutsideStart => "mh-found-outside-start",
        };
        Self::new(key, 2500)
    }

    /// The engine refused to found the first city.
    #[must_use]
    pub fn of_founding(message: &str) -> Option<Self> {
        use FoundRefusal::{Mountains, OutOfMap, Sea, TooClose};
        let reasons = [
            ("Poza mapą", OutOfMap), // i18n-allow: reason of the engine
            ("Nie można założyć miasta na morzu", Sea), // i18n-allow: reason of the engine
            ("Nie można założyć miasta w górach", Mountains), // i18n-allow: reason of the engine
            ("Zbyt blisko innego miasta", TooClose), // i18n-allow: reason of the engine
        ];
        let found = reasons.iter().find(|(text, _)| message.ends_with(text));
        found.map(|&(_, reason)| Self::found_refused(reason))
    }

    /// A refusal of `planMarchTo` which the engine command makes
    /// (`main.ts:31267-31283`); other refusals have no message.
    #[must_use]
    pub fn of_march(message: &str) -> Option<Self> {
        if message == MARCH_NO_ROUTE_HINT {
            return Some(Self::new("mh-march-no-route", 3500));
        }
        if message == MARCH_FOREIGN_CITY_HINT {
            return Some(Self::new("mh-march-foreign-city", 3800));
        }
        (message == stack_limit_block_message(ARMY_STACK_LIMIT))
            .then(|| Self::new("mh-stack-limit", 3800).with("limit", ARMY_STACK_LIMIT))
    }

    /// The status of an accepted order whose march did not move
    /// (`executeMarchSegmentForUnit`, `main.ts:31512-31523`).
    ///
    /// The fog prefix of the web (`main.ts:31469-31470`) is not handled on
    /// purpose: the engine never sets a fog stop (`fog_limited` stays `None`,
    /// `apply_fog_to_path_plan` is the identity), so that status never comes.
    /// See `tabela-podpowiedzi.md`, the table of the stops.
    #[must_use]
    pub fn of_march_stop(status: &str) -> Option<Self> {
        let detail = status.strip_prefix(STOPPED_PREFIX)?;
        let texts = &ruch_jednostek_params().marsz.teksty;
        if detail == stack_limit_block_message(ARMY_STACK_LIMIT) {
            let hint = Self::new("mh-march-stopped-stack-limit", 3800);
            return Some(hint.with("limit", ARMY_STACK_LIMIT));
        }
        let key = if detail == texts.brak_trasy {
            "mh-march-no-route"
        } else if detail == texts.obce_miasto {
            "mh-march-stopped-foreign-city"
        } else if detail == OWN_UNIT_IN_REACH_DETAIL {
            "mh-march-stopped-own-unit"
        } else {
            // No movement left, and the web fallback without a detail.
            "mh-march-stopped-no-movement"
        };
        Some(Self::new(key, 3500))
    }

    /// The unit besieges a city (`main.ts:31231-31238`); `None` = the city is
    /// not in the state (the web names it by a default word then).
    #[must_use]
    pub fn unit_besieges(city: Option<&str>) -> Self {
        match city {
            Some(city) => Self::new("mh-unit-besieges", 4000).with("city", city),
            None => Self::new("mh-unit-besieges-unnamed", 4000),
        }
    }

    /// The target of a march is in the fog (`main.ts:31248-31251`, `:32693`).
    #[must_use]
    pub fn target_hidden() -> Self {
        Self::new("mh-target-hidden", 3500)
    }

    /// A foreign city out of sight (`main.ts:32542`).
    #[must_use]
    pub fn city_hidden(city: &str) -> Self {
        Self::new("mh-city-hidden", 3500).with("city", city)
    }

    /// No march to a city, or next to it (`main.ts:32575`, `:32603`).
    #[must_use]
    pub fn no_route_to_city(city: &str) -> Self {
        Self::new("mh-city-no-route", 3500).with("city", city)
    }

    /// A foreign unit with no movement left (`main.ts:32691`).
    #[must_use]
    pub fn no_movement() -> Self {
        Self::new("mh-no-movement", 3500)
    }

    /// No march to a foreign unit (`main.ts:32697`, `:32701`).
    #[must_use]
    pub fn no_route_to_enemy() -> Self {
        Self::new("mh-enemy-no-route", 3500)
    }
}

/// The tooltip of the veteran stars under the cursor (`veteranBadgeTip`,
/// `main.ts:2141-2163`, text of `veteranStarsTooltipText`, `veteran.ts:189-205`
/// @07d2fbd72): the key of the level name, the percent of the bonus and the
/// cursor in CSS px.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct VeteranTip {
    pub level: &'static str,
    pub pct: u32,
    pub x: f64,
    pub y: f64,
}

impl VeteranTip {
    /// The tooltip of a unit with `stars` veteran stars at the cursor; `None`
    /// without a star (the web text is empty then).
    #[must_use]
    pub fn new(stars: u8, (x, y): (f64, f64)) -> Option<Self> {
        let stars = usize::from(stars.min(3));
        let level = match stars {
            0 => return None,
            3 => "veteran-level-weteran",
            _ => "veteran-level-doswiadczony",
        };
        // `Math.round(veteranBonusFracForWins(wins) * 100)`.
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let pct = (VETERAN_BONUS_FRAC[stars] * 100.0).round() as u32;
        Some(Self { level, pct, x, y })
    }
}

/// Why the first city cannot be founded here (`canFoundPlayerCityAt`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FoundRefusal {
    OutOfMap,
    Sea,
    Mountains,
    TooClose,
    OutsideStart,
}

/// Every message gets its own number, so the page starts its time again when
/// the same text comes twice.
static NEXT: AtomicU64 = AtomicU64::new(1);

/// Keys of the panels of a battle which a state without them sets to `null`,
/// also before the first battle: the page would otherwise keep the old ones.
const BATTLE_KEYS: [&str; 3] = ["siege", "battle", "tempo"];

/// What the window over the 3D window shows: the panels of a battle and the
/// last message.
#[derive(Debug, Clone, Default)]
pub struct Overlay(Arc<Mutex<Layers>>);

#[derive(Debug, Default)]
struct Layers {
    panels: Option<Value>,
    /// The keys the panels have had.
    keys: Vec<String>,
    hint: Option<Value>,
    /// A message was shown: from now on a state says whether one is.
    hinted: bool,
    tip: Option<Value>,
    /// A veteran tooltip was shown: from now on a state says whether one is.
    tipped: bool,
}

impl Layers {
    fn state(&self) -> Option<Value> {
        let hint = self.hint.clone().unwrap_or(Value::Null);
        let mut state = match &self.panels {
            Some(panels) => panels.clone(),
            None => {
                if self.hint.is_none() && !self.tipped {
                    return None;
                }
                let keys = BATTLE_KEYS.into_iter();
                let keys = keys.chain(self.keys.iter().map(String::as_str));
                Value::Object(keys.map(|k| (k.to_owned(), Value::Null)).collect())
            }
        };
        if let Some(object) = state.as_object_mut().filter(|_| self.hinted) {
            object.insert("hint".to_owned(), hint);
        }
        if let Some(object) = state.as_object_mut().filter(|_| self.tipped) {
            let tip = self.tip.clone().unwrap_or(Value::Null);
            object.insert("veteranTip".to_owned(), tip);
        }
        Some(state)
    }
}

impl Overlay {
    fn change(&self, f: impl FnOnce(&mut Layers)) -> Option<Value> {
        let mut layers = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        f(&mut layers);
        layers.state()
    }

    /// New panels of a battle (`None` = none); the value is the state for
    /// [`super::panel_window::update`]. A battle covers the map and its
    /// message (web: `z-index` 320 under the scene).
    pub fn panels(&self, panels: Option<Value>) -> Option<Value> {
        self.change(|layers| {
            if let Some(object) = panels.as_ref().and_then(Value::as_object) {
                layers.hint = None;
                layers.tip = None;
                layers.keys = object.keys().cloned().collect();
            }
            layers.panels = panels;
        })
    }

    /// The tooltip of the veteran stars under the cursor, or none.
    pub fn tip(&self, tip: Option<&VeteranTip>) -> Option<Value> {
        let shown = tip.map(|tip| serde_json::json!(tip));
        self.change(|layers| {
            layers.tipped |= shown.is_some();
            layers.tip = shown;
        })
    }

    /// A new message, in place of the last one.
    pub fn hint(&self, hint: &Hint) -> Option<Value> {
        let mut shown = serde_json::json!(hint);
        shown["id"] = NEXT.fetch_add(1, Ordering::Relaxed).into();
        self.change(|layers| {
            layers.hint = Some(shown);
            layers.hinted = true;
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn without_id(mut state: Value) -> (Value, u64) {
        let id = state["hint"].as_object_mut().and_then(|h| h.remove("id"));
        let id = id.and_then(|id| id.as_u64()).expect("id");
        (state, id)
    }

    #[test]
    fn a_message_replaces_the_last_one_and_a_battle_covers_it() {
        let overlay = Overlay::default();
        assert_eq!(overlay.panels(None), None, "nothing to show");
        let battle = json!({ "siege": null, "battle": 1, "tempo": 2, "field": 3 });
        assert_eq!(
            overlay.panels(Some(battle.clone())),
            Some(battle.clone()),
            "as before the first message"
        );
        assert_eq!(overlay.panels(None), None);

        let first = overlay.hint(&Hint::target_hidden()).expect("state");
        let (first, a) = without_id(first);
        let want = json!({
            "siege": null, "battle": null, "tempo": null, "field": null,
            "hint": { "key": "mh-target-hidden", "args": {}, "ms": 3500 }
        });
        assert_eq!(first, want);
        let second = overlay.hint(&Hint::target_hidden()).expect("state");
        assert!(without_id(second).1 > a, "the same text is a new message");

        let covered = overlay.panels(Some(battle.clone())).expect("state");
        assert_eq!(covered["hint"], Value::Null, "the battle covers it");
        assert_eq!(covered["battle"], 1);
        assert_eq!(overlay.panels(None), None, "and it does not come back");
    }

    #[test]
    fn the_veteran_tooltip_is_the_web_level_and_bonus() {
        let tip = |stars| VeteranTip::new(stars, (1.0, 2.0)).map(|t| (t.level, t.pct));
        assert_eq!(tip(0), None);
        assert_eq!(tip(1), Some(("veteran-level-doswiadczony", 10)));
        assert_eq!(tip(2), Some(("veteran-level-doswiadczony", 15)));
        assert_eq!(tip(3), Some(("veteran-level-weteran", 20)));
    }

    #[test]
    fn a_veteran_tooltip_comes_and_goes_and_a_battle_covers_it() {
        let overlay = Overlay::default();
        assert_eq!(overlay.tip(None), None, "nothing to show");
        let shown = VeteranTip::new(3, (5.0, 6.0)).expect("tip");
        let state = overlay.tip(Some(&shown)).expect("state");
        assert_eq!(state["veteranTip"]["level"], "veteran-level-weteran");
        assert_eq!(state["battle"], Value::Null);
        let gone = overlay.tip(None).expect("the page is told it went");
        assert_eq!(gone["veteranTip"], Value::Null);
        overlay.tip(Some(&shown));
        let battle = json!({ "siege": null, "battle": 1, "tempo": 2 });
        let covered = overlay.panels(Some(battle)).expect("state");
        assert_eq!(covered["veteranTip"], Value::Null);
    }

    #[test]
    fn texts_of_the_engine_give_the_messages_of_the_web() {
        let key = |hint: Option<Hint>| hint.map(|h| (h.key, h.ms));
        let march = |m: &str| key(Hint::of_march(m));
        assert_eq!(
            march(MARCH_NO_ROUTE_HINT),
            Some(("mh-march-no-route", 3500))
        );
        assert_eq!(
            march(MARCH_FOREIGN_CITY_HINT),
            Some(("mh-march-foreign-city", 3800))
        );
        assert_eq!(
            march(&stack_limit_block_message(ARMY_STACK_LIMIT)),
            Some(("mh-stack-limit", 3800))
        );
        assert_eq!(march("unit 7 does not exist"), None);

        let texts = &ruch_jednostek_params().marsz.teksty;
        let stop = |detail: &str| key(Hint::of_march_stop(&format!("{STOPPED_PREFIX}{detail}")));
        for (detail, want) in [
            (texts.brak_trasy.as_str(), "mh-march-no-route"),
            (&texts.brak_ruchu, "mh-march-stopped-no-movement"),
            (&texts.obce_miasto, "mh-march-stopped-foreign-city"),
            (OWN_UNIT_IN_REACH_DETAIL, "mh-march-stopped-own-unit"),
        ] {
            assert_eq!(stop(detail), Some((want, 3500)), "{detail}");
        }
        assert_eq!(
            stop(&stack_limit_block_message(ARMY_STACK_LIMIT)),
            Some(("mh-march-stopped-stack-limit", 3800))
        );
        assert_eq!(Hint::of_march_stop("status of an order"), None);
    }
}
