#!/usr/bin/env python3
"""Generator grup testów silnika (D5 TESTY-ENGINE-BINARKI).

Pliki tests/*.rs ZOSTAJĄ na miejscu, bez zmian treści. Pliki bez zależności od
stanu procesu i bez ścieżek względem korzenia crate'a trafiają jako moduły
(`#[path]`) do kilku grup tests/suites/gNN.rs, czyli do kilku binarek zamiast
kilkuset. Pliki niebezpieczne zostają samodzielnymi targetami (lista STANDALONE
z uzasadnieniem).

Uruchamianie (z katalogu rust-port/engine):
    python3 tests/suites/generate.py          # zapis: grupy, README, blok w Cargo.toml
    python3 tests/suites/generate.py --check  # bez zapisu; kod 1 gdy pliki są nieaktualne

Strażnik tests/suite_guard.rs czerwieni zestaw, gdy plik nie ma rejestracji.
"""

import re
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[2]
TESTS = ENGINE / "tests"
SUITES = TESTS / "suites"
CARGO = ENGINE / "Cargo.toml"

BEGIN = "# BEGIN GENERATED TEST TARGETS (tests/suites/generate.py; nie edytować ręcznie)"
END = "# END GENERATED TEST TARGETS"

GROUP_COUNT = 12

# stem -> powód pozostawienia samodzielnego targetu
STANDALONE = {
    "parity_suite": "CI uruchamia `cargo test --test parity_suite`; nazwa targetu bez zmian",
    "suite_guard": "strażnik rejestracji (K6); nie może być modułem grupy, która sprawdza",
    "ai_turn": "`crate::data` w pliku i w src/domain/ai_turn.rs wymaga korzenia crate'a tego pliku",
    "terrain_movement_fix": "`crate::data` w pliku i w src/domain/ai_turn.rs wymaga korzenia crate'a tego pliku",
    "p6_m07a_grow": "ustawia env CIV_RIVER_PROFILE i czyta/zeruje globalny profil rzek (stan procesu)",
    "p6_repin_wojna_d_nav": "ustawia globalne nadpisanie war_all_in_capital (stan procesu)",
    "p4_417a_manual_body_vectors": "zależy od liczby wątków (available_parallelism, thread::scope)",
    "bridge_contract": "CI i tests/bridge_contract.cjs uruchamiają `cargo test --test bridge_contract` (D5-38); nazwa targetu bez zmian",
    "p6_combat_harness": "wywoływany przez skrypt mutacji (`cargo test --test p6_combat_harness`); nazwa targetu zachowana",
    "p6_combat_nan_inf": "wywoływany przez skrypt mutacji (`cargo test --test p6_combat_nan_inf`); nazwa targetu zachowana",
    "p6_m07b2_coast": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_coast`); nazwa targetu zachowana",
    "p6_m07b2_edges": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_edges`); nazwa targetu zachowana",
    "p6_m07b2_q2r4": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_q2r4`); nazwa targetu zachowana",
    "p6_m07b_turn": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b_turn`); nazwa targetu zachowana",
    "p6_m07b3_q3": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b3_q3`, mutate_m07b3_q3.py); nazwa targetu zachowana",
    "p6_m07b4_q4": "wywoływany przez skrypt mutacji (`cargo test --test p6_m07b4_q4`, mutate_m07b4_q4.py); nazwa targetu zachowana",
    "p4_1j_general_target_vectors": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p4_1j_planned_march_bounds": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p4_1j_planned_march_pin_vectors": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p4_1j_planned_march_state": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p4_364_render_frame": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p4_371_reselect": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p4_save_load_bridge": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_repin_wojna_2_r4_save": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_repin_wojna_3_hook": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_wire_war_state": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_wire_war_state_snapshot": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_zapis_erawar_save": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_zapis_migracje_meta_flags": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_zapis_migracje_snapshot_flags": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "p6_zapis_migracje_snapshot_load": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "r3d_sejw_stan_3d": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "replay": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "save_load": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
    "view_overlays_siege_wonder_save": "ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a tego pliku",
}


def top_level_stems():
    return sorted(p.stem for p in TESTS.glob("*.rs"))


def group_stems(stems):
    rest = [s for s in stems if s not in STANDALONE]
    size = -(-len(rest) // GROUP_COUNT)  # ceil
    return {f"g{i + 1:02d}": rest[i * size:(i + 1) * size] for i in range(GROUP_COUNT)}


def render_group(name, stems):
    lines = [
        "// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.",
        f"// Binarka suite_{name}: każdy plik poniżej to dawny osobny target,",
        "// jako moduł o tej samej nazwie. Jeden dawny plik:",
        f"//   cargo test --test suite_{name} <nazwa_pliku>::",
        "// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),",
        "// a plik może mieć moduł o nazwie pliku; oba lint",
        "// dotyczą tylko układu grupy, nie treści testu.",
        "#![allow(clippy::duplicate_mod, clippy::module_inception)]",
        "",
    ]
    for s in stems:
        lines.append(f'#[path = "../{s}.rs"]')
        lines.append(f"mod {s};")
    return "\n".join(lines) + "\n"


def render_readme(groups):
    out = [
        "# Grupy testów silnika (D5 TESTY-ENGINE-BINARKI)",
        "",
        "Plik `tests/<stem>.rs` jest albo samodzielnym targetem o nazwie `<stem>`,",
        "albo modułem grupy `suite_gNN`. Mapa: `python3 tests/suites/generate.py`.",
        "",
        "Jeden dawny plik testowy:",
        "",
        "    cargo test --locked --test suite_g01 <stem>::",
        "",
        "Wyjątek `combat`: filtr `combat::` łapie też testy `data_units_combat::` (filtr to podciąg nazwy testu). Dla stemu `combat` dopisz wyłączenie:",
        "",
        "    cargo test --locked --test suite_g01 combat:: -- --skip data_units_combat::",
        "",
        "(7 testów; bez `--skip` 13.)",
        "",
        "Cała grupa: `cargo test --locked --test suite_g01`. Samodzielne targety: `cargo test --locked --test <stem>`.",
        "",
        "Stare nazwy: przed zgrupowaniem każdy plik był osobnym targetem `<stem>`. Logi w `dyspozycje/rust-port/**` są historyczne i nie były edytowane; wywołanie `--test <stem>` z nich odpowiada dziś `--test suite_gNN <stem>::` (grupa wg sekcji „Grupy”; dla `combat` z `-- --skip data_units_combat::`, patrz wyżej) albo samodzielnemu `--test <stem>` z tabeli poniżej.",
        "",
        "## Koszt przebudowy",
        "",
        "Pomiar lokalny (operator R1, ta sama współdzielona maszyna; czasy wall obciążone, czas CPU stabilniejszy):",
        "",
        "- Przebudowa po edycji jednego pliku testu (`touch tests/p6_m03_centers.rs`, przebudowa celu): PRZED 2,7 s (1 binarka), PO 22 s (przebudowa grupy 48 modułów i linkowanie). Ten koszt przyjęto świadomie w zamian za krótszy bieg w CI.",
        "- Build od zera (`cargo test --locked --all-targets --no-run`): PRZED real 18m28s, target 3,7 GB; PO real 16m03s, target 1,5 GB.",
        "- Krok „All engine targets” w CI: PRZED Linux 1779 s, Windows 3345 s (run 51319405355, commit 3e55584ee); PO Linux 919 s, Windows 1486 s (run 51350733561, commit ecfcb2ee7). Pomiar PO pochodzi z rundy 1 układu; runda 2 przesunęła moduły między g04–g12 i p6_d4_start_hex. Ponowny pomiar na bieżącym commicie wymaga osobnej autoryzacji push. Run 51350733561 zakończył się failure na obu jobach (Linux: exit 101, Windows: exit 1) tym samym testem `edge_tax_for_work_amount_bitexact` (tests/p6_repin_d_work_tax_edge.rs, panic w linii 40). Commit ecfcb2ee7 nie zawiera poprawki 9f0fa1973 (src/domain/work_tax.rs), obecnej w 3e55584ee i w bazie wip, więc porównanie czasów przecina commity różniące się źródłem. Na bieżącym commicie ten test przechodzi (pełny bieg, 0 failed).",
        "- Uzasadnienie 12 grup: 569 plików w grupach (12 grup po ok. 48) dało krok testów 1,94× krótszy (Linux) i 2,25× (Windows) przy progu 1,5×. Więcej grup skraca przebudowę po edycji, ale zwiększa liczbę binarek do linkowania; mniej grup działa odwrotnie. Inna liczba grup nie była mierzona.",
        "",
        "## Samodzielne targety",
        "",
        "| target | powód |",
        "| --- | --- |",
    ]
    for s, why in sorted(STANDALONE.items()):
        out.append(f"| `{s}` | {why} |")
    out += ["", "## Grupy", ""]
    for g, stems in groups.items():
        out.append(f"### suite_{g} ({len(stems)} plików)")
        out.append("")
        out.append(", ".join(f"`{s}`" for s in stems))
        out.append("")
    return "\n".join(out)


def render_cargo_block(groups):
    out = [BEGIN, "# Testy: autotests wyłączone; każdy target jawnie. Lista generowana."]
    for s in sorted(STANDALONE):
        out += ["[[test]]", f'name = "{s}"', f'path = "tests/{s}.rs"', ""]
    for g in groups:
        out += ["[[test]]", f'name = "suite_{g}"', f'path = "tests/suites/{g}.rs"', ""]
    out.append(END)
    return "\n".join(out) + "\n"


def splice_cargo(text, block):
    if BEGIN in text:
        pre, rest = text.split(BEGIN, 1)
        _, post = rest.split(END, 1)
        return pre + block + post.lstrip("\n")
    return text.rstrip("\n") + "\n\n" + block


def build():
    stems = top_level_stems()
    groups = group_stems(stems)
    files = {}
    for g, gs in groups.items():
        files[SUITES / f"{g}.rs"] = render_group(g, gs)
    files[SUITES / "README.md"] = render_readme(groups)
    cargo_text = CARGO.read_text(encoding="utf-8")
    files[CARGO] = splice_cargo(cargo_text, render_cargo_block(groups))
    return files


def main():
    check = "--check" in sys.argv
    files = build()
    stale = []
    for path, text in files.items():
        cur = path.read_text(encoding="utf-8") if path.exists() else None
        if cur != text:
            stale.append(path)
            if not check:
                path.write_text(text, encoding="utf-8")
    if check:
        if stale:
            print("NIEAKTUALNE (uruchom: python3 tests/suites/generate.py):")
            for p in stale:
                print("  " + str(p.relative_to(ENGINE)))
            return 1
        print("OK: grupy i Cargo.toml zgodne z generatorem")
        return 0
    print(f"zapisano {len(stale)} plik(ów); grup: {GROUP_COUNT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
