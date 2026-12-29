# Host instructions

This task is **BLOCK** based on static inspection of the pinned public build. There is no supported public receipt selector to exercise in Chrome, so no browser run is requested and no runtime qualification is claimed.

Run the offline checks from the workspace root:

```powershell
node scratch/G41-TASK02-OP-PUBLIC-RECEIPT-READER-01/offline-test.cjs
```

The test verifies the exact frozen `index.html` byte count and SHA-256, then checks the emitted public event and diplomacy templates. A future host observation is useful only if it can show an actual public, post-turn receipt template that binds one offer ID, both stable player IDs, and the settled result. An event title, rendered offer terms, inbox card, or coincidental matching string ID does not meet that contract.
