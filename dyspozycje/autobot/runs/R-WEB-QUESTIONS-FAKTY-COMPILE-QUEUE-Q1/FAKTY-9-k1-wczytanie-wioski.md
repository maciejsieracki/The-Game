# FAKTY 9 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · K1: wioski po wczytaniu zapisu bez ustawień kreatora

**Status gotowości: BRAK DANYCH** — nie wiadomo, ile zapisów u graczy nie ma zapisanych ustawień kreatora, a wpływ na mapę nie został zmierzony.

## Co się dzieje dziś
- Zapis gry zawiera ustawienia kreatora. Gdy zapis je ma, gra używa ustawień z zapisu (także dla wiosek).
- Gdy zapis takich ustawień nie ma (zapisy bez zapisanych ustawień kreatora), gra po wczytaniu włącza nagrody wiosek. Stan z audytu: villageRewardsEnabled=true w gałęzi wczytania bez ustawień kreatora.
- Test automatyczny tej ścieżki (start z wyłączonymi wioskami, wczytanie zapisu bez ustawień) przeszedł 17 sprawdzeń bez błędu; po wczytaniu wioski były włączone, a mapa się nie przebudowała.

## Czego NIE zmierzono
- Wpływ na mapę, gdy zapis bez ustawień wymaga odtworzenia świata: NIE ZMIERZONO (ta ścieżka nie została wywołana).
- Liczba zapisów bez ustawień u graczy: BRAK DANYCH.
- Czy wioski włączone po wczytaniu zmieniają liczbę chatek w grze: NIE ZMIERZONO.

## Warianty (skutek dla gracza)
- A. Zapisy bez ustawień kreatora wczytują się z wioskami wyłączonymi. Skutek: po wczytaniu takiego zapisu nie ma nagród z wiosek.
- B. Zostaje włączone (stan dzisiejszy). Skutek: gracz może dostać nagrody z wiosek, których przy zapisie nie włączał, ale stare zapisy działają jak dawniej.
- C. Zapis bez ustawień pyta gracza przy wczytaniu. Skutek: pełna kontrola, ale dodatkowy krok przy wczytaniu takich zapisów.

## Co obejmuje decyzja
Jakie ustawienie wiosek ma obowiązywać przy wczytaniu zapisu bez zapisanych ustawień kreatora.

## Pomiar, którego brakuje
Przygotowany zapis bez ustawień kreatora i wczytanie go w przeglądarce, z porównaniem wiosek i mapy przed i po wczytaniu.

Źródła: runs/R-WEB-NEWGAME-WIZARD-LIVE-RUN-AUDIT-Q1 (raport Final Control r4, commit 83bed1f0a); runs/R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1 (raport r5 i tabela TASKI-AUDYTU, commit c50096ee5); rejestr: wpis o kandydacie K1 z audytu kreatora (K1 w rejestrze może oznaczać inny temat; rozstrzygnięcie po stronie orkiestratora).
