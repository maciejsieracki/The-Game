# C22/MIG15/TASK04/G30/OP/CITY-NAV-IDENTITY/01

Status: BLOCK (runtime unavailable by task constraint)

## Scope

Prepare and qualify UI navigation to a specific city by name, with target identity confirmed before a purchase action. The required collision case has two distinct cities with the same displayed name. This artifact is a test contract only; it does not change application inputs, reports, or product files.

## Acceptance contract for a host run

1. Start from a state containing two distinct city records with the same visible name and different stable identities (for example, IDs and coordinates). Use synthetic fixture data only.
2. Search or invoke navigation using the shared city name. The UI must present enough identity context to distinguish both candidates (stable ID and location are sufficient).
3. Choose candidate A and verify the navigation target resolves to A's identity, not merely the matching name. Repeat for candidate B.
4. Before purchase, show the selected target identity in the confirmation surface. Cancel or withhold purchase if the current selection identity differs from the identity originally chosen.
5. Attempt a stale-selection case: change the selected city after opening the purchase confirmation. The purchase must be blocked or the confirmation must refresh to the new identity before any transaction is committed.
6. Record visible UI evidence plus a structured capture containing the query, candidate identities, chosen identity, pre-purchase identity, and transaction outcome. Redact no synthetic fixture fields; do not capture private user data.

## Required assertions

- Equal city names do not collapse distinct city identities.
- Navigation destination is keyed by stable identity, not by display name alone.
- The purchase action is gated on identity equality between the chosen destination and the currently confirmed destination.
- Zero purchase side effects occur on mismatch or stale identity.

## Execution status and limits

No application runtime, browser, Chrome, WSL product environment, or private data was accessed. No UI test was executed. Therefore the contract above is not a PASS and does not establish that the current product implements these behaviors. Existing archived batch/cost/retry assertions seen in the migration workspace do not constitute evidence for duplicate-name navigation or pre-purchase identity control.

Required next evidence: a permitted host-side run against an explicitly synthetic two-city fixture, with the structured capture and UI evidence described above. Known session/turn IDs: UNKNOWN.