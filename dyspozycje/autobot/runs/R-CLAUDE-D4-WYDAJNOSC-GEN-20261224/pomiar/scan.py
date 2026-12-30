# Adds counters of the linear passes over `open` in a_star_river_to_target (work copy port-scan only).
p='/tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run/port-scan/engine/src/domain/mapgen/rivers_c/trib_trace.rs'
t=open(p).read()
def r(a,b):
    global t; assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
r("        let mut current_idx = usize::MAX;\n","        crate::wprof::add(\"y.pick_min_elems\", open.len() as u64);\n        let mut current_idx = usize::MAX;\n")
r("        open.remove(current_idx);\n","        crate::wprof::add(\"y.remove_shift_elems\", (open.len() - 1 - current_idx) as u64);\n        open.remove(current_idx);\n")
r("            if !open.contains(&nk) {\n","            crate::wprof::c(\"y.contains_calls\");\n            crate::wprof::add(\"y.contains_elems\", open.iter().position(|k| *k == nk).map_or(open.len(), |i| i + 1) as u64);\n            if !open.contains(&nk) {\n")
open(p,'w').write(t)
