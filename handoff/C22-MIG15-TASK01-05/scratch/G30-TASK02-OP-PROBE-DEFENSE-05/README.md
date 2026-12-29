# TASK02 public tab visibility defense 05

This copy addresses EVAL 7909 against seq7893. It keeps all game actions out of scope and adds one host-run DOM observation mode. It never launches Chrome.

## Visibility guard

Before a public click or text read, the host adapter evaluates a closure-free function in the target DOM. It walks the target and its ancestors, blocking `opacity: 0`, `display:none`, `visibility:hidden/collapse`, and any `aria-hidden="true"`. Before the tab click it also checks the target center with `document.elementFromPoint`; a hit outside the button blocks as an occluded interaction point. The adapter then uses the ordinary Playwright `button.click()` path without `force` or visibility/style mutation. After the click it waits for the owner badge and repeats opacity/ancestor checks.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs --self-test` — PASS for the synthetic, source-shaped public-click path and validator call.
- Targeted negatives block: zero opacity on the button; zero opacity on a city-dialog ancestor; `aria-hidden` on a city-dialog ancestor; an obscured button center; hidden/ambiguous tab button; owner hidden after click; zero-opacity owner; and `aria-hidden` on the owner-tab ancestor.
- These are structural test-double cases, not real browser visibility evidence. They do not qualify the game or pinned build.

## Host command for actual DOM

Run this only in the approved host environment while holding the existing shared flock and using its already-running Chrome CDP endpoint. The command attaches; it does not launch a browser, click an acceptance/transaction control, or change game state. Its sole public action is selecting the Miasto view if needed.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_EXPECTED_CITY_NAME = '<visible city title>'
node scratch/G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs --host-run
```

The host command checks Playwright Core 1.56.1 at `scratch/G30-host-pw1561/node_modules/playwright-core`, requires exactly one visible target city and public Miasto button, checks the real opacity/aria/hit-test path, clicks normally, then reads visible city name/owner/treasury. It reports `PUBLIC_DOM_OBSERVED`, never a game PASS. This task did not run that command.

## Limits and identity

Source HEAD is `0168941e3d084207402bd8fc4c21457764b3f703`; source file and pinned `index.html` hashes are checked separately. No proof connects that source tree to the bundle or runtime, so the exact-build relationship remains BLOCK. No Chrome, WSL, product, or Codex process was used.

Operator session ID: `UNKNOWN`. Product session ID: `UNKNOWN`. Product turn ID: `UNKNOWN`.
