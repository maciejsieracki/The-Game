# Keyed result — C22/MIG15/TASK04/G30/OP/PUBLIC-CITY-ENTRY-FEASIBILITY/01

- Verdict: `BLOCK` for city-list-to-panel navigation and for name-only identity.
- Source/build: source objects at commit `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; pinned `index.html` SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` (four artifacts checked by `audit.cjs`). `wiki.log` separately records a Wiki marker failure.
- Static behavior: renderer badge is canvas/WebGL with internal cityId; no `data-city-name`; Empire Miasto list exposes cityId in `data-miasto-scope` but only filters the details; map click opens the city panel.
- Name ambiguity: 97 duplicate names across the 15 source pools; source comments also describe same-owner duplicate names after conquest.
- Tests: `node --check audit.cjs` PASS; `node audit.cjs` PASS (`OFFLINE_STATIC_LINK_OK`). No runtime/UI tests were run.
- Host test steps and exact interpretation: see `README.md`.
- Session/turn IDs: `UNKNOWN`.
