//! Lifecycle of the wgpu surface of the 3D window
//! (R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-B-20261221).
//!
//! Linux/GTK: a window built with `visible(false)` is not realized, so
//! `create_surface` fails with "the underlying handle is not available".
//! `window.show()` in tao 0.35 is asynchronous (a `WindowRequest::Visible`
//! handled by the event loop later), so showing the window inside `setup`
//! does not help (native pass #2). The surface is therefore created lazily on
//! the main thread once the window is shown and the event loop has run:
//! after `apply_view(3D)` (via `run_on_main_thread`) and on the first window
//! events of the shown window. Until then the phase is [`SurfacePhase::Pending`]
//! and the 3D view counts as available (the adapter was found in `setup`).
//! After [`MAX_ATTEMPTS`] failed attempts the phase is
//! [`SurfacePhase::Failed`]: 3D is unavailable and the game falls back to 2D.

/// Failed attempts on a shown window before giving up.
pub const MAX_ATTEMPTS: u32 = 12;

/// Where the surface stands.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SurfacePhase {
    /// Not created yet; `attempts` failed attempts on a shown window.
    Pending { attempts: u32 },
    /// Created; the render thread runs.
    Ready,
    /// Gave up; the 3D view is unavailable.
    Failed(String),
}

/// What the caller does after an attempt.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AttemptOutcome {
    /// Surface created: start the render thread.
    Created,
    /// Not yet (window not realized): try again on a later trigger.
    Retry,
    /// Out of attempts: hide the window and fall back to 2D.
    GiveUp(String),
}

impl Default for SurfacePhase {
    fn default() -> Self {
        Self::Pending { attempts: 0 }
    }
}

impl SurfacePhase {
    /// Whether an attempt makes sense now (pending and the window is shown).
    #[must_use]
    pub fn wants_attempt(&self, window_visible: bool) -> bool {
        window_visible && matches!(self, Self::Pending { .. })
    }

    /// Whether the 3D view may be offered (not given up).
    #[must_use]
    pub fn is_available(&self) -> bool {
        !matches!(self, Self::Failed(_))
    }

    /// The render thread gave up: no 3D view in this session.
    pub fn fail(&mut self, reason: String) {
        *self = Self::Failed(reason);
    }

    /// Records the result of `create_surface` and returns the next step.
    /// Calls in a terminal phase change nothing and return `Retry`/`Created`
    /// matching that phase, so a late trigger never restarts the thread.
    pub fn record(&mut self, result: Result<(), String>) -> AttemptOutcome {
        match self {
            Self::Ready => return AttemptOutcome::Created,
            Self::Failed(reason) => return AttemptOutcome::GiveUp(reason.clone()),
            Self::Pending { .. } => {}
        }
        match result {
            Ok(()) => {
                *self = Self::Ready;
                AttemptOutcome::Created
            }
            Err(error) => {
                let attempts = match self {
                    Self::Pending { attempts } => *attempts + 1,
                    _ => 1,
                };
                if attempts >= MAX_ATTEMPTS {
                    let reason = format!("surface not created after {attempts} attempts: {error}");
                    *self = Self::Failed(reason.clone());
                    AttemptOutcome::GiveUp(reason)
                } else {
                    *self = Self::Pending { attempts };
                    AttemptOutcome::Retry
                }
            }
        }
    }
}

/// Whether the surface is created lazily after the window is shown: only the
/// hidden separate window on Linux/GTK. Windows/macOS and the `main` target
/// keep the eager creation in `setup` (required on macOS: main thread).
#[must_use]
pub fn deferred(separate_window: bool, linux: bool) -> bool {
    linux && separate_window
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_hidden_linux_window_defers_the_surface() {
        assert!(deferred(true, true));
        assert!(!deferred(true, false));
        assert!(!deferred(false, true));
        assert!(!deferred(false, false));
    }

    #[test]
    fn pending_is_available_and_attempts_only_on_a_shown_window() {
        let phase = SurfacePhase::default();
        assert_eq!(phase, SurfacePhase::Pending { attempts: 0 });
        assert!(phase.is_available(), "adapter found = 3D offered");
        assert!(phase.wants_attempt(true));
        assert!(!phase.wants_attempt(false), "hidden window is never tried");
    }

    #[test]
    fn a_failed_thread_ends_the_3d_view_of_the_session() {
        let mut phase = SurfacePhase::Ready;
        phase.fail("device lost".into());
        assert!(!phase.is_available() && !phase.wants_attempt(true));
        assert_eq!(
            phase.record(Ok(())),
            AttemptOutcome::GiveUp("device lost".into())
        );
    }

    #[test]
    fn success_makes_the_surface_ready_once() {
        let mut phase = SurfacePhase::Pending { attempts: 3 };
        assert_eq!(phase.record(Ok(())), AttemptOutcome::Created);
        assert_eq!(phase, SurfacePhase::Ready);
        assert!(phase.is_available());
        assert!(!phase.wants_attempt(true), "no second render thread");
        assert_eq!(phase.record(Err("late".into())), AttemptOutcome::Created);
        assert_eq!(phase, SurfacePhase::Ready);
    }

    #[test]
    fn failures_retry_then_give_up_and_fall_back() {
        let mut phase = SurfacePhase::default();
        for n in 1..MAX_ATTEMPTS {
            assert_eq!(
                phase.record(Err("Unavailable".into())),
                AttemptOutcome::Retry
            );
            assert_eq!(phase, SurfacePhase::Pending { attempts: n });
            assert!(phase.is_available());
        }
        let outcome = phase.record(Err("Unavailable".into()));
        let AttemptOutcome::GiveUp(reason) = outcome else {
            panic!("expected give up, got {outcome:?}");
        };
        assert!(reason.contains("Unavailable"), "{reason}");
        assert!(!phase.is_available(), "2D fallback: 3D no longer offered");
        assert!(!phase.wants_attempt(true));
        assert!(matches!(phase.record(Ok(())), AttemptOutcome::GiveUp(_)));
    }
}
