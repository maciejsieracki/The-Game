# RESULT

**PASS — isolated actual-function runtime proof.** Node v26.15.1 native `--experimental-strip-types` executed the extracted TypeScript declarations and the exact refusal branch from the isolated corrected Task03 source copy.

Validated outcomes:

- Offer `offer-A` (turn 17) remained pending at turn 17 and expired at turn 18.
- Offer `offer-B` (turn 40) remained pending at turn 40 and expired at turn 41.
- Each expiry changed its actual relation from peace to war, removed its exact inbox ID, and wrote exactly one receipt.
- Offer `offer-R` ran through the exact refusal branch at turn 60, returned the relation to war, removed the exact inbox row, and wrote exactly one refusal receipt.
- Repeating each transition path did not duplicate its receipt; expiry receipt remained in the runtime event journal.
- Receipts carried the exact offer ID, both parties, turn, distinct cause, and actual war status. No offer terms, currency, payer, or third-party fields were present.

The source functions were extracted verbatim from the pinned files; their byte lengths and SHA-256 hashes are included in the machine output. The check used small no-op adapters for unrelated rendering, treaty, and AI-news side effects. It did not boot the game, use Chrome, install dependencies, or edit product files. Event-journal retention here means runtime collection retention, not disk-save durability.

Command: `node scratch/G43-TASK03-OP-RECEIPT-TRANSITION-RUNTIME-01/runtime-regression.cjs`

Result: exit 0; `runtime-output.txt` records all seven passing scenarios and source/function pins.
