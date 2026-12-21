//! Linux/X11 regression test for the spike RR-T1 failure
//! `CreateSurfaceError::MismatchingDisplayHandle` (no Tauri app is started).
//!
//! tao 0.35.3 returns a NEW `Display*` (`XOpenDisplay(NULL)`) on every
//! `display_handle()` call. `FlappingWindow` imitates that behaviour on top of
//! a bare Xlib window. The test needs an X server (`DISPLAY`, e.g. Xvfb) and
//! is skipped (passes with a message) when there is none.
#![cfg(all(target_os = "linux", feature = "gpu"))]

use std::ptr::NonNull;

use raw_window_handle::{
    DisplayHandle, HandleError, HasDisplayHandle, HasWindowHandle, RawDisplayHandle,
    RawWindowHandle, WindowHandle, XlibDisplayHandle, XlibWindowHandle,
};
use spike_gpu_embed::gpu::{self, wgpu};
use x11_dl::xlib::Xlib;

struct FlappingWindow {
    xlib: Xlib,
    window: std::os::raw::c_ulong,
    screen: i32,
}

// Only used from the test thread; the raw pointers never cross threads.
unsafe impl Send for FlappingWindow {}
unsafe impl Sync for FlappingWindow {}

impl FlappingWindow {
    fn open() -> Option<Self> {
        std::env::var_os("DISPLAY")?;
        let xlib = Xlib::open().ok()?;
        unsafe {
            let dpy = (xlib.XOpenDisplay)(std::ptr::null());
            if dpy.is_null() {
                return None;
            }
            let screen = (xlib.XDefaultScreen)(dpy);
            let root = (xlib.XRootWindow)(dpy, screen);
            let window = (xlib.XCreateSimpleWindow)(dpy, root, 0, 0, 64, 64, 0, 0, 0);
            (xlib.XMapWindow)(dpy, window);
            (xlib.XFlush)(dpy);
            // The window lives on the server; this connection is kept open
            // (leaked) for the whole test process.
            Some(Self {
                xlib,
                window,
                screen,
            })
        }
    }
}

impl HasWindowHandle for FlappingWindow {
    fn window_handle(&self) -> Result<WindowHandle<'_>, HandleError> {
        let raw = RawWindowHandle::Xlib(XlibWindowHandle::new(self.window));
        Ok(unsafe { WindowHandle::borrow_raw(raw) })
    }
}

impl HasDisplayHandle for FlappingWindow {
    fn display_handle(&self) -> Result<DisplayHandle<'_>, HandleError> {
        // Like tao: a fresh connection (different `Display*`) on every call.
        let dpy = unsafe { (self.xlib.XOpenDisplay)(std::ptr::null()) };
        let raw = RawDisplayHandle::Xlib(XlibDisplayHandle::new(
            NonNull::new(dpy.cast()),
            self.screen,
        ));
        Ok(unsafe { DisplayHandle::borrow_raw(raw) })
    }
}

impl std::fmt::Debug for FlappingWindow {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "FlappingWindow({})", self.window)
    }
}

/// The old spike code path: instance WITH a display handle taken from the
/// window, then a surface from the same window -> handles differ.
#[test]
fn instance_with_display_handle_mismatches() {
    let Some(w) = FlappingWindow::open() else {
        eprintln!("SKIP: no X server (DISPLAY)");
        return;
    };
    let w = std::sync::Arc::new(w);
    let instance = wgpu::Instance::new(wgpu::InstanceDescriptor::new_with_display_handle_from_env(
        Box::new(ArcWindow(w.clone())),
    ));
    match instance.create_surface(w) {
        Err(e) => assert!(
            e.to_string().contains("does not match"),
            "unexpected error: {e}"
        ),
        Ok(_) => panic!("expected MismatchingDisplayHandle (documents the RR-T1 bug)"),
    }
}

/// The fix: the instance has no display handle (`gpu::headless_instance`), the
/// surface brings its own -> no comparison, no `MismatchingDisplayHandle`.
#[test]
fn headless_instance_creates_surface() {
    let Some(w) = FlappingWindow::open() else {
        eprintln!("SKIP: no X server (DISPLAY)");
        return;
    };
    let instance = gpu::headless_instance();
    match instance.create_surface(std::sync::Arc::new(w)) {
        Ok(_) => eprintln!("create_surface: OK"),
        Err(e) => {
            let msg = e.to_string();
            assert!(
                !msg.contains("does not match"),
                "still a display handle mismatch: {msg}"
            );
            // No Vulkan/GL driver in this container is fine: the point is that
            // wgpu-core got past the handle comparison.
            eprintln!("create_surface error (not a handle mismatch): {msg}");
        }
    }
}

#[derive(Clone)]
struct ArcWindow(std::sync::Arc<FlappingWindow>);
impl HasWindowHandle for ArcWindow {
    fn window_handle(&self) -> Result<WindowHandle<'_>, HandleError> {
        self.0.window_handle()
    }
}
impl HasDisplayHandle for ArcWindow {
    fn display_handle(&self) -> Result<DisplayHandle<'_>, HandleError> {
        self.0.display_handle()
    }
}
impl std::fmt::Debug for ArcWindow {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        self.0.fmt(f)
    }
}
