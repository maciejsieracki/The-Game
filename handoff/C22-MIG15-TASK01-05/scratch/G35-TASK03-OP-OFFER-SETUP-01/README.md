# C22/MIG15/TASK03/G35/OP/OFFER-SETUP/01

Standalone setup stage for two hot-seat human players. It creates a tagged pact offer and audience offer through the public inbox composer, uses the ordinary turn handoff, then reads both distinct public offer IDs from the recipient seat. It emits `cityToSeats` with the IDs and pre-refusal state for the downstream CITY-TO-SEATS stage. It never refuses, accepts, or counters an offer.

## Host command

Run only in the authorized host environment with the existing Chrome CDP endpoint and a prepared two-human hot-seat game. Set the absolute host-provided Playwright module path; the script does not launch Chrome.

```powershell
$env:C22_PLAYWRIGHT_MODULE = '<absolute host-provided path to playwright-core>'
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_EXPECTED_SENDER = '<visible sender label>'
$env:C22_EXPECTED_RECIPIENT = '<visible recipient label>'
$env:C22_RUN_TAG = 'G35-<unique-safe-suffix>'
$env:C22_OFFER_SETUP_OUTPUT = 'scratch/G35-TASK03-OP-OFFER-SETUP-01/host-result-<unique>.json'
node scratch/G35-TASK03-OP-OFFER-SETUP-01/offer-setup.cjs --host-run
```

Each invocation is one-shot: use a new run tag and output path. The file is created exclusively. A host run was not performed for this offline task.

## Offline negative checks

```powershell
node --test scratch/G35-TASK03-OP-OFFER-SETUP-01/offer-setup.test.cjs
node scratch/G35-TASK03-OP-OFFER-SETUP-01/offer-setup.cjs --offline-check --empty-offer
node scratch/G35-TASK03-OP-OFFER-SETUP-01/offer-setup.cjs --offline-check
```

These synthetic checks cover empty offers and wrong recipient only. They do not establish browser or product runtime behavior.
