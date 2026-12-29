# C22/MIG15/TASK04/G43/EVAL/RECRUIT-COST-CHECK/01

**Result: PASS_OFFLINE_FUNCTION_BODY_REGRESSION_ONLY.** UI qualification remains `NOT_TESTED`; workflow is STOP and P8 is HOLD. No UI, browser, Chrome, host, click, approval, product edit, or save mutation occurred.

## Recomputed OP package pins

All six pins in the OP `MANIFEST.md` were recomputed from the copied bytes and match:

- `runtime.cjs`: 9,300 bytes, `04e17aff48ae9f104c9f3e6fdb3c72b21832a4ec1ca859da35ff6185b5b26027`
- `test.cjs`: 3,021 bytes, `f8e441622da9078b653ac4d992647746cb826cf11ff8439df12eb28c3617ce35`
- `main.pinned.ts`: 3,088,749 bytes, `46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e`
- `empire-recruit-plan.pinned.ts`: 11,044 bytes, `96ea62fc9ae9fea75eba9ca5f05d724383d45279e722c32bf50b9155697e66d3`
- `README.md`: 1,900 bytes, `93f05762b9b7fca4a62396b78584ea4a3d9b686532ab0f3dbe41b7f0e6bf2d27`
- `RESULT.json`: 2,374 bytes, `64f87428063939106c174131739603eff5771d7da57fccb1868ac522f4641b91`

The separately checked frozen build input `scratch/host-task14-cfbe3ae0-02/index.html` is 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. Source identity recorded by the OP is commit `0168941e3d084207402bd8fc4c21457764b3f703`, source index tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, main Git blob `ccdd8a34a461ae14804a1750eff933bb06b64bc3`, and planner Git blob `e2770d1d36ca391ac9959124d47884b280e2af04`.

## Source body verification

The EVAL checks SHA-256 values for the extracted original source bodies before running cases:

| Function body | SHA-256 |
|---|---|
| `purchaseRecruitmentUnit` | `8b468b49c86af3c62f3dbf8bc54f8c5ed6d5e1850c568ff6df9d9259500d6fe9` |
| `empireRecruitCityInputs` | `4c1b3e82d304734389f2b081c1d28b5c545dffbf5dcd5cdf837047601d496ed1` |
| `empireRecruitCityKoszt` | `6bb9715e24e4867e659e13b22b0f2cd8a5f447cd1a91ea2f81c40397a514915f` |
| `orderEmpireRecruitment` | `5d463b2bc9efd6140f41053fc2b5e6a5d4a197b6c6de124e4992c34127b95989` |
| `toCount` | `b84bd6b63167ed597bf9cda82ef168c183bbe74b0f99748d7433fe2c1bf7bb24` |
| `planEmpireRecruitment` | `612a88a8aba661246ab48ca4b4139c1ffbee57e7327a1cf9e348ace69485b5cf` |
| `maxAffordableEmpireRecruits` | `4028c76f371ab56e754ddd4c5accd16164569ea95fdf694eec2f236c0b82f5fe` |
| `executeEmpireRecruitment` | `42de64c13dd6fbdc81403473ff7aebde746c9df4f5e6f032548f2821519a58fd` |

Only the OP's enumerated TypeScript annotations are erased for Node VM execution; the executed bodies are extracted from the pinned files.

## Independent results

- **12 cities:** requested 3 and then repeated with 9; accepted 3 + 9. At 10 gold and 2 manpower per unit, final balances were 99,880 gold and 11,976 manpower. Queue total was 12, with exactly one Warrior per city and no duplicates.
- **42 cities:** requested 3 and then repeated with 39; accepted 3 + 39. Final balances were 99,580 gold and 41,916 manpower. Queue total was 42, with exactly one Warrior per city and no duplicates.
- **Gold-only limit:** with 25 gold, ample manpower, and an order request of 5, accepted 2; 5 gold remained and 1,196 manpower remained.
- **Manpower-only limit:** with 100,000 gold, 24 manpower, and an order request of 17, accepted 12; 99,880 gold remained and manpower reached zero.
- **Wrong owner, isolated in `wrong-owner-negative/result.json`:** owner 7 attempted to buy from an owner 0 city. The source returned false; the 100 gold balance was unchanged; no treasury setter or later purchase gate ran.
- **Insufficient funds, isolated in `insufficient-funds-negative/result.json`:** owner 0 had 5 gold for a 10-gold purchase. The source returned false; the 5 gold balance was unchanged; no treasury setter or later purchase gate ran.

The OP regression test passed, and the independent EVAL test passed. Both use in-memory state and extracted pinned source only. Exact EVAL artifact pins are in `EVAL-MANIFEST.sha256` (self-excluded).
