//! Proba D2-58 b): okno `map3d` z powierzchnia wgpu (jak gpu3d/mod.rs) i drugie,
//! przezroczyste okno `panels` z HTML nad nim. Sterowanie: wiersze na stdin.
//! PROBE_SHAPE = none | input | bounding, PROBE_IGNORE = 1.
use std::io::BufRead;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering::Relaxed};
use std::sync::{Arc, Mutex};
use std::time::Instant;

use tauri::{
    Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
    WindowEvent,
};

static T0: std::sync::OnceLock<Instant> = std::sync::OnceLock::new();
fn log(s: impl AsRef<str>) {
    let t = T0.get_or_init(Instant::now).elapsed().as_secs_f64() * 1000.0;
    println!("{t:.1} {}", s.as_ref());
}

fn env(k: &str) -> String {
    std::env::var(k).unwrap_or_default()
}

#[tauri::command]
fn hit(win: String, what: String, webview: tauri::Webview) {
    log(format!("HIT win={win} sender={} {what}", webview.label()));
}

/// Obszar wejscia albo caly ksztalt okna = prostokaty paneli (GDK, piksele logiczne).
#[tauri::command]
fn panel_rects(rects: Vec<[i32; 4]>, window: WebviewWindow) {
    let mode = env("PROBE_SHAPE");
    let _ = window.clone().run_on_main_thread(move || {
        use gtk::prelude::*;
        let list: Vec<_> = rects
            .iter()
            .map(|r| gtk::cairo::RectangleInt::new(r[0], r[1], r[2], r[3]))
            .collect();
        let region = gtk::cairo::Region::create_rectangles(&list);
        let Some(gdk) = window.gtk_window().ok().and_then(|w| w.window()) else {
            log("SHAPE brak okna GDK");
            return;
        };
        match mode.as_str() {
            "input" => gdk.input_shape_combine_region(&region, 0, 0),
            "bounding" => gdk.shape_combine_region(Some(&region), 0, 0),
            _ => return,
        }
        log(format!("SHAPE {mode} {rects:?}"));
    });
}

struct Shared {
    color: Mutex<[f32; 3]>,
    size: Mutex<Option<(u32, u32)>>,
    frames: AtomicU32,
    quit: AtomicBool,
}

const WGSL: &str = r"
struct U { color: vec4<f32>, size: vec2<f32>, t: f32, pad: f32 };
@group(0) @binding(0) var<uniform> u: U;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  let p = vec2<f32>(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4<f32>(p * 2.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs(@builtin(position) p: vec4<f32>) -> @location(0) vec4<f32> {
  let b = 6.0;
  if (p.x < b || p.y < b || p.x >= u.size.x - b || p.y >= u.size.y - b) { return vec4<f32>(1.0, 1.0, 0.0, 1.0); }
  // Ruchoma czesc: obracajacy sie trojkat w dolnej polowie okna.
  let c = p.xy - vec2<f32>(u.size.x * 0.5, u.size.y * 0.72);
  let q = vec2<f32>(c.x * cos(u.t) - c.y * sin(u.t), c.x * sin(u.t) + c.y * cos(u.t));
  if (q.y > -60.0 && abs(q.x) * 1.7 + q.y < 90.0) { return vec4<f32>(vec3<f32>(1.0) - u.color.rgb * 0.7, 1.0); }
  return vec4<f32>(u.color.rgb, 1.0);
}";

fn render(instance: wgpu::Instance, surface: wgpu::Surface<'static>, sh: Arc<Shared>, start: (u32, u32)) {
    let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
        compatible_surface: Some(&surface),
        ..Default::default()
    }))
    .expect("adapter");
    let info = adapter.get_info();
    let (device, queue) = pollster::block_on(adapter.request_device(&Default::default())).expect("device");
    let caps = surface.get_capabilities(&adapter);
    let mut cfg = surface.get_default_config(&adapter, start.0, start.1).expect("config");
    cfg.format = *caps.formats.iter().find(|f| !f.is_srgb()).expect("format");
    if caps.alpha_modes.contains(&wgpu::CompositeAlphaMode::Opaque) {
        cfg.alpha_mode = wgpu::CompositeAlphaMode::Opaque; // jak present.rs:412
    }
    cfg.present_mode = wgpu::PresentMode::Fifo; // jak present.rs:415
    surface.configure(&device, &cfg);
    log(format!(
        "WGPU adapter={:?} type={:?} format={:?} alpha={:?} caps={:?}",
        info.name, info.device_type, cfg.format, cfg.alpha_mode, caps.alpha_modes
    ));
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: None,
        source: wgpu::ShaderSource::Wgsl(WGSL.into()),
    });
    let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: None,
        layout: None,
        vertex: wgpu::VertexState { module: &module, entry_point: None, compilation_options: Default::default(), buffers: &[] },
        fragment: Some(wgpu::FragmentState {
            module: &module,
            entry_point: None,
            compilation_options: Default::default(),
            targets: &[Some(cfg.format.into())],
        }),
        primitive: Default::default(),
        depth_stencil: None,
        multisample: Default::default(),
        multiview_mask: None,
        cache: None,
    });
    let ubo = device.create_buffer(&wgpu::BufferDescriptor {
        label: None,
        size: 32,
        usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
        mapped_at_creation: false,
    });
    let bind = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: None,
        layout: &pipeline.get_bind_group_layout(0),
        entries: &[wgpu::BindGroupEntry { binding: 0, resource: ubo.as_entire_binding() }],
    });
    let t0 = Instant::now();
    while !sh.quit.load(Relaxed) {
        if let Some((w, h)) = sh.size.lock().unwrap().take() {
            cfg.width = w.max(1);
            cfg.height = h.max(1);
            surface.configure(&device, &cfg);
        }
        use wgpu::CurrentSurfaceTexture as C;
        let (C::Success(frame) | C::Suboptimal(frame)) = surface.get_current_texture() else {
            surface.configure(&device, &cfg);
            continue;
        };
        let c = *sh.color.lock().unwrap();
        let u = [c[0], c[1], c[2], 1.0, cfg.width as f32, cfg.height as f32, t0.elapsed().as_secs_f32(), 0.0];
        let bytes: Vec<u8> = u.iter().flat_map(|f| f.to_ne_bytes()).collect();
        queue.write_buffer(&ubo, 0, &bytes);
        let view = frame.texture.create_view(&Default::default());
        let mut enc = device.create_command_encoder(&Default::default());
        {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: None,
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &view,
                    depth_slice: None,
                    resolve_target: None,
                    ops: wgpu::Operations::default(),
                })],
                ..Default::default()
            });
            pass.set_pipeline(&pipeline);
            pass.set_bind_group(0, &bind, &[]);
            pass.draw(0..3, 0..1);
        }
        queue.submit([enc.finish()]);
        queue.present(frame);
        sh.frames.fetch_add(1, Relaxed);
        std::thread::sleep(std::time::Duration::from_millis(8)); // llvmpipe nie ma vsync pod Xvfb
    }
}

/// Dosuniecie okna paneli do okna 3D; wolane ze zdarzen Moved/Resized okna 3D.
fn follow(map: &WebviewWindow, panels: &WebviewWindow) {
    if let (Ok(p), Ok(s)) = (map.inner_position(), map.inner_size()) {
        let _ = panels.set_size(PhysicalSize::new(s.width, s.height));
        let _ = panels.set_position(PhysicalPosition::new(p.x, p.y));
    }
}

fn main() {
    T0.get_or_init(Instant::now);
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![hit, panel_rects])
        .setup(|app| {
            let map = WebviewWindowBuilder::new(app, "map3d", WebviewUrl::App("map3d.html".into()))
                .title("PROBA-map3d")
                .inner_size(900.0, 600.0)
                .position(100.0, 80.0)
                .transparent(true)
                .build()?;
            let panels = WebviewWindowBuilder::new(app, "panels", WebviewUrl::App("panels.html".into()))
                .title("PROBA-panels")
                .inner_size(900.0, 600.0)
                .position(100.0, 80.0)
                .transparent(true)
                .decorations(false)
                .shadow(false)
                .skip_taskbar(true)
                .focusable(false)
                .focused(false)
                .parent(&map)?
                .build()?;
            if env("PROBE_IGNORE") == "1" {
                log(format!("IGNORE {:?}", panels.set_ignore_cursor_events(true)));
            }
            let sh = Arc::new(Shared {
                color: Mutex::new([0.8, 0.0, 0.0]),
                size: Mutex::new(None),
                frames: AtomicU32::new(0),
                quit: AtomicBool::new(false),
            });
            let started = Arc::new(AtomicBool::new(false));
            let (m, p, s) = (map.clone(), panels.clone(), sh.clone());
            map.on_window_event(move |e| {
                match e {
                    WindowEvent::Moved(_) | WindowEvent::Resized(_) => {
                        if let WindowEvent::Resized(z) = e {
                            *s.size.lock().unwrap() = Some((z.width, z.height));
                        }
                        follow(&m, &p);
                    }
                    WindowEvent::Focused(f) => log(format!("FOCUS map3d {f}")),
                    _ => {}
                }
                // Powierzchnia dopiero na pokazanym oknie (gpu3d/surface.rs).
                if !started.load(Relaxed) {
                    let inst = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
                    match inst.create_surface(m.clone()) {
                        Ok(surface) => {
                            started.store(true, Relaxed);
                            let z = m.inner_size().unwrap();
                            let s = s.clone();
                            std::thread::spawn(move || render(inst, surface, s, (z.width, z.height)));
                        }
                        Err(e) => log(format!("surface: {e}")),
                    }
                }
            });
            panels.on_window_event(|e| {
                if let WindowEvent::Focused(f) = e {
                    log(format!("FOCUS panels {f}"));
                }
            });
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                for line in std::io::stdin().lock().lines().map_while(Result::ok) {
                    let a: Vec<&str> = line.split_whitespace().collect();
                    match a.first().copied() {
                        Some("color") => {
                            let v: Vec<f32> = a[1..].iter().filter_map(|x| x.parse().ok()).collect();
                            *sh.color.lock().unwrap() = [v[0] / 255.0, v[1] / 255.0, v[2] / 255.0];
                        }
                        Some("frames") => log(format!("FRAMES {}", sh.frames.load(Relaxed))),
                        Some("minimize") => log(format!("MINIMIZE {:?}", map.minimize())),
                        Some("state") => log(format!(
                            "STATE map3d min={:?} vis={:?} pos={:?} size={:?} scale={:?}; panels vis={:?} pos={:?} size={:?}",
                            map.is_minimized(), map.is_visible(), map.inner_position(), map.inner_size(),
                            map.scale_factor(), panels.is_visible(), panels.inner_position(), panels.inner_size()
                        )),
                        Some("hide") => { let _ = map.hide(); }
                        Some("show") => { let _ = map.show(); }
                        _ => break,
                    }
                }
                sh.quit.store(true, Relaxed);
                std::thread::sleep(std::time::Duration::from_millis(100));
                handle.exit(0);
            });
            app.get_webview_window("map3d").expect("map3d");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("run");
}
