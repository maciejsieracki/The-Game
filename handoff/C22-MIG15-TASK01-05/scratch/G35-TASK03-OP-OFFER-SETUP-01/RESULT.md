# C22/MIG15/TASK03/G35/OP/OFFER-SETUP/01

Status: offline implementation complete; host runtime not run. The `.cjs` setup creates two tagged public diplomacy offers, confirms the visible sender-to-recipient handoff, reads two distinct pending offer IDs on the recipient seat, and emits a `cityToSeats` handoff object with those IDs and state. No refusal/accept/counter action is called.

Checks: `node --check` PASS; `node --test scratch/G35-TASK03-OP-OFFER-SETUP-01/offer-setup.test.cjs` PASS; the standalone `--offline-check --empty-offer` and `--offline-check` commands both returned the expected rejection. Checks use synthetic data and do not establish product runtime.

Host command and required `C22_PLAYWRIGHT_MODULE` absolute path: see [README.md](README.md). Host command was not run.

| File | Bytes | SHA-256 |
|---|---:|---|
| `offer-setup.cjs` | 10616 | `250AAE44BDD3952DBD5A49FD07BCF1C7707B42D994AB9A8340EBD18CA195FC2A` |
| `offer-setup.test.cjs` | 1188 | `98E46D3B81FC378BF5822D5635A72C2AB48D8AA42545B1D44AC2640B8930132D` |
| `README.md` | 1686 | `A0DFDF4EF2A71BC054AF161A671200CBBF3954C7755DCB846078777FF66CCE96` |
