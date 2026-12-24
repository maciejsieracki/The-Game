#!/usr/bin/env python3
"""Generator grup testów silnika (D5 TESTY-ENGINE-BINARKI).

Pliki tests/*.rs ZOSTAJĄ na miejscu, bez zmian treści. Pliki bez zależności od
stanu procesu i bez ścieżek względem korzenia crate'a trafiają jako moduły
(`#[path]`) do kilku grup tests/suites/gNN.rs, czyli do kilku binarek zamiast
kilkuset. Pliki niebezpieczne zostają samodzielnymi targetami: wykryte
(`crate::`, także w plikach dołączanych przez `mod`) albo z listy MANUAL_STANDALONE.

Uruchamianie (z katalogu rust-port/engine):
    python3 tests/suites/generate.py          # zapis: grupy, README, blok w Cargo.toml
    python3 tests/suites/generate.py --check  # bez zapisu; kod 1 gdy pliki są nieaktualne

Strażnik tests/suite_guard.rs czerwieni zestaw, gdy plik nie ma rejestracji.
"""

import hashlib
import json
import re
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[2]

# K3 vectors (R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224): tests/p6_marsz_bitwa_gen.mjs generates them from the
# pinned web code (run outside the repo, with node and esbuild). This check only verifies that the file is
# consistent: the pin and the SHA-256 of the current generator, recorded in the vectors. A generator change
# without regeneration is reported as stale.
VECTOR_PIN = "07d2fbd72f758705f8e1d59cc4968027ffbafe75"
VECTOR_JSON = ENGINE / "tests" / "p6_marsz_bitwa_vectors" / "k3.json"
VECTOR_GEN = ENGINE / "tests" / "p6_marsz_bitwa_gen.mjs"
TESTS = ENGINE / "tests"
SUITES = TESTS / "suites"
CARGO = ENGINE / "Cargo.toml"

BEGIN = "# BEGIN GENERATED TEST TARGETS (tests/suites/generate.py; nie edytować ręcznie)"
END = "# END GENERATED TEST TARGETS"

GROUP_COUNT = 12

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
    """stem -> reason: the manual list plus files which need their own crate root (detected)."""
    reasons = {}
    for stem in stems:
        source = crate_root_source(stem)
        if source is not None:
            reasons[stem] = f"wykryte: `crate::` w {source.relative_to(ENGINE).as_posix()} wymaga korzenia crate'a tego pliku"
    missing = sorted(set(MANUAL_STANDALONE) - set(stems))
    if missing:
        raise SystemExit(f"MANUAL_STANDALONE: brak plików tests/*.rs dla: {', '.join(missing)}")
    return {**reasons, **MANUAL_STANDALONE}


def top_level_stems():
    return sorted(p.stem for p in TESTS.glob("*.rs"))


def group_stems(stems, standalone):
    rest = [s for s in stems if s not in standalone]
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


def render_readme(groups, standalone):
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
        "- Uzasadnienie 12 grup: przy pomiarze (569 plików, 12 grup po ok. 48) krok testów był 1,94× krótszy (Linux) i 2,25× (Windows) przy progu 1,5×. Więcej grup skraca przebudowę po edycji, ale zwiększa liczbę binarek do linkowania; mniej grup działa odwrotnie. Inna liczba grup nie była mierzona.",
        "",
        "## Samodzielne targety",
        "",
        "| target | powód |",
        "| --- | --- |",
    ]
    for s, why in sorted(standalone.items()):
        out.append(f"| `{s}` | {why} |")
    out += ["", "## Grupy", ""]
    for g, stems in groups.items():
        out.append(f"### suite_{g} ({len(stems)} plików)")
        out.append("")
        out.append(", ".join(f"`{s}`" for s in stems))
        out.append("")
    return "\n".join(out)


def render_cargo_block(groups, standalone):
    out = [BEGIN, "# Testy: autotests wyłączone; każdy target jawnie. Lista generowana."]
    for s in sorted(standalone):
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
    standalone = standalone_reasons(stems)
    groups = group_stems(stems, standalone)
    files = {}
    for g, gs in groups.items():
        files[SUITES / f"{g}.rs"] = render_group(g, gs)
    files[SUITES / "README.md"] = render_readme(groups, standalone)
    cargo_text = CARGO.read_text(encoding="utf-8")
    files[CARGO] = splice_cargo(cargo_text, render_cargo_block(groups, standalone))
    return files


def vector_problems():
    """List of K3 vector problems (empty = consistent)."""
    if not VECTOR_JSON.exists() or not VECTOR_GEN.exists():
        return [f"missing {VECTOR_JSON.relative_to(ENGINE)} or {VECTOR_GEN.relative_to(ENGINE)}"]
    doc = json.loads(VECTOR_JSON.read_text(encoding="utf-8"))
    problems = []
    if doc.get("pin") != VECTOR_PIN:
        problems.append(f"{VECTOR_JSON.relative_to(ENGINE)}: wrong pin {doc.get('pin')!r}")
    digest = hashlib.sha256(VECTOR_GEN.read_bytes()).hexdigest()
    if doc.get("generatorSha256") != digest:
        problems.append(
            f"{VECTOR_JSON.relative_to(ENGINE)}: generator changed after the vectors were generated"
        )
    if not doc.get("resolve") or not doc.get("geometry"):
        problems.append(f"{VECTOR_JSON.relative_to(ENGINE)}: empty resolve or geometry section")
    return problems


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
        problems = vector_problems()
        if stale or problems:
            if stale:
                print("NIEAKTUALNE (uruchom: python3 tests/suites/generate.py):")
                for p in stale:
                    print("  " + str(p.relative_to(ENGINE)))
            for problem in problems:
                print("VECTORS STALE: " + problem)
                print("  (regenerate: node tests/p6_marsz_bitwa_gen.mjs <pinned gra/src> <esbuild> > "
                      "tests/p6_marsz_bitwa_vectors/k3.json)")
            return 1
        print("OK: groups and Cargo.toml match the generator; K3 vectors match the generator")
        return 0
    print(f"zapisano {len(stale)} plik(ów); grup: {GROUP_COUNT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
