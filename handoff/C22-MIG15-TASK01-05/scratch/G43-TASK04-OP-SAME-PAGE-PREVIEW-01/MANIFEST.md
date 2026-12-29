# SHA-256 pins — C22/MIG15/TASK04/G43/OP/SAME-PAGE-PREVIEW/01

Relative to `scratch/G43-TASK04-OP-SAME-PAGE-PREVIEW-01`:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `same-page-preview.cjs` | 11669 | `e9862219ec0989b9b9556d3a7160c357fd0f88a2a32b8caddb2b56f5fab0d13a` |
| `same-page-preview.test.cjs` | 6027 | `4bb290571747f62433c4f914dc3c7f7a991d556c2f5e8d5b15098dbf0a04f357` |
| `README.md` | 2455 | `3860b36db9b4588d9f44f0ad908cac423d2108ca32d4bf8f1e9c0c36dd57314d` |
| `RESULT.json` | 1671 | `f5f731f02c2da94af7d16eb115d97678441c0f3f27eeac9da2a9eb022499b148` |
| `host-9691-a-result.json` | 27709 | `31ce83811de4d2a4d166aeb8e62ebb16c014ec4bd1f1193f8d2141ab72744e5b` |
| `same-page-city-host.cjs` | 27730 | `73858dfc3e5e57de843bd1bf05f13fce65e0172f3f86ce23ca1fe25dcecc6f2c` |
| `render-readiness.cjs` | 21247 | `22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f` |

The host and renderer source copies match the required pins. The wrapper only imports the pinned host module's hashing API and the pinned renderer's PNG parser/digest; it does not call any host launcher, click driver, browser launcher, or page navigation API.
