# C22/MIG15/TASK04/G43/DEFENSE/ATTEMPT-ONCE/01 — offline defense result

**Defense offline checks passed; upstream EVAL BLOCK preserved and not overturned.** This WIP adds atomic per-attempt INTENT creation and a parent dispatch claim to the exact prior OP source. No Chrome, host, WSL, product, approval, real click, or P8 action occurred.

## Results

- Existing strict-double coverage passed.
- Existing click outcome regression coverage passed.
- New `attempt-once-defense.test.cjs` passed: same ID+directory replay refused; restart after UNKNOWN refused; new attempt blocked while UNKNOWN claim remains; concurrent same-attempt and distinct-attempt invocations each yielded exactly one dispatch; a simulated INTENT fsync failure blocked dispatch and restart; host startup scanner accepts terminal ACK and blocks invalid/unresolved journals.
- JS syntax check passed.

The click route first fsyncs an exclusive INTENT file and then an exclusive active-dispatch claim. The claim is released only after ACKNOWLEDGED is durably appended. UNKNOWN, malformed state, or uncertain storage leaves a persistent fence. No second INTENT can be created for the same attempt journal path. Host startup scans the output root before browser preparation to block unresolved prior runs.

## Durability limit

This host does not permit directory fsync (EPERM). The guarantee is limited to fsynced file contents and exclusive creation under ordinary process restarts on the local filesystem. Sudden power-loss durability of new directory entries is not claimed. A failed file sync/create blocks before dispatch. No automatic recovery clears an ambiguous fence.

## Preserved upstream findings

The original G43 POINT-GATE-CHECK BLOCK and independent JOURNAL-CHECK BLOCK remain intact. The journal EVAL BLOCK specifically reproduced a second click on a second same-attempt invocation and found no host-start fence after UNKNOWN. This defense targets those findings but has not received independent re-EVAL.

## Source pins

Base source seq9159: 21,306 bytes, SHA-256 `57a23e498530d223b906e63327b29a2971fa2302233bbf2d250f84f55ba1a2ed`. The original OP outputs are seq9159–9168; reservation seq9112. EVAL input pins are seq9224–9226, BLOCK seq9227–9230. Artifact hashes for this defense copy are in `MANIFEST.sha256` (self-excluded).
