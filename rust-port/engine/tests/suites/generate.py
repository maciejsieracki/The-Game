#!/usr/bin/env python3
"""Generator grup testów silnika (D5 TESTY-ENGINE-BINARKI; D5 TESTY-GRUPY-STABILNE).

Pliki tests/*.rs ZOSTAJĄ na miejscu, bez zmian treści. Pliki bez zależności od
stanu procesu i bez ścieżek względem korzenia crate'a trafiają jako moduły
(`#[path]`) do kilku grup tests/suites/gNN.rs, czyli do kilku binarek zamiast
kilkuset. Pliki niebezpieczne zostają samodzielnymi targetami: wykryte
(`crate::`, także w plikach dołączanych przez `mod`) albo z listy MANUAL_STANDALONE.
Wolne targety (SLOW_TESTS) są samodzielne z `test = false`: krok główny CI
(`cargo test --all-targets`) ich nie buduje ani nie uruchamia, a osobny krok
w rust-engine.yml uruchamia je zawsze.

Przydział do grupy zależy wyłącznie od nazwy pliku (skrót sha256 z solą modulo
GROUP_COUNT). Dodanie, usunięcie lub zmiana nazwy pliku zmienia więc najwyżej
jedną grupę (przy zmianie nazwy: dwie) oraz README i Cargo.toml tylko wtedy, gdy
zmienia się lista samodzielnych targetów.

Uruchamianie (z katalogu rust-port/engine):
    python3 tests/suites/generate.py          # zapis: grupy, README, blok w Cargo.toml
    python3 tests/suites/generate.py --check  # bez zapisu; kod 1 gdy pliki są nieaktualne

Strażnik tests/suite_guard.rs czerwieni zestaw, gdy plik nie ma rejestracji
albo należy do dwóch kroków CI naraz.
"""

import hashlib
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

# Salt of the group hash. Candidates measured on 2026-12-24 (largest/smallest group):
# "" 1.71, "-1" 1.48, "-2" 1.29, "-3" 1.74, "-4" 1.46, "-5" 1.97. "-2" is the most even one
# (sizes 42..54 for 581 grouped files); the limit is 1.6.
GROUP_SALT = "d5-grupy-stabilne-2"

# stem -> powód pozostawienia samodzielnego targetu. Tylko przypadki, których generator nie wykrywa sam:
# stan procesu, wywołanie po nazwie (`--test <stem>`). Pliki z `crate::` wykrywa crate_root_reasons().
MANUAL_STANDALONE = {
    "parity_suite": "CI uruchamia `cargo test --test parity_suite`; nazwa targetu bez zmian",
    "suite_guard": "strażnik rejestracji (K6); nie może być modułem grupy, która sprawdza",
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
}

# Slow targets: stem -> (solo run time in seconds, reason). Measured locally on 2026-12-24 with
# `--test-threads=1` on a shared 4-core machine: the sum of the case times of each file (see the
# README). Each one is a standalone target with `test = false`: `cargo test --all-targets` skips it,
# and a separate CI step runs it. Tests are not changed (no #[ignore]).
# Measured 2026-12-24 (1 thread, solo sum of cases per file): 11 files >= 60 s, the next one 54.4 s.
SLOW_THRESHOLD_S = 60
SLOW_TESTS = {
    "p4_1i6_dlugi": (211.2, "suma przypadkow solo, pomiar lokalny"),
    "p6_d4_golden_maps_168x120": (176.3, "suma przypadkow solo, pomiar lokalny"),
    "p6_k5loop_wiring_a_pin": (147.6, "suma przypadkow solo, pomiar lokalny"),
    "p6_ustaw_adv_a": (125.8, "suma przypadkow solo, pomiar lokalny"),
    "p6_sesja_ai_b": (124.6, "suma przypadkow solo, pomiar lokalny"),
    "p6_d4_start_city_names": (119.7, "suma przypadkow solo, pomiar lokalny"),
    "p4_407_fq_speed_bridge": (110.5, "suma przypadkow solo, pomiar lokalny"),
    "p6_ustaw_trudnosc_a": (83.2, "suma przypadkow solo, pomiar lokalny"),
    "p6_sesja_ai_c_players": (78.0, "suma przypadkow solo, pomiar lokalny"),
    "r3d_bitwa_dto_kontrakt": (65.8, "suma przypadkow solo, pomiar lokalny"),
    "p6_d4_relief_seeds": (230.0, "24 przypadki, suma solo, pomiar lokalny; wczesniej w glownym kroku"),
}


# Raw strings, strings, char literals, comments: removed before scanning, so text never counts as code.
NOISE = re.compile(
    r'b?r(#*)".*?"\1|b?"(?:\\.|[^"\\])*"|\'(?:\\.[^\']*|[^\'\\])\'|//[^\n]*|/\*.*?\*/', re.S)
CRATE_PATH = re.compile(r"(?<![\w$])crate\s*::")
PATH_MOD = re.compile(r'#\[path\s*=\s*"([^"]+)"\]\s*(?:#\[[^\]]*\]\s*)*(?:pub(?:\([^)]*\))?\s+)?mod\s+\w+\s*;')
PLAIN_MOD = re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*;", re.M)
LINE_COMMENT = re.compile(r"^\s*//[^\n]*", re.M)


def child_modules(path, text):
    """Files loaded by `mod x;` in `path`: with `#[path]`, or by the default lookup."""
    text = LINE_COMMENT.sub("", text)
    found = []
    for rel in PATH_MOD.findall(text):
        found.append((path.parent / rel).resolve())
    for name in PLAIN_MOD.findall(PATH_MOD.sub("", text)):
        for base in (path.parent, path.parent / path.stem):
            for cand in (base / f"{name}.rs", base / name / "mod.rs"):
                if cand.is_file():
                    found.append(cand.resolve())
    return found


def crate_root_source(stem):
    """First file reachable from tests/<stem>.rs through `mod` which uses `crate::`, or None.

    Inside a group `crate` is the group, not the test file, so such a path stops resolving (E0432).
    """
    todo, seen = [(TESTS / f"{stem}.rs").resolve()], set()
    while todo:
        path = todo.pop(0)
        if path in seen or not path.is_file():
            continue
        seen.add(path)
        text = path.read_text(encoding="utf-8")
        if CRATE_PATH.search(NOISE.sub(" ", text)):
            return path
        todo.extend(child_modules(path, text))
    return None


def standalone_reasons(stems):
    """stem -> reason: the manual list, slow targets, and files which need their own crate root (detected)."""
    for stem, (secs, _) in SLOW_TESTS.items():
        if secs < SLOW_THRESHOLD_S:
            raise SystemExit(f"SLOW_TESTS: {stem} ma {secs} s, próg wejścia to {SLOW_THRESHOLD_S} s")
    reasons = {}
    for stem in stems:
        source = crate_root_source(stem)
        if source is not None:
            reasons[stem] = f"wykryte: `crate::` w {source.relative_to(ENGINE).as_posix()} wymaga korzenia crate'a tego pliku"
    slow = {s: f"wolny, {secs} s solo; `test = false`, osobny krok CI: {why}" for s, (secs, why) in SLOW_TESTS.items()}
    missing = sorted((set(MANUAL_STANDALONE) | set(SLOW_TESTS)) - set(stems))
    if missing:
        raise SystemExit(f"MANUAL_STANDALONE/SLOW_TESTS: brak plików tests/*.rs dla: {', '.join(missing)}")
    return {**reasons, **MANUAL_STANDALONE, **slow}


def top_level_stems():
    return sorted(p.stem for p in TESTS.glob("*.rs"))


def group_of(stem):
    """Group index (0-based) of a file: a function of its name only, never of other files."""
    digest = hashlib.sha256(f"{GROUP_SALT}:{stem}".encode("utf-8")).digest()
    return int.from_bytes(digest[:4], "big") % GROUP_COUNT


def group_stems(stems, standalone):
    groups = {f"g{i + 1:02d}": [] for i in range(GROUP_COUNT)}
    for stem in stems:
        if stem not in standalone:
            groups[f"g{group_of(stem) + 1:02d}"].append(stem)
    return {g: sorted(members) for g, members in groups.items()}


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


def render_readme(groups, standalone):
    where = {s: g for g, members in groups.items() for s in members}
    combat_group = where.get("combat", "g01")
    out = [
        "# Grupy testów silnika (D5 TESTY-ENGINE-BINARKI)",
        "",
        "Plik `tests/<stem>.rs` jest albo samodzielnym targetem o nazwie `<stem>`,",
        "albo modułem grupy `suite_gNN`. Mapa: `python3 tests/suites/generate.py`.",
        "",
        "Przydział do grupy zależy tylko od nazwy pliku (skrót sha256 z solą `GROUP_SALT`",
        "modulo liczba grup). Gdzie leży plik:",
        "",
        "    grep -l '\"../<stem>.rs\"' tests/suites/g*.rs",
        "",
        "README nie wypisuje listy plików: zmieniałaby się przy każdym dodaniu testu.",
        "",
        "Jeden dawny plik testowy:",
        "",
        "    cargo test --locked --test suite_gNN <stem>::",
        "",
        f"Wyjątek `combat` (grupa `suite_{combat_group}`): filtr to podciąg nazwy testu, więc `combat::` łapie też testy",
        "`X_combat::` z tej samej binarki. Sprawdź `cargo test --locked --test suite_gNN combat:: -- --list`",
        "i w razie potrzeby dopisz `-- --skip <nazwa>::`.",
        "",
        "Cała grupa: `cargo test --locked --test suite_gNN`. Samodzielne targety: `cargo test --locked --test <stem>`.",
        "",
        "Stare nazwy: przed zgrupowaniem każdy plik był osobnym targetem `<stem>`. Logi w `dyspozycje/rust-port/**` są historyczne i nie były edytowane; wywołanie `--test <stem>` z nich odpowiada dziś `--test suite_gNN <stem>::` (grupa: grep z wyżej) albo samodzielnemu `--test <stem>` z tabeli poniżej.",
        "",
        "## Wolne testy (osobny krok CI)",
        "",
        "Wpisy `SLOW_TESTS` w generate.py: samodzielny target z `test = false` w sekcji GENERATED Cargo.toml.",
        "`cargo test --all-targets` (krok „All engine targets”) go nie buduje ani nie uruchamia.",
        "Krok „Slow engine targets” w rust-engine.yml (Linux i Windows) uruchamia go zawsze",
        "(`if: always() && !cancelled()`), a krok „Clippy (slow targets)” lintuje go osobnym wywołaniem `--test`.",
        "Strażnik suite_guard czerwieni, gdy wolny target nie ma obu kroków albo należy też do grupy.",
        f"Próg wejścia: {SLOW_THRESHOLD_S} s solo (pomiar lokalny).",
        "",
        "## Koszt przebudowy",
        "",
        "Pomiar lokalny (operator R1, ta sama współdzielona maszyna; czasy wall obciążone, czas CPU stabilniejszy):",
        "",
        "- Przebudowa po edycji jednego pliku testu (`touch tests/p6_m03_centers.rs`, przebudowa celu): PRZED 2,7 s (1 binarka), PO 22 s (przebudowa grupy 48 modułów i linkowanie). Ten koszt przyjęto świadomie w zamian za krótszy bieg w CI.",
        "- Build od zera (`cargo test --locked --all-targets --no-run`): PRZED real 18m28s, target 3,7 GB; PO real 16m03s, target 1,5 GB.",
        "- Krok „All engine targets” w CI: PRZED Linux 1779 s, Windows 3345 s (run 51319405355, commit 3e55584ee); PO Linux 919 s, Windows 1486 s (run 51350733561, commit ecfcb2ee7). Pomiar PO pochodzi z rundy 1 układu; runda 2 przesunęła moduły między g04–g12 i p6_d4_start_hex. Ponowny pomiar na bieżącym commicie wymaga osobnej autoryzacji push. Run 51350733561 zakończył się failure na obu jobach (Linux: exit 101, Windows: exit 1) tym samym testem `edge_tax_for_work_amount_bitexact` (tests/p6_repin_d_work_tax_edge.rs, panic w linii 40). Commit ecfcb2ee7 nie zawiera poprawki 9f0fa1973 (src/domain/work_tax.rs), obecnej w 3e55584ee i w bazie wip, więc porównanie czasów przecina commity różniące się źródłem. Na bieżącym commicie ten test przechodzi (pełny bieg, 0 failed).",
        "- Uzasadnienie 12 grup: przy pomiarze (569 plików, 12 grup po ok. 48) krok testów był 1,94× krótszy (Linux) i 2,25× (Windows) przy progu 1,5×. Więcej grup skraca przebudowę po edycji, ale zwiększa liczbę binarek do linkowania; mniej grup działa odwrotnie. Inna liczba grup nie była mierzona.",
        "- Dodanie jednego pliku (probe na kopii, 2026-12-24): przydział sortowany po kolejności alfabetycznej zmieniał 13 plików (12 grup + README) dla nazwy w środku alfabetu i 2 dla nazwy na końcu; przydział po skrócie nazwy (sha256, sól GROUP_SALT) zmienia 1 plik grupy i nic więcej (5 probe'ów: 5 różnych nazw, 5 różnych grup, README i Cargo.toml bez zmian).",
        "",
        "## Samodzielne targety",
        "",
        "| target | powód |",
        "| --- | --- |",
    ]
    for s, why in sorted(standalone.items()):
        out.append(f"| `{s}` | {why} |")
    return "\n".join(out) + "\n"


def render_cargo_block(groups, standalone):
    out = [BEGIN, "# Testy: autotests wyłączone; każdy target jawnie. Lista generowana."]
    for s in sorted(standalone):
        if s in SLOW_TESTS:
            out.append("# slow target: test = false, so `cargo test --all-targets` skips it; own CI step")
        out += ["[[test]]", f'name = "{s}"', f'path = "tests/{s}.rs"']
        if s in SLOW_TESTS:
            out.append("test = false")
        out.append("")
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
    standalone = standalone_reasons(stems)
    groups = group_stems(stems, standalone)
    files = {}
    for g, gs in groups.items():
        files[SUITES / f"{g}.rs"] = render_group(g, gs)
    files[SUITES / "README.md"] = render_readme(groups, standalone)
    cargo_text = CARGO.read_text(encoding="utf-8")
    files[CARGO] = splice_cargo(cargo_text, render_cargo_block(groups, standalone))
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
