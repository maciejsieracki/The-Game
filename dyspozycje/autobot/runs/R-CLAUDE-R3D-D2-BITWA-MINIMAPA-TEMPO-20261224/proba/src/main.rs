//! Proba D2-52B (z proby D2-52A, wezel WARSTWA-A): prawdziwy modul `gpu3d/panel_window.rs` i prawdziwa zbudowana strona `battle-panels.html` nad oknem
//! `map3d` z powierzchnia wgpu i prawdziwym `map3d/input.js`. To nie jest aplikacja gry: obraz 3D to jednolity kolor.
//! Wejscie paneli zamiast petli gry trafia do dziennika (WEJSCIE); przyjmowana jest tylko bitwa 1.
//! Sterowanie: wiersze na stdin (petla nizej). ZAJETE=1: okno o etykiecie paneli juz istnieje, wiec utworzenie zawodzi.
use std::io::BufRead;
use std::sync::atomic::{AtomicBool, Ordering::Relaxed};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Instant;

use tauri::{Listener, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};

#[path = "@REPO@/src-tauri/src/gpu3d/panel_window.rs"]
mod panel_window;

static T0: OnceLock<Instant> = OnceLock::new();
fn log(s: impl AsRef<str>) {
    let t = T0.get_or_init(Instant::now).elapsed().as_secs_f64() * 1000.0;
    println!("{t:.1} {}", s.as_ref());
}

/// Wejscie strony `map3d` (jak `lib.rs`); `panels` nie moze tu trafic.
#[tauri::command]
fn gpu3d_input(webview: tauri::Webview, input: serde_json::Value) {
    log(format!("HIT gpu3d_input od={} {input}", webview.label()));
}

#[tauri::command]
fn engine_command(webview: tauri::Webview) {
    log(format!("HIT engine_command od={}", webview.label()));
}

struct Shared {
    color: Mutex<[f64; 3]>,
    size: Mutex<Option<(u32, u32)>>,
    quit: AtomicBool,
}

fn render(inst: wgpu::Instance, surface: wgpu::Surface<'static>, sh: Arc<Shared>, start: (u32, u32)) {
    let options = wgpu::RequestAdapterOptions { compatible_surface: Some(&surface), ..Default::default() };
    let adapter = pollster::block_on(inst.request_adapter(&options)).expect("adapter");
    let (device, queue) = pollster::block_on(adapter.request_device(&Default::default())).expect("device");
    let caps = surface.get_capabilities(&adapter);
    let mut cfg = surface.get_default_config(&adapter, start.0, start.1).expect("config");
    cfg.format = *caps.formats.iter().find(|f| !f.is_srgb()).expect("format");
    surface.configure(&device, &cfg);
    log(format!("WGPU {:?}", adapter.get_info().name));
    while !sh.quit.load(Relaxed) {
        if let Some((w, h)) = sh.size.lock().unwrap().take() {
            (cfg.width, cfg.height) = (w.max(1), h.max(1));
            surface.configure(&device, &cfg);
        }
        use wgpu::CurrentSurfaceTexture as C;
        let (C::Success(frame) | C::Suboptimal(frame)) = surface.get_current_texture() else {
            surface.configure(&device, &cfg);
            std::thread::sleep(std::time::Duration::from_millis(20));
            continue;
        };
        let [r, g, b] = *sh.color.lock().unwrap();
        let view = frame.texture.create_view(&Default::default());
        let mut enc = device.create_command_encoder(&Default::default());
        enc.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: None,
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: &view,
                depth_slice: None,
                resolve_target: None,
                ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color { r, g, b, a: 1.0 }), store: wgpu::StoreOp::Store },
            })],
            ..Default::default()
        });
        queue.submit([enc.finish()]);
        queue.present(frame);
        std::thread::sleep(std::time::Duration::from_millis(12));
    }
}

fn main() {
    T0.get_or_init(Instant::now);
    tauri::Builder::default()
        .manage(panel_window::PanelWindow::new(|battle, input| {
            log(format!("WEJSCIE bitwa={battle} {input:?}"));
            (battle == 1).then_some(()).ok_or_else(|| format!("bitwa {battle} skonczona"))
        }))
        .invoke_handler(panel_window::guarded(tauri::generate_handler![gpu3d_input, engine_command]))
        .setup(|app| {
            let page = |p: &str| WebviewUrl::App(p.into());
            WebviewWindowBuilder::new(app, "main", page("pusta.html")).title("PROBA-main").inner_size(200.0, 90.0).position(1090.0, 660.0).build()?;
            let map = WebviewWindowBuilder::new(app, "map3d", page("map3d/index.html"))
                .title("PROBA-map3d").inner_size(900.0, 600.0).position(100.0, 80.0).transparent(true).build()?;
            if std::env::var_os("ZAJETE").is_some() {
                WebviewWindowBuilder::new(app, panel_window::LABEL, page("pusta.html")).title("zajete").visible(false).build()?;
            }
            app.listen_any("zakazane", |e| log(format!("HIT zdarzenie {e:?}")));
            let sh = Arc::new(Shared { color: Mutex::new([0.8, 0.0, 0.0]), size: Mutex::new(None), quit: AtomicBool::new(false) });
            let started = Arc::new(AtomicBool::new(false));
            let (m, s) = (map.clone(), sh.clone());
            map.on_window_event(move |e| {
                match e {
                    WindowEvent::Resized(z) => *s.size.lock().unwrap() = Some((z.width, z.height)),
                    WindowEvent::Focused(f) => log(format!("FOCUS map3d {f}")),
                    _ => {}
                }
                if !started.load(Relaxed) {
                    let inst = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
                    if let Ok(surface) = inst.create_surface(m.clone()) {
                        started.store(true, Relaxed);
                        let (z, s) = (m.inner_size().unwrap(), s.clone());
                        std::thread::spawn(move || render(inst, surface, s, (z.width, z.height)));
                    }
                }
            });
            let app = app.handle().clone();
            std::thread::spawn(move || {
                let mut last = serde_json::Value::Null;
                for line in std::io::stdin().lock().lines().map_while(Result::ok) {
                    let (word, rest) = line.split_once(' ').unwrap_or((&line, ""));
                    match word {
                        "color" => {
                            let v: Vec<f64> = rest.split(' ').filter_map(|x| x.parse().ok()).collect();
                            *sh.color.lock().unwrap() = [v[0] / 255.0, v[1] / 255.0, v[2] / 255.0];
                        }
                        // Jak `to_main` w gpu3d/mod.rs, z innego watku.
                        "panele" => {
                            let panels: serde_json::Value = serde_json::from_str(rest).expect("json");
                            last = panels.clone();
                            panel_window::update(&app, Some(panels), Some("pl".into()));
                        }
                        // N zmian po jednej na 16,7 ms, jak w petli gry: jednostka i prostokat widoku.
                        "klatki" => {
                            let mut us = Vec::new();
                            for i in 0..rest.parse::<u64>().unwrap() {
                                last["units"][0][0] = (i % 30).into();
                                last["viewport"]["colMin"] = (i % 40).into();
                                let t = Instant::now();
                                panel_window::update(&app, Some(last.clone()), Some("pl".into()));
                                us.push(t.elapsed().as_secs_f64() * 1e6);
                                std::thread::sleep(std::time::Duration::from_micros(16_700).saturating_sub(t.elapsed()));
                            }
                            us.sort_by(f64::total_cmp);
                            log(format!("KLATKI n={} mediana={:.1} us p99={:.1} us max={:.1} us", us.len(), us[us.len() / 2], us[us.len() * 99 / 100], us[us.len() - 1]));
                        }
                        "koniec" => panel_window::update(&app, None, Some("pl".into())),
                        "jezyk" => panel_window::set_language(&app, Some(rest.into())),
                        "hide" => map.hide().unwrap(),
                        "show" => map.show().unwrap(),
                        "zamknij-main" => app.get_webview_window("main").unwrap().destroy().unwrap(),
                        // To, co probowalaby zrobic zla strona w oknie paneli.
                        "wlamanie" => {
                            let js = "const p = (c, a, n) => __TAURI__.core.invoke(c, a).then(() => out.push('WPUSZCZONE:' + n), (e) => out.push('ODMOWA:' + n + ' (' + e + ')')); \
                                const out = []; const w = (battle, input) => ({ input: { kind: 'input', battle, input } }); \
                                Promise.all([p('engine_command', { input: {} }, 'engine_command'), p('gpu3d_input', { input: { kind: 'keyDown', key: 'w' } }, 'gpu3d_input'), \
                                p('plugin:event|emit', { event: 'zakazane', payload: 1 }, 'emit'), p('plugin:window|hide', { label: 'map3d' }, 'hide'), \
                                p('battle_panels', w(1, { do: 'skip' }), 'skip'), p('battle_panels', w(1, { do: 'drag', dx: 1e9, dy: 0 }), 'drag 1e9'), \
                                p('battle_panels', w(2, { do: 'pause' }), 'bitwa 2'), p('battle_panels', { input: { kind: 'keyDown', key: 'w' } }, 'klawisz'), \
                                p('battle_panels', w(1, { do: 'pause' }), 'pauza')]).then(() => { \
                                for (const t of out) document.body.insertAdjacentHTML('beforeend', '<p style=\"position:relative;z-index:100000;top:20px;left:280px;width:290px;background:#fff;color:#000;font:11px monospace\">' + t + '</p>'); \
                                document.querySelector('[data-siege-panel]').style.cssText += ';left:270px;top:10px;width:310px;height:400px'; dispatchEvent(new Event('resize')); })";
                            app.get_webview_window(panel_window::LABEL).unwrap().eval(js).unwrap();
                        }
                        "okna" => {
                            for (label, w) in app.webview_windows() {
                                log(format!("OKNO {label} widoczne={:?} pos={:?} rozmiar={:?} fokus={:?}",
                                    w.is_visible().ok(), w.inner_position().ok(), w.inner_size().ok(), w.is_focused().ok()));
                            }
                        }
                        _ => break,
                    }
                }
                sh.quit.store(true, Relaxed);
                std::thread::sleep(std::time::Duration::from_millis(100));
                app.exit(0);
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("build")
        .run(|app, event| {
            // Jak `run` w lib.rs.
            if let tauri::RunEvent::WindowEvent { label, event: WindowEvent::Destroyed, .. } = &event {
                if label == "main" {
                    app.exit(0);
                }
            }
            if matches!(event, tauri::RunEvent::Exit) {
                log("EXIT aplikacja zakonczona");
            }
        });
}
