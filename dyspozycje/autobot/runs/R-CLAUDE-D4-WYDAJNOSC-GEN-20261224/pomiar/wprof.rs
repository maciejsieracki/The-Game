use std::cell::RefCell;
use std::collections::BTreeMap;
#[derive(Default)]
struct P { cur: Option<(&'static str, u64, std::time::Instant)>, ph: Vec<(&'static str, f64, f64)>, cnt: BTreeMap<&'static str, u64>, tm: BTreeMap<&'static str,(u64,u64)> }
thread_local!(static P_: RefCell<P> = RefCell::new(P::default()));
pub fn cpu_ns() -> u64 {
    std::fs::read_to_string("/proc/thread-self/schedstat").unwrap().split(' ').next().unwrap().parse().unwrap()
}
pub fn phase(name: &'static str) {
    P_.with(|p| { let mut p = p.borrow_mut(); let (c, t) = (cpu_ns(), std::time::Instant::now());
        if let Some((n, c0, t0)) = p.cur.take() { p.ph.push((n, (c - c0) as f64 / 1e9, (t - t0).as_secs_f64())); }
        p.cur = Some((name, c, t)); });
}
#[inline] pub fn add(name: &'static str, n: u64) { if !*ON { return; } P_.with(|p| *p.borrow_mut().cnt.entry(name).or_default() += n) }
pub struct T(&'static str, Option<std::time::Instant>);
pub fn time(name: &'static str) -> T { T(name, TM.then(std::time::Instant::now)) }
impl Drop for T { fn drop(&mut self) { let Some(t0) = self.1 else { return }; let e = t0.elapsed().as_nanos() as u64; P_.with(|p| { let mut p = p.borrow_mut(); let x = p.tm.entry(self.0).or_default(); x.0 += 1; x.1 += e; }) } }
pub fn dump() { P_.with(|p| { let p = p.borrow();
    for (n, c, w) in &p.ph { println!("phase {n} cpu={c:.3} wall={w:.3}"); }
    for (n, v) in &p.cnt { println!("count {n}={v}"); }
    for (n, v) in &p.tm { println!("fn {n} calls={} wall={:.3}", v.0, v.1 as f64 / 1e9); } }) }
static ON: std::sync::LazyLock<bool> = std::sync::LazyLock::new(|| std::env::var_os("WCNT").is_some());
#[inline] pub fn c(name: &'static str) { if *ON { add(name, 1) } }
static TM: std::sync::LazyLock<bool> = std::sync::LazyLock::new(|| std::env::var_os("WTIME").is_some());
static PROTO: std::sync::LazyLock<bool> = std::sync::LazyLock::new(|| std::env::var_os("PROTO").is_some());
pub fn proto() -> bool { *PROTO }
