# C22/MIG15/TASK05/G33/OP/QUEUE-PREFLIGHT/01

Offline queue-probe preflight integration. The launcher checks the G32 Playwright Core content manifest before starting the isolated G30 TASK05 public queue probe. The child has a configurable timeout (`G33_QUEUE_TIMEOUT_MS`, default 120000 ms); timeout termination uses the child handle created by this launcher. The copied probe disconnects from an attached browser instead of closing it.

Run the offline checks from the migration root:

```powershell
node scratch/G33-TASK05-OP-QUEUE-PREFLIGHT-01/selftest.cjs
```

The host-only probe is not run by this fixture. A host command would first verify the package and then invoke the copied probe as a child; no Chrome or CDP endpoint is used here.
