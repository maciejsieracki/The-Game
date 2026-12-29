# C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-03 — BLOCK

- Result UTC: 2026-12-28 19:43:36 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; assignment identifies input seq7858.
- Evaluated `scratch/G30-TASK02-OP-PROBE-DEFENSE-03/probe.cjs`: 15,559 bytes, SHA-256 `a36a512283534f94a925dfc4700e24e8ccde24b2e73998798993d249c61ee692` (matches assignment).

## Findings

The revised selectors agree with current pinned source text: panel root `.civ-cs-drawer[role="dialog"][aria-label="Panel miasta"]`, title `#cname` within that panel, and owner badge `.civ-cs-tab-panel[data-tab="miasto"] .mbadge:has(> b.gold)`. The configured treasury value selector is still used and the adapter follows its closest `.civ-hud-chip[data-act="skarbiec"]` to prefer the public exact `aria-label`/`title` for compact amounts. It imports the pinned 7660 `readUniqueVisible` and 7680 transaction validator and connects actual selector reads to all three before/after/readback snapshots.

There is a real UI-state requirement: current source initializes `activeDrawerTab` to `plony`, and `tabPanel()` adds `hidden` to all non-active tabs. Thus the `miasto` owner badge is hidden by default. This probe has no host-run mode and performs no public tab click; the self-test simply constructs a DOM with the `miasto` tab visible. The selector path will block until a user/other step has opened that tab. The README acknowledges that the tab must be visible but does not implement or demonstrate that public UI transition.

The structural test is stronger than returning canned values by selector string: it builds a parent/child tree, parses a small CSS subset including descendant relationships and direct-child `:has`, and invokes the imported reader and validator. Still, it is a handcrafted miniature DOM. Its visibility implementation treats `hidden` and inline `display:none` as hidden, but does not model browser CSS cascade, computed `visibility`, opacity, layout, or native selector behavior. It cannot establish actual rendered visibility, tab transitions, or the real treasury accessible label. Its hidden/foreign/duplicate negatives pass within that limited model.

The source and exact index.html hashes are pinned independently, but the code does not establish that source HEAD `0168941e3d084207402bd8fc4c21457764b3f703` generated the pinned bundle. The adapter does not validate title/owner/treasury markup in the frozen build, and no browser runtime was used. Current source evidence therefore does not prove selector compatibility with that pinned build.

## Offline checks

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-03/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-03/probe.cjs --self-test` — PASS. Source-shaped tree positive validates owner `AI → Gracz`, balance `1,000 → 980 → 980`, delta `-20`; negatives reject foreign city, hidden owner, wrong owner, missing owner/name, hidden city, duplicate owner and duplicate matching city.
- These are synthetic structural tests only. There is no host-run command. No Chrome, WSL, product, or replay was used; product session and turn are unobserved.

## Input pins

All probe-declared pins passed during self-test:

- 7660 selector config: 1,340 bytes, `6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432`.
- 7660 selector tests: 3,110 bytes, `6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c`.
- 7680 validator: 6,317 bytes, `665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0`.
- `cityPanel.ts`: 649,023 bytes, `1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f`.
- `hud.ts`: 120,452 bytes, `d541de0edf60b6ba06ec700928ea00dccb729a94246dcc56829c5a7a862feb77`.
- `hudChip6c.ts`: 6,177 bytes, `696869709ea3f064dd6e09e4edc9350942c21de944fe35b3eebd9fff3c7fdbdd`.
- Pinned `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.

Verdict: BLOCK for real UI and pinned-build compatibility. The offline source-shaped DOM path and validator integration are demonstrated, but the required owner tab is hidden by default, visibility is only approximated, and source-to-build provenance/runtime evidence is absent.
