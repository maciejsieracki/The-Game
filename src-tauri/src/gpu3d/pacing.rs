//! Pure frame-loop logic of the 3D window (no GPU, no window): which command
//! changes what, and what the render thread does in the next iteration.
//!
//! Keeping this free of wgpu/Tauri lets the tests run anywhere; the thread in
//! `runtime.rs` only executes the [`FramePlan`] it gets from [`LoopState::plan`].

use std::time::Duration;

/// Command sent to the render thread.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LoopCmd {
    /// The window was resized (physical pixels).
    Resize { width: u32, height: u32 },
    /// The engine session changed (new session or new state): rebuild the scene
    /// for this generation.
    SessionChanged { generation: u64 },
    /// Close the loop and drop every GPU resource.
    Shutdown,
}

/// What the render thread does in one iteration.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FramePlan {
    /// Leave the loop.
    Exit,
    /// Nothing to draw (zero-sized window, e.g. minimised): sleep only.
    Idle,
    /// Rebuild the CPU scene for `generation`, then re-render and present.
    Reload { generation: u64 },
    /// Re-render the scene at the new size and present.
    Redraw,
    /// Scene unchanged: present the cached frame again (keeps the window
    /// repainted after expose / occlusion).
    Present,
}

/// State of the loop between iterations.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LoopState {
    size: (u32, u32),
    /// The last size the offscreen frame and the surface were prepared for.
    prepared: (u32, u32),
    pending_generation: Option<u64>,
    has_frame: bool,
    shutdown: bool,
}

impl LoopState {
    /// New state for a window of `width` x `height` physical pixels.
    #[must_use]
    pub const fn new(width: u32, height: u32) -> Self {
        Self {
            size: (width, height),
            prepared: (0, 0),
            pending_generation: None,
            has_frame: false,
            shutdown: false,
        }
    }

    /// Applies one command. Resizes coalesce: only the last size counts.
    pub fn apply(&mut self, cmd: LoopCmd) {
        match cmd {
            LoopCmd::Resize { width, height } => self.size = (width, height),
            LoopCmd::SessionChanged { generation } => self.pending_generation = Some(generation),
            LoopCmd::Shutdown => self.shutdown = true,
        }
    }

    /// Current window size in physical pixels.
    #[must_use]
    pub const fn size(&self) -> (u32, u32) {
        self.size
    }

    /// Whether the window has an area to draw to.
    #[must_use]
    pub const fn drawable(&self) -> bool {
        self.size.0 > 0 && self.size.1 > 0
    }

    /// Decides the next iteration. Priority: exit, idle (no area), a pending
    /// session change, a size change, otherwise re-present.
    ///
    /// The plan is consumed: a `Reload` is returned once per change and
    /// `Redraw` once per size change; call [`Self::frame_ready`] after the
    /// frame was rendered.
    pub fn plan(&mut self) -> FramePlan {
        if self.shutdown {
            return FramePlan::Exit;
        }
        if !self.drawable() {
            return FramePlan::Idle;
        }
        if let Some(generation) = self.pending_generation.take() {
            return FramePlan::Reload { generation };
        }
        if self.size != self.prepared || !self.has_frame {
            return FramePlan::Redraw;
        }
        FramePlan::Present
    }

    /// The offscreen frame and the surface are ready for the current size.
    pub fn frame_ready(&mut self) {
        self.prepared = self.size;
        self.has_frame = true;
    }

    /// A reload failed: keep the previous frame, do not retry until the next
    /// command (no busy loop on a broken session).
    pub fn reload_failed(&mut self) {
        // The pending generation was already taken; nothing else to reset.
        self.has_frame = self.has_frame && self.prepared == self.size;
    }
}

/// Sleep between iterations: a busy frame is paced by the surface (Fifo), an
/// idle window only polls its command channel.
#[must_use]
pub const fn pause_for(plan: FramePlan) -> Duration {
    match plan {
        FramePlan::Idle => Duration::from_millis(50),
        FramePlan::Present => Duration::from_millis(16),
        FramePlan::Exit | FramePlan::Reload { .. } | FramePlan::Redraw => Duration::ZERO,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn first_iteration_draws_then_re_presents() {
        let mut s = LoopState::new(1280, 800);
        assert_eq!(s.plan(), FramePlan::Redraw);
        s.frame_ready();
        assert_eq!(s.plan(), FramePlan::Present);
        assert_eq!(s.plan(), FramePlan::Present);
    }

    #[test]
    fn resizes_coalesce_to_the_last_size() {
        let mut s = LoopState::new(640, 480);
        s.frame_ready();
        for w in [700, 800, 900] {
            s.apply(LoopCmd::Resize {
                width: w,
                height: 500,
            });
        }
        assert_eq!(s.size(), (900, 500));
        assert_eq!(s.plan(), FramePlan::Redraw, "one redraw for three resizes");
        s.frame_ready();
        assert_eq!(s.plan(), FramePlan::Present);
    }

    #[test]
    fn zero_size_is_idle_and_recovers() {
        let mut s = LoopState::new(640, 480);
        s.frame_ready();
        s.apply(LoopCmd::Resize {
            width: 0,
            height: 0,
        });
        assert!(!s.drawable());
        assert_eq!(s.plan(), FramePlan::Idle);
        assert_eq!(pause_for(FramePlan::Idle), Duration::from_millis(50));
        s.apply(LoopCmd::Resize {
            width: 640,
            height: 480,
        });
        assert_eq!(
            s.plan(),
            FramePlan::Present,
            "same size as prepared: no redraw"
        );
    }

    #[test]
    fn session_change_reloads_once_and_wins_over_resize() {
        let mut s = LoopState::new(640, 480);
        s.frame_ready();
        s.apply(LoopCmd::SessionChanged { generation: 7 });
        s.apply(LoopCmd::SessionChanged { generation: 8 });
        s.apply(LoopCmd::Resize {
            width: 800,
            height: 600,
        });
        assert_eq!(s.plan(), FramePlan::Reload { generation: 8 });
        // The reload renders at the current size, so the frame is ready.
        s.frame_ready();
        assert_eq!(s.plan(), FramePlan::Present);
    }

    #[test]
    fn failed_reload_does_not_loop() {
        let mut s = LoopState::new(640, 480);
        s.frame_ready();
        s.apply(LoopCmd::SessionChanged { generation: 3 });
        assert_eq!(s.plan(), FramePlan::Reload { generation: 3 });
        s.reload_failed();
        assert_eq!(s.plan(), FramePlan::Present, "old frame stays, no retry");
    }

    #[test]
    fn shutdown_wins_over_everything() {
        let mut s = LoopState::new(640, 480);
        s.apply(LoopCmd::SessionChanged { generation: 1 });
        s.apply(LoopCmd::Shutdown);
        assert_eq!(s.plan(), FramePlan::Exit);
        s.apply(LoopCmd::Resize {
            width: 0,
            height: 0,
        });
        assert_eq!(s.plan(), FramePlan::Exit);
        assert_eq!(pause_for(FramePlan::Exit), Duration::ZERO);
    }
}
