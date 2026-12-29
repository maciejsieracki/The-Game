# C22/MIG15/TASK05/G42/EVAL/DESTINATION-CHECK/01

**Verdict: BLOCK.** Frozen source/build pins match, and the OP's offline fixture passes. The host runner cannot establish destination or persistence evidence from the frozen public UI as written.

## Independent checks

1. Recomputed the candidate repository identity: HEAD `0168941e3d084207402bd8fc4c21457764b3f703`; index tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. Read the two files from the frozen tree object with `git show`, then independently calculated their byte counts and SHA-256. Both match the OP's declared source pins.
2. Independently hashed all four frozen build outputs; sizes and SHA-256 values match the OP's declarations (table below).
3. Ran `node --check` on the OP runner and reran its `--offline-test`; both completed successfully. This confirms syntax and synthetic logic only, not public UI behavior.
4. Read the frozen-tree public rendering code. `empireRecruitPanel.ts` emits `data-erp="gen"`, `data-gen=<general id>`, and `aria-pressed` for the selected general. It builds general choices from living runtime generals' `g.id`. `armyStackHud.ts` emits `.civ-army-stack`, `.ash-cards`, `data-unit=<runtime unit id>`, `data-commander="true"` for leaders, and `.ash-card-name` for nonleader units. `main.ts` builds these cards from every unit in `playerStackAt(active)` (the selected hex stack), not from per-general membership.
5. In `hud.ts`, `mountArmyStack()` owns one `armyStackApi` singleton and `refreshD1BModules()` refreshes that one HUD. This public view cannot simultaneously show two distinct-hex general stacks. If both generals are on the same visible hex stack, both commander cards are in the same stack and the OP's `commanders.length !== 1` guard blocks. Thus the runner's required two separate, uniquely visible one-commander stacks cannot be represented by this selector path.

## Coverage and limitations

- The pre-run selected general is bound to its public `data-gen` ID; source IDs are runtime unit IDs as well. A selection change by itself cannot pass: the OP checks for an exact +1 matching unit count under the originally captured general ID.
- The measured count is still every visible matching noncommander card in the selected hex stack. The stack renderer does not expose a per-general unit ownership relation for those cards. Another action that adds the same unit type to the measured stack during the observation window can produce the same +1 delta. No public order/action identity ties the delta to the production being evaluated.
- `validateReread` is an immediate DOM reread. The runner does not save and reload a new save, so this is not persistence/readback evidence across save/load.
- The host path was not run. Code inspection found its `finally` block calls `page.close()` and `browser.close()` on the attached host page/browser. That would close the existing tab/browser and is not acceptable for a read-only observation. This finding is a further reason to block; no Chrome/host action was taken.
- No result can be claimed for exact unit counts, live second-general behavior, composition delta, or post-load persistence because the host runner was not run and its required public evidence path is incompatible with the frozen HUD structure.

## Input pins

Repository identity: HEAD `0168941e3d084207402bd8fc4c21457764b3f703`; frozen index tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`.

| Input | Bytes | SHA-256 | Check |
|---|---:|---|---|
| OP `README.md` | 3,830 | `bfa26a13f4e4923bcfdf600610e7970582421f99b5bbc4d97530c5a164ab33d8` | match |
| OP `RESULT.md` | 1,929 | `a1444fd5b7f919139c4dd398a8e3e2d1e69b5b7b95574bdc77a4aed452d94176` | match |
| OP `production-destination-ui.cjs` | 12,152 | `dabaa29e9e74100c76914102a12b17763095993cd140060cab52d66ae0b4c86f` | match |
| OP `offline-test.log` | 496 | `0bcc4eca13305338acc5edca193d6cffa7929e27d78373bd0348b82bb72630d0` | match |
| OP `SHA256SUMS.txt` | 267 | `04b7599e30949c972ebdcee36aba3e50d323c0e446773404af8eb5b9618a4991` | measured |
| Frozen-tree `gra/src/ui/armyStackHud.ts` | 22,210 | `f69bb9444a67cbc809dc57b74a241b29c3bfc809d0a87a76f4dd91441193b2eb` | match |
| Frozen-tree `gra/src/ui/empireRecruitPanel.ts` | 30,087 | `4d078ffbcd9acd73a9fa7b854aad8c0cc0c51c5c2faaad2da15d1e263e516e7a` | match |
| Frozen `index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` | match |
| Frozen `audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` | match |
| Frozen `audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` | match |
| Frozen `audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` | match |

## Test evidence

```text
node --check scratch/G42-TASK05-OP-PRODUCTION-DESTINATION-UI-01/production-destination-ui.cjs
  exit 0
node scratch/G42-TASK05-OP-PRODUCTION-DESTINATION-UI-01/production-destination-ui.cjs --offline-test
  OFFLINE_PASS; browserUsed=false
```

No source or OP artifact was edited. No Chrome or host run was used.
