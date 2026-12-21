# Dispatch — R-CLAUDE-USTAW-ADV-ROZPOZNANIE-20261221 (rozpoznanie, tylko odczyt) · runda 1/5
GOAL: po SESJA-AI-B, USTAW-SZYBKOSC/TRUDNOSC/JAKOSC i MAPGEN-D1 — które ustawienia nowej gry (StartGameParams, kreator) nadal zwracają NOT_IMPLEMENTED albo są ignorowane w porcie (`rust-port/engine/src/**`, `git grep -n NOT_IMPLEMENTED`), i jak każde działa w webie (pin 07d2fbd72, `gra/src/**`, plik:linia). Uwzględnij to, co robi MAPGEN-D1-B (worldDensity/landFraction) jako „w toku”. Dla każdego: wpływ na gameplay, gdzie podpiąć w porcie, ryzyko, rozmiar. Zaproponuj podział USTAW-ADV-A/B z rozłącznymi allowlistami i kryteriami testów parytetu.
ALLOWLISTA: tylko raport `10-rozpoznanie.md`. Zakaz kodu i gra/.
Kryteria: każde twierdzenie plik:linia; braki NIE_ZMIERZONO.
