use civ_i18n::{message_ids, negotiate, Arg, Localizer};

#[test]
fn polish_menu_matches_web_pin() {
    let l = Localizer::new("pl");
    assert_eq!(l.lang(), "pl");
    assert_eq!(l.t("menu-play", &[]), "Rozpocznij grę");
    assert_eq!(l.t("menu-settings", &[]), "Ustawienia");
    assert_eq!(l.t("menu-quit", &[]), "Wyjdź");
}

#[test]
fn english_menu() {
    let l = Localizer::new("en");
    assert_eq!(l.t("menu-play", &[]), "Start game");
    assert_eq!(l.t("menu-quit", &[]), "Quit");
}

#[test]
fn negotiation_and_fallback_to_en() {
    assert_eq!(negotiate("pl-PL"), "pl");
    assert_eq!(negotiate("de-DE, fr"), "en");
    assert_eq!(negotiate("de, pl"), "pl");
    assert_eq!(negotiate("garbage!!"), "en");
    assert_eq!(Localizer::new("de").t("menu-settings", &[]), "Settings");
}

#[test]
fn missing_key_renders_bracketed() {
    let l = Localizer::new("pl");
    assert_eq!(l.t("no-such-key", &[]), "[no-such-key]");
}

#[test]
fn arguments_and_plurals() {
    let pl = Localizer::new("pl");
    assert_eq!(pl.t("turn-counter", &[("turn", Arg::Num(7.0))]), "Tura 7");
    assert_eq!(
        pl.t("units-count", &[("count", Arg::Num(1.0))]),
        "1 jednostka"
    );
    assert_eq!(
        pl.t("units-count", &[("count", Arg::Num(3.0))]),
        "3 jednostki"
    );
    assert_eq!(
        pl.t("units-count", &[("count", Arg::Num(5.0))]),
        "5 jednostek"
    );
    let en = Localizer::new("en");
    assert_eq!(en.t("units-count", &[("count", Arg::Num(1.0))]), "1 unit");
    assert_eq!(en.t("units-count", &[("count", Arg::Num(2.0))]), "2 units");
}

#[test]
fn key_parity_pl_en() {
    let pl = message_ids("pl");
    let en = message_ids("en");
    assert!(!pl.is_empty());
    assert_eq!(pl, en, "every key must exist in both pl and en");
}
