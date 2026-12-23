STATUS: PASS
DOMAIN: INFORMATIONAL (3D)
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223
GOAL: raport zbiorczy parytetu wizualnego renderera z webem (sceny x medium/high, marginesy, negatywy, luki webu z plik:linia).
ZMIANY/COMMIT: oceniany 7afebf202 vs baza dd3ee7977: 1 plik (+137), dyspozycje/autobot/runs/R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223/RAPORT-WEB-COMPARE-ZBIORCZY.md — w allowliście. Runda 2 (eb125fd23..7afebf202) = wyłącznie wiersz nagłówka tabeli Negatywy: `| scena | ROI pass/razem | ramka | najgorszy ROI SSIM (etykieta) | max ROI MAE |`, liczba kolumn 5 zgodna z separatorem i wierszami. Ustalenie z r1 naprawione.
TESTY: świeży worktree eval--COMPARE-RAPORT-20261223-r2 (detach 7afebf202): git diff --check dd3ee7977..HEAD czyste (K4), status czysty; worktree usunięty. Brak zmian kodu (K3). K1/K2 bez zmian treści względem r1 (zmierzone przez Evaluatora r1: borders medium zreprodukowane, 13 odwołań plik:linia sprawdzone); renderu nie powtarzano, bo runda nie zmienia danych. Cargo nie uruchamiane (brak .target do sprzątania).
BLOKADY: brak.
UWAGI: run.sh all+high przerywa na clouds_low — kandydat na osobny temat narzędziowy (nie w zakresie).
RUNDY: 2/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
