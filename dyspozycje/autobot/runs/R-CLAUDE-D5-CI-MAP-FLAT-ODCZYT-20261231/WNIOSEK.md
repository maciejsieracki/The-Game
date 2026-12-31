# WNIOSEK — map_flat w CI „Web vs Rust screenshot comparison”

Szczegóły, tabela przebiegów i zakres: `10-operator-r1.md` w tym katalogu.

- Pierwszy czerwony przebieg z tą sceną: 52797676411 (2026-12-30 17:01:06 UTC, 76a9f610dd). Krok medium, ROI zloze_sol@16,7#1, SSIM 0.8906 (próg 0.9).
- Commit wprowadzający scenę: 2fd3147c23 (D1, sceny złóż i ulepszeń, 2026-12-25). Wszystkie 21 czerwone przebiegi mają ten commit w historii; żaden zielony z 200 ostatnich go nie ma.
- Ostatni zielony przebieg na wip civ3: 52791791103 (16:28 UTC, e1ca975238), przed wejściem sceny.
- Przyczyna (mechanizm) NIEPOTWIERDZONA. Hipoteza: zmiana web-side w entry.ts (syncImprovementDecorForHex) i scena dają inną referencję w medium (SwiftShader) niż w high (llvmpipe); w high ten sam ROI ma SSIM 0.9508 (PASS).
- Decyzja dla D1: czy poprawić próg/ROI dla medium, czy przenieść scenę do high-only. Wymaga właściciela; lokalne odtworzenie (runda 2) da dowód przyczyny.
