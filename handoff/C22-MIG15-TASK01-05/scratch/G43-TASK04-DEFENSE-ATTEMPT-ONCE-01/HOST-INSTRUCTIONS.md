# Offline prepared host instructions

No host command was run in this defense task. The isolated runner must first pass the exact preflight and host authorization conditions already required by the OP. At host startup it creates `host-output` then scans for unresolved journals and an active claim before it prepares the browser. An UNKNOWN or unresolved INTENT blocks the run. Do not delete `.click-dispatch-active`, edit a journal, or retry a blocked attempt to clear the fence.

Attempt output retains `map-review.png` and the existing result diagnostics. For a terminal ACKNOWLEDGED attempt, the active claim is released after the terminal journal record is fsynced. A repeated attempt using the same output directory cannot create a second INTENT because journal creation is exclusive. Any journal/claim storage error blocks before dispatch.

Directory fsync is unavailable on this Windows host (EPERM), so this is not a full power-loss durability guarantee. The package relies on exclusive file creation and fsync of file contents for normal process restart safety. If the storage platform does not honor these semantics, do not use the prepared workflow.
