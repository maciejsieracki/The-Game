# Same milestone lines as web-milestones.mjs, printed by the port (work copy port-ms only).
p='/tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run/port-ms/engine/src/wprof.rs'
t=open(p).read()
a="#[inline] pub fn c(name: &'static str) { if *ON { add(name, 1) } }"
assert t.count(a)==1
t=t.replace(a,'''static W0: std::sync::LazyLock<(u64, std::time::Instant)> = std::sync::LazyLock::new(|| (cpu_ns(), std::time::Instant::now()));
#[inline] pub fn c(name: &'static str) {
    if !*ON { return; }
    let w0 = *W0;
    add(name, 1);
    if name != "x.aStarTarget_expanded" { return; }
    P_.with(|p| {
        let p = p.borrow();
        let v = p.cnt[name];
        if v % 5_000_000 == 0 {
            let g = |k: &str| p.cnt.get(k).copied().unwrap_or(0);
            println!("milestone aStarTarget_expanded={v} cpu_s={:.1} wall_s={:.1} aStarSea_expanded={} force_candidates={} force_failed={}",
                (cpu_ns() - w0.0) as f64 / 1e9, w0.1.elapsed().as_secs_f64(), g("x.aStarSea_expanded"), g("d.force_candidates"), g("d.force_failed"));
        }
    })
}''')
open(p,'w').write(t)
