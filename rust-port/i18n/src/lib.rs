//! Localization infrastructure: Fluent catalogs (`locales/<lang>/*.ftl`) embedded
//! with `include_str!`, language negotiation with an English fallback.
//!
//! A missing key renders as `[key]` and is logged (never panics).

use fluent_bundle::concurrent::FluentBundle;
use fluent_bundle::{FluentArgs, FluentResource, FluentValue};
use fluent_langneg::{negotiate_languages, NegotiationStrategy};
use unic_langid::LanguageIdentifier;

/// Fallback language, always available.
pub const FALLBACK_LANG: &str = "en";
/// Languages shipped with the build.
pub const SUPPORTED_LANGS: [&str; 2] = ["pl", "en"];

/// Catalog files per language: `(file name, contents)`.
pub fn catalog_files(lang: &str) -> &'static [(&'static str, &'static str)] {
    match lang {
        "pl" => &[
            ("common.ftl", include_str!("../../../locales/pl/common.ftl")),
            ("menu.ftl", include_str!("../../../locales/pl/menu.ftl")),
        ],
        "en" => &[
            ("common.ftl", include_str!("../../../locales/en/common.ftl")),
            ("menu.ftl", include_str!("../../../locales/en/menu.ftl")),
        ],
        _ => &[],
    }
}

/// A message argument.
#[derive(Debug, Clone, PartialEq)]
pub enum Arg<'a> {
    Str(&'a str),
    Num(f64),
}

fn build_bundle(lang: &str) -> FluentBundle<FluentResource> {
    let id: LanguageIdentifier = lang.parse().unwrap_or_default();
    let mut bundle = FluentBundle::new_concurrent(vec![id]);
    // Plain text output (no Unicode isolation marks around placeables).
    bundle.set_use_isolating(false);
    for (name, src) in catalog_files(lang) {
        match FluentResource::try_new((*src).to_string()) {
            Ok(res) => {
                if let Err(errs) = bundle.add_resource(res) {
                    log::error!("i18n: duplicate ids in {lang}/{name}: {errs:?}");
                }
            }
            Err((res, errs)) => {
                log::error!("i18n: parse errors in {lang}/{name}: {errs:?}");
                let _ = bundle.add_resource(res);
            }
        }
    }
    bundle
}

/// Resolves the best supported language for `requested` (e.g. `"pl-PL"`, `"de"`),
/// falling back to [`FALLBACK_LANG`].
pub fn negotiate(requested: &str) -> &'static str {
    // fluent-langneg 0.14 uses its own (icu_locid) identifier type.
    use fluent_langneg::LanguageIdentifier as NegId;
    let req: Vec<NegId> = requested
        .split(',')
        .filter_map(|s| NegId::try_from_bytes(s.trim().as_bytes()).ok())
        .collect();
    let available: Vec<NegId> = SUPPORTED_LANGS
        .iter()
        .filter_map(|s| NegId::try_from_bytes(s.as_bytes()).ok())
        .collect();
    let default = NegId::try_from_bytes(FALLBACK_LANG.as_bytes()).expect("valid fallback tag");
    let picked = negotiate_languages(
        &req,
        &available,
        Some(&default),
        NegotiationStrategy::Filtering,
    );
    picked
        .first()
        .and_then(|l| SUPPORTED_LANGS.iter().find(|s| l.language.as_str() == **s))
        .copied()
        .unwrap_or(FALLBACK_LANG)
}

/// Translates keys for one negotiated language, falling back to English.
pub struct Localizer {
    lang: &'static str,
    primary: FluentBundle<FluentResource>,
    fallback: FluentBundle<FluentResource>,
}

impl Localizer {
    /// Creates a localizer for `lang` (negotiated; unknown tags fall back to EN).
    pub fn new(lang: &str) -> Self {
        let lang = negotiate(lang);
        Self {
            lang,
            primary: build_bundle(lang),
            fallback: build_bundle(FALLBACK_LANG),
        }
    }

    /// Negotiated language code (`"pl"` or `"en"`).
    pub fn lang(&self) -> &'static str {
        self.lang
    }

    /// Translates `key` with `args`. Missing key: tries EN, then returns `[key]` and logs.
    pub fn t(&self, key: &str, args: &[(&str, Arg)]) -> String {
        let mut fa = FluentArgs::new();
        for (name, a) in args {
            match a {
                Arg::Str(s) => fa.set(*name, FluentValue::from(*s)),
                Arg::Num(n) => fa.set(*name, FluentValue::from(*n)),
            }
        }
        for (bundle, is_fallback) in [(&self.primary, false), (&self.fallback, true)] {
            if let Some(pattern) = bundle.get_message(key).and_then(|m| m.value()) {
                let mut errs = vec![];
                let out = bundle.format_pattern(pattern, Some(&fa), &mut errs);
                if !errs.is_empty() {
                    log::warn!("i18n: format errors for '{key}': {errs:?}");
                }
                if is_fallback {
                    log::warn!("i18n: key '{key}' missing in '{}', used EN", self.lang);
                }
                return out.into_owned();
            }
        }
        log::warn!("i18n: missing key '{key}' (lang '{}')", self.lang);
        format!("[{key}]")
    }
}

/// All message ids of a language's catalog (for parity checks).
pub fn message_ids(lang: &str) -> Vec<String> {
    let mut ids = Vec::new();
    for (_, src) in catalog_files(lang) {
        let res = match FluentResource::try_new((*src).to_string()) {
            Ok(r) | Err((r, _)) => r,
        };
        {
            for entry in res.entries() {
                if let fluent_syntax::ast::Entry::Message(m) = entry {
                    ids.push(m.id.name.to_string());
                }
            }
        }
    }
    ids.sort();
    ids
}
