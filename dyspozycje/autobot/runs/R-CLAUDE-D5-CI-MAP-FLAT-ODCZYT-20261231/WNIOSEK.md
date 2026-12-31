# WNIOSEK — map_flat w CI „Web vs Rust screenshot comparison”

Szczegóły, tabela przebiegów i zakresy: `10-operator-r1.md` w tym katalogu (wersja po obronie R1).

- Pierwszy czerwony przebieg z tą sceną: 52797676411 (2026-12-30 17:01:06 UTC, commit 76a9f610dd). Krok medium, ROI zloze_sol@16,7#1, SSIM 0.8906 (próg 0.9).
- Commit wprowadzający scenę: 2fd3147c23 (D1, sceny złóż i ulepszeń, 2026-12-25). Wszystkie 21 czerwone przebiegi z tą sceną mają ten commit w historii; żaden zielony z 200 ostatnich go nie ma. To jest fakt o wprowadzeniu sceny, NIE dowód, że ten commit przekracza próg.
- Pierwszy czerwony przebieg CI na commicie 76a9f610dd (scalenie wip do D1); jego drzewo renderera jest identyczne z rodzicem D1 cbc194b783.
- Zakres czysty e1ca975238..76a9f610dd (ostatni zielony ze sceną nieobecną → pierwszy czerwony): 11 commitów, 1 przebieg CI (na 76a9), 7 plików związanych ze sceną. Winny commit w tym zakresie jest NIEUSTALONY: 10 z 11 commitów nie miało przebiegu CI i nie odtworzono lokalnie.
- Wip civ3: e1ca975238..fa4c965b59 zawiera integrację 92b272394a bez przebiegu CI.
- Przyczyna (mechanizm) NIEPOTWIERDZONA. Hipoteza: zmiana web-side w entry.ts (syncImprovementDecorForHex) i scena dają inną referencję w medium (SwiftShader) niż w high (llvmpipe); w high ten sam ROI ma SSIM 0.9508 (PASS).
- Decyzja dla D1: czy poprawić próg/ROI dla medium, czy przenieść scenę do high-only. Wymaga właściciela; lokalne odtworzenie (runda 2) da dowód przyczyny.
