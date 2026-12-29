# G30 TASK04 partial-purchase counter probe

This isolated probe definition targets the missing cross-size case in the existing TASK04 artifacts: the existing 12/42-city cases are full purchases, while the existing partial/retry case uses three cities. This file therefore specifies a partial retry at 12 and 42 cities.

## Host procedure

For each case, start from a clean fixture with one eligible unit type and one exact unit price `u`. Enter `N` in the rendered quantity. Arrange the live budget so the first submit accepts exactly `N-1` orders and leaves one unit in the draft. Read the rendered public accepted-count counter and live gold balance. Then fund exactly one more unit, retry using the rendered purchase control, and read the counter, balance, and queue again.

| N | after partial | retry addition | final public counter |
|---:|---:|---:|---:|
| 12 | 11 | 1 | 12 |
| 42 | 41 | 1 | 42 |

Use the actual live quote for `u`; do not assume a hard-coded balance. Capture balance `B0` immediately before first submit and `B1` after it, then retry balance `B2` before submit and `B3` after it. Require `(B0-B1) = (N-1)u`, `(B2-B3)=u`, and `(B0-B1)+(B2-B3)=Nu`. Compare queue item identities around the retry: all `N-1` previously bought items must remain exactly once, and retry must add exactly one new item. Counter and queue are independent observers.

A runtime result requires the approved host Chrome and exact frozen-build pins, an available direct queue/balance readback, and a concrete result record. This assignment did not provide a host runtime. No browser was attached and no product navigation was replayed. The JSON scenario is a specification, not evidence that the game passed.
