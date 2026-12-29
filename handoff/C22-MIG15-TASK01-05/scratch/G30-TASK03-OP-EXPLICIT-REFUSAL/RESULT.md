# C22/MIG15/TASK03/G30/OP/PUBLIC-EXPLICIT-REFUSAL/01 — BLOCK

- UTC wyniku: `2026-12-28 19:05:39 UTC`.
- Przypięte źródło publicznego UI: F1020, commit `0168941e3d084207402bd8fc4c21457764b3f703`.
- Konkretny powód BLOCK: `diplomacyAudience.ts` renderuje „Odrzuć” jako `data-negot-act="reject-package"` bez `data-negot-id`; listener wywołuje `onRejectNegotiationPackage()` bez argumentu ID. Widoczne ID kart nie jest powiązane z tą kontrolką. Wobec tego publiczna odmowa dotyczy pakietu i nie może dowieść jawnej odmowy wyłącznie targetu przy zachowaniu drugiej oferty. Runner ma blokadę przed kliknięciem; bezpiecznie nie odmówi żadnej oferty w tym przypadku.
- Runtime: nieuruchomiony; brak hostowego Chrome/strony gry w tej sesji. Nie uruchomiono produktu ani drugiego Chrome.
- Testy: `node --test scratch/G30-TASK03-OP-EXPLICIT-REFUSAL/probe.test.cjs` PASS 3/3; `node --check scratch/G30-TASK03-OP-EXPLICIT-REFUSAL/probe.cjs` PASS. Negatyw zamiany ID oraz wymaganie per-ID przycisku testowane lokalnie na helperach; nie jest to obserwacja produktu.
- Ograniczenia: brak runtime odmowy, brak potwierdzenia stanu wojny po odmowie i obecności drugiej oferty po odmowie; brak PASS. Nie testuje akceptacji, cesji, wygaśnięcia ani zapisu/odczytu.

## Artefakty wejściowe runnera

| Plik | bajty | SHA-256 |
|---|---:|---|
| `probe.cjs` | 5744 | `D5DBA0ADEE28804EBFE467E8FC978BA354F5100331543295F59C0B5BC9AF01A4` |
| `probe.test.cjs` | 2272 | `0468CF0A18A064DF6C4B1B31BF2F705C65D02301B93206785647F659D7B737E0` |
| `README.md` | 1701 | `E22894A9C3DAD932692BB93B777B47A65F76C096C78B629B7EC2306D6F207431` |
