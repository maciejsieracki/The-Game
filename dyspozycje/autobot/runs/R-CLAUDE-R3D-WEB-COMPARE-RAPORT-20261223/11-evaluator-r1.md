STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL (3D)
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223
GOAL: raport zbiorczy parytetu wizualnego renderera z webem (sceny x medium/high, marginesy, negatywy, luki webu z plik:linia).
ZMIANY/COMMIT: oceniany eb125fd23 vs baza dd3ee7977: 1 plik, dyspozycje/autobot/runs/R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223/RAPORT-WEB-COMPARE-ZBIORCZY.md (+136) — w allowliście; brak zmian kodu (K3 OK).
TESTY (własne, świeży worktree eval--...-r1, usunięty):
- git diff --check dd3ee7977..eb125fd23: czyste (K4 OK).
- run.sh WEB_COMPARE_SCENES="borders fog_edge" medium: exit 0; ROI border0@11,8>11,9 SSIM 0.9028 MAE 0.97 — identycznie z raportem (najmniejszy zapas +0.0028 potwierdzony).
- Logi Operatora log-medium/high zgodne z tabelą (próbka borders); exits: medium 0, high 3 (clouds_low) — opisane w raporcie; CI rust-renderer.yml high faktycznie nie zawiera clouds_low/clouds_medium/fog_edge.
- K2: 13 odwołań plik:linia przy pinie 07d2fbd72 sprawdzone git show — wszystkie pliki istnieją, linie wskazują właściwe eksporty (unitVeteranBadges.ts:139 i unitOwnerEmblem.ts:145 wskazują stałą/setter zamiast buildera — akceptowalne). 14 pozycji >= 10 (K2 OK).
- K1: 27 scen x 2 jakości, z marginesami; 2 N/D uzasadnione (K1 OK).
BLOKADY: brak.
USTALENIA DO OBRONY:
1. RAPORT-WEB-COMPARE-ZBIORCZY.md, sekcja „Negatywy”: tabela nie ma wiersza nagłówka (zaczyna się od `|---|---|---|---|---|`), więc markdown się nie renderuje i kolumny są nienazwane. Dodać nagłówek, np. `| scena | ROI pass/razem | ramka | najgorszy ROI SSIM (etykieta) | max ROI MAE |`.
UWAGI (nie blokują): run.sh przy WEB_COMPARE_SCENES=all + high przerywa na clouds_low — kandydat na osobny temat narzędziowy.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (pkt 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
