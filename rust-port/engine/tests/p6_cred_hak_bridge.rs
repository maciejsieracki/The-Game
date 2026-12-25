//! R-RUSTPORT-P6-CRED-HAK-WYPOWIEDZENIE-IMPL-Q1: komenda `declare_war` w kontrakcie mostu (`bridge.rs`).
//! Komenda jest addytywna (tag `kind = "declare_war"`). Od R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 oba
//! adaptery wykonuja ja na sesji (mock jak produkcja); bez sesji mock odrzuca jawnie, bez cichego no-op.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{
    BridgeErrorCode, BridgeRefusal, CivEngineAdapter, EngineCommand, EnginePort, MockEngineAdapter,
    StartGameParams,
};
use serde_json::json;

fn declare_cmd() -> EngineCommand {
    EngineCommand::DeclareWar {
        declarer: 1,
        target: 2,
    }
}

#[test]
fn declare_war_serializuje_sie_jak_pozostale_komendy() {
    let value = serde_json::to_value(declare_cmd()).expect("serializacja");
    assert_eq!(
        value,
        json!({"kind": "declare_war", "declarer": 1, "target": 2})
    );
    let back: EngineCommand = serde_json::from_value(value).expect("deserializacja");
    assert_eq!(back, declare_cmd());
}

/// R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: wiring enabled. The default session has no contact with
/// owner 2 (web `pre_contact`), so the refusal is explicit and carries the machine code `no_contact`.
/// (Earlier this test pinned the refusal without wiring; the change is intended, see the report.)
#[test]
fn civ_engine_adapter_odrzuca_declare_war_bez_kontaktu_z_kodem() {
    let mut adapter = CivEngineAdapter::default();
    let err = adapter
        .execute(declare_cmd())
        .expect_err("declare_war bez kontaktu musi byc odrzucone");
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
    assert!(err.message.contains("declare_war"), "{}", err.message);
    assert_eq!(err.refusal, Some(BridgeRefusal::NoContact));
}

#[test]
fn mock_adapter_bez_sesji_odrzuca_declare_war_i_rejestruje_wywolanie() {
    // The mock has no game session (`game: None`), so there is nothing to declare on: explicit refusal, state unchanged.
    let mut adapter = MockEngineAdapter::default();
    let before = adapter.state().clone();
    let err = adapter
        .execute(declare_cmd())
        .expect_err("mock bez sesji odrzuca declare_war");
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
    assert_eq!(adapter.calls(), &[declare_cmd()]);
    assert_eq!(
        adapter.state(),
        &before,
        "brak zmiany stanu przy odrzuceniu"
    );
}

#[test]
fn mock_adapter_z_sesja_zwraca_ten_sam_kod_odmowy_co_produkcja() {
    // Zarzut obrony r2 (6): mock podpiety jak `CivEngineAdapter`. Ta sama odmowa `no_contact` z kodem maszynowym
    // (web `pre_contact`, main.ts:13158-13165) and state unchanged.
    let create = EngineCommand::CreateSession {
        params: StartGameParams::default(),
    };
    let mut civ = CivEngineAdapter::default();
    let mut mock = MockEngineAdapter::default();
    mock.execute(create).expect("mock create");
    let before = mock.state().clone();
    let civ_err = civ
        .execute(declare_cmd())
        .expect_err("produkcja bez kontaktu odrzuca");
    let mock_err = mock
        .execute(declare_cmd())
        .expect_err("mock z sesja bez kontaktu odrzuca");
    assert_eq!(mock_err.code, civ_err.code);
    assert_eq!(mock_err.refusal, Some(BridgeRefusal::NoContact));
    assert_eq!(mock_err.refusal, civ_err.refusal);
    assert_eq!(mock.state(), &before, "brak zmiany stanu przy odmowie");
}
