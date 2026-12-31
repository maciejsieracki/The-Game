//! The window with the HTML panels of a battle, over the picture of the 3D
//! window (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224; chosen by the trial
//! R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224, `tabela-porownanie.md`).
//!
//! In the web the panels are HTML over the canvas. Here the webview of the 3D
//! window lies under the wgpu picture, so the panels have a transparent window
//! of their own: no frame, no entry on the taskbar, no focus, owned by the 3D
//! window ([`OWNER`]) and as large as its client area.
//!
//! [`update`] (any thread) -> window created on the first battle -> event
//! [`STATE_EVENT`] -> page `frontend-v2/src/battlePanels/page.ts` -> command
//! [`COMMAND`] with the rectangles of the drawn panels ([`FromPage`]) ->
//! [`sync`]. The window is on the screen only after that answer and only while
//! the 3D window is ([`placement`]).
//!
//! A state carries only the parts of the panels that changed since the last one
//! the page got, and the next one waits for the answer of the page, so a slow
//! page gets the newest state and no queue.
//!
//! # Input
//!
//! Only panels that take the mouse in the web (`pointer-events`) take it here;
//! everywhere else it goes to the 3D window ([`Shape::input`]). What the player
//! does there comes as [`FromPage::Input`]: a closed list ([`PanelInput`]) with
//! the number of the battle, which the owner of the window may refuse
//! ([`PanelWindow::new`]).
//!
//! The numbers of damage are drawn by the page between its answers and are in
//! no rectangle: they never take the mouse. The signs of the pause and the card
//! of a unit are rectangles without input.
//!
//! # Platforms
//!
//! - X11 with a compositor: input shape of the window.
//! - X11 without one: a transparent window is black there, so the window is
//!   also cut to its panels ([`Shape::outline`]); the numbers of damage
//!   outside them are not seen.
//! - Wayland: a program cannot place its windows; no panels, one line in the
//!   log, the battle runs as before.
//! - Windows: owned window, never cut: a region would hide the numbers, the card
//!   and the signs outside the panels, or give them the mouse. The whole window
//!   lets the mouse through, except while the cursor is over a panel that takes
//!   it ([`takes_mouse`]). Not measured.
//!
//! This file knows nothing of the game or of the other modules, so the trial
//! program of the topic runs the same code.

use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::settings;
use tauri::ipc::{Invoke, InvokeBody};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Runtime, WebviewUrl,
    WebviewWindow, WebviewWindowBuilder, WindowEvent,
};

/// Label of the window with the panels.
pub const LABEL: &str = "battle-panels";

/// Label of the window under the panels.
pub const OWNER: &str = "map3d";

/// Page of the window (second entry of `frontend-v2/vite.config.ts`).
pub const PAGE: &str = "battle-panels.html";

/// Key of the title of this window in `locales/*/common.ftl`.
pub const TITLE_KEY: &str = "window-title-battle-panels";

/// The only command of the page; argument `input` = [`FromPage`].
pub const COMMAND: &str = "battle_panels";

/// Event for the page; payload [`State`].
pub const STATE_EVENT: &str = "battle-panels://state";

/// What the page draws.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct State {
    /// Number of this state, given back in [`FromPage::Layout`].
    pub seq: u64,
    /// The language the player chose; `None` = language of the system.
    pub language: Option<String>,
    pub panels: Value,
}

/// One drawn panel, in CSS pixels of the window.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PanelRect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    /// The panel takes the mouse (`pointer-events` is not `none`).
    pub input: bool,
}

/// What the page says.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
pub enum FromPage {
    /// The page listens (also after a reload).
    Ready {},
    /// State `seq` is drawn, or the window has a new size.
    Layout { seq: u64, rects: Vec<PanelRect> },
    /// The player used a panel of the battle `battle`.
    Input { battle: u64, input: PanelInput },
}

/// What the player can do with the panels.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(tag = "do", rename_all = "camelCase", deny_unknown_fields)]
pub enum PanelInput {
    /// Button "pause / resume".
    Pause {},
    /// Button "-".
    Slower {},
    /// Button "+".
    Faster {},
    /// Press on the minimap.
    Grab {},
    /// The cursor since the press, in widths and heights of the minimap.
    Drag { dx: f64, dy: f64 },
    /// Click on this tile of the minimap.
    Go { col: u32, row: u32 },
    /// Any press on the panels: the gesture of the battle audio (`battleScene.ts:3523`).
    Gesture {},
}

impl PanelInput {
    /// No screen is that many minimaps wide.
    const FAR: f64 = 1000.0;

    /// The numbers a mouse can give.
    fn plausible(&self) -> bool {
        match self {
            Self::Drag { dx, dy } => dx.abs() <= Self::FAR && dy.abs() <= Self::FAR,
            _ => true,
        }
    }
}

/// The 3D window at this moment, in physical pixels.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct OwnerNow {
    pub visible: bool,
    pub minimized: bool,
    pub position: (i32, i32),
    pub size: (u32, u32),
}

/// Client area for the panels, in physical pixels of the screen.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Placement {
    pub position: (i32, i32),
    pub size: (u32, u32),
}

/// Where the panels go: over the client area of the 3D window; `None` = they
/// are not on the screen, because there is nothing to show (`drawn`) or nothing
/// under them.
#[must_use]
pub fn placement(drawn: bool, owner: Option<OwnerNow>) -> Option<Placement> {
    let owner = owner?;
    let shown = drawn && owner.visible && !owner.minimized;
    (shown && owner.size.0 > 0 && owner.size.1 > 0).then_some(Placement {
        position: owner.position,
        size: owner.size,
    })
}

/// A rectangle of whole pixels: x, y, width, height.
pub type Cut = [i32; 4];

/// Which parts of the window exist for the mouse and for the eye.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Shape {
    /// Takes the mouse; everything else belongs to the 3D window.
    pub input: Vec<Cut>,
    /// The window is cut to these parts; `None` = whole window.
    pub outline: Option<Vec<Cut>>,
}

/// Shape for the drawn panels. `scale` = window pixels per CSS pixel;
/// `see_through` = the screen can mix the window with the one below.
#[must_use]
pub fn shape(rects: &[PanelRect], scale: f64, see_through: bool) -> Shape {
    let cuts = |input_only: bool| -> Vec<Cut> {
        let wanted = rects.iter().filter(|r| r.input || !input_only);
        wanted.filter_map(|r| cut(r, scale)).collect()
    };
    Shape {
        input: cuts(true),
        outline: (!see_through).then(|| cuts(false)),
    }
}

/// `rect` rounded outwards; `None` = nothing drawn.
fn cut(rect: &PanelRect, scale: f64) -> Option<Cut> {
    if !(rect.width > 0.0 && rect.height > 0.0) {
        return None;
    }
    #[allow(clippy::cast_possible_truncation)]
    let px = |v: f64| v as i32;
    let (left, top) = ((rect.x * scale).floor(), (rect.y * scale).floor());
    let right = ((rect.x + rect.width) * scale).ceil();
    let bottom = ((rect.y + rect.height) * scale).ceil();
    Some([px(left), px(top), px(right - left), px(bottom - top)])
}

/// Life of the window.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
enum Stage {
    /// No battle yet.
    #[default]
    None,
    Creating,
    There,
    /// This system cannot show it, or its creation failed; not tried again.
    Unavailable,
}

/// Everything known about the panels.
#[derive(Debug, Default)]
struct Desk {
    stage: Stage,
    panels: Option<Value>,
    language: Option<String>,
    /// Number of the last state.
    seq: u64,
    /// The first state since the panels were last away: an answer to an older
    /// one describes panels of another battle.
    since: u64,
    page_ready: bool,
    /// The page has drawn a state of this battle.
    drawn: bool,
    rects: Vec<PanelRect>,
    /// What the page has got, `None` = it needs everything.
    sent: Option<Sent>,
    /// The page has answered [`Self::sent`].
    answered: bool,
    /// [`sync`] has something to do.
    moved: bool,
}

/// The last state sent to the page.
#[derive(Debug)]
struct Sent {
    seq: u64,
    language: Option<String>,
    panels: Value,
}

/// The parts of `now` that are not in `before`.
fn news(before: Option<&Value>, now: &Value) -> Value {
    let (Some(before), Some(now)) = (before.and_then(Value::as_object), now.as_object()) else {
        return now.clone();
    };
    let new = now.iter().filter(|(k, v)| before.get(*k) != Some(*v));
    Value::Object(new.map(|(k, v)| (k.clone(), v.clone())).collect())
}

impl Desk {
    /// New panels; `true` = the window has something to do.
    fn set(&mut self, panels: Option<Value>) -> bool {
        if self.stage == Stage::Unavailable {
            return false;
        }
        if panels.is_none() {
            self.drawn = false;
            self.rects.clear();
            self.sent = None;
            self.moved = true;
            return self.panels.take().is_some();
        }
        self.seq += 1;
        if self.panels.is_none() {
            self.since = self.seq;
        }
        self.panels = panels;
        true
    }

    /// The page does not have what is to be shown.
    fn behind(&self) -> bool {
        let sent = self.sent.as_ref();
        sent.is_none_or(|s| s.seq != self.seq || s.language != self.language)
    }

    /// The message for a page that listens and has drawn the last one.
    fn state(&mut self) -> Option<State> {
        let now = self.panels.as_ref().filter(|_| self.page_ready)?;
        if !self.behind() || (self.sent.is_some() && !self.answered) {
            return None;
        }
        let panels = news(self.sent.as_ref().map(|s| &s.panels), now);
        self.sent = Some(Sent {
            seq: self.seq,
            language: self.language.clone(),
            panels: now.clone(),
        });
        self.answered = false;
        Some(State {
            seq: self.seq,
            language: self.language.clone(),
            panels,
        })
    }

    /// Takes the answer of the page; `true` = the page waits for the state.
    fn hear(&mut self, from: FromPage) -> bool {
        match from {
            FromPage::Ready {} => {
                self.page_ready = true;
                self.sent = None;
                true
            }
            FromPage::Layout { seq, rects } => {
                if self.panels.is_some() && seq >= self.since {
                    let drawn = !rects.is_empty();
                    self.moved |= self.drawn != drawn || self.rects != rects;
                    self.drawn = drawn;
                    self.rects = rects;
                }
                self.answered |= self.sent.as_ref().is_some_and(|s| s.seq == seq);
                self.panels.is_some() && self.answered && self.behind()
            }
            FromPage::Input { .. } => false,
        }
    }
}

/// Takes an input for the battle with this number, or says why not.
type Take = dyn Fn(u64, PanelInput) -> Result<(), String> + Send + Sync;

/// Tauri-managed state of the panels.
#[derive(Clone)]
pub struct PanelWindow {
    desk: Arc<Mutex<Desk>>,
    take: Arc<Take>,
}

impl PanelWindow {
    /// `take` gets what the player does with the panels; an error goes back to
    /// the page.
    pub fn new(
        take: impl Fn(u64, PanelInput) -> Result<(), String> + Send + Sync + 'static,
    ) -> Self {
        Self {
            desk: Arc::default(),
            take: Arc::new(take),
        }
    }

    fn lock(&self) -> MutexGuard<'_, Desk> {
        self.desk.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// One answer of the page; `true` = it waits for the state.
    fn hear(&self, from: FromPage) -> Result<bool, String> {
        if let FromPage::Input { battle, input } = from {
            if !input.plausible() {
                return Err(format!("{COMMAND}: {input:?}"));
            }
            (self.take)(battle, input)?;
            return Ok(false);
        }
        Ok(self.lock().hear(from))
    }
}

fn desk<R: Runtime>(app: &AppHandle<R>) -> Option<PanelWindow> {
    Some(app.try_state::<PanelWindow>()?.inner().clone())
}

/// Shows `panels` or takes them away (`None`). Any thread; does not wait for
/// the window.
pub fn update<R: Runtime>(app: &AppHandle<R>, panels: Option<Value>, language: Option<String>) {
    let Some(desk) = desk(app) else {
        return;
    };
    {
        let mut desk = desk.lock();
        desk.language = language;
        if !desk.set(panels) {
            return;
        }
    }
    on_main(app, |app| {
        create_once(app);
        send(app);
        sync_moved(app);
    });
}

/// The player chose another language.
pub fn set_language<R: Runtime>(app: &AppHandle<R>, language: Option<String>) {
    if let Some(window) = app.get_webview_window(LABEL) {
        if let Err(e) = window.set_title(&settings::window_title(language.as_deref(), TITLE_KEY)) {
            log::warn!("gpu3d: {LABEL}: cannot set the title: {e}");
        }
    }
    if let Some(desk) = desk(app) {
        desk.lock().language = language;
        on_main(app, send);
    }
}

/// [`sync`] when the panels have changed their places; the values change much
/// more often.
fn sync_moved<R: Runtime>(app: &AppHandle<R>) {
    if desk(app).is_some_and(|desk| std::mem::take(&mut desk.lock().moved)) {
        sync(app);
    }
}

/// [`sync`] from any thread.
pub fn sync_soon<R: Runtime>(app: &AppHandle<R>) {
    on_main(app, sync);
}

fn on_main<R: Runtime>(app: &AppHandle<R>, f: impl FnOnce(&AppHandle<R>) + Send + 'static) {
    let handle = app.clone();
    if let Err(e) = app.run_on_main_thread(move || f(&handle)) {
        log::warn!("gpu3d: {LABEL}: {e}");
    }
}

/// Sends the state to the page.
fn send<R: Runtime>(app: &AppHandle<R>) {
    let Some(state) = desk(app).and_then(|desk| desk.lock().state()) else {
        return;
    };
    if let Err(e) = app.emit_to(LABEL, STATE_EVENT, state) {
        log::warn!("gpu3d: {STATE_EVENT}: {e}");
    }
}

/// Whether this system can show such a window at all (main thread).
fn supported() -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        use gtk::gdk::prelude::DisplayExtManual;
        let display = gtk::gdk::Display::default().ok_or("no display")?;
        if !display.backend().is_x11() {
            return Err("only on X11 (Wayland places windows itself)".to_owned());
        }
    }
    Ok(())
}

/// Creates the window for the first battle (main thread).
fn create_once<R: Runtime>(app: &AppHandle<R>) {
    let Some(panels) = desk(app) else {
        return;
    };
    {
        let mut desk = panels.lock();
        if desk.stage != Stage::None || desk.panels.is_none() {
            return;
        }
        desk.stage = Stage::Creating;
    }
    if let Err(e) = supported() {
        unavailable(app, &e);
        return;
    }
    let handle = app.clone();
    let make = move || match create(&handle) {
        Ok(()) => {
            if let Some(panels) = desk(&handle) {
                panels.lock().stage = Stage::There;
            }
            sync_soon(&handle);
        }
        Err(e) => unavailable(&handle, &e),
    };
    // On Windows the event loop must stay free while a webview is created
    // (`WebviewWindowBuilder`); GTK windows belong to the main thread.
    #[cfg(windows)]
    {
        let thread = std::thread::Builder::new().name("civ-battle-panels".into());
        if let Err(e) = thread.spawn(make) {
            unavailable(app, &e.to_string());
        }
    }
    #[cfg(not(windows))]
    make();
}

/// The battle runs without panels; said once.
fn unavailable<R: Runtime>(app: &AppHandle<R>, why: &str) {
    if let Some(panels) = desk(app) {
        let mut desk = panels.lock();
        desk.set(None);
        desk.stage = Stage::Unavailable;
    }
    eprintln!("gpu3d: no battle panels: {why}");
    log::error!("gpu3d: no battle panels: {why}");
}

fn create<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let owner = app
        .get_webview_window(OWNER)
        .ok_or_else(|| format!("window {OWNER} does not exist"))?;
    let language = super::stored_language(app);
    let builder = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App(PAGE.into()))
        .title(settings::window_title(language.as_deref(), TITLE_KEY))
        .initialization_script(settings::document_lang_init_script(language.as_deref()))
        .visible(false)
        .decorations(false)
        .shadow(false)
        .skip_taskbar(true)
        .focusable(false)
        .focused(false);
    // Not on macOS: there the 3D window is off (`super::supported`).
    #[cfg(not(target_os = "macos"))]
    let builder = builder.transparent(true);
    let window = builder
        .parent(&owner)
        .and_then(WebviewWindowBuilder::build)
        .map_err(|e| format!("create window {LABEL}: {e}"))?;
    let handle = app.clone();
    window.on_window_event(move |event| match event {
        // It goes away with the battle, not alone.
        WindowEvent::CloseRequested { api, .. } => api.prevent_close(),
        // The system resizes a window that enters a screen with another DPI.
        WindowEvent::ScaleFactorChanged { .. } => sync(&handle),
        _ => {}
    });
    let handle = app.clone();
    owner.on_window_event(move |event| {
        if matches!(
            event,
            WindowEvent::Moved(_)
                | WindowEvent::Resized(_)
                | WindowEvent::Focused(_)
                | WindowEvent::ScaleFactorChanged { .. }
                | WindowEvent::Destroyed
        ) {
            sync(&handle);
        }
    });
    #[cfg(target_os = "linux")]
    watch(app, &owner)?;
    #[cfg(windows)]
    watch_cursor(app, &window)?;
    Ok(())
}

/// GTK tells about hiding, showing and minimising the 3D window, whoever does
/// it, and about a compositor that comes or goes; Tauri has no such events.
#[cfg(target_os = "linux")]
fn watch<R: Runtime>(app: &AppHandle<R>, owner: &WebviewWindow<R>) -> Result<(), String> {
    use gtk::prelude::*;
    let owner = owner.gtk_window().map_err(|e| e.to_string())?;
    let handle = app.clone();
    owner.connect_unmap(move |_| sync(&handle));
    let handle = app.clone();
    owner.connect_map(move |_| sync(&handle));
    let handle = app.clone();
    owner.connect_window_state_event(move |_, _| {
        // Tao notes the new state in its own handler of this signal.
        sync_soon(&handle);
        gtk::glib::Propagation::Proceed
    });
    if let Some(screen) = WidgetExt::screen(&owner) {
        let handle = app.clone();
        screen.connect_composited_changed(move |_| sync(&handle));
    }
    Ok(())
}

fn owner_now<R: Runtime>(app: &AppHandle<R>) -> Option<OwnerNow> {
    let owner = app.get_webview_window(OWNER)?;
    let position = owner.inner_position().ok()?;
    let size = owner.inner_size().ok()?;
    Some(OwnerNow {
        visible: owner.is_visible().ok()?,
        minimized: owner.is_minimized().ok()?,
        position: (position.x, position.y),
        size: (size.width, size.height),
    })
}

/// Puts the window where it belongs, or takes it off the screen (main thread).
pub fn sync<R: Runtime>(app: &AppHandle<R>) {
    let (Some(window), Some(panels)) = (app.get_webview_window(LABEL), desk(app)) else {
        return;
    };
    let (drawn, rects) = {
        let desk = panels.lock();
        (desk.drawn, desk.rects.clone())
    };
    let visible = window.is_visible().unwrap_or(false);
    let Some(place) = placement(drawn, owner_now(app)) else {
        if visible {
            warn("hide", window.hide());
        }
        return;
    };
    follow(&window, place);
    if let Err(e) = apply_shape(&window, &rects) {
        // Without its shape the window would keep the mouse from the map.
        if visible {
            warn("hide", window.hide());
        }
        unavailable(app, &format!("shape of the window: {e}"));
        return;
    }
    if !visible {
        warn("show", show(app, &window));
        // A window manager may place a window when it appears.
        follow(&window, place);
    }
}

fn warn(what: &str, result: tauri::Result<()>) {
    if let Err(e) = result {
        log::warn!("gpu3d: {LABEL}: {what}: {e}");
    }
}

fn follow<R: Runtime>(window: &WebviewWindow<R>, place: Placement) {
    let size = PhysicalSize::new(place.size.0, place.size.1);
    if window.inner_size().ok() != Some(size) {
        warn("size", window.set_size(size));
    }
    let position = PhysicalPosition::new(place.position.0, place.position.1);
    if window.inner_position().ok() != Some(position) {
        warn("position", window.set_position(position));
    }
}

#[cfg(windows)]
fn show<R: Runtime>(app: &AppHandle<R>, window: &WebviewWindow<R>) -> tauri::Result<()> {
    // Tao shows a window without activating it only the first time.
    let owner = app.get_webview_window(OWNER);
    let owner = owner.filter(|w| w.is_focused().unwrap_or(false));
    window.show()?;
    owner.map_or(Ok(()), |owner| owner.set_focus())
}

#[cfg(not(windows))]
fn show<R: Runtime>(_: &AppHandle<R>, window: &WebviewWindow<R>) -> tauri::Result<()> {
    window.show()
}

#[cfg(target_os = "linux")]
fn apply_shape<R: Runtime>(window: &WebviewWindow<R>, rects: &[PanelRect]) -> Result<(), String> {
    use gtk::cairo::{RectangleInt, Region};
    use gtk::prelude::*;
    let region = |cuts: &[Cut]| {
        let cuts: Vec<_> = cuts
            .iter()
            .map(|c| RectangleInt::new(c[0], c[1], c[2], c[3]))
            .collect();
        Region::create_rectangles(&cuts)
    };
    let window = window.gtk_window().map_err(|e| e.to_string())?;
    let screen = WidgetExt::screen(&window).ok_or("no screen")?;
    // GTK counts in CSS pixels.
    let shape = shape(rects, 1.0, screen.is_composited());
    window.input_shape_combine_region(Some(&region(&shape.input)));
    let outline = shape.outline.map(|cuts| region(&cuts));
    window.shape_combine_region(outline.as_ref());
    Ok(())
}

/// The mouse is given and taken by [`watch_cursor`]; until it has seen the
/// cursor over a panel, the window lets the mouse through.
#[cfg(windows)]
fn apply_shape<R: Runtime>(window: &WebviewWindow<R>, _: &[PanelRect]) -> Result<(), String> {
    if window.is_visible().unwrap_or(false) {
        return Ok(());
    }
    window
        .set_ignore_cursor_events(true)
        .map_err(|e| e.to_string())
}

/// Whether a window that is given the mouse as a whole has it now: over a panel
/// that takes it (`input`, window pixels). With a button held nothing changes,
/// so a drag ends where it began, on the panel or on the field.
#[must_use]
pub fn takes_mouse(now: bool, held: bool, cursor: (f64, f64), input: &[Cut]) -> bool {
    if held {
        return now;
    }
    let inside = |at: f64, from: i32, size: i32| {
        at >= f64::from(from) && at < f64::from(from) + f64::from(size)
    };
    input
        .iter()
        .any(|&[x, y, w, h]| inside(cursor.0, x, w) && inside(cursor.1, y, h))
}

// The questions of `watch_cursor`, straight to the system: through Tauri each one
// would wait for the main thread.
#[cfg(windows)]
#[allow(non_snake_case)]
#[link(name = "user32")]
extern "system" {
    fn GetAsyncKeyState(key: i32) -> i16;
    fn GetCursorPos(point: *mut windows::Win32::Foundation::POINT) -> i32;
    fn ScreenToClient(window: isize, point: *mut windows::Win32::Foundation::POINT) -> i32;
    fn GetDpiForWindow(window: isize) -> u32;
}

/// Gives the mouse to the window while the cursor is over a panel that takes it.
/// A window that lets the mouse through hears nothing of it, so the cursor is
/// asked for; the thread ends with the window.
#[cfg(windows)]
fn watch_cursor<R: Runtime>(app: &AppHandle<R>, window: &WebviewWindow<R>) -> Result<(), String> {
    let hwnd = window.hwnd().map_err(|e| e.to_string())?.0 as isize;
    let app = app.clone();
    let mut now = false;
    let watch = move || loop {
        std::thread::sleep(std::time::Duration::from_millis(8));
        let Some(panels) = desk(&app) else {
            return;
        };
        let (drawn, rects) = {
            let desk = panels.lock();
            (desk.drawn, desk.rects.clone())
        };
        if !drawn {
            // Hidden; the next `show` starts with a window that has no mouse.
            now = false;
            continue;
        }
        let mut at = windows::Win32::Foundation::POINT::default();
        // SAFETY: plain questions about the cursor and a window; a window that is
        // gone answers 0.
        let (known, dpi, held) = unsafe {
            let known = GetCursorPos(&mut at) != 0 && ScreenToClient(hwnd, &mut at) != 0;
            // The left, the right and the middle button.
            let held = [1, 2, 4].into_iter().any(|key| GetAsyncKeyState(key) < 0);
            (known, GetDpiForWindow(hwnd), held)
        };
        if dpi == 0 {
            return;
        }
        if !known {
            continue;
        }
        let input = shape(&rects, f64::from(dpi) / 96.0, true).input;
        let takes = takes_mouse(now, held, (f64::from(at.x), f64::from(at.y)), &input);
        if takes == now {
            continue;
        }
        let Some(window) = app.get_webview_window(LABEL) else {
            return;
        };
        if window.set_ignore_cursor_events(!takes).is_ok() {
            now = takes;
        }
    };
    let thread = std::thread::Builder::new().name("civ-battle-cursor".into());
    thread.spawn(watch).map(drop).map_err(|e| e.to_string())
}

/// Elsewhere there is no input shape: the window lets the whole mouse through.
#[cfg(not(any(target_os = "linux", windows)))]
fn apply_shape<R: Runtime>(window: &WebviewWindow<R>, _: &[PanelRect]) -> Result<(), String> {
    window
        .set_ignore_cursor_events(true)
        .map_err(|e| e.to_string())
}

/// Who may run a command of the app.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Call {
    /// Any other window: as before.
    App,
    /// The page of the panels, its own command.
    Page,
    /// The page of the panels, any other command.
    Refused,
}

/// The commands of the app have no permissions in Tauri (`capabilities/`
/// covers only the commands of Tauri itself), so the page is held here.
#[must_use]
pub fn call_of(label: &str, command: &str) -> Call {
    match (label == LABEL, command == COMMAND) {
        (false, _) => Call::App,
        (true, true) => Call::Page,
        (true, false) => Call::Refused,
    }
}

/// The command handler of the app with [`call_of`] before it.
pub fn guarded<R: Runtime>(
    next: impl Fn(Invoke<R>) -> bool + Send + Sync + 'static,
) -> impl Fn(Invoke<R>) -> bool + Send + Sync + 'static {
    move |invoke| {
        let message = &invoke.message;
        match call_of(message.webview_ref().label(), message.command()) {
            Call::App => next(invoke),
            Call::Page => {
                let app = message.webview_ref().app_handle().clone();
                let result = from_page(&app, message.payload());
                invoke.resolver.respond(result.map_err(Into::into));
                true
            }
            Call::Refused => {
                let why = format!("{} is not for {LABEL}", message.command());
                invoke.resolver.reject(why);
                true
            }
        }
    }
}

/// The page speaks: a new layout or its first word.
fn from_page<R: Runtime>(app: &AppHandle<R>, body: &InvokeBody) -> Result<(), String> {
    let input = match body {
        InvokeBody::Json(args) => args.get("input"),
        InvokeBody::Raw(_) => None,
    };
    let input = input.ok_or("no input")?;
    let from = FromPage::deserialize(input).map_err(|e| format!("{COMMAND}: {e}"))?;
    let Some(panels) = desk(app) else {
        return Err(format!("{COMMAND}: not running"));
    };
    let asks = panels.hear(from)?;
    if asks || panels.lock().moved {
        on_main(app, move |app| {
            send(app);
            sync_moved(app);
        });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn owner() -> OwnerNow {
        OwnerNow {
            visible: true,
            minimized: false,
            position: (-20, 40),
            size: (1280, 800),
        }
    }

    fn panel(x: f64, y: f64, width: f64, height: f64, input: bool) -> PanelRect {
        PanelRect {
            x,
            y,
            width,
            height,
            input,
        }
    }

    #[test]
    fn panels_are_on_the_screen_only_over_a_visible_map() {
        let over = Placement {
            position: (-20, 40),
            size: (1280, 800),
        };
        assert_eq!(placement(true, Some(owner())), Some(over));
        assert_eq!(placement(false, Some(owner())), None, "nothing drawn");
        assert_eq!(placement(true, None), None, "no 3D window");
        let hidden = OwnerNow {
            visible: false,
            ..owner()
        };
        assert_eq!(placement(true, Some(hidden)), None, "hidden (2D view)");
        let minimized = OwnerNow {
            minimized: true,
            ..owner()
        };
        assert_eq!(placement(true, Some(minimized)), None, "minimised");
        let flat = OwnerNow {
            size: (0, 0),
            ..owner()
        };
        assert_eq!(placement(true, Some(flat)), None, "no area");
    }

    #[test]
    fn mouse_goes_through_panels_that_ignore_it() {
        let quiet = panel(16.0, 114.0, 236.0, 170.4, false);
        let button = panel(956.0, 114.5, 236.0, 20.0, true);
        let nothing = panel(0.0, 0.0, 0.0, 10.0, true);
        let rects = [quiet, button, nothing];
        let through = shape(&rects, 1.0, true);
        assert_eq!(through.input, [[956, 114, 236, 21]], "rounded outwards");
        assert_eq!(through.outline, None);
        let cut = shape(&rects, 1.0, false);
        assert_eq!(cut.input, through.input);
        let outline = vec![[16, 114, 236, 171], [956, 114, 236, 21]];
        assert_eq!(cut.outline, Some(outline));
        let dpi = shape(&rects[..1], 1.5, false);
        assert_eq!(dpi.input, Vec::<Cut>::new());
        assert_eq!(dpi.outline, Some(vec![[24, 171, 354, 256]]));
    }

    #[test]
    fn a_window_without_a_shape_has_the_mouse_only_over_its_panels() {
        let map = shape(&[panel(748.0, 502.0, 236.0, 162.0, true)], 1.5, true).input;
        assert_eq!(map, [[1122, 753, 354, 243]]);
        let (on, off) = ((1122.0, 753.0), (1121.9, 800.0));
        assert!(takes_mouse(false, false, on, &map));
        assert!(!takes_mouse(true, false, off, &map));
        assert!(!takes_mouse(true, false, (1476.0, 800.0), &map), "the edge");
        assert!(
            takes_mouse(true, true, off, &map),
            "a drag leaves the panel"
        );
        assert!(!takes_mouse(false, true, on, &map), "a drag of the field");
        let quiet = shape(&[panel(0.0, 0.0, 900.0, 900.0, false)], 1.0, true).input;
        assert!(!takes_mouse(false, false, (5.0, 5.0), &quiet), "a card");
    }

    #[test]
    fn the_window_waits_for_the_page_to_draw_this_battle() {
        let rects = || vec![panel(16.0, 114.0, 236.0, 170.0, false)];
        let mut desk = Desk::default();
        assert!(!desk.set(None), "no battle: nothing to do");
        assert!(desk.set(Some(json!(1))));
        assert_eq!(desk.state(), None, "the page does not listen yet");
        assert!(desk.hear(FromPage::Ready {}));
        let state = desk.state().expect("state");
        assert_eq!((state.seq, state.panels), (1, json!(1)));
        assert!(!desk.drawn);
        let layout = |seq, rects| FromPage::Layout { seq, rects };
        assert!(!desk.hear(layout(1, rects())));
        assert!(desk.drawn);
        // A new state of the same battle does not take the window away.
        assert!(desk.set(Some(json!(2))));
        assert!(desk.drawn);
        // The battle is over; its late answer changes nothing.
        assert!(desk.set(None));
        assert!(!desk.drawn && desk.rects.is_empty());
        desk.hear(layout(2, rects()));
        assert!(!desk.drawn);
        // Nor does it in the next battle.
        assert!(desk.set(Some(json!(3))));
        desk.hear(layout(2, rects()));
        assert!(!desk.drawn, "panels of the last battle");
        desk.hear(layout(3, rects()));
        assert!(desk.drawn);
        desk.hear(layout(3, Vec::new()));
        assert!(!desk.drawn, "an empty page is not shown");
    }

    #[test]
    fn a_system_without_panels_is_left_alone() {
        let mut desk = Desk {
            stage: Stage::Unavailable,
            ..Desk::default()
        };
        assert!(!desk.set(Some(json!(1))));
        assert!(!desk.set(None));
        assert_eq!(desk.seq, 0);
    }

    #[test]
    fn the_page_of_the_panels_runs_only_its_own_command() {
        assert_eq!(call_of(LABEL, COMMAND), Call::Page);
        for command in ["engine_command", "gpu3d_input", "set_map_view"] {
            assert_eq!(call_of(LABEL, command), Call::Refused);
            assert_eq!(call_of("main", command), Call::App);
        }
        assert_eq!(call_of(OWNER, COMMAND), Call::App);
        let capability = include_str!("../../capabilities/battle-panels.json");
        let capability: Value = serde_json::from_str(capability).expect("json");
        assert_eq!(capability["windows"], json!([LABEL]));
        assert_eq!(
            capability["permissions"],
            json!(["core:event:allow-listen"])
        );
    }

    #[test]
    fn answers_of_the_page_are_read_strictly() {
        let read = |v: Value| FromPage::deserialize(&v).ok();
        assert_eq!(read(json!({"kind": "ready"})), Some(FromPage::Ready {}));
        let rect = json!({"x": 1, "y": 2.5, "width": 3, "height": 4, "input": false});
        assert_eq!(
            read(json!({"kind": "layout", "seq": 7, "rects": [rect]})),
            Some(FromPage::Layout {
                seq: 7,
                rects: vec![panel(1.0, 2.5, 3.0, 4.0, false)],
            })
        );
        assert_eq!(read(json!({"kind": "keyDown", "key": "w"})), None);
        assert_eq!(read(json!({"kind": "ready", "x": 1})), None);
    }

    #[test]
    fn a_state_carries_only_what_the_page_does_not_have() {
        let mut desk = Desk::default();
        let layout = |seq| FromPage::Layout {
            seq,
            rects: vec![panel(1.0, 2.0, 3.0, 4.0, true)],
        };
        desk.set(Some(json!({"a": 1, "b": [1]})));
        desk.hear(FromPage::Ready {});
        assert_eq!(desk.state().expect("all").panels, json!({"a": 1, "b": [1]}));
        assert_eq!(desk.state(), None, "nothing new");
        // The page is still drawing: what comes meanwhile waits.
        desk.set(Some(json!({"a": 2, "b": [1]})));
        desk.set(Some(json!({"a": 3, "b": [1]})));
        assert_eq!(desk.state(), None, "a queue in the page");
        assert!(desk.hear(layout(1)), "the page waits for the newest");
        let state = desk.state().expect("the newest");
        assert_eq!((state.seq, state.panels), (3, json!({"a": 3})));
        assert!(!desk.hear(layout(1)), "a late answer (new size)");
        assert_eq!(desk.state(), None);
        assert!(!desk.hear(layout(3)), "the page has everything");
        // Another language: no part has changed.
        desk.language = Some("en".to_owned());
        let state = desk.state().expect("language");
        assert_eq!(
            (state.language.as_deref(), state.panels),
            (Some("en"), json!({}))
        );
        desk.hear(layout(3));
        // A reloaded page and a new battle get everything.
        assert!(desk.hear(FromPage::Ready {}));
        assert_eq!(desk.state().expect("all").panels, json!({"a": 3, "b": [1]}));
        desk.set(None);
        desk.set(Some(json!({"a": 3, "b": [1]})));
        assert_eq!(desk.state().expect("all").panels, json!({"a": 3, "b": [1]}));
    }

    /// The shape of the window is set again only when a panel has moved.
    #[test]
    fn new_values_do_not_touch_the_window() {
        let mut desk = Desk::default();
        let layout = |seq, x| FromPage::Layout {
            seq,
            rects: vec![panel(x, 2.0, 3.0, 4.0, true)],
        };
        desk.set(Some(json!(1)));
        desk.hear(FromPage::Ready {});
        assert!(!std::mem::take(&mut desk.moved));
        desk.hear(layout(1, 1.0));
        assert!(std::mem::take(&mut desk.moved), "the first layout");
        desk.set(Some(json!(2)));
        desk.hear(layout(2, 1.0));
        assert!(!std::mem::take(&mut desk.moved), "only values");
        desk.hear(layout(2, 5.0));
        assert!(std::mem::take(&mut desk.moved), "a new place");
        desk.set(None);
        assert!(std::mem::take(&mut desk.moved), "the end");
    }

    #[test]
    fn inputs_of_the_page_are_a_closed_list() {
        let seen = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&seen);
        let window = PanelWindow::new(move |battle, input| {
            if battle != 7 {
                return Err("old battle".to_owned());
            }
            log.lock().expect("log").push(input);
            Ok(())
        });
        let say = |battle: Value, input: Value| {
            let from = json!({"kind": "input", "battle": battle, "input": input});
            let from = FromPage::deserialize(&from).map_err(|e| e.to_string())?;
            window.hear(from)
        };
        for good in [
            json!({"do": "pause"}),
            json!({"do": "slower"}),
            json!({"do": "faster"}),
            json!({"do": "grab"}),
            json!({"do": "drag", "dx": -1.5, "dy": 0}),
            json!({"do": "go", "col": 0, "row": 155}),
            json!({"do": "gesture"}),
        ] {
            assert_eq!(say(json!(7), good.clone()), Ok(false), "{good}");
        }
        use PanelInput::{Drag, Faster, Gesture, Go, Grab, Pause, Slower};
        let (drag, go) = (Drag { dx: -1.5, dy: 0.0 }, Go { col: 0, row: 155 });
        let all = [
            Pause {},
            Slower {},
            Faster {},
            Grab {},
            drag,
            go,
            Gesture {},
        ];
        assert_eq!(*seen.lock().expect("log"), all);
        for bad in [
            json!({"do": "skip"}),
            json!({"do": "pause", "x": 1}),
            json!({"do": "drag", "dx": 1}),
            json!({"do": "drag", "dx": null, "dy": 0}),
            json!({"do": "drag", "dx": 1e9, "dy": 0}),
            json!({"do": "go", "col": -1, "row": 0}),
            json!({"do": "go", "col": 1.5, "row": 0}),
            json!({"kind": "keyDown", "key": "w"}),
            json!("pause"),
        ] {
            assert!(say(json!(7), bad.clone()).is_err(), "{bad}");
        }
        for battle in [json!(6), json!(-1), json!(null), json!("7")] {
            assert!(say(battle.clone(), json!({"do": "pause"})).is_err());
        }
        assert_eq!(seen.lock().expect("log").len(), all.len());
    }
}
