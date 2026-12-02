mod probe {
include!("pin_probe.rs");

pub fn run() {
    use civ_engine::domain::siege_battle_session::SessionPhase;
    use civ_engine::domain::siege_tactics_actions::BattleAction;
    let doc = vectors();
    let v = doc["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .find(|v| v["name"] == "rt_mur_machiny_wylom")
        .expect("wektor rt_mur_machiny_wylom");
    let data = pin_session_data();
    let mut session = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
    let mut actions = Vec::new();
    while session.phase() != SessionPhase::Finished {
        let report = session.step(16.0).unwrap();
        actions.extend(report.actions);
    }
    println!("producer pin={} scenario={} phase={:?} rolls={}", PIN, v["name"], session.phase(), session.battle_loop().env.body.rolls.drawn);
    for rec in &session.battle_loop().env.body.blows {
        println!("BLOW attacker={:?} target={:?} missed={} hit_pct={} roll={} dmg={} hp_after={} arc={:?}", rec.attacker, rec.target, rec.missed, rec.hit_pct, rec.roll, rec.dmg, rec.def_hp_after, rec.hit_arc);
    }
    for action in actions {
        match action.action {
            BattleAction::Shot { attacker, target, land_at } => println!("SHOT t0={} attacker={:?} target={:?} land_at={}", action.t0, attacker, target, land_at),
            BattleAction::Damage { target, dmg } => println!("DAMAGE t0={} target={:?} dmg={}", action.t0, target, dmg),
            _ => {}
        }
    }
}
}

fn main() { probe::run(); }
