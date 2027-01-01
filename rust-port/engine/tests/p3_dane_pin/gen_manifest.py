#!/usr/bin/env python3
"""Manifest zgodnosci danych silnika z pinem weba 07d2fbd72 (R-CLAUDE-P3-DANE-PIN).

Uruchomienie z korzenia repo: python3 rust-port/engine/tests/p3_dane_pin/gen_manifest.py [--check]
Czyta wylacznie `git show 07d2fbd72:gra/data/*.json`. Dla kazdego pliku weba, ktory ma odpowiednik w porcie:
- `bytes`: odpowiednik ma byc bajtowo identyczny (FNV-1a 64 bajtow pinu);
- `port_ids`: port dodaje wylacznie pola `id` (sciezki wypisane); po ich usunieciu tresc JSON ma byc rowna pinowi
  (FNV-1a 64 postaci kanonicznej: klucze posortowane, bez spacji).
Pliki bez odpowiednika sa na liscie `missing` z powodem (tabela w raporcie runu).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

PIN = "07d2fbd72"
ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).with_name("manifest.json")
PORT = ROOT / "rust-port/engine/data"
# Pliki, w ktorych port ma celowa warstwe `id` (DATA-ID-A).
ID_LAYER = ["resources.json", "society-params.json", "tech.json"]
# Pliki weba trzymane w porcie tylko jako tabele `data/derived/` (te same wartosci; komentarze/opisy moga sie roznic).
DERIVED = [
    "army-consolidation-params.json",
    "diplomacy-aggressor-params.json",
    "diplomacy-tick-params.json",
    "diplomacy-war-peace-params.json",
    "war-allin-params.json",
]


def fnv1a(data: bytes) -> str:
    h = 0xCBF29CE484222325
    for b in data:
        h = ((h ^ b) * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    return f"{h:016x}"


def show(path: str) -> bytes:
    return subprocess.check_output(["git", "-C", str(ROOT), "show", f"{PIN}:{path}"])


def port_only_ids(pin, port, path, out):
    if isinstance(port, dict) and isinstance(pin, dict):
        for k in port:
            if k not in pin:
                if k != "id":
                    raise SystemExit(f"pole spoza listy wyjatkow: {path}/{k}")
                out.append(f"{path}/{k}")
            else:
                port_only_ids(pin[k], port[k], f"{path}/{k}", out)
        missing = set(pin) - set(port)
        if missing:
            raise SystemExit(f"brak pol pinu w {path}: {sorted(missing)}")
    elif isinstance(port, list) and isinstance(pin, list) and len(pin) == len(port):
        for i, (a, b) in enumerate(zip(pin, port)):
            port_only_ids(a, b, f"{path}/{i}", out)
    elif pin != port:
        raise SystemExit(f"rozna wartosc: {path}: pin={pin!r} port={port!r}")


def values_only(value):
    """Usuwa komentarze (`_*`) oraz `opis`/`sekcja` - porownanie samych wartosci."""
    if isinstance(value, dict):
        return {k: values_only(v) for k, v in value.items() if not k.startswith("_") and k not in ("opis", "sekcja")}
    if isinstance(value, list):
        return [values_only(v) for v in value]
    return value


def canonical(value) -> bytes:
    text = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    # serde_json zapisuje wykladnik bez zera wiodacego (1e-9), Python z zerem (1e-09).
    return re.sub(r"(?<=[0-9])e-0(?=[0-9])", "e-", text).encode()


def main() -> int:
    names = subprocess.check_output(
        ["git", "-C", str(ROOT), "ls-tree", "-r", "--name-only", PIN, "gra/data"], text=True
    ).split()
    names = sorted(n[len("gra/data/") :] for n in names if n.endswith(".json"))
    manifest = {"pin": PIN, "pin_json_count": len(names), "files": {}, "derived": {}, "missing": []}
    for name in names:
        raw = show(f"gra/data/{name}")
        local = PORT / name
        if not local.exists():
            manifest["missing"].append(name)
            if name in DERIVED:
                manifest["derived"][name] = fnv1a(canonical(values_only(json.loads(raw))))
        elif name in ID_LAYER:
            ids = []
            port_only_ids(json.loads(raw), json.loads(local.read_text(encoding="utf-8")), "", ids)
            manifest["files"][name] = {"port_ids": ids, "canonical": fnv1a(canonical(json.loads(raw)))}
        else:
            manifest["files"][name] = {"bytes": fnv1a(raw)}
    text = json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
    if "--check" in sys.argv:
        if OUT.read_text(encoding="utf-8") != text:
            print("manifest.json rozni sie od wyniku generatora")
            return 1
        return 0
    OUT.write_text(text, encoding="utf-8")
    print(f"{len(manifest['files'])} plikow z odpowiednikiem, {len(manifest['missing'])} bez")
    return 0


if __name__ == "__main__":
    sys.exit(main())
