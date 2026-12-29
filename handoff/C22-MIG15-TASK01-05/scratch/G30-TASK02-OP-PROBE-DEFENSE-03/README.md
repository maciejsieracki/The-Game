# TASK02 public panel selector defense 03

This copy corrects the city panel selector mismatch reported by EVAL 7823. Inputs 7660 and 7680 remain read-only and hash-pinned; no selector config, validator, game source, or build file was changed.

## Source-derived selectors

At source HEAD `0168941e3d084207402bd8fc4c21457764b3f703`, `cityPanel.ts` renders the panel root as `.civ-cs-drawer[role="dialog"][aria-label="Panel miasta"]`. The city name is `#cname` within that dialog. The owner badge is in `.civ-cs-tab-panel[data-tab="miasto"]` and has a direct `b.gold` child. The `miasto` tab must be visible for the owner read to pass. The previous config root `#cs-miasto` matches zero nodes in the source-shaped tree. The configured treasury value selector from 7660 remains in use; for compact numbers, the read follows its closest public treasury chip and takes its exact accessible `aria-label`.

## Test design and results

`probe.cjs --self-test` uses an in-memory element tree that follows the renderer's parent/child structure and an algorithmic CSS-subset matcher. `querySelectorAll` walks this tree and checks tag, attributes, classes, descendant relationships, and direct-child `:has`; the test does not return fixture values by comparing selector strings.

- A visible `Test City` panel with an owner change `AI → Gracz` and balance `1,000 → 980 → 980` passes through the imported 7660 `readUniqueVisible` and 7680 `validateTransaction` functions.
- The obsolete `#cs-miasto` selector matches zero nodes.
- Foreign city, wrong owner, hidden city, hidden owner, missing city name, missing owner, duplicate owner badge, and duplicate matching city panel each reject or block on that same public read path.
- Compact balance parsing uses source-shaped visible value `1k` plus the enclosing chip's public `aria-label` `Skarbiec: Dokładnie: 1 000`.

No Chrome, WSL Chrome, or product runtime was used. This is a source-shaped DOM contract test, not a live host observation. The source panel labels ownership only as `Gracz` or `AI`, so it cannot distinguish one AI civilization from another.

Product session ID: `UNKNOWN`. Product turn ID: `UNKNOWN`.
