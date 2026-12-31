//! Battle sounds for `main` (topic D2-81, round 3).
//!
//! The web plays a battle sound where it makes the scene call (`gra/src/battle/battleScene.ts`
//! @07d2fbd72, synthesized in `frontend-v2/src/battlePanels/battleAudio.ts`). The playback of the
//! port records the same moments as [`SceneCall`]s, in order. This module turns the calls that
//! are new since the last look into [`BattleAudioEvent`]s; the loop sends them to `main`
//! ([`BATTLE_AUDIO_EVENT`]), which owns the AudioContext of the battle
//! (`frontend-v2/src/controller/battleAudio.ts`).
//!
//! The mapping, by call (web line in brackets):
//! - [`SceneCall::LungeStart`]: melee clash `_sfxMelee` (`:8812`, a blow that is not ranged), not
//!   at the start of the lunge but when the blow connects, `BLOW_HIT_T` later (`:9122-9124`); a
//!   blow that is still in the air when the battle ends makes no sound (`:9118`). The counter of
//!   the same frame (`:9141`) is cut by the 40 ms cap of `_sfxMelee` (`:11046`), so one call per
//!   lunge is heard (at speed 16 and more the web may draw a second chance for it; the playback
//!   has no call for a counter).
//! - [`SceneCall::UnitProjectile`], [`SceneCall::TowerProjectile`]: `_sfxShot` at the launch
//!   (`:9220`, `:4260`).
//! - [`SceneCall::KillUnit`] with `removed: true`: `_sfxDeath` in `_startFade` (`:9933`). A call
//!   with `removed: false` is the guard `ru.removed` of `_startFade` (`:9928`): no sound.
//! - [`SceneCall::RoutSfx`]: `_sfxRout` in `_startRout` (`:9801`), outside clone planning in the
//!   web; the port has no clone planning, so every rout plays it.
//! - [`SceneCall::RamStart`]: `_sfxRamImpact` when the ram swings (`:7324`).
//! - [`SceneCall::WallHit`]: `_sfxCatapultImpact` when the stone lands (`:7598`).
//! - [`SceneCall::Finished`]: `_sfxVictory` in `_showEndScreen` (`:10673`).
//!
//! A launch of a boulder ([`SceneCall::BoulderLaunch`]) has no sound in the web.

use civ_renderer::battle::dynamics::BLOW_HIT_T;
use civ_renderer::battle::playback::SceneCall;
use serde::Serialize;

/// Event for the `main` window; payload [`BattleAudioEvent`].
pub const BATTLE_AUDIO_EVENT: &str = "map3d://battle-audio";

/// One sound of the battle, by the name the front uses.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Sound {
    Melee,
    Shot,
    Death,
    Rout,
    Victory,
    RamImpact,
    CatapultImpact,
}

/// A sound of the battle; `speed_mul` is the speed of the battle at the call (the web thins the
/// sounds at speed 16 and more).
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SoundPlay {
    pub sound: Sound,
    pub speed_mul: f64,
}

/// What `main` hears from the battle: a sound, or the M key of the map window
/// (`battleScene.ts:10936`; the M key of `main` is read there).
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum BattleAudioEvent {
    Sound(SoundPlay),
    Mute,
    /// A press of the mouse or of a key in the map window or on the panels of the battle
    /// (`_onAudioGesture`, `battleScene.ts:10991`): `main` makes the context and starts the bed.
    Gesture,
}

/// The `pointerdown` or `keydown` of the web battle (`battleScene.ts:3523-3524`).
#[must_use]
pub const fn is_gesture(input: &super::camera::WindowInput) -> bool {
    use super::camera::WindowInput;
    matches!(
        input,
        WindowInput::MouseDown { .. }
            | WindowInput::ButtonDown { .. }
            | WindowInput::KeyDown { .. }
            | WindowInput::CodeDown { .. }
            | WindowInput::BattleKey { .. }
    )
}

/// The sound of a scene call, if the web plays one for it.
#[must_use]
pub const fn sound_of(call: &SceneCall) -> Option<Sound> {
    match call {
        SceneCall::LungeStart { .. } => Some(Sound::Melee),
        SceneCall::UnitProjectile { .. } | SceneCall::TowerProjectile { .. } => Some(Sound::Shot),
        SceneCall::KillUnit { removed: true, .. } => Some(Sound::Death),
        SceneCall::RoutSfx { .. } => Some(Sound::Rout),
        SceneCall::RamStart { .. } => Some(Sound::RamImpact),
        SceneCall::WallHit { .. } => Some(Sound::CatapultImpact),
        SceneCall::Finished { .. } => Some(Sound::Victory),
        _ => None,
    }
}

/// What was already heard of the calls of one battle.
#[derive(Debug, Default)]
pub struct Heard {
    /// Calls already looked at.
    seen: usize,
    /// `vNow` at which each melee blow still in the air connects.
    blows: Vec<f64>,
}

/// The sounds due at `v_now`: first the melee blows that have connected, then those of the calls
/// that are new since the last look, in order; `heard` then counts all the calls as heard.
#[must_use]
pub fn take_new(
    calls: &[SceneCall],
    heard: &mut Heard,
    v_now: f64,
    speed_mul: f64,
) -> Vec<BattleAudioEvent> {
    let fresh = calls.get(heard.seen..).unwrap_or(&[]);
    heard.seen = calls.len();
    let mut sounds = Vec::new();
    for call in fresh {
        match *call {
            SceneCall::LungeStart { t0, .. } => heard.blows.push(t0 + BLOW_HIT_T),
            SceneCall::Finished { t0 } => {
                // `if (this.finished ...) return` of `stepAnim` (`:9118`).
                heard.blows.retain(|due| *due <= t0);
                sounds.extend(sound_of(call));
            }
            _ => sounds.extend(sound_of(call)),
        }
    }
    let in_air = heard.blows.len();
    heard.blows.retain(|due| *due > v_now);
    std::iter::repeat_n(Sound::Melee, in_air - heard.blows.len())
        .chain(sounds)
        .map(|sound| BattleAudioEvent::Sound(SoundPlay { sound, speed_mul }))
        .collect()
}

/// The M key of a battle that arrives from the map window (`battleScene.ts:10937`): the key
/// alone; Ctrl, Meta and Alt are dropped by `input.js`, and a key repeat by it as well.
#[must_use]
pub fn is_mute_key(input: &super::camera::WindowInput) -> bool {
    matches!(
        input,
        super::camera::WindowInput::BattleKey { key, .. } if key == "m" || key == "M"
    )
}

#[cfg(test)]
mod tests {
    use super::super::camera::WindowInput;
    use super::*;
    use civ_renderer::battle::dynamics::ProjectileKind;
    use civ_view_model::ids::UnitId;

    fn fin() -> SceneCall {
        SceneCall::Finished { t0: 0.0 }
    }

    #[test]
    fn each_web_sound_has_its_call() {
        let id = UnitId::try_new(7).expect("unit id");
        let calls = [
            (
                SceneCall::LungeStart {
                    attacker: id,
                    target: id,
                    t0: 0.0,
                },
                Some(Sound::Melee),
            ),
            (
                SceneCall::UnitProjectile {
                    attacker: id,
                    target: id,
                    kind: ProjectileKind::Arrow,
                    t0: 0.0,
                },
                Some(Sound::Shot),
            ),
            (
                SceneCall::KillUnit { id, removed: true },
                Some(Sound::Death),
            ),
            (SceneCall::KillUnit { id, removed: false }, None),
            (SceneCall::RoutSfx { id }, Some(Sound::Rout)),
            (SceneCall::RamStart { id, t0: 0.0 }, Some(Sound::RamImpact)),
            (fin(), Some(Sound::Victory)),
            (SceneCall::Ui { t0: 0.0 }, None),
        ];
        for (call, want) in calls {
            assert_eq!(sound_of(&call), want, "{call:?}");
        }
    }

    #[test]
    fn new_calls_are_heard_once_and_in_order() {
        let calls = vec![SceneCall::Ui { t0: 0.0 }, fin()];
        let mut heard = Heard::default();
        let first = take_new(&calls, &mut heard, 0.0, 4.0);
        assert_eq!(
            first,
            [BattleAudioEvent::Sound(SoundPlay {
                sound: Sound::Victory,
                speed_mul: 4.0,
            })]
        );
        assert_eq!(heard.seen, 2);
        assert!(take_new(&calls, &mut heard, 0.0, 4.0).is_empty());
    }

    #[test]
    fn a_blow_cut_off_by_the_end_of_the_battle_is_silent() {
        let id = UnitId::try_new(7).expect("unit id");
        let blow = |t0| SceneCall::LungeStart {
            attacker: id,
            target: id,
            t0,
        };
        // The first blow connects before the end, the second would connect after it.
        let calls = [blow(0.0), blow(100.0), SceneCall::Finished { t0: 200.0 }];
        let mut heard = Heard::default();
        let play = |sound| {
            BattleAudioEvent::Sound(SoundPlay {
                sound,
                speed_mul: 1.0,
            })
        };
        assert_eq!(
            take_new(&calls, &mut heard, 1000.0, 1.0),
            [play(Sound::Melee), play(Sound::Victory)]
        );
        assert!(take_new(&calls, &mut heard, 2000.0, 1.0).is_empty());
    }

    #[test]
    fn mute_is_the_key_m_of_either_case_only() {
        let key = |k: &str| WindowInput::BattleKey {
            key: k.into(),
            code: String::new(),
        };
        assert!(is_mute_key(&key("m")));
        assert!(is_mute_key(&key("M")));
        assert!(!is_mute_key(&key("v")));
        assert!(!is_mute_key(&WindowInput::KeyDown { key: "m".into() }));
    }
}
