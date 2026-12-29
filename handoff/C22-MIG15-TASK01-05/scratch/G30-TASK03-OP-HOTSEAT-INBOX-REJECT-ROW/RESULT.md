# C22/MIG15/TASK03/G30/OP/HOTSEAT-INBOX-REJECT-ROW/01 — BLOCK

- UTC wyniku: `2026-12-28 19:14:08 UTC`.
- Sesja Codex wykonawcy: `01a2bdf8-29e9-7f53-aef7-c95ee6e0cb4e`; tura wykonawcy: `01a2be0f-a051-72e2-b2ad-3426bba24274`, z odczytu `scratch/host-nativeG30.json` (snapshot 19:12:25 UTC). Produktowa sesja/turn: UNKNOWN — runtime nieuruchomiony.
- Źródło lokalne: F1020 commit `0168941e3d084207402bd8fc4c21457764b3f703`. `interHumanDiplomacyHud.ts` renderuje `.civ-ihd-item[data-id]` i lokalny `.ihd-reject`; listener pobiera ID z tego samego `<li>` i woła `cfg.onReject(id)`. Główny wiring `main.ts` wywołuje `respondToHumanProposal(id, 'reject')`, a następnie odświeża hot-seat HUD.
- Runtime: **BLOCK**. Nie ma podłączonego hostowego Chrome/strony gry ani konkretnych realnych ID i jawnego widocznego selektora stanu wojny. Nie uruchomiono Chrome, produktu ani WSL; brak wyniku hostowego.
- Testy: `node --test scratch/G30-TASK03-OP-HOTSEAT-INBOX-REJECT-ROW/probe.test.cjs` PASS 3/3; `node --check scratch/G30-TASK03-OP-HOTSEAT-INBOX-REJECT-ROW/probe.cjs` PASS. Helpery sprawdzają powiązanie konkretnego ID z wierszem, zgodność nadawcy/adresata, negatyw zamiany ID, jawny marker wojny i serializację callbacków bez domknięć. Nie są runtime produktu.
- Komenda hosta (PowerShell; wartości ustawia host z widocznego UI):

  ```powershell
  $env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
  $env:C22_OFFER_ID = '<exact visible target row data-id>'
  $env:C22_OTHER_OFFER_ID = '<different visible row data-id>'
  $env:C22_EXPECTED_FROM_LABEL = '<visible sender label>'
  $env:C22_EXPECTED_OTHER_LABEL = '<visible active other-seat label>'
  $env:C22_WAR_STATE_SELECTOR = '<selector for visible WOJNA/POKÓJ text>'
  $env:C22_EXPECTED_WAR_STATE = 'WOJNA'
  node scratch/G30-TASK03-OP-HOTSEAT-INBOX-REJECT-ROW/probe.cjs
  ```

- Ograniczenia: brak kliknięcia i brak stwierdzenia PASS w tym wykonaniu. Host runner blokuje się przed kliknięciem, jeżeli odbiorca/nadawca/ID nie pasują, nie ma jednego lokalnego przycisku w targetowym wierszu, albo nie da się odczytać publicznego stanu wojny. Nie używa zbiorczego odrzucenia. Nie testuje akceptacji, cesji, wygaśnięcia ani zapisu/odczytu.

## Artefakty

| Plik | bajty | SHA-256 |
|---|---:|---|
| `probe.cjs` | 7742 | `E2E539FB7CA7F91B686CB1C40E7D20DC8FAA2F5132A7959F643BBAB0C2DDA5BF` |
| `probe.test.cjs` | 2689 | `3F3ED2411F140BB0DA13B6658AC938D96DE46B8838E62ADD5813CAF67AE1BEB7` |
| `README.md` | 1937 | `ECEB252CCC29BC6D827167A0D952105FFCC359103D26D63D38F1108F45D64F93` |
