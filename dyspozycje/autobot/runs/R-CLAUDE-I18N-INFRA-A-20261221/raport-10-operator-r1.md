STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-INFRA-A-20261221
GOAL: infrastruktura tlumaczen Fluent (crate civ-i18n + locales pl/en), engine bez zaleznosci
ZMIANY/COMMIT: 97dfd31afbc8f79b3a15f7b499712d9e43ee9d15 (claude-wip/i18n-a). Nowe: rust-port/i18n/{Cargo.toml,Cargo.lock,src/lib.rs,tests/i18n.rs}, locales/{pl,en}/{menu,common}.ftl. Brak workspace Cargo.toml (crate samodzielny jak engine/view-model) - wpis workspace nie dotyczy. engine/frontend/gra nietkniete.
 Uwaga: fluent-bundle 0.16 uzywa langneg 0.13, wiec langneg 0.14 uzywa wlasnego typu icu_locid; negocjacja przez fluent_langneg::LanguageIdentifier. Dodatkowe zaleznosci: fluent-syntax 0.12 (listing kluczy), log 0.4 (log braku klucza). Klucze menu: menu-play/settings/quit = "Rozpocznij gre"/"Ustawienia"/"Wyjdz" dosl. z gra/src/ui/mainMenu.ts pin 07d2fbd72 (web nie ma EN; EN = tlumaczenie robocze). Katalogi w repo-root locales/ przez include_str!("../../../locales/..").
TESTY: PRZED: crate nie istnial (0 testow). PO: cargo test --locked 6/6 OK (pl, en, negocjacja+fallback EN, brak klucza, argumenty+plural, parytet kluczy pl<->en); cargo fmt --check OK; cargo clippy --all-targets --locked -D warnings OK; git diff --check OK; grep i18n w engine/Cargo.toml = 0.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
