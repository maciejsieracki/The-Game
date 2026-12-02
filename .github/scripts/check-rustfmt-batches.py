#!/usr/bin/env python3
"""Check rustfmt on all local Cargo targets without one oversized command."""

import json
from pathlib import Path
import subprocess
import sys


def local_targets(manifest):
    pending = {manifest.resolve()}
    seen = set()
    targets = {}
    while pending:
        current = pending.pop()
        if current in seen:
            continue
        seen.add(current)
        metadata = subprocess.check_output(
            ["cargo", "metadata", "--format-version", "1", "--no-deps",
             "--manifest-path", str(current)],
            text=True,
            encoding="utf-8",
        )
        for package in json.loads(metadata)["packages"]:
            seen.add(Path(package["manifest_path"]).resolve())
            for dependency in package["dependencies"]:
                dependency_path = dependency.get("path")
                if dependency_path:
                    pending.add((Path(dependency_path) / "Cargo.toml").resolve())
            for target in package["targets"]:
                targets[Path(target["src_path"]).resolve()] = target["edition"]
    return targets


def main(manifest):
    targets = local_targets(manifest)
    if not targets:
        raise SystemExit("Cargo metadata returned no local targets.")
    failures = 0
    for edition in sorted(set(targets.values())):
        paths = sorted(str(path) for path, target_edition in targets.items()
                       if target_edition == edition)
        args = ["rustfmt", "--edition", edition, "--check"]
        batch = []
        size = 0
        for path in paths:
            arg_size = len(path.encode("utf-16-le")) // 2 + 3
            if arg_size > 15_000:
                raise SystemExit(f"Target path exceeds the formatter argument budget: {path}")
            if size + arg_size > 15_000:
                failures += subprocess.run(args + batch, check=False).returncode != 0
                batch = []
                size = 0
            batch.append(path)
            size += arg_size
        if batch:
            failures += subprocess.run(args + batch, check=False).returncode != 0
        print(f"Rust {edition}: checked {len(paths)} targets", flush=True)
    return int(failures != 0)


if __name__ == "__main__":
    raise SystemExit(main(Path(sys.argv[1])))
