//! Proba D2-58 c): panele walki narysowane ISTNIEJACYM rasteryzatorem renderera
//! (`raster::Canvas2dLite`) i wyswietlone istniejacym potokiem (`SpriteDraw`).
//! Czasy: mediana. Uzycie: panel-wgpu KATALOG_WYNIKU
use civ_renderer::gpu::draw::BatchTexture;
use civ_renderer::gpu::{
    read_texture_rgba8, render_batches_persistent_target, FrameEffects, GpuContext, GpuFrameCache,
    MeshBatch, RgbaImage, SceneLights,
};
use civ_renderer::gpu::sprites::SpriteDraw;
use civ_renderer::pick::camera::PickCamera;
use civ_renderer::pick::three::{Mat4, Quat, Vec3};
use civ_renderer::raster::Canvas2dLite;
use std::time::Instant;

const FONT: &str = "'Segoe UI', Tahoma, sans-serif";
const TITLE: &str = "Georgia, 'Times New Roman', serif";

fn canvas(w: f64, h: f64, k: f64) -> Canvas2dLite {
    let mut c = Canvas2dLite::new((w * k) as u32, (h * k) as u32).unwrap();
    c.set_transform(k, 0.0, 0.0, k, 0.0, 0.0);
    c
}
fn text(c: &mut Canvas2dLite, font: &str, color: &str, align: &str, s: &str, x: f64, y: f64) {
    assert!(c.set_font(font), "{font}");
    c.set_fill_style(color);
    c.set_text_align(align);
    c.set_text_baseline("middle");
    c.fill_text(s, x, y);
}
fn frame(c: &mut Canvas2dLite, w: f64, h: f64, r: f64) {
    let mut g = c.create_linear_gradient(0.0, 0.0, 0.0, h);
    g.add_color_stop(0.0, "rgba(18,24,32,0.97)").unwrap();
    g.add_color_stop(1.0, "rgba(8,10,16,0.97)").unwrap();
    c.set_fill_style_gradient(&g);
    c.begin_path();
    c.round_rect(1.0, 1.0, w - 2.0, h - 2.0, r).unwrap();
    c.fill();
    c.set_stroke_style("rgba(232,216,138,0.45)");
    c.set_line_width(2.0);
    c.stroke();
}
fn caps(c: &mut Canvas2dLite, s: &str) {
    // letter-spacing 0.16em: brak w Canvas2dLite, wiec znak po znaku.
    let mut x = 18.0;
    for ch in s.to_uppercase().chars() {
        let t = ch.to_string();
        text(c, &format!("11px {FONT}"), "#e8d88a", "left", &t, x, 21.0);
        x += c.measure_text(&t).width + 0.16 * 11.0;
    }
}
/// siegeHud1E.ts, faza `siege`, lewy panel.
fn left(k: f64, pct: f64) -> Canvas2dLite {
    let mut c = canvas(236.0, 178.0, k);
    frame(&mut c, 236.0, 178.0, 12.0);
    caps(&mut c, "Integralność murów");
    text(&mut c, &format!("36px {TITLE}"), "#e08a8a", "left", &format!("{pct}%"), 18.0, 74.0);
    c.set_fill_style("rgba(255,255,255,0.08)");
    c.begin_path();
    c.round_rect(18.0, 108.0, 200.0, 12.0, 6.0).unwrap();
    c.fill();
    let mut g = c.create_linear_gradient(18.0, 0.0, 18.0 + 2.0 * pct, 0.0);
    g.add_color_stop(0.0, "#8a3a3a").unwrap();
    g.add_color_stop(1.0, "#c05050").unwrap();
    c.set_fill_style_gradient(&g);
    c.begin_path();
    c.round_rect(18.0, 108.0, 2.0 * pct, 12.0, 6.0).unwrap();
    c.fill();
    text(&mut c, &format!("12px {FONT}"), "#8a8070", "left", "Uszkodzenie segmentu muru", 18.0, 142.0);
    c
}
/// Prawy panel.
fn right(k: f64) -> Canvas2dLite {
    let mut c = canvas(236.0, 178.0, k);
    frame(&mut c, 236.0, 178.0, 12.0);
    caps(&mut c, "Siły oblężnicze");
    for (i, (n, v)) in [("Katapulty · ", "×2"), ("Tarany · ", "×1"), ("Piechota · ", "×6")].iter().enumerate() {
        let y = 66.0 + 22.0 * i as f64;
        text(&mut c, &format!("13px {FONT}"), "#e8e0c8", "left", n, 18.0, y);
        let x = 18.0 + c.measure_text(n).width;
        text(&mut c, &format!("bold 13px {FONT}"), "#e8d88a", "left", v, x, y);
    }
    text(&mut c, &format!("12px {FONT}"), "#e08a8a", "left", "Garnizon: 5", 18.0, 142.0);
    c
}
/// Panel dowodcow: nazwy, role, zegar, pasek przewagi (bez portretow i ikon).
fn top(k: f64, sec: u32) -> Canvas2dLite {
    let mut c = canvas(700.0, 84.0, k);
    frame(&mut c, 700.0, 84.0, 16.0);
    for (x, al, n, r, col) in [
        (80.0, "left", "Rzym", "atakujacy", "#cfe0f4"),
        (620.0, "right", "Kartagina", "obronca", "#f0c8c8"),
    ] {
        text(&mut c, &format!("14px {TITLE}"), col, al, n, x, 24.0);
        text(&mut c, &format!("10px {FONT}"), "#8a8070", al, r, x, 42.0);
        text(&mut c, &format!("bold 15px {FONT}"), "#e8d88a", al, "9", x, 62.0);
    }
    text(&mut c, &format!("26px {TITLE}"), "#f4e6a8", "center", &format!("{:02}:{:02}", sec / 60, sec % 60), 350.0, 22.0);
    text(&mut c, &format!("9px {FONT}"), "#8a8070", "center", "CZAS BITWY", 350.0, 42.0);
    c.set_fill_style("#3a6ad0");
    c.fill_rect(245.0, 50.0, 126.0, 12.0);
    c.set_fill_style("#c84040");
    c.fill_rect(371.0, 50.0, 84.0, 12.0);
    text(&mut c, &format!("10px {FONT}"), "#c8b898", "center", "Przewaga na polu: 60% Ty · 40% wróg", 350.0, 73.0);
    c
}
/// battleMinimap.ts `drawBattleMinimap`: 68 x 156 pol, 40 oddzialow, kadr.
fn minimap(k: f64, t: usize) -> Canvas2dLite {
    let (w, h, cols, rows) = (180.0, 120.0, 68, 156);
    let mut c = canvas(w, h, k);
    let (cw, ch) = (w / f64::from(cols), h / f64::from(rows));
    let pal = ["#2a3a2a", "#1a4a28", "#6a5a40", "#1a3878", "#2a5098", "#505050"];
    for r in 0..rows {
        for q in 0..cols {
            c.set_fill_style(pal[((q / 9 + r / 13) % 6) as usize]);
            c.fill_rect(f64::from(q) * cw, f64::from(r) * ch, cw + 0.5, ch + 0.5);
        }
    }
    for i in 0..40usize {
        c.set_fill_style(if i < 20 { "#3a6ad0" } else { "#c84040" });
        c.begin_path();
        c.arc((20.0 + (i % 20) as f64) * cw, (60.0 + ((i / 20) * 20 + t % 5) as f64) * ch, 1.2, 0.0, std::f64::consts::TAU, false).unwrap();
        c.fill();
    }
    c.set_stroke_style("rgba(255,255,255,0.88)");
    c.set_line_width(1.5);
    c.stroke_rect(50.0, 40.0, 70.0, 40.0);
    c
}
fn median(mut v: Vec<f64>) -> f64 {
    v.sort_by(f64::total_cmp);
    v[v.len() / 2]
}
fn ms(n: usize, mut f: impl FnMut(usize)) -> f64 {
    median((0..n).map(|i| { let t = Instant::now(); f(i); t.elapsed().as_secs_f64() * 1e3 }).collect())
}
fn tex(c: &Canvas2dLite) -> BatchTexture {
    BatchTexture { width: c.width(), height: c.height(), rgba: c.to_rgba8_straight(), srgb: true, flip_y: true, mipmaps: false }
}

fn main() {
    let out = std::path::PathBuf::from(std::env::args().nth(1).expect("katalog wyniku"));
    let build = if cfg!(debug_assertions) { "dev" } else { "release" };
    println!("profil budowy: {build}");
    for k in [1.0, 2.0] {
        println!("raster CPU, skala {k}: lewy {:.3} ms, prawy {:.3} ms, gorny {:.3} ms, minimapa {:.3} ms",
            ms(41, |i| { left(k, 60.0 + (i % 9) as f64); }), ms(41, |_| { right(k); }),
            ms(41, |i| { top(k, i as u32); }), ms(41, |i| { minimap(k, i); }));
    }
    let ctx = GpuContext::new_headless().expect("adapter");
    println!("KARTA: {}", ctx.describe());
    let (w, h) = (1280u32, 800u32);
    let cam = PickCamera { target_x: 0.0, target_z: 0.0, dist: 10.0, far: 1000.0 };
    // Panel = sprite na glebokosci celu kamery, przesuniety w plaszczyznie ekranu.
    let mats = cam.matrices(f64::from(w), f64::from(h));
    let e = mats.world.e;
    let px = 2.0 * cam.dist / (mats.projection.e[5] * f64::from(h));
    let at = |x: f64, y: f64| Vec3::new(px * (x * e[0] + y * e[4]), px * (x * e[1] + y * e[5]), px * (x * e[2] + y * e[6]));
    let batches = |sec: u32| -> Vec<MeshBatch> {
        [(left(1.0, 73.0), -400.0, 90.0), (right(1.0), 400.0, 90.0), (top(1.0, sec), 0.0, 300.0), (minimap(1.0, sec as usize), 480.0, -260.0)]
            .iter().enumerate().map(|(i, (c, x, y))| {
                let m = Mat4::compose(at(*x, *y), Quat::from_euler_xyz(0.0, 0.0, 0.0),
                    Vec3::new(f64::from(c.width()) * px, f64::from(c.height()) * px, 1.0));
                let mut s = SpriteDraw::new(format!("panel{i}"), m, Some(tex(c)));
                (s.depth_test, s.depth_write, s.render_order) = (false, false, 1000);
                s.batch(&cam, w, h)
            }).collect()
    };
    let clear = [0.25, 0.32, 0.2, 1.0];
    let run = |name: &str, f: &dyn Fn(usize) -> Vec<MeshBatch>, save: Option<&str>| {
        let mut cache = GpuFrameCache::new();
        let (mut cpu, mut all) = (vec![], vec![]);
        for i in 0..41 {
            let b = f(i);
            let t = Instant::now();
            let target = render_batches_persistent_target(&ctx, w, h, &b, &cam, &SceneLights::web_roblox(), clear, &FrameEffects::NONE, &mut cache).expect("klatka");
            let c = t.elapsed().as_secs_f64() * 1e3;
            let img: RgbaImage = read_texture_rgba8(&ctx, &target, w, h).expect("odczyt");
            if i > 0 { cpu.push(c); all.push(t.elapsed().as_secs_f64() * 1e3); }
            if let (0, Some(p)) = (i, save) { img.save_png(&out.join(p)).expect("png"); }
        }
        println!("klatka {w}x{h} {name}: CPU {:.3} ms, z czekaniem na GPU i odczytem {:.3} ms", median(cpu), median(all));
    };
    run("pusta", &|_| vec![], None);
    let fixed = batches(0);
    run("4 panele bez zmian tresci", &|_| fixed.clone(), Some("c-panele-wgpu.png"));
    run("4 panele, gorny i minimapa nowe co klatke (bez czasu rastra)", &|i| batches(i as u32), None);
}
