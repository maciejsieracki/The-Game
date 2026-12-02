# #241 runner recovery after `/dev/shm` reset

## Recovered upstream evidence

- Latest read-only GitHub refs at recovery: `main` = `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`; `codex/civ-save241-followup` = `1dc4f0d682930727f11eabd90d4964dc6a51a8c6`.
- Recovered source artifacts directly from GitHub, without a checkout or build:
  - Commit `285230555d37d6e4cb05cc45ff39ab9f87de8a38`: `retry-menu-test.cjs` and gate analysis.
  - Commit `1dc4f0d682930727f11eabd90d4964dc6a51a8c6`: `11-live-t21-result.json` and `11-operator-t21-checkpoint.md`.
- The 1dc4 result records T16 save/load equality, T20 save, the UI resolution of offer `negot-umowa_handlowa-0-1-t20-1` through the Audience package-level `reject-package` button, and real engine T20→T21. It does not record T25/T30 qualification; the preceding live attempt timed out reopening the pause menu after T21.

## Rebuilt runner and pinned release

- Runner base is the file recovered from commit `28523055`; it is copied unchanged to `retry-menu-test-from-28523055.cjs` (SHA-256 `d7fe1f0b4f69fd7e88978a1243131c54f9a1978b8a4a0bcf8626d8b57c2a1459`).
- Current runner `retry-menu-test.cjs` adds the verified Audience-level `button[data-negot-act="reject-package"]` action, waits for the rendered offer row(s) to disappear, and retries the real MENU click once after waiting for end-turn idle. It captures button/dialog state if the pause menu still does not open. SHA-256 `00754781575fe347f2b8cb27ecce71f3f0c453dcf7fd0de07ee36b6b78fb9e28`.
- `node --check /dev/shm/q241-recovery/retry-menu-test.cjs` passes.
- Pinned FALA949 bundle fetched as a read-only raw file from commit `a063997827f7bed2082529a408fa369f571c8442`, path `gra-robocza/Gra-ROBOCZA.html`, now `/dev/shm/q241-recovery/index-FALA949.html`. SHA-256 `52220645faf63cf9edb24ff585494d9e12d4a35715203b3d1dfbb234ea3d57d1`, matching the previously verified pin. No rebuild was run.

## Live status

No Chromium was launched during this recovery. The runner is prepared for one run only after the priority stockpile test releases the slot. Use separate output under `/dev/shm/q241-recovery/runs/`; do not overwrite the GitHub-recovered result or earlier evidence. Do not treat T25/T30 as complete until that run reaches each turn, saves via the menu, advances a real turn, reloads via the menu, and matches all five state fields.

No product files, `main`, or remote refs were changed; nothing was pushed.
